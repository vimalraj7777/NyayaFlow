import type { Request, Response, NextFunction } from "express";
import { verifyToken, type TokenPayload } from "../lib/jwt.js";
import { repo } from "../data/repo.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
      sessionId?: string;
    }
  }
}

/**
 * Verifies the bearer token AND confirms the account still exists and is
 * ACTIVE on every request, so suspended/deleted users lose access
 * immediately rather than at token expiry. The account lookup is served by
 * the repository layer (mock or database) and is cheap in both runtimes.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing bearer token" });
    return;
  }

  let payload: TokenPayload;
  try {
    payload = verifyToken(header.slice("Bearer ".length));
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  repo
    .getUserById(payload.sub)
    .then(async (user) => {
      if (!user) {
        res.status(401).json({ error: "Invalid or expired token" });
        return;
      }
      if (user.status !== "ACTIVE") {
        res.status(403).json({ error: "Account suspended. Contact the administrator." });
        return;
      }
      // Tokens always carry the session id (sid) they were issued against.
      // If that session was revoked (logout-all, per-session revoke, password
      // reset) the access token is dead immediately, not at JWT expiry.
      if (!payload.sid || !(await repo.isAuthSessionActive(payload.sid, payload.sub))) {
        res.status(401).json({ error: "Session has been revoked. Please sign in again." });
        return;
      }
      req.user = payload;
      req.sessionId = payload.sid;
      next();
    })
    .catch(next);
}

export function requireRoles(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: "Unauthenticated" });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: "Insufficient privileges" });
      return;
    }
    next();
  };
}

export function clientIp(req: Request): string | null {
  return req.ip ?? req.socket.remoteAddress ?? null;
}

export function userAgent(req: Request): string | null {
  return req.headers["user-agent"] ?? null;
}
