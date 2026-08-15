import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { HttpError } from "../middleware/error.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { requireAuth, userAgent as userAgentFromReq } from "../middleware/auth.js";
import { ah } from "../middleware/asyncHandler.js";
import { signToken, signRefreshToken, verifyRefreshToken } from "../lib/jwt.js";
import { hashOtp, verifyOtpHash, hashToken, generateOtp, maskEmail, maskPhone, getDevOtp } from "../lib/otp.js";
import { deliverOtp } from "../lib/delivery.js";
import { rateLimitByKey } from "../lib/rateLimit.js";
import { repo } from "../data/repo.js";
import { config } from "../config.js";
import type { SeedUser } from "../data/seed.js";
import type { DeliveryChannel } from "../lib/delivery.js";

const router = Router();

function clientIp(req: { ip?: string; socket: { remoteAddress?: string } }): string | null {
  return req.ip ?? req.socket.remoteAddress ?? null;
}

function ipOrUndefined(ip: string | null): string | undefined {
  return ip ?? undefined;
}

function environment(): "development" | "production" {
  return config.isDevelopment ? "development" : "production";
}

async function verifyPassword(hash: string, password: string): Promise<boolean> {
  if (!hash) return false;
  if (hash.startsWith("demo:")) return false;
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// OTP transaction lifecycle
// ---------------------------------------------------------------------------

function makeTransactionId(): string {
  return crypto.randomUUID();
}

async function issueOtpTransaction(input: {
  userId: string;
  identifier: string;
  channel: DeliveryChannel;
  ip: string | null;
}) {
  const otp = generateOtp();
  const id = makeTransactionId();
  const now = Date.now();
  const expiresAt = new Date(now + config.otpExpirySec * 1000);
  const cooldownUntil = new Date(now + config.otpResendCooldownSec * 1000);

  // Only ever one live code per user.
  await repo.consumeOtpsForUser(input.userId);

  await repo.createOtp({
    id,
    userId: input.userId,
    identifier: input.identifier,
    channel: input.channel,
    otpHash: hashOtp(otp),
    maxAttempts: config.otpMaxAttempts,
    expiresAt: expiresAt.toISOString(),
    cooldownUntil: cooldownUntil.toISOString(),
    ip: input.ip,
  });

  const delivery = await deliverOtp({
    referenceId: id,
    channel: input.channel,
    recipient: input.identifier,
    otp,
    purpose: "login",
  });

  return { id, delivery, expiresAt, cooldownUntil };
}

function otpResponse(txn: { id: string; delivery: { delivered: boolean; channel: string; provider: string } }, recipient: string, channel: DeliveryChannel) {
  const maskedRecipient =
    channel === "EMAIL" ? maskEmail(recipient) : maskPhone(recipient);
  return {
    transactionId: txn.id,
    maskedRecipient,
    channel,
    delivery: {
      delivered: txn.delivery.delivered,
      channel: txn.delivery.channel,
      provider: txn.delivery.provider,
    },
    environment: environment(),
    expiresInSec: config.otpExpirySec,
    resendCooldownSec: config.otpResendCooldownSec,
  };
}

async function issueSession(userId: string, ip: string | null, userAgent?: string | null) {
  const user = await repo.getUserById(userId);
  if (!user) throw new HttpError(401, "User no longer exists");
  if (user.status !== "ACTIVE") throw new HttpError(403, "Account suspended. Contact the administrator.");

  const session = await repo.createAuthSession({
    id: crypto.randomUUID(),
    userId: user.id,
    ip,
    userAgent,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  const token = signToken({ sub: user.id, role: user.role, name: user.name, sid: session.id });
  const refreshRaw = signRefreshToken({ sub: user.id, role: user.role, name: user.name, sid: session.id });
  await repo.createRefreshToken({
    id: crypto.randomUUID(),
    tokenHash: hashToken(refreshRaw),
    userId: user.id,
    sessionId: session.id,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  await repo.touchUserLastActive(user.id);
  await repo.recordAudit({ actorId: user.id, actor: user.name, action: "LOGIN", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });

  return { token, refreshToken: refreshRaw, user: publicUser(user) };
}

function resolveChannel(identifier: string): { channel: DeliveryChannel; recipient: string } {
  if (identifier.includes("@")) return { channel: "EMAIL", recipient: identifier };
  return { channel: "SMS", recipient: identifier };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const loginSchema = z.object({
  identifier: z.string().min(3).max(320),
  password: z.string().min(6),
});

router.post("/login", authLimiter, ah(async (req, res) => {
  const body = loginSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Enter a valid email or phone number and your password");
  }

  const identifier = body.data.identifier.trim();
  const ip = clientIp(req);

  const user = await repo.findUserByIdentifier(identifier);

  // Uniform 401 for unknown account OR bad password to avoid account
  // enumeration via response codes.
  if (!user || !(await verifyPassword(user.passwordHash, body.data.password))) {
    await repo.recordLoginAttempt({
      identifier,
      userId: user?.id,
      ip,
      status: "FAILED",
      reason: user ? "BAD_PASSWORD" : "NO_ACCOUNT",
    });
    if (user) {
      await repo.recordAudit({ actorId: user.id, actor: user.name, action: "LOGIN_FAILED", resource: "auth", ip: ipOrUndefined(ip), severity: "WARNING", status: "FAILED" });
    }
    throw new HttpError(401, "Invalid credentials");
  }
  if (user.status !== "ACTIVE") {
    await repo.recordLoginAttempt({ identifier, userId: user.id, ip, status: "FAILED", reason: "SUSPENDED" });
    throw new HttpError(403, "Account suspended. Contact the administrator.");
  }

  await repo.recordLoginAttempt({ identifier, userId: user.id, ip, status: "SUCCESS", reason: "PASSWORD_OK" });

  if (!user.twoFactorEnabled) {
    const session = await issueSession(user.id, ip, userAgentFromReq(req));
    res.json({ requiresOtp: false, ...session });
    return;
  }

  // OTP is delivered ONLY to the user's registered contact — never to an
  // arbitrary value sent in the request.
  const { channel, recipient } = resolveChannel(identifier.includes("@") ? user.email : user.phone ?? "");
  if (!recipient) {
    throw new HttpError(400, "No registered contact on this account. Contact support.");
  }

  const perAccount = rateLimitByKey(`otp:${user.id}`, 10, 15 * 60 * 1000);
  if (!perAccount.allowed) {
    throw new HttpError(429, `Too many OTP requests. Try again in ${perAccount.retryAfterSec}s.`);
  }

  const txn = await issueOtpTransaction({ userId: user.id, identifier: recipient, channel, ip });
  await repo.recordAudit({ actorId: user.id, actor: user.name, action: "OTP_SENT", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });

  res.json({
    requiresOtp: true,
    ...otpResponse(txn, recipient, channel),
    user: publicUser(user),
  });
}));

// Public self-registration is limited to the LITIGANT role. Every other role
// (JUDGE, LAWYER, STAFF, ADMIN, SUPER_ADMIN) must be provisioned by an
// administrator, which prevents privilege escalation through the signup form.
const signupSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().min(10).max(20).optional(),
  title: z.string().min(2).max(200).optional(),
});

router.post("/signup", authLimiter, ah(async (req, res) => {
  const body = signupSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid signup payload");
  }
  const ip = clientIp(req);
  const existing = await repo.findUserByIdentifier(body.data.email);
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const passwordHash = await bcrypt.hash(body.data.password, 10);
  const user = await repo.createUser({
    name: body.data.name,
    email: body.data.email,
    passwordHash,
    role: "LITIGANT",
    title: body.data.title ?? "Litigant",
    phone: body.data.phone,
  });

  await repo.recordAudit({ actorId: user.id, actor: user.name, action: "SIGNUP", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });

  const { channel, recipient } = resolveChannel(user.email);
  const txn = await issueOtpTransaction({ userId: user.id, identifier: recipient, channel, ip });

  res.status(201).json({
    requiresOtp: true,
    ...otpResponse(txn, recipient, channel),
    user: publicUser(user),
  });
}));

const resendSchema = z.object({
  transactionId: z.string().uuid(),
});

router.post("/resend-otp", authLimiter, ah(async (req, res) => {
  const body = resendSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid resend payload");
  }
  const ip = clientIp(req);

  const txn = await repo.getOtpById(body.data.transactionId);
  if (!txn || txn.consumedAt) {
    throw new HttpError(404, "Verification session not found. Please log in again.");
  }
  if (txn.expiresAt <= new Date().toISOString()) {
    throw new HttpError(410, "This code has expired. Please log in again.");
  }
  if (txn.cooldownUntil && txn.cooldownUntil > new Date().toISOString()) {
    const retryIn = Math.ceil((new Date(txn.cooldownUntil).getTime() - Date.now()) / 1000);
    throw new HttpError(429, `Please wait ${retryIn}s before requesting a new code.`);
  }
  if (txn.locked) {
    throw new HttpError(429, "Too many failed attempts. Request a new code.");
  }

  const perAccount = rateLimitByKey(`otp:${txn.userId}`, 5, 10 * 60 * 1000);
  if (!perAccount.allowed) {
    throw new HttpError(429, `Too many OTP requests. Try again in ${perAccount.retryAfterSec}s.`);
  }

  const fresh = await issueOtpTransaction({
    userId: txn.userId,
    identifier: txn.identifier,
    channel: txn.channel,
    ip,
  });

  const user = await repo.getUserById(txn.userId);
  if (user) {
    await repo.recordAudit({ actorId: user.id, actor: user.name, action: "OTP_RESENT", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });
  }

  res.json(otpResponse(fresh, txn.identifier, txn.channel));
}));

const verifySchema = z.object({
  transactionId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

router.post("/verify-otp", authLimiter, ah(async (req, res) => {
  const body = verifySchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Enter the 6-digit code sent to you");
  }
  const ip = clientIp(req);

  const txn = await repo.getOtpById(body.data.transactionId);
  if (!txn || txn.consumedAt) {
    throw new HttpError(404, "Verification session not found. Please log in again.");
  }
  if (txn.expiresAt <= new Date().toISOString()) {
    throw new HttpError(410, "This code has expired. Please log in again.");
  }
  if (txn.locked) {
    throw new HttpError(429, "Too many failed attempts. Request a new code.");
  }

  if (!verifyOtpHash(body.data.otp, txn.otpHash)) {
    const { locked } = await repo.recordOtpAttempt(txn.id);
    const user = await repo.getUserById(txn.userId);
    if (user) {
      await repo.recordAudit({ actorId: user.id, actor: user.name, action: "OTP_INVALID", resource: "auth", ip: ipOrUndefined(ip), severity: "WARNING", status: "FAILED" });
    }
    if (locked) {
      throw new HttpError(429, "Too many failed attempts. Request a new code.");
    }
    throw new HttpError(401, "Incorrect code. Please try again.");
  }

  await repo.consumeOtp(txn.id);
  await repo.consumeOtpsForUser(txn.userId);

  const session = await issueSession(txn.userId, ip, userAgentFromReq(req));
  res.json(session);
}));

// ---------------------------------------------------------------------------
// Development-only OTP readback.
//
// When no email/SMS provider is configured the OTP is written to the in-memory
// dev mailbox (and the server console) but is not delivered anywhere. This
// endpoint lets a local development browser read that code so the flow can be
// completed without watching the server console. It is gated on
// config.isDevelopment and is a hard 404 in production — the mailbox is empty
// there anyway, so nothing sensitive is ever exposed.
// ---------------------------------------------------------------------------
router.get("/dev-otp/:transactionId", (req, res) => {
  if (!config.isDevelopment) {
    throw new HttpError(404, "Not found");
  }
  const otp = getDevOtp(req.params.transactionId);
  if (!otp) {
    throw new HttpError(404, "No development code found for this transaction. It may have expired or been issued by a different server instance.");
  }
  res.json({ otp, expiresInSec: config.otpExpirySec });
});

// ---------------------------------------------------------------------------
// Forgot / reset password (OTP-verified, account-scoped)
// ---------------------------------------------------------------------------

const forgotPasswordSchema = z.object({
  identifier: z.string().min(3).max(320),
});

router.post("/forgot-password", authLimiter, ah(async (req, res) => {
  const body = forgotPasswordSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Enter your registered email or phone number");
  }
  const ip = clientIp(req);

  const user = await repo.findUserByIdentifier(body.data.identifier.trim());
  if (!user) {
    // Uniform response — never reveal whether an account exists.
    res.json({ submitted: true, requiresOtp: false, environment: environment() });
    return;
  }

  const { channel, recipient } = resolveChannel(user.email && !body.data.identifier.includes("@") ? user.phone ?? "" : user.email);
  if (!recipient) {
    res.json({ submitted: true, requiresOtp: false, environment: environment() });
    return;
  }

  const perAccount = rateLimitByKey(`pwd:${user.id}`, 5, 15 * 60 * 1000);
  if (!perAccount.allowed) {
    throw new HttpError(429, `Too many requests. Try again in ${perAccount.retryAfterSec}s.`);
  }

  const txn = await issueOtpTransaction({ userId: user.id, identifier: recipient, channel, ip });
  await repo.recordAudit({ actorId: user.id, actor: user.name, action: "PASSWORD_RESET_REQUESTED", resource: "auth", ip: ipOrUndefined(ip), severity: "WARNING", status: "SUCCESS" });

  res.json({
    submitted: true,
    requiresOtp: true,
    ...otpResponse(txn, recipient, channel),
  });
}));

const resetPasswordSchema = z.object({
  transactionId: z.string().uuid(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  newPassword: z.string().min(8).max(128),
});

router.post("/reset-password", authLimiter, ah(async (req, res) => {
  const body = resetPasswordSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Enter a valid code and a new password of at least 8 characters");
  }
  const ip = clientIp(req);

  const txn = await repo.getOtpById(body.data.transactionId);
  if (!txn || txn.consumedAt) {
    throw new HttpError(404, "Verification session not found. Please try again.");
  }
  if (txn.expiresAt <= new Date().toISOString()) {
    throw new HttpError(410, "This code has expired. Please request a new one.");
  }
  if (txn.locked) {
    throw new HttpError(429, "Too many failed attempts. Request a new code.");
  }
  if (!verifyOtpHash(body.data.otp, txn.otpHash)) {
    await repo.recordOtpAttempt(txn.id);
    throw new HttpError(401, "Incorrect code. Please try again.");
  }

  await repo.consumeOtp(txn.id);
  await repo.consumeOtpsForUser(txn.userId);

  const passwordHash = await bcrypt.hash(body.data.newPassword, 10);
  await repo.updatePassword(txn.userId, passwordHash);

  // Invalidate every active session and refresh token for this account so a
  // compromised session cannot outlive the password change.
  await repo.revokeUserRefreshTokens(txn.userId);
  await repo.revokeAuthSessionsForUser(txn.userId);

  const user = await repo.getUserById(txn.userId);
  if (user) {
    await repo.recordAudit({ actorId: user.id, actor: user.name, action: "PASSWORD_RESET", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });
  }

  res.json({ success: true, message: "Password updated. Please sign in with your new password." });
}));

const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});

