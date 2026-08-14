import crypto from "node:crypto";
import { config } from "../config.js";

/** Cryptographically random 6-digit OTP. */
export function generateOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/**
 * The OTP is stored ONLY as an HMAC-SHA256 digest keyed with the JWT secret.
 * The plaintext code is never persisted and never returned to the browser.
 */
export function hashOtp(otp: string): string {
  return crypto.createHmac("sha256", config.jwtSecret).update(`nyayaflow-otp:${otp}`).digest("hex");
}

/** Constant-time comparison of a candidate OTP against a stored digest. */
export function verifyOtpHash(otp: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashOtp(otp), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/** Generic token hash (used for refresh tokens). */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(`nyayaflow-token:${token}`).digest("hex");
}

export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at <= 0) return email;
  const local = email.slice(0, at);
  const domain = email.slice(at);
  const visible = local.slice(0, Math.min(2, local.length));
  const masked = `${visible}${"*".repeat(Math.max(3, local.length - visible.length))}`;
  return `${masked}${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return phone;
  const cc = digits.slice(0, digits.length - 10) || "91";
  const local = digits.slice(-10);
  const first4 = local.slice(0, 4);
  const last3 = local.slice(-3);
  return `+${cc} ${first4}•••••${last3}`;
}

// ---------------------------------------------------------------------------
// Development-only OTP mailbox.
//
// In development, when no real email/SMS provider is configured, the OTP is
// written to the server console AND kept in this in-memory mailbox so local
// developers and automated tests can read it. It is NEVER exposed over HTTP.
// It is completely inert in production (config.isDevelopment === false).
// ---------------------------------------------------------------------------
const devOtps = new Map<string, string>();

export function stashDevOtp(referenceId: string, otp: string): void {
  if (!config.isDevelopment) return;
  devOtps.set(referenceId, otp);
  console.log(`[nyayaflow][DEV ONLY] OTP for verification ${referenceId}: ${otp} (valid ${config.otpExpirySec}s, never exposed to the browser)`);
}

export function getDevOtp(referenceId: string): string | null {
  if (!config.isDevelopment) return null;
  return devOtps.get(referenceId) ?? null;
}

export function clearDevOtps(): void {
  devOtps.clear();
}
