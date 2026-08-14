import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import request from "supertest";
import type { Express } from "express";
import { createApp } from "../src/app.js";
import { generateSeedData, type SeedUser } from "../src/data/seed.js";
import { getDevOtp, clearDevOtps, maskEmail, maskPhone } from "../src/lib/otp.js";
import { clearRateLimitBuckets } from "../src/lib/rateLimit.js";
import { repo } from "../src/data/repo.js";

const PASSWORD = "nyayaflow123";

let app: Express;
let twoFaUser: SeedUser;
let noTwoFaUser: SeedUser;

beforeAll(async () => {
  app = createApp();
  const users = generateSeedData().users;
  twoFaUser = users.find((u) => u.twoFactorEnabled)!;
  noTwoFaUser = users.find((u) => !u.twoFactorEnabled)!;
  expect(twoFaUser).toBeTruthy();
  expect(noTwoFaUser).toBeTruthy();
});

beforeEach(() => {
  clearDevOtps();
  clearRateLimitBuckets();
});

async function login(identifier: string, password = PASSWORD) {
  return request(app).post("/api/auth/login").send({ identifier, password });
}

async function startChallenge(identifier: string) {
  const res = await login(identifier);
  expect(res.status).toBe(200);
  const transactionId = res.body.transactionId as string;
  const otp = getDevOtp(transactionId);
  expect(otp).toBeTruthy();
  return { res, transactionId, otp: otp! };
}

