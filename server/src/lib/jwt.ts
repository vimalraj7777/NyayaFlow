import jwt, { type SignOptions } from "jsonwebtoken";
import crypto from "node:crypto";
import { config } from "../config.js";

export interface TokenPayload {
  sub: string;
  role: string;
  name: string;
  jti?: string;
  sid?: string;
}

const ACCESS_BASE = { issuer: "nyayaflow", audience: "nyayaflow-web" } as const;
const REFRESH_BASE = { issuer: "nyayaflow", audience: "nyayaflow-refresh" } as const;

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    ...ACCESS_BASE,
    expiresIn: config.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret, ACCESS_BASE);
  if (typeof decoded === "string") throw new Error("Malformed token payload");
  return decoded as unknown as TokenPayload;
}

export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, config.jwtRefreshSecret, {
    ...REFRESH_BASE,
    expiresIn: config.jwtRefreshExpiresIn as SignOptions["expiresIn"],
  });
}

export function verifyRefreshToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, config.jwtRefreshSecret, REFRESH_BASE);
  if (typeof decoded === "string") throw new Error("Malformed token payload");
  return decoded as unknown as TokenPayload;
}
