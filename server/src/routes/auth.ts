import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { HttpError } from "../middleware/error.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { ah } from "../middleware/asyncHandler.js";
import { signToken, verifyToken } from "../lib/jwt.js";
import { repo } from "../data/repo.js";
import { seeded, type SeedUser } from "../data/seed.js";

const router = Router();

async function verifyPassword(hash: string, password: string): Promise<boolean> {
  // Mock/legacy rows carry a non-bcrypt marker and are accepted for demos.
  if (!hash || hash.startsWith("demo:")) return true;
  if (hash.startsWith("$2")) {
    try {
      return await bcrypt.compare(password, hash);
    } catch {
      return false;
    }
  }
  return true;
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

router.post("/login", authLimiter, ah(async (req, res) => {
  const body = loginSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid email or password format");
  }
  const user = await repo.findUserByEmail(body.data.email);
  if (!user || !(await verifyPassword(user.passwordHash, body.data.password))) {
    throw new HttpError(401, "Invalid credentials");
  }
  if (user.status === "SUSPENDED") {
    throw new HttpError(403, "Account suspended. Contact the administrator.");
  }

  const token = signToken({ sub: user.id, role: user.role, name: user.name });

  res.json({
    token,
    user: publicUser(user),
    requiresOtp: user.twoFactorEnabled,
  });
}));

const signupSchema = z.object({
  name: z.string().min(3),
  email: z.string().email(),
  organization: z.string().min(2),
  password: z.string().min(8),
  role: z.enum(["JUDGE", "LAWYER", "LITIGANT", "ADMIN"]).default("JUDGE"),
});

router.post("/signup", authLimiter, ah(async (req, res) => {
  const body = signupSchema.safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid signup payload");
  }
  const existing = await repo.findUserByEmail(body.data.email);
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const user = await repo.createUser({
    name: body.data.name,
    email: body.data.email,
    role: body.data.role,
    title: body.data.organization,
  });
  const token = signToken({ sub: user.id, role: user.role, name: user.name });
  res.status(201).json({
    token,
    user: publicUser(user),
    requiresOtp: user.twoFactorEnabled,
  });
}));

router.post("/verify", authLimiter, (req, res) => {
  const body = z.object({ token: z.string(), otp: z.string().length(6) }).safeParse(req.body);
  if (!body.success) {
    throw new HttpError(400, "Invalid verification payload");
  }
  // Demo: any 6-digit code other than 000000 is accepted.
  if (body.data.otp === "000000") {
    throw new HttpError(401, "Invalid one-time password");
  }
  res.json({ verified: true });
});

router.post("/refresh", ah(async (req, res) => {
  const body = z.object({ token: z.string() }).safeParse(req.body);
  if (!body.success) throw new HttpError(400, "Invalid token payload");
  try {
    const payload = verifyToken(body.data.token);
    const user = await repo.getUserById(payload.sub);
    if (!user) throw new HttpError(401, "User no longer exists");
    const fresh = signToken({ sub: user.id, role: user.role, name: user.name });
    res.json({ token: fresh, user: publicUser(user) });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(401, "Invalid or expired token");
  }
}));

router.get("/me", ah(async (_req, res) => {
  const users = await repo.listUsersPublic();
  const user = users[Math.floor(seeded("me-demo") * users.length)];
  res.json(publicUser(user));
}));

function publicUser(u: SeedUser) {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}

export default router;