describe("POST /api/auth/login", () => {
  it("issues a session directly when the account does not require 2FA", async () => {
    const res = await login(noTwoFaUser.email);
    expect(res.status).toBe(200);
    expect(res.body.requiresOtp).toBe(false);
    expect(typeof res.body.token).toBe("string");
    expect(typeof res.body.refreshToken).toBe("string");
    expect(res.body.user.email).toBe(noTwoFaUser.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("rejects a wrong password with 401", async () => {
    const res = await login(noTwoFaUser.email, "wrong-password-1");
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it("returns a uniform 401 for an unknown email (no account enumeration)", async () => {
    const res = await login("nobody@example.in", PASSWORD);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it("returns a uniform 401 for an unknown phone number (no account enumeration)", async () => {
    const res = await login("+91 99999 00000", PASSWORD);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it("accepts a phone number as the identifier", async () => {
    const res = await login(noTwoFaUser.phone!, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(noTwoFaUser.email);
  });

  it("issues an OTP challenge (and no token) for a 2FA account", async () => {
    const res = await login(twoFaUser.email);
    expect(res.status).toBe(200);
    expect(res.body.requiresOtp).toBe(true);
    expect(res.body.token).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();
    expect(res.body.transactionId).toBeTruthy();
    expect(res.body.channel).toBe("EMAIL");
    expect(res.body.delivery.delivered).toBe(false);
    expect(res.body.delivery.channel).toBe("CONSOLE");
    expect(res.body.environment).toBe("development");
    expect(res.body.expiresInSec).toBeGreaterThan(0);
    expect(res.body.resendCooldownSec).toBeGreaterThan(0);
    expect(res.body.user.email).toBe(twoFaUser.email);
  });

  it("delivers the challenge to the registered contact and never leaks the OTP", async () => {
    const { res, otp } = await startChallenge(twoFaUser.email);
    expect(res.body.maskedRecipient).toBe(maskEmail(twoFaUser.email));
    expect(JSON.stringify(res.body)).not.toContain(otp);
  });

  it("delivers via SMS when a phone number is used", async () => {
    const res = await login(twoFaUser.phone!, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.channel).toBe("SMS");
    expect(res.body.maskedRecipient).toBe(maskPhone(twoFaUser.phone!));
  });
});

describe("POST /api/auth/verify-otp", () => {
  it("accepts the correct code and returns tokens + the user", async () => {
    const { transactionId, otp } = await startChallenge(twoFaUser.email);
    const res = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe("string");
    expect(typeof res.body.refreshToken).toBe("string");
    expect(res.body.user.email).toBe(twoFaUser.email);
    expect(JSON.stringify(res.body)).not.toContain(otp);
  });

  it("validates the authenticated /api/auth/me with the issued token", async () => {
    const { transactionId, otp } = await startChallenge(twoFaUser.email);
    const verify = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${verify.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(twoFaUser.email);
  });

  it("rejects an incorrect code with 401 and counts the attempt", async () => {
    const { transactionId } = await startChallenge(twoFaUser.email);
    const res = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp: "000000" });
    expect(res.status).toBe(401);
    const rec = await repo.getOtpById(transactionId);
    expect(rec?.attempts).toBe(1);
  });

  it("locks the transaction after the maximum number of attempts", async () => {
    const { transactionId, otp } = await startChallenge(twoFaUser.email);
    for (let i = 1; i <= 4; i += 1) {
      const res = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp: "111111" });
      expect(res.status).toBe(401);
    }
    const locked = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp: "111111" });
    expect(locked.status).toBe(429);
    expect(locked.body.error).toMatch(/too many/i);
    const correct = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    expect(correct.status).toBe(429);
  });

  it("rejects an expired transaction with 410", async () => {
    const { transactionId, otp } = await startChallenge(twoFaUser.email);
    const rec = await repo.getOtpById(transactionId);
    rec!.expiresAt = new Date(Date.now() - 1000).toISOString();
    const res = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    expect(res.status).toBe(410);
    expect(res.body.error).toMatch(/expired/i);
  });

  it("rejects a consumed (already used) transaction", async () => {
    const { transactionId, otp } = await startChallenge(twoFaUser.email);
    const rec = await repo.getOtpById(transactionId);
    rec!.consumedAt = new Date().toISOString();
    const res = await request(app).post("/api/auth/verify-otp").send({ transactionId, otp });
    expect(res.status).toBe(404);
  });

  it("rejects malformed payloads", async () => {
    const res = await request(app).post("/api/auth/verify-otp").send({ transactionId: "not-a-uuid", otp: "12" });
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/resend-otp", () => {
  it("blocks resend within the cooldown window with 429", async () => {
    const { res } = await startChallenge(twoFaUser.email);
    const resend = await request(app).post("/api/auth/resend-otp").send({ transactionId: res.body.transactionId });
    expect(resend.status).toBe(429);
    expect(resend.body.error).toMatch(/wait/i);
  });

  it("issues a fresh transaction after the cooldown and invalidates the old code", async () => {
    const { res: first } = await startChallenge(twoFaUser.email);
    const oldTxn = first.body.transactionId as string;
    const rec = await repo.getOtpById(oldTxn);
    rec!.cooldownUntil = new Date(Date.now() - 1000).toISOString();

    const resend = await request(app).post("/api/auth/resend-otp").send({ transactionId: oldTxn });
    expect(resend.status).toBe(200);
    expect(resend.body.transactionId).not.toBe(oldTxn);
    expect(resend.body.maskedRecipient).toBe(maskEmail(twoFaUser.email));

    const oldOtp = getDevOtp(oldTxn)!;
    const reuse = await request(app).post("/api/auth/verify-otp").send({ transactionId: oldTxn, otp: oldOtp });
    expect(reuse.status).toBe(404);

    const freshOtp = getDevOtp(resend.body.transactionId)!;
    expect(freshOtp).toBeTruthy();
    expect(freshOtp).not.toBe(oldOtp);
    const verify = await request(app)
      .post("/api/auth/verify-otp")
      .send({ transactionId: resend.body.transactionId, otp: freshOtp });
    expect(verify.status).toBe(200);
    expect(verify.body.user.email).toBe(twoFaUser.email);
  });

  it("rejects resend for an unknown transaction", async () => {
    const res = await request(app)
      .post("/api/auth/resend-otp")
      .send({ transactionId: "00000000-0000-4000-8000-000000000000" });
    expect(res.status).toBe(404);
  });
});

describe("POST /api/auth/refresh", () => {
  it("rotates the refresh token and revokes the old one", async () => {
    const res = await login(noTwoFaUser.email);
    const rt1 = res.body.refreshToken as string;
    const refresh1 = await request(app).post("/api/auth/refresh").send({ refreshToken: rt1 });
    expect(refresh1.status).toBe(200);
    expect(typeof refresh1.body.token).toBe("string");
    const rt2 = refresh1.body.refreshToken as string;
    expect(rt2).not.toBe(rt1);

    const replay = await request(app).post("/api/auth/refresh").send({ refreshToken: rt1 });
    expect(replay.status).toBe(401);

    const refresh2 = await request(app).post("/api/auth/refresh").send({ refreshToken: rt2 });
    expect(refresh2.status).toBe(200);
  });

  it("rejects an unknown refresh token", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: "junk-token-that-is-definitely-not-valid" });
    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the refresh token server-side", async () => {
    const res = await login(noTwoFaUser.email);
    const rt = res.body.refreshToken as string;
    const logout = await request(app).post("/api/auth/logout").send({ refreshToken: rt });
    expect(logout.status).toBe(200);
    const refresh = await request(app).post("/api/auth/refresh").send({ refreshToken: rt });
    expect(refresh.status).toBe(401);
  });
});

describe("GET /api/auth/me", () => {
  it("requires a bearer token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});
