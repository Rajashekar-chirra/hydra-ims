/**
 * scripts/src/seed-admin.ts
 *
 * Creates or resets the default admin user.
 * Run with:  pnpm --filter @workspace/scripts run seed-admin
 *
 * Uses bcrypt to hash the password so no plaintext is ever stored.
 */

import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedAdmin() {
  const username = process.env["ADMIN_USERNAME"] ?? "admin";
  const password = process.env["ADMIN_PASSWORD"] ?? "Admin@1234";
  const fullName = process.env["ADMIN_FULLNAME"] ?? "HYDRAA Administrator";

  const passwordHash = await bcrypt.hash(password, 12);

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.username, username));

  if (existing) {
    await db
      .update(usersTable)
      .set({ passwordHash, fullName, role: "admin", isActive: true })
      .where(eq(usersTable.username, username));
    console.log(`✅ Updated admin user: ${username}`);
  } else {
    await db
      .insert(usersTable)
      .values({ username, passwordHash, fullName, role: "admin" });
    console.log(`✅ Created admin user: ${username}`);
  }

  console.log(`\n⚠️  Default password: ${password}`);
  console.log("   Change it immediately after first login!\n");
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
