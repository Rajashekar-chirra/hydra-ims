import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { itemsTable } from "./items";

export const outwardsTable = pgTable("outwards", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id")
    .notNull()
    .references(() => itemsTable.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull(),
  recipientName: text("recipient_name").notNull(),
  recipientContact: text("recipient_contact"),
  recipientEmail: text("recipient_email"),
  recipientAddress: text("recipient_address"),
  destination: text("destination"),
  dispatchDate: timestamp("dispatch_date", { withTimezone: true })
    .notNull()
    .defaultNow(),
  expectedDelivery: timestamp("expected_delivery", { withTimezone: true }),
  trackingNumber: text("tracking_number"),
  carrier: text("carrier"),
  status: text("status").notNull().default("pending"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Outward = typeof outwardsTable.$inferSelect;