router.post("/refresh", ah(async (req, res) => {
  const body = refreshSchema.safeParse(req.body);
  if (!body.success) throw new HttpError(400, "Invalid token payload");
  const ip = clientIp(req);

  let payload;
  try {
    payload = verifyRefreshToken(body.data.refreshToken);
  } catch {
    throw new HttpError(401, "Invalid or expired refresh token");
  }

  const stored = await repo.findRefreshTokenByHash(hashToken(body.data.refreshToken));
  if (!stored || stored.revokedAt) {
    throw new HttpError(401, "Invalid or expired refresh token");
  }
  if (stored.userId !== payload.sub) {
    throw new HttpError(401, "Invalid or expired refresh token");
  }
  if (stored.expiresAt <= new Date().toISOString()) {
    throw new HttpError(401, "Refresh token expired. Please log in again.");
  }

  // Validate the owning session is still alive so a logged-out/revoked
  // session can never mint fresh tokens.
  if (stored.sessionId) {
    const sessions = await repo.listAuthSessionsForUser(stored.userId);
    const session = sessions.find((s) => s.id === stored.sessionId);
    if (!session || session.revokedAt || session.expiresAt <= new Date().toISOString()) {
      throw new HttpError(401, "Session has been revoked. Please log in again.");
    }
  }

  const user = await repo.getUserById(stored.userId);
  if (!user) throw new HttpError(401, "User no longer exists");
  if (user.status !== "ACTIVE") throw new HttpError(403, "Account suspended. Contact the administrator.");

  await repo.revokeRefreshToken(stored.id);

  const token = signToken({ sub: user.id, role: user.role, name: user.name, sid: stored.sessionId ?? undefined });
  const refreshRaw = signRefreshToken({ sub: user.id, role: user.role, name: user.name, sid: stored.sessionId ?? undefined });
  await repo.createRefreshToken({
    id: crypto.randomUUID(),
    tokenHash: hashToken(refreshRaw),
    userId: user.id,
    sessionId: stored.sessionId,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  await repo.recordAudit({ actorId: user.id, actor: user.name, action: "TOKEN_REFRESH", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });

  res.json({ token, refreshToken: refreshRaw, user: publicUser(user) });
}));

const logoutSchema = z.object({
  refreshToken: z.string().min(20).optional(),
});

router.post("/logout", ah(async (req, res) => {
  const body = logoutSchema.safeParse(req.body);
  const ip = clientIp(req);
  if (body.success && body.data.refreshToken) {
    const stored = await repo.findRefreshTokenByHash(hashToken(body.data.refreshToken));
    if (stored) {
      await repo.revokeRefreshToken(stored.id);
      const user = await repo.getUserById(stored.userId);
      if (user) {
        await repo.recordAudit({ actorId: user.id, actor: user.name, action: "LOGOUT", resource: "auth", ip: ipOrUndefined(ip), severity: "INFO", status: "SUCCESS" });
      }
    }
  }
  res.json({ success: true });
}));

router.post("/logout-all", requireAuth, ah(async (req, res) => {
  const ip = clientIp(req);
  await repo.revokeAuthSessionsForUser(req.user!.sub);
  await repo.revokeUserRefreshTokens(req.user!.sub);
  const user = await repo.getUserById(req.user!.sub);
  if (user) {
    await repo.recordAudit({ actorId: user.id, actor: user.name, action: "LOGOUT_ALL", resource: "auth", ip: ipOrUndefined(ip), severity: "WARNING", status: "SUCCESS" });
  }
  res.json({ success: true, message: "All sessions have been signed out." });
}));

router.get("/me", requireAuth, ah(async (req, res) => {
  const user = await repo.getUserById(req.user!.sub);
  if (!user) throw new HttpError(401, "User no longer exists");
  res.json(publicUser(user));
}));

router.get("/sessions", requireAuth, ah(async (req, res) => {
  const sessions = await repo.listAuthSessionsForUser(req.user!.sub);
  res.json(
    sessions.map((s) => ({
      id: s.id,
      ip: s.ip,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      revokedAt: s.revokedAt,
      current: false,
    })),
  );
}));

router.post("/sessions/:id/revoke", requireAuth, ah(async (req, res) => {
  const { id } = req.params as { id: string };
  const sessions = await repo.listAuthSessionsForUser(req.user!.sub);
  const target = sessions.find((s) => s.id === id);
  if (!target) throw new HttpError(404, "Session not found");
  await repo.revokeAuthSession(id);
  await repo.revokeRefreshTokensForSession(id);
  const user = await repo.getUserById(req.user!.sub);
  if (user) {
    await repo.recordAudit({ actorId: user.id, actor: user.name, action: "SESSION_REVOKED", resource: "auth/session", ip: ipOrUndefined(clientIp(req)), severity: "WARNING", status: "SUCCESS" });
  }
  res.json({ success: true });
}));

function publicUser(u: SeedUser) {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}

export default router;
