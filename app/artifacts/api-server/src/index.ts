import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

async function backfillInitialStockMovements() {
  try {
    const result = await db.execute(sql`
      INSERT INTO movements (item_id, type, quantity, note, created_at)
      SELECT i.id, 'in', i.quantity, 'Initial stock (backfilled)', i.created_at
      FROM items i
      WHERE i.quantity > 0
        AND NOT EXISTS (SELECT 1 FROM movements m WHERE m.item_id = i.id)
    `);
    if (result.rowCount && result.rowCount > 0) {
      logger.info(
        { count: result.rowCount },
        "Backfilled initial stock movements for items missing history",
      );
    }
  } catch (err) {
    logger.error({ err }, "Failed to backfill initial stock movements");
  }
}

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  void backfillInitialStockMovements();
});
