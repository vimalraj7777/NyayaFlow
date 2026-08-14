import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { repo } from "../data/repo.js";
import { HttpError } from "../middleware/error.js";
import { ah } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import type { SeedUser } from "../data/seed.js";

const router = Router();
router.use(requireAuth);

function strip(u: SeedUser) {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}

router.get("/me", ah(async (req, res) => {
  const user = await repo.getUserById(req.user!.sub);
  if (!user) throw new HttpError(401, "User no longer exists");
  res.json(strip(user));
}));

const updateProfileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  title: z.string().min(2).max(200).optional(),
  phone: z.string().min(10).max(20).optional(),
  twoFactorEnabled: z.boolean().optional(),
  courtId: z.string().optional(),
});

router.patch("/me", ah(async (req, res) => {
  const body = updateProfileSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "Invalid profile payload");
  const updated = await repo.updateUser(req.user!.sub, {
    name: body.data.name,
    title: body.data.title,
    phone: body.data.phone,
    twoFactorEnabled: body.data.twoFactorEnabled,
    courtId: body.data.courtId,
  });
  if (!updated) throw new HttpError(404, "User not found");
  res.json(strip(updated));
}));

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8).max(128),
});

router.post("/change-password", ah(async (req, res) => {
  const body = changePasswordSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "Current password and a new password of at least 8 characters are required");
  const user = await repo.getUserById(req.user!.sub);
  if (!user) throw new HttpError(404, "User not found");
  const ok = await bcrypt.compare(body.data.currentPassword, user.passwordHash).catch(() => false);
  if (!ok) throw new HttpError(401, "Current password is incorrect");

  const passwordHash = await bcrypt.hash(body.data.newPassword, 10);
  await repo.updatePassword(user.id, passwordHash);
  await repo.revokeAuthSessionsForUser(user.id);
  await repo.revokeUserRefreshTokens(user.id);
  await repo.recordAudit({
    actorId: user.id,
    actor: user.name,
    action: "PASSWORD_CHANGED",
    resource: "account",
    ip: req.ip ?? undefined,
    severity: "WARNING",
    status: "SUCCESS",
  });
  res.json({ success: true, message: "Password updated. Please sign in again." });
}));

router.get("/sessions", ah(async (req, res) => {
  const sessions = await repo.listAuthSessionsForUser(req.user!.sub);
  res.json(sessions.map((s) => ({ ...s, current: s.id === req.sessionId })));
}));

router.post("/sessions/:id/revoke", ah(async (req, res) => {
  const { id } = req.params as { id: string };
  const sessions = await repo.listAuthSessionsForUser(req.user!.sub);
  if (!sessions.some((s) => s.id === id)) throw new HttpError(404, "Session not found");
  if (id === req.sessionId) throw new HttpError(400, "Use logout to end your current session");
  await repo.revokeRefreshTokensForSession(id);
  await repo.revokeAuthSession(id);
  res.json({ success: true });
}));

router.post("/sessions/revoke-all", ah(async (req, res) => {
  await repo.revokeAuthSessionsForUser(req.user!.sub);
  await repo.revokeUserRefreshTokens(req.user!.sub);
  res.json({ success: true, message: "All other sessions have been signed out." });
}));

export default router;
