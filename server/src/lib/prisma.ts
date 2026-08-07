import { PrismaClient } from "@prisma/client";
import { config } from "../config.js";

let client: PrismaClient | null = null;
let lastProbe = 0;
let lastProbeOk = false;
const PROBE_TTL_MS = 60_000;

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Lazy PrismaClient singleton. Returns null when the server runs in mock
 * mode or the client could not be initialised, so every call site can fall
 * back to the deterministic mock runtime without crashing.
 */
export function getPrisma(): PrismaClient | null {
  if (config.useMock) return null;
  if (client) return client;
  try {
    client = new PrismaClient({
      log: config.env === "development" ? ["warn", "error"] : ["error"],
    });
    return client;
  } catch (err) {
    console.warn("[nyayaflow] Prisma client could not be initialised — mock fallback:", message(err));
    client = null;
    return null;
  }
}

/**
 * Cheap connectivity probe, cached for 60s so a down database is not hit on
 * every request. Returns true only when Prisma is configured AND reachable.
 */
export async function isDbReady(): Promise<boolean> {
  const db = getPrisma();
  if (!db) return false;
  const now = Date.now();
  if (now - lastProbe < PROBE_TTL_MS) return lastProbeOk;
  try {
    await db.$queryRaw`SELECT 1`;
    lastProbe = now;
    lastProbeOk = true;
    return true;
  } catch (err) {
    console.warn("[nyayaflow] Database unreachable — mock fallback:", message(err));
    lastProbe = now;
    lastProbeOk = false;
    client = null;
    return false;
  }
}

export async function disconnectDb(): Promise<void> {
  if (client) {
    await client.$disconnect().catch(() => undefined);
    client = null;
  }
}
