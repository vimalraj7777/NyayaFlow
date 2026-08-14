import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { getDevOtp, clearDevOtps, maskEmail } from "../src/lib/otp.js";
import { clearRateLimitBuckets } from "../src/lib/rateLimit.js";

const PASSWORD = "nyayaflow123";
const NEW_PASSWORD = "fresh-password-1";

let app: Express;

beforeAll(() => {
  app = createApp();
});

beforeEach(() => {
  clearDevOtps();
  clearRateLimitBuckets();
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function login(identifier: string, password = PASSWORD) {
  return request(app).post("/api/auth/login").send({ identifier, password });
}

// Signs in regardless of whether the account needs 2FA.
async function signIn(identifier: string, password = PASSWORD) {
  const res = await login(identifier, password);
  expect(res.status).toBe(200);
  if (res.body.requiresOtp) {
    const transactionId = res.body.transactionId as string;
    const otp = getDevOtp(transactionId);
    expect(otp).toBeTruthy();
    const verify = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    expect(verify.status).toBe(200);
    return verify.body;
  }
  return res.body;
}

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

async function adminSession() {
  // Seed SUPER_ADMIN, no 2FA, ACTIVE.
  return signIn("aisha@nyayaflow.nic.in");
}

let createdCount = 0;
async function adminCreateUser(role: "STAFF" | "LAWYER" | "JUDGE" = "STAFF") {
  const admin = await adminSession();
  const email = `provisioned-${Date.now()}-${createdCount++}@nyayaflow.in`;
  const res = await request(app)
    .post("/api/admin/users")
    .set(auth(admin.token))
    .send({ name: "Provisioned User", email, role, title: "Test Account" });
  expect(res.status).toBe(201);
  return { admin, email, temporaryPassword: res.body.temporaryPassword as string, id: res.body.id as string };
}

// ---------------------------------------------------------------------------
// Forgot / reset password
// ---------------------------------------------------------------------------

describe("POST /api/auth/forgot-password", () => {
  it("returns a uniform response for an unknown identifier (no account enumeration)", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ identifier: "nobody@nowhere.in" });
    expect(res.status).toBe(200);
    expect(res.body.submitted).toBe(true);
    expect(res.body.requiresOtp).toBe(false);
    expect(res.body.transactionId).toBeUndefined();
  });

  it("issues an OTP challenge to the registered contact and never leaks the code", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ identifier: "meena.kumari@gmail.com" });
    expect(res.status).toBe(200);
    expect(res.body.submitted).toBe(true);
    expect(res.body.requiresOtp).toBe(true);
    expect(res.body.transactionId).toBeTruthy();
    expect(res.body.maskedRecipient).toBe(maskEmail("meena.kumari@gmail.com"));
    const otp = getDevOtp(res.body.transactionId);
    expect(otp).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain(otp);
  });

  it("rejects malformed payloads", async () => {
    const res = await request(app).post("/api/auth/forgot-password").send({ identifier: "" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("rejects malformed payloads", async () => {
    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ transactionId: "not-a-uuid", otp: "123", newPassword: "short" });
    expect(res.status).toBe(400);
  });

  it("rejects an incorrect code with 401", async () => {
    const forgot = await request(app).post("/api/auth/forgot-password").send({ identifier: "meena.kumari@gmail.com" });
    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ transactionId: forgot.body.transactionId, otp: "000000", newPassword: NEW_PASSWORD });
    expect(res.status).toBe(401);
  });

  it("resets the password, invalidates the old one and revokes pre-existing sessions", async () => {
    const created = await adminCreateUser();
    // Direct login works for newly created accounts (no 2FA).
    const before = await login(created.email, created.temporaryPassword);
    expect(before.status).toBe(200);
    const oldRefresh = before.body.refreshToken as string;

    const forgot = await request(app).post("/api/auth/forgot-password").send({ identifier: created.email });
    const otp = getDevOtp(forgot.body.transactionId)!;
    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ transactionId: forgot.body.transactionId, otp, newPassword: NEW_PASSWORD });
    expect(reset.status).toBe(200);
    expect(reset.body.success).toBe(true);

    const oldLogin = await login(created.email, created.temporaryPassword);
    expect(oldLogin.status).toBe(401);

    const newLogin = await login(created.email, NEW_PASSWORD);
    expect(newLogin.status).toBe(200);

    // The refresh token issued before the reset must be dead.
    const staleRefresh = await request(app).post("/api/auth/refresh").send({ refreshToken: oldRefresh });
    expect(staleRefresh.status).toBe(401);
  });

  it("consumes the OTP so the same code cannot be reused", async () => {
    const forgot = await request(app).post("/api/auth/forgot-password").send({ identifier: "meena.kumari@gmail.com" });
    const otp = getDevOtp(forgot.body.transactionId)!;
    const first = await request(app)
      .post("/api/auth/reset-password")
      .send({ transactionId: forgot.body.transactionId, otp, newPassword: NEW_PASSWORD });
    expect(first.status).toBe(200);

    const replay = await request(app)
      .post("/api/auth/reset-password")
      .send({ transactionId: forgot.body.transactionId, otp, newPassword: NEW_PASSWORD });
    expect(replay.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// Auth sessions
// ---------------------------------------------------------------------------

describe("auth sessions", () => {
  it("requires a bearer token to list sessions", async () => {
    const res = await request(app).get("/api/auth/sessions");
    expect(res.status).toBe(401);
  });

  it("lists the session created at login", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).get("/api/auth/sessions").set(auth(s.token));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].id).toBeTruthy();
    expect(res.body[0]).not.toHaveProperty("userId");
  });

  it("revoking one session does not kill the other", async () => {
    const s1 = await signIn("meena.kumari@gmail.com");
    const s2 = await signIn("meena.kumari@gmail.com");
    const sessions = (await request(app).get("/api/auth/sessions").set(auth(s1.token))).body as { id: string }[];

    // Sessions are listed newest-first, so the first belongs to s2.
    const second = sessions.find((s) => s.id !== sessions[0].id)?.id;
    expect(second).toBeTruthy();

    const revoke = await request(app).post(`/api/auth/sessions/${sessions[0].id}/revoke`).set(auth(s2.token));
    expect(revoke.status).toBe(200);

    // s2's refresh token is dead…
    const dead = await request(app).post("/api/auth/refresh").send({ refreshToken: s2.refreshToken });
    expect(dead.status).toBe(401);
    // …but s1's still works.
    const alive = await request(app).post("/api/auth/refresh").send({ refreshToken: s1.refreshToken });
    expect(alive.status).toBe(200);
  });

  it("returns 404 when revoking an unknown session", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app)
      .post("/api/auth/sessions/00000000-0000-4000-8000-000000000000/revoke")
      .set(auth(s.token));
    expect(res.status).toBe(404);
  });

  it("logout-all revokes every session and refresh token", async () => {
    const s1 = await signIn("meena.kumari@gmail.com");
    const s2 = await signIn("meena.kumari@gmail.com");
    const out = await request(app).post("/api/auth/logout-all").set(auth(s1.token));
    expect(out.status).toBe(200);

    const r1 = await request(app).post("/api/auth/refresh").send({ refreshToken: s1.refreshToken });
    const r2 = await request(app).post("/api/auth/refresh").send({ refreshToken: s2.refreshToken });
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);

    const me = await request(app).get("/api/auth/me").set(auth(s1.token));
    expect(me.status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// Admin RBAC
// ---------------------------------------------------------------------------

describe("admin RBAC", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });

  it("rejects non-admin roles with 403", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).get("/api/admin/users").set(auth(s.token));
    expect(res.status).toBe(403);
  });

  it("lists users without password hashes", async () => {
    const admin = await adminSession();
    const res = await request(app).get("/api/admin/users").set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    for (const u of res.body) {
      expect(u.passwordHash).toBeUndefined();
    }
  });

  it("creates a user with a random temporary password", async () => {
    const admin = await adminSession();
    const email = `provisioned-${Date.now()}-${createdCount++}@nyayaflow.in`;
    const res = await request(app)
      .post("/api/admin/users")
      .set(auth(admin.token))
      .send({ name: "New Staff", email, role: "STAFF" });
    expect(res.status).toBe(201);
    expect(res.body.temporaryPassword).toBeTruthy();
    expect(res.body.role).toBe("STAFF");

    const loginRes = await login(email, res.body.temporaryPassword);
    expect(loginRes.status).toBe(200);
  });

  it("rejects a duplicate email with 409", async () => {
    const admin = await adminSession();
    const res = await request(app)
      .post("/api/admin/users")
      .set(auth(admin.token))
      .send({ name: "Dup", email: "meena.kumari@gmail.com", role: "LITIGANT" });
    expect(res.status).toBe(409);
  });

  it("refuses to suspend your own account", async () => {
    const admin = await adminSession();
    const res = await request(app)
      .patch(`/api/admin/users/${admin.user.id}`)
      .set(auth(admin.token))
      .send({ status: "SUSPENDED" });
    expect(res.status).toBe(400);
  });

  it("suspending a user revokes their sessions immediately", async () => {
    const created = await adminCreateUser();
    const victim = await signIn(created.email, created.temporaryPassword);
    expect(victim.refreshToken).toBeTruthy();

    const suspend = await request(app)
      .patch(`/api/admin/users/${created.id}`)
      .set(auth(created.admin.token))
      .send({ status: "SUSPENDED" });
    expect(suspend.status).toBe(200);

    const me = await request(app).get("/api/auth/me").set(auth(victim.token));
    expect(me.status).toBe(403);

    const refresh = await request(app).post("/api/auth/refresh").send({ refreshToken: victim.refreshToken });
    expect(refresh.status).toBe(401);
  });

  it("lets an admin reset a user's password with a new temporary password", async () => {
    const created = await adminCreateUser();
    const reset = await request(app)
      .post(`/api/admin/users/${created.id}/reset-password`)
      .set(auth(created.admin.token));
    expect(reset.status).toBe(200);
    expect(reset.body.temporaryPassword).toBeTruthy();
    expect(reset.body.temporaryPassword).not.toBe(created.temporaryPassword);

    const oldLogin = await login(created.email, created.temporaryPassword);
    expect(oldLogin.status).toBe(401);
    const newLogin = await login(created.email, reset.body.temporaryPassword);
    expect(newLogin.status).toBe(200);
  });

  it("deletes a user and blocks their future access", async () => {
    const created = await adminCreateUser();
    const del = await request(app).delete(`/api/admin/users/${created.id}`).set(auth(created.admin.token));
    expect(del.status).toBe(200);

    const loginRes = await login(created.email, created.temporaryPassword);
    expect(loginRes.status).toBe(401);
  });

  it("refuses to delete your own account", async () => {
    const admin = await adminSession();
    const res = await request(app).delete(`/api/admin/users/${admin.user.id}`).set(auth(admin.token));
    expect(res.status).toBe(400);
  });

  it("exposes courts, courtrooms, judges, lawyers, audit and system health", async () => {
    const admin = await adminSession();
    const headers = auth(admin.token);
    const courts = await request(app).get("/api/admin/courts").set(headers);
    const courtrooms = await request(app).get("/api/admin/courtrooms").set(headers);
    const judges = await request(app).get("/api/admin/judges").set(headers);
    const lawyers = await request(app).get("/api/admin/lawyers").set(headers);
    const audit = await request(app).get("/api/admin/audit").set(headers);
    const health = await request(app).get("/api/admin/system-health").set(headers);
    expect(courts.status).toBe(200);
    expect(courtrooms.status).toBe(200);
    expect(judges.status).toBe(200);
    expect(lawyers.status).toBe(200);
    expect(audit.status).toBe(200);
    expect(health.status).toBe(200);
  });
});

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

