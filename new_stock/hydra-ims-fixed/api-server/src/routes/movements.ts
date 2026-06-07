import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { db, movementsTable, itemsTable } from "@workspace/db";
import {
  CreateMovementBody,
  ListMovementsQueryParams,
} from "@workspace/api-zod";
import { requireRole } from "../middleware/auth";

const router: IRouter = Router();

const movementSelect = {
  id: movementsTable.id,
  itemId: movementsTable.itemId,
  itemName: itemsTable.name,
  itemSku: itemsTable.sku,
  type: movementsTable.type,
  quantity: movementsTable.quantity,
  note: movementsTable.note,
  createdAt: movementsTable.createdAt,
};

router.get("/movements", async (req, res): Promise<void> => {
  const parsed = ListMovementsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { itemId, limit } = parsed.data;

  const baseQuery = db
    .select(movementSelect)
    .from(movementsTable)
    .leftJoin(itemsTable, eq(movementsTable.itemId, itemsTable.id))
    .orderBy(desc(movementsTable.createdAt));

  const filtered = itemId
    ? baseQuery.where(eq(movementsTable.itemId, itemId))
    : baseQuery;

  const rows = limit && limit > 0 ? await filtered.limit(limit) : await filtered;
  res.json(rows);
});

// BUG FIX: Previous code used Math.max(0, qty - demand) for "out", silently
// succeeding even when stock was insufficient. We now return 400 when stock
// is insufficient, and require operator/admin to record stock-out movements.
router.post(
  "/movements",
  requireRole("admin", "operator"),
  async (req, res): Promise<void> => {
    const parsed = CreateMovementBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { itemId, type, quantity, note } = parsed.data;

    // BUG FIX: Validate quantity is positive
    if (quantity <= 0) {
      res.status(400).json({ error: "Quantity must be greater than 0" });
      return;
    }

    const [item] = await db
      .select()
      .from(itemsTable)
      .where(eq(itemsTable.id, itemId));

    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    let newQty = item.quantity;
    if (type === "in") {
      newQty = item.quantity + quantity;
    } else if (type === "out") {
      // BUG FIX: Reject instead of silently capping to 0
      if (item.quantity < quantity) {
        res.status(400).json({
          error: `Insufficient stock. Available: ${item.quantity}, requested: ${quantity}.`,
        });
        return;
      }
      newQty = item.quantity - quantity;
    } else if (type === "adjustment") {
      newQty = quantity; // adjustment sets absolute value
    } else {
      res.status(400).json({ error: "Invalid movement type" });
      return;
    }

    // BUG FIX: Use a transaction so quantity and movement record stay in sync
    const [row] = await db.transaction(async (tx) => {
      await tx
        .update(itemsTable)
        .set({ quantity: newQty })
        .where(eq(itemsTable.id, itemId));

      const [inserted] = await tx
        .insert(movementsTable)
        .values({ itemId, type, quantity, note: note ?? null })
        .returning();

      return tx
        .select(movementSelect)
        .from(movementsTable)
        .leftJoin(itemsTable, eq(movementsTable.itemId, itemsTable.id))
        .where(eq(movementsTable.id, inserted.id));
    });

    res.status(201).json(row);
  },
);

void sql;

export default router;
