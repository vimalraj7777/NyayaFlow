import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config.js";

export interface TokenPayload {
  sub: string;
  role: string;
  name: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    issuer: "nyayaflow",
    audience: "nyayaflow-web",
  } as SignOptions);
}

export function verifyToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret, {
    issuer: "nyayaflow",
    audience: "nyayaflow-web",
  });
  if (typeof decoded === "string") throw new Error("Malformed token payload");
  return decoded as unknown as TokenPayload;
}
