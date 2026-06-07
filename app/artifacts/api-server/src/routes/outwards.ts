import { Router, type IRouter } from "express";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, outwardsTable, itemsTable, movementsTable } from "@workspace/db";
import {
  CreateOutwardBody,
  UpdateOutwardStatusBody,
  ListOutwardsQueryParams,
} from "@workspace/api-zod";
import { requireRole } from "../middleware/auth";

const router: IRouter = Router();

const outwardSelect = {
  id: outwardsTable.id,
  itemId: outwardsTable.itemId,
  itemName: itemsTable.name,
  itemSku: itemsTable.sku,
  quantity: outwardsTable.quantity,
  recipientName: outwardsTable.recipientName,
  recipientContact: outwardsTable.recipientContact,
  recipientEmail: outwardsTable.recipientEmail,
  recipientAddress: outwardsTable.recipientAddress,
  destination: outwardsTable.destination,
  dispatchDate: outwardsTable.dispatchDate,
  expectedDelivery: outwardsTable.expectedDelivery,
  trackingNumber: outwardsTable.trackingNumber,
  carrier: outwardsTable.carrier,
  status: outwardsTable.status,
  note: outwardsTable.note,
  createdAt: outwardsTable.createdAt,
};

router.get("/outwards", async (req, res): Promise<void> => {
  const parsed = ListOutwardsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { search, status, itemId } = parsed.data;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(outwardsTable.recipientName, `%${search}%`),
        ilike(outwardsTable.destination, `%${search}%`),
        ilike(outwardsTable.trackingNumber, `%${search}%`),
        ilike(itemsTable.name, `%${search}%`),
        ilike(itemsTable.sku, `%${search}%`),
      ),
    );
  }
  if (status) conditions.push(eq(outwardsTable.status, status));
  if (itemId) conditions.push(eq(outwardsTable.itemId, itemId));

  const baseQuery = db
    .select(outwardSelect)
    .from(outwardsTable)
    .leftJoin(itemsTable, eq(outwardsTable.itemId, itemsTable.id))
    .orderBy(desc(outwardsTable.dispatchDate));

  const rows =
    conditions.length > 0
      ? await baseQuery.where(and(...conditions))
      : await baseQuery;

  res.json(rows);
});

router.get("/outwards/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [row] = await db
    .select(outwardSelect)
    .from(outwardsTable)
    .leftJoin(itemsTable, eq(outwardsTable.itemId, itemsTable.id))
    .where(eq(outwardsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "Outward not found" });
    return;
  }
  res.json(row);
});

// BUG FIX: Wrap stock deduction + movement + outward record in a single transaction
router.post(
  "/outwards",
  requireRole("admin", "operator"),
  async (req, res): Promise<void> => {
    const parsed = CreateOutwardBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;

    const [row] = await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(itemsTable)
        .where(eq(itemsTable.id, data.itemId))
        .for("update"); // row-level lock to prevent race condition

      if (!item) {
        throw Object.assign(new Error("Item not found"), { statusCode: 404 });
      }

      if (item.quantity < data.quantity) {
        throw Object.assign(
          new Error(
            `Insufficient stock. Available: ${item.quantity}, requested: ${data.quantity}.`,
          ),
          { statusCode: 400 },
        );
      }

      await tx
        .update(itemsTable)
        .set({ quantity: item.quantity - data.quantity })
        .where(eq(itemsTable.id, data.itemId));

      await tx.insert(movementsTable).values({
        itemId: data.itemId,
        type: "out",
        quantity: data.quantity,
        note: `Outward dispatch to ${data.recipientName}${data.destination ? ` (${data.destination})` : ""}`,
      });

      const [inserted] = await tx
        .insert(outwardsTable)
        .values({
          itemId: data.itemId,
          quantity: data.quantity,
          recipientName: data.recipientName,
          recipientContact: data.recipientContact ?? null,
          recipientEmail: data.recipientEmail ?? null,
          recipientAddress: data.recipientAddress ?? null,
          destination: data.destination ?? null,
          dispatchDate: data.dispatchDate ? new Date(data.dispatchDate) : new Date(),
          expectedDelivery: data.expectedDelivery ? new Date(data.expectedDelivery) : null,
          trackingNumber: data.trackingNumber ?? null,
          carrier: data.carrier ?? null,
          status: data.status ?? "pending",
          note: data.note ?? null,
        })
        .returning();

      return tx
        .select(outwardSelect)
        .from(outwardsTable)
        .leftJoin(itemsTable, eq(outwardsTable.itemId, itemsTable.id))
        .where(eq(outwardsTable.id, inserted.id));
    }).catch((err: any) => {
      // Re-throw with status for the outer handler
      const e = new Error(err.message);
      (e as any).statusCode = err.statusCode ?? 500;
      throw e;
    });

    res.status(201).json(row);
  },
);

router.patch(
  "/outwards/:id",
  requireRole("admin", "operator"),
  async (req, res): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const parsed = UpdateOutwardStatusBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;

    const updates: Record<string, unknown> = {};
    if (data.status !== undefined) updates.status = data.status;
    if (data.trackingNumber !== undefined) updates.trackingNumber = data.trackingNumber;
    if (data.carrier !== undefined) updates.carrier = data.carrier;
    if (data.expectedDelivery !== undefined)
      updates.expectedDelivery = data.expectedDelivery ? new Date(data.expectedDelivery) : null;
    if (data.note !== undefined) updates.note = data.note;

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    const [updated] = await db
      .update(outwardsTable)
      .set(updates)
      .where(eq(outwardsTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Outward not found" });
      return;
    }

    const [row] = await db
      .select(outwardSelect)
      .from(outwardsTable)
      .leftJoin(itemsTable, eq(outwardsTable.itemId, itemsTable.id))
      .where(eq(outwardsTable.id, id));

    res.json(row);
  },
);

router.delete(
  "/outwards/:id",
  requireRole("admin"),
  async (req, res): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const result = await db
      .delete(outwardsTable)
      .where(eq(outwardsTable.id, id))
      .returning();
    if (result.length === 0) {
      res.status(404).json({ error: "Outward not found" });
      return;
    }
    res.status(204).send();
  },
);

export default router;