describe("notifications", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/notifications");
    expect(res.status).toBe(401);
  });

  it("lists notifications without leaking internal fields", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).get("/api/notifications").set(auth(s.token));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].id).toBeTruthy();
    expect(res.body[0]).not.toHaveProperty("userId");
  });

  it("creates a notification visible to the creator", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const create = await request(app)
      .post("/api/notifications")
      .set(auth(s.token))
      .send({ type: "SYSTEM", title: "Test notification", description: "Created by an API test" });
    expect(create.status).toBe(201);
    expect(create.body.id).toBeTruthy();
    expect(create.body.title).toBe("Test notification");

    const list = await request(app).get("/api/notifications").set(auth(s.token));
    expect(list.body.some((n: { id: string }) => n.id === create.body.id)).toBe(true);
  });

  it("rejects an invalid notification payload", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).post("/api/notifications").set(auth(s.token)).send({ type: "NOPE", title: "" });
    expect(res.status).toBe(400);
  });

  it("marks a notification as read and returns 404 for unknown ids", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const create = await request(app)
      .post("/api/notifications")
      .set(auth(s.token))
      .send({ type: "REMINDER", title: "Mark me", description: "Read test" });
    const read = await request(app).post(`/api/notifications/${create.body.id}/read`).set(auth(s.token)).send({});
    expect(read.status).toBe(200);
    expect(read.body.ok).toBe(true);

    const missing = await request(app)
      .post("/api/notifications/00000000-0000-4000-8000-000000000000/read")
      .set(auth(s.token))
      .send({});
    expect(missing.status).toBe(404);
  });

  it("marks all notifications as read", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).post("/api/notifications/read-all").set(auth(s.token));
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Scheduling conflicts
// ---------------------------------------------------------------------------

describe("conflicts", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/conflicts");
    expect(res.status).toBe(401);
  });

  it("returns the scheduling conflicts list", async () => {
    const s = await signIn("meena.kumari@gmail.com");
    const res = await request(app).get("/api/conflicts").set(auth(s.token));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      expect(res.body[0].id).toBeTruthy();
    }
  });
});
