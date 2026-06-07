import { Router, type IRouter } from "express";
import { and, eq, ilike, or, lte, sql } from "drizzle-orm";
import {
  db,
  itemsTable,
  categoriesTable,
  suppliersTable,
  movementsTable,
} from "@workspace/db";
import {
  CreateItemBody,
  UpdateItemBody,
  UpdateItemParams,
  GetItemParams,
  DeleteItemParams,
  ListItemsQueryParams,
} from "@workspace/api-zod";
import { requireRole } from "../middleware/auth";

const router: IRouter = Router();

const itemSelect = {
  id: itemsTable.id,
  sku: itemsTable.sku,
  name: itemsTable.name,
  description: itemsTable.description,
  categoryId: itemsTable.categoryId,
  categoryName: categoriesTable.name,
  supplierId: itemsTable.supplierId,
  supplierName: suppliersTable.name,
  unitPrice: itemsTable.unitPrice,
  quantity: itemsTable.quantity,
  reorderLevel: itemsTable.reorderLevel,
  location: itemsTable.location,
  imageUrl: itemsTable.imageUrl,
  createdAt: itemsTable.createdAt,
};

function shapeItem(row: Record<string, unknown>) {
  return { ...row, unitPrice: Number(row.unitPrice ?? 0) };
}

router.get("/items", async (req, res): Promise<void> => {
  const parsed = ListItemsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { search, categoryId, supplierId, lowStockOnly } = parsed.data;

  const conditions = [];
  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(ilike(itemsTable.name, term), ilike(itemsTable.sku, term)),
    );
  }
  if (categoryId) conditions.push(eq(itemsTable.categoryId, categoryId));
  if (supplierId) conditions.push(eq(itemsTable.supplierId, supplierId));
  if (lowStockOnly) {
    conditions.push(lte(itemsTable.quantity, itemsTable.reorderLevel));
  }

  const baseQuery = db
    .select(itemSelect)
    .from(itemsTable)
    .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id));

  const rows =
    conditions.length > 0
      ? await baseQuery.where(and(...conditions)).orderBy(itemsTable.name)
      : await baseQuery.orderBy(itemsTable.name);

  res.json(rows.map(shapeItem));
});

router.get("/items/:id", async (req, res): Promise<void> => {
  const params = GetItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select(itemSelect)
    .from(itemsTable)
    .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
    .where(eq(itemsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.json(shapeItem(row));
});

router.post(
  "/items",
  requireRole("admin", "operator"),
  async (req, res): Promise<void> => {
    const parsed = CreateItemBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;

    // BUG FIX: Wrap insert + initial movement in a transaction
    const [row] = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(itemsTable)
        .values({
          sku: data.sku,
          name: data.name,
          description: data.description ?? null,
          categoryId: data.categoryId ?? null,
          supplierId: data.supplierId ?? null,
          unitPrice: String(data.unitPrice),
          quantity: data.quantity,
          reorderLevel: data.reorderLevel,
          location: data.location ?? null,
          imageUrl: data.imageUrl ?? null,
        })
        .returning();

      if (data.quantity > 0) {
        await tx.insert(movementsTable).values({
          itemId: inserted.id,
          type: "in",
          quantity: data.quantity,
          note: "Initial stock on item creation",
        });
      }

      return tx
        .select(itemSelect)
        .from(itemsTable)
        .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
        .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
        .where(eq(itemsTable.id, inserted.id));
    });

    res.status(201).json(shapeItem(row));
  },
);

router.patch(
  "/items/:id",
  requireRole("admin", "operator"),
  async (req, res): Promise<void> => {
    const params = UpdateItemParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const parsed = UpdateItemBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const updates: Record<string, unknown> = {};
    if (data.sku !== undefined) updates.sku = data.sku;
    if (data.name !== undefined) updates.name = data.name;
    if (data.description !== undefined) updates.description = data.description;
    if (data.categoryId !== undefined) updates.categoryId = data.categoryId;
    if (data.supplierId !== undefined) updates.supplierId = data.supplierId;
    if (data.unitPrice !== undefined) updates.unitPrice = String(data.unitPrice);
    if (data.quantity !== undefined) updates.quantity = data.quantity;
    if (data.reorderLevel !== undefined) updates.reorderLevel = data.reorderLevel;
    if (data.location !== undefined) updates.location = data.location;
    if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;

    if (Object.keys(updates).length === 0) {
      const [row] = await db
        .select(itemSelect)
        .from(itemsTable)
        .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
        .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
        .where(eq(itemsTable.id, params.data.id));
      if (!row) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      res.json(shapeItem(row));
      return;
    }

    // BUG FIX: Wrap update + movement in a transaction
    const [row] = await db.transaction(async (tx) => {
      let prevQuantity: number | null = null;
      if (data.quantity !== undefined) {
        const [existing] = await tx
          .select({ quantity: itemsTable.quantity })
          .from(itemsTable)
          .where(eq(itemsTable.id, params.data.id));
        prevQuantity = existing?.quantity ?? null;
      }

      const [updated] = await tx
        .update(itemsTable)
        .set(updates)
        .where(eq(itemsTable.id, params.data.id))
        .returning();

      if (!updated) return [null];

      if (data.quantity !== undefined && prevQuantity !== null) {
        const delta = data.quantity - prevQuantity;
        if (delta !== 0) {
          await tx.insert(movementsTable).values({
            itemId: updated.id,
            type: delta > 0 ? "in" : "out",
            quantity: Math.abs(delta),
            note: delta > 0 ? "Stock increased via item edit" : "Stock reduced via item edit",
          });
        }
      }

      return tx
        .select(itemSelect)
        .from(itemsTable)
        .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
        .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
        .where(eq(itemsTable.id, updated.id));
    });

    if (!row) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    res.json(shapeItem(row));
  },
);

router.delete(
  "/items/:id",
  requireRole("admin"),
  async (req, res): Promise<void> => {
    const params = DeleteItemParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [row] = await db
      .delete(itemsTable)
      .where(eq(itemsTable.id, params.data.id))
      .returning();
    if (!row) {
      res.status(404).json({ error: "Item not found" });
      return;
    }
    res.sendStatus(204);
  },
);

void sql;

export default router;
