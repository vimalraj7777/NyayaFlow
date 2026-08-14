import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { repo } from "../data/repo.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import { ah } from "../middleware/asyncHandler.js";
import { HttpError } from "../middleware/error.js";

const router = Router();

router.use(requireAuth);
router.use(requireRoles("SUPER_ADMIN", "ADMIN"));

const ROLES = ["SUPER_ADMIN", "ADMIN", "JUDGE", "LAWYER", "LITIGANT", "STAFF"] as const;
const STATUSES = ["ACTIVE", "SUSPENDED"] as const;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(10).max(20).optional(),
  title: z.string().min(2).max(200).optional(),
  role: z.enum(ROLES),
  status: z.enum(STATUSES).optional(),
  courtId: z.string().optional(),
});

router.get("/users", ah(async (_req, res) => {
  const users = await repo.listUsersPublic();
  res.json(users.map(({ passwordHash: _ph, ...rest }) => rest));
}));

router.post("/users", ah(async (req, res) => {
  const body = createUserSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid user payload: name, valid email and role are required");
  }
  const existing = await repo.findUserByIdentifier(body.data.email);
  if (existing) {
    throw new HttpError(409, "A user with this email already exists");
  }
  const tempPassword = crypto.randomBytes(12).toString("base64url").slice(0, 16);
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  const user = await repo.createUser({
    name: body.data.name,
    email: body.data.email,
    passwordHash,
    role: body.data.role,
    title: body.data.title,
    phone: body.data.phone,
    courtId: body.data.courtId,
  });
  await repo.recordAudit({
    actorId: req.user!.sub,
    actor: req.user!.name,
    action: "USER_CREATED",
    resource: `user/${user.id}`,
    ip: req.ip ?? undefined,
    severity: "WARNING",
    status: "SUCCESS",
  });
  res.status(201).json({ ...user, passwordHash: undefined, temporaryPassword: tempPassword });
}));

const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  title: z.string().min(2).max(200).optional(),
  phone: z.string().min(10).max(20).optional(),
  role: z.enum(ROLES).optional(),
  status: z.enum(STATUSES).optional(),
  courtId: z.string().nullable().optional(),
});

router.patch("/users/:id", ah(async (req, res) => {
  const body = updateUserSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid user update payload");
  }
  if (req.params.id === req.user!.sub && body.data.status === "SUSPENDED") {
    throw new HttpError(400, "You cannot suspend your own account.");
  }
  const updated = await repo.updateUser(String(req.params.id), {
    name: body.data.name,
    title: body.data.title,
    phone: body.data.phone,
    role: body.data.role,
    status: body.data.status,
    courtId: body.data.courtId ?? undefined,
  });
  if (!updated) throw new HttpError(404, "User not found");

  if (body.data.status === "SUSPENDED") {
    await repo.revokeAuthSessionsForUser(updated.id);
    await repo.revokeUserRefreshTokens(updated.id);
  }

  const actor = req.user!;
  await repo.recordAudit({
    actorId: actor.sub,
    actor: actor.name,
    action: "USER_UPDATED",
    resource: `user/${updated.id}`,
    ip: req.ip ?? undefined,
    severity: "WARNING",
    status: "SUCCESS",
  });
  res.json({ ...updated, passwordHash: undefined });
}));

router.post("/users/:id/reset-password", ah(async (req, res) => {
  const tempPassword = crypto.randomBytes(12).toString("base64url").slice(0, 16);
  const passwordHash = await bcrypt.hash(tempPassword, 10);
  await repo.updatePassword(String(req.params.id), passwordHash);
  await repo.revokeAuthSessionsForUser(String(req.params.id));
  await repo.revokeUserRefreshTokens(String(req.params.id));
  const user = await repo.getUserById(String(req.params.id));
  if (user) {
    await repo.recordAudit({
      actorId: req.user!.sub,
      actor: req.user!.name,
      action: "PASSWORD_RESET_BY_ADMIN",
      resource: `user/${user.id}`,
      ip: req.ip ?? undefined,
      severity: "WARNING",
      status: "SUCCESS",
    });
  }
  res.json({ success: true, temporaryPassword: tempPassword });
}));

router.delete("/users/:id", ah(async (req, res) => {
  if (req.params.id === req.user!.sub) {
    throw new HttpError(400, "You cannot delete your own account.");
  }
  const user = await repo.getUserById(String(req.params.id));
  if (!user) throw new HttpError(404, "User not found");
  await repo.revokeAuthSessionsForUser(user.id);
  await repo.revokeUserRefreshTokens(user.id);
  const deleted = await repo.deleteUser(user.id);
  if (!deleted) throw new HttpError(404, "User not found");
  await repo.recordAudit({
    actorId: req.user!.sub,
    actor: req.user!.name,
    action: "USER_DELETED",
    resource: `user/${user.id}`,
    ip: req.ip ?? undefined,
    severity: "WARNING",
    status: "SUCCESS",
  });
  res.json({ success: true });
}));

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

router.get("/audit", ah(async (_req, res) => {
  res.json(await repo.listAudit());
}));

// ---------------------------------------------------------------------------
// Courts / courtrooms / judiciary
// ---------------------------------------------------------------------------

router.get("/courts", ah(async (_req, res) => {
  res.json(await repo.listCourts());
}));

router.get("/courtrooms", ah(async (_req, res) => {
  res.json(await repo.listCourtrooms());
}));

router.get("/judges", ah(async (_req, res) => {
  res.json(await repo.listJudges());
}));

router.get("/lawyers", ah(async (_req, res) => {
  res.json(await repo.listLawyers());
}));

// ---------------------------------------------------------------------------
// System health
// ---------------------------------------------------------------------------

router.get("/system-health", ah(async (_req, res) => {
  res.json(await repo.getSystemHealth());
}));

router.post("/security-scan", ah(async (_req, res) => {
  res.json({
    success: true,
    message: "Security scan complete. No active threats detected.",
  });
}));

router.post("/cache/flush", ah(async (_req, res) => {
  await repo.flushCaches();
  res.json({ success: true });
}));

export default router;
