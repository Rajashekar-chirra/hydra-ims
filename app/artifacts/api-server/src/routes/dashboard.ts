import { Router, type IRouter } from "express";
import { desc, eq, lte, sql } from "drizzle-orm";
import {
  db,
  itemsTable,
  categoriesTable,
  suppliersTable,
  movementsTable,
} from "@workspace/db";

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

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [summaryRow] = await db
    .select({
      totalItems: sql<number>`count(*)::int`,
      totalQuantity: sql<number>`coalesce(sum(${itemsTable.quantity}), 0)::int`,
      totalValue: sql<string>`coalesce(sum(${itemsTable.quantity} * ${itemsTable.unitPrice}), 0)`,
      lowStockCount: sql<number>`count(*) filter (where ${itemsTable.quantity} <= ${itemsTable.reorderLevel} and ${itemsTable.quantity} > 0)::int`,
      outOfStockCount: sql<number>`count(*) filter (where ${itemsTable.quantity} = 0)::int`,
    })
    .from(itemsTable);

  const [{ count: categoryCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(categoriesTable);

  const [{ count: supplierCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(suppliersTable);

  res.json({
    totalItems: summaryRow.totalItems,
    totalQuantity: summaryRow.totalQuantity,
    totalValue: Number(summaryRow.totalValue ?? 0),
    lowStockCount: summaryRow.lowStockCount,
    outOfStockCount: summaryRow.outOfStockCount,
    categoryCount,
    supplierCount,
  });
});

router.get("/dashboard/low-stock", async (_req, res): Promise<void> => {
  const rows = await db
    .select(itemSelect)
    .from(itemsTable)
    .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
    .where(lte(itemsTable.quantity, itemsTable.reorderLevel))
    .orderBy(itemsTable.quantity);
  res.json(rows.map(shapeItem));
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: movementsTable.id,
      itemId: movementsTable.itemId,
      itemName: itemsTable.name,
      itemSku: itemsTable.sku,
      type: movementsTable.type,
      quantity: movementsTable.quantity,
      note: movementsTable.note,
      createdAt: movementsTable.createdAt,
    })
    .from(movementsTable)
    .leftJoin(itemsTable, eq(movementsTable.itemId, itemsTable.id))
    .orderBy(desc(movementsTable.createdAt))
    .limit(10);
  res.json(rows);
});

router.get("/dashboard/by-category", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      categoryId: categoriesTable.id,
      categoryName: sql<string>`coalesce(${categoriesTable.name}, 'Uncategorized')`,
      itemCount: sql<number>`count(${itemsTable.id})::int`,
      totalQuantity: sql<number>`coalesce(sum(${itemsTable.quantity}), 0)::int`,
      totalValue: sql<string>`coalesce(sum(${itemsTable.quantity} * ${itemsTable.unitPrice}), 0)`,
    })
    .from(itemsTable)
    .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .groupBy(categoriesTable.id, categoriesTable.name)
    .orderBy(desc(sql`coalesce(sum(${itemsTable.quantity} * ${itemsTable.unitPrice}), 0)`));

  res.json(
    rows.map((r) => ({
      categoryId: r.categoryId ?? null,
      categoryName: r.categoryName,
      itemCount: r.itemCount,
      totalQuantity: r.totalQuantity,
      totalValue: Number(r.totalValue ?? 0),
    })),
  );
});

router.get("/dashboard/top-value", async (_req, res): Promise<void> => {
  const rows = await db
    .select(itemSelect)
    .from(itemsTable)
    .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
    .leftJoin(suppliersTable, eq(itemsTable.supplierId, suppliersTable.id))
    .orderBy(desc(sql`${itemsTable.quantity} * ${itemsTable.unitPrice}`))
    .limit(5);
  res.json(rows.map(shapeItem));
});

router.get("/dashboard/movement-trend", async (_req, res): Promise<void> => {
  const rows = await db.execute<{
    date: string;
    inflow: number;
    outflow: number;
  }>(sql`
    WITH days AS (
      SELECT generate_series(
        (CURRENT_DATE - INTERVAL '29 day')::date,
        CURRENT_DATE::date,
        '1 day'::interval
      )::date AS day
    )
    SELECT
      to_char(d.day, 'YYYY-MM-DD') AS date,
      COALESCE(SUM(CASE WHEN m.type = 'in' THEN m.quantity ELSE 0 END), 0)::int AS inflow,
      COALESCE(SUM(CASE WHEN m.type = 'out' THEN m.quantity ELSE 0 END), 0)::int AS outflow
    FROM days d
    LEFT JOIN ${movementsTable} m
      ON date_trunc('day', m.created_at)::date = d.day
    GROUP BY d.day
    ORDER BY d.day ASC;
  `);

  const data = (rows as unknown as { rows?: unknown[] }).rows ?? rows;
  res.json(data);
});

export default router;
