import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireRole } from "../middleware/auth";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

const userSelect = {
  id: usersTable.id,
  username: usersTable.username,
  fullName: usersTable.fullName,
  role: usersTable.role,
  isActive: usersTable.isActive,
  createdAt: usersTable.createdAt,
  lastLoginAt: usersTable.lastLoginAt,
};

// GET /api/users
router.get("/users", requireRole("admin"), async (_req, res): Promise<void> => {
  const users = await db
    .select(userSelect)
    .from(usersTable)
    .orderBy(usersTable.username);
  res.json(users);
});

// PATCH /api/users/:id
router.patch("/users/:id", requireRole("admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { fullName, role, isActive, newPassword } = req.body ?? {};
  const allowedRoles = ["admin", "operator", "viewer"];
  const updates: Record<string, unknown> = {};

  if (fullName !== undefined) updates.fullName = String(fullName);
  if (role !== undefined && allowedRoles.includes(role)) updates.role = role;
  if (isActive !== undefined) updates.isActive = Boolean(isActive);
  if (newPassword !== undefined) {
    if (String(newPassword).length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters" });
      return;
    }
    updates.passwordHash = await bcrypt.hash(String(newPassword), 12);
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No valid fields to update" });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, id))
    .returning(userSelect);

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(updated);
});

// DELETE /api/users/:id
router.delete("/users/:id", requireRole("admin"), async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [deleted] = await db
    .delete(usersTable)
    .where(eq(usersTable.id, id))
    .returning({ id: usersTable.id });
  if (!deleted) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.status(204).send();
});

export default router;
