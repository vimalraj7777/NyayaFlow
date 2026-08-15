import type { PrismaClient, AuditLog as DbAuditLog, AuthSession as DbAuthSession, Case as DbCase, Hearing as DbHearing, Notification as DbNotification, Order as DbOrder, OTPVerification as DbOtpVerification, RefreshToken as DbRefreshToken, User as DbUser } from "@prisma/client";
import { getPrisma, isDbReady } from "../lib/prisma.js";
import { detectConflicts, findAlternative } from "../lib/scheduler.js";
import { llmConfigured, activeProvider } from "../lib/llm.js";
import { config } from "../config.js";
import {
  COURTROOMS,
  JUDGES,
  LAWYERS,
  daysFromNow,
  generateSeedData,
  seeded,
  todayISO,
  type SeedAuditEntry,
  type SeedCase,
  type SeedConflict,
  type SeedHearing,
  type SeedNotification,
  type SeedOrder,
  type SeedTranslation,
  type SeedUser,
} from "./seed.js";

export interface ApiCase extends SeedCase {
  predictedDurationMins?: number;
  stages: { label: string; status: "COMPLETE" | "ACTIVE" | "PENDING"; date?: string }[];
  tags: string[];
}

/** In-memory store of users created at runtime when running on the mock runtime. */
const mockUsers = new Map<string, SeedUser>();

// ---------------------------------------------------------------------------
// In-memory auth stores (used when the database is not available).
// ---------------------------------------------------------------------------

export interface OtpRecord {
  id: string;
  userId: string;
  identifier: string;
  channel: "EMAIL" | "SMS";
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: string;
  cooldownUntil: string | null;
  consumedAt: string | null;
  locked: boolean;
  ip: string | null;
  createdAt: string;
}

export interface AuthSessionRecord {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface RefreshTokenRecord {
  id: string;
  tokenHash: string;
  userId: string;
  sessionId: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface LoginAttemptRecord {
  id: string;
  identifier: string;
  userId: string | null;
  ip: string | null;
  status: "SUCCESS" | "FAILED";
  reason: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string | null;
  actor: string;
  action: string;
  resource: string | null;
  ip: string | null;
  severity: "INFO" | "WARNING" | "CRITICAL";
  status: "SUCCESS" | "FAILED";
  createdAt: string;
}

export interface SeedDocument {
  id: string;
  caseId: string;
  caseNumber: string;
  title: string;
  kind: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
  versions: { id: string; sizeBytes: number; uploadedAt: string }[];
  url: string;
}

export interface SeedAudioFile {
  id: string;
  orderId: string;
  caseNumber: string;
  languageCode: string;
  language: string;
  title: string;
  status: "QUEUED" | "PROCESSING" | "READY" | "FAILED";
  provider: string;
  durationSec: number;
  url: string;
  createdAt: string;
}

export interface SystemServiceStatus {
  status: "operational" | "degraded" | "unavailable";
  detail: string;
  checkedAt: string;
}

const otpStore = new Map<string, OtpRecord>();
const authSessionStore = new Map<string, AuthSessionRecord>();
const refreshTokenStore = new Map<string, RefreshTokenRecord>();
const loginAttemptStore: LoginAttemptRecord[] = [];
const auditLogStore: AuditLogRecord[] = [];
const documentStore = new Map<string, SeedDocument>();
const audioStore = new Map<string, SeedAudioFile>();
const notificationStore = new Map<string, SeedNotification>();

function normalizePhone(p: string): string {
  return p
    .replace(/[\s\-()]/g, "")
    .replace(/^\+?91/, "")
    .replace(/^0/, "");
}

function publicId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Repository layer. Every method first tries Prisma (when USE_MOCK=false and
 * the database is reachable) and transparently falls back to the deterministic
 * mock runtime. Callers never need to know which data source served the row.
 */
export const repo = {
  async listCases(): Promise<ApiCase[]> {
    return withDb(
      () => generateSeedData().cases.map(toApiCase),
      async (db) => {
        const names = await judgeNames(db);
        const rows = await db.case.findMany({ orderBy: { filedAt: "desc" } });
        return rows.map((r) => toApiCase(fromDbCase(r, names)));
      },
    );
  },

  async getCase(id: string): Promise<ApiCase | null> {
    return withDb(
      () => {
        const found = generateSeedData().cases.find((c) => c.id === id);
        return found ? toApiCase(found) : null;
      },
      async (db) => {
        const names = await judgeNames(db);
        const row = await db.case.findUnique({ where: { id } });
        return row ? toApiCase(fromDbCase(row, names)) : null;
      },
    );
  },

  async listHearings(date?: string): Promise<SeedHearing[]> {
    return withDb(
      () => {
        const { hearings } = generateSeedData();
        return date ? hearings.filter((h) => h.date === date) : hearings;
      },
      async (db) => {
        const rows = await db.hearing.findMany({
          include: { judge: { select: { name: true } } },
          orderBy: [{ date: "asc" }, { time: "asc" }],
        });
        const out = rows.map((r) => fromDbHearing(r));
        return date ? out.filter((h) => h.date === date) : out;
      },
    );
  },

  async listOrders(): Promise<SeedOrder[]> {
    return withDb(
      () => generateSeedData().orders,
      async (db) => {
        const rows = await db.order.findMany({ orderBy: { date: "desc" } });
        return rows.map(fromDbOrder);
      },
    );
  },

  async getOrder(id: string): Promise<SeedOrder | null> {
    return withDb(
      () => generateSeedData().orders.find((o) => o.id === id) ?? null,
      async (db) => {
        const row = await db.order.findUnique({ where: { id } });
        return row ? fromDbOrder(row) : null;
      },
    );
  },

  async createOrder(input: {
    caseId: string;
    caseNumber: string;
    summary: string;
    keyFindings: string[];
    directions: string[];
    confidence: number;
    provider: string;
  }): Promise<SeedOrder> {
    const cases = generateSeedData().cases;
    const caseRow = cases.find((c) => c.id === input.caseId) ?? cases[0];
    const judgeRow = generateSeedData().judges.find((j) => j.id === caseRow?.judgeId) ?? generateSeedData().judges[0];
    const record: SeedOrder = {
      id: publicId("ord_"),
      caseId: caseRow.id,
      caseNumber: caseRow.caseNumber,
      caseTitle: caseRow.title,
      judgeId: judgeRow.id,
      judgeName: `${judgeRow.honorific} ${judgeRow.name}`,
      date: todayISO(),
      type: "INTERIM",
      originalText: "",
      aiSummary: input.summary,
      keyFindings: input.keyFindings,
      directions: input.directions,
      deadlines: [],
      risk: {
        level: input.confidence >= 80 ? "LOW" : input.confidence >= 50 ? "MEDIUM" : "HIGH",
        reason: `Generated with ${input.confidence}% confidence via ${input.provider}`,
      },
      status: "DRAFT",
    };
    return withDb(
      () => record,
      async (db) => {
        const row = await db.order.create({
          data: {
            id: record.id,
            caseId: record.caseId,
            caseNumber: record.caseNumber,
            caseTitle: record.caseTitle,
            judgeId: record.judgeId,
            judgeName: record.judgeName,
            date: new Date(record.date),
            type: "INTERIM" as const,
            originalText: "",
            aiSummary: record.aiSummary,
            keyFindings: record.keyFindings,
            directions: record.directions,
            riskLevel: record.risk.level,
            riskReason: record.risk.reason,
            status: "DRAFT" as const,
          },
        });
        return fromDbOrder(row);
      },
    );
  },

  async listTranslations(): Promise<SeedTranslation[]> {
    return withDb(
      () => generateSeedData().translations,
      async (db) => {
        const rows = await db.translation.findMany({ orderBy: { confidence: "desc" } });
        const byLanguage = new Map<string, SeedTranslation>();
        for (const r of rows) {
          if (byLanguage.has(r.languageCode)) continue;
          byLanguage.set(r.languageCode, {
            language: r.language,
            languageCode: r.languageCode,
            title: r.title,
            body: r.body,
            status: r.status as SeedTranslation["status"],
            confidence: r.confidence,
          });
        }
        return [...byLanguage.values()];
      },
    );
  },

  async listTranslationsByOrder(orderId: string): Promise<SeedTranslation[]> {
    return withDb(
      () => generateSeedData().translations.map((t, i) => (i === 0 ? { ...t, orderId } : { ...t, orderId })),
      async (db) => {
        const rows = await db.translation.findMany({ where: { orderId }, orderBy: { confidence: "desc" } });
        return rows.map((r) => ({
          language: r.language,
          languageCode: r.languageCode,
          title: r.title,
          body: r.body,
          status: r.status as SeedTranslation["status"],
          confidence: r.confidence,
        }));
      },
    );
  },

  async upsertTranslation(input: {
    orderId: string;
    language: string;
    languageCode: string;
    title: string;
    body: string;
    confidence: number;
    status?: "COMPLETE" | "PROCESSING";
  }): Promise<void> {
    const status = input.status ?? "COMPLETE";
    return withDb(
      () => undefined,
      async (db) => {
        await db.translation.upsert({
          where: { id: `${input.orderId}-${input.languageCode}` },
          update: { title: input.title, body: input.body, confidence: input.confidence, status },
          create: {
            id: `${input.orderId}-${input.languageCode}`,
            orderId: input.orderId,
            language: input.language,
            languageCode: input.languageCode,
            title: input.title,
            body: input.body,
            confidence: input.confidence,
            status,
          },
        });
      },
    );
  },

  async search(query: string, limit = 12): Promise<SearchResult[]> {
    const q = query.trim();
    if (!q) return [];
    const [cases, orders, hearings] = await Promise.all([this.listCases(), this.listOrders(), this.listHearings()]);

    const results: SearchResult[] = [];

    for (const c of cases) {
      const doc = [c.caseNumber, c.title, c.parties.petitioner, c.parties.respondent, c.type, c.judgeName, c.status, c.summary ?? ""].join(" ");
      const score = textScore(doc, q);
      if (score >= 12) {
        results.push({
          id: c.id,
          type: "CASE",
          title: c.caseNumber,
          subtitle: `${c.title} — ${c.parties.petitioner} vs ${c.parties.respondent}`,
          date: c.nextHearing ?? c.filedAt,
          score: recencyAdjusted(score, c.filedAt),
          href: "/litigant",
        });
      }
    }

    for (const o of orders) {
      const doc = [o.caseNumber, o.caseTitle, o.type, o.aiSummary, o.keyFindings.join(" "), o.directions.join(" "), o.originalText].join(" ");
      const score = textScore(doc, q);
      if (score >= 12) {
        results.push({
          id: o.id,
          type: "ORDER",
          title: o.caseNumber,
          subtitle: o.aiSummary,
          date: o.date,
          score: recencyAdjusted(score, o.date),
          href: `/orders/${o.id}`,
        });
      }
    }

    for (const h of hearings) {
      const doc = [h.caseNumber, h.title, h.courtroom, h.judgeName, h.type, h.status].join(" ");
      const score = textScore(doc, q);
      if (score >= 12) {
        results.push({
          id: h.id,
          type: "HEARING",
          title: `${h.caseNumber} · next hearing`,
          subtitle: `Listed at ${h.time} in ${h.courtroom} before ${h.judgeName}`,
          date: h.date,
          score: recencyAdjusted(score, h.date),
          href: "/cause-list",
        });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, limit);
  },

  /**
   * Conflicts are computed by the real constraint engine (lib/scheduler.ts)
   * from the current hearing set — never from hardcoded rows.
   */
  async listConflicts(): Promise<SeedConflict[]> {
    const hearings = await this.listHearings();
    const courtrooms = [...new Set(hearings.map((h) => h.courtroom))];
    const conflicted = detectConflicts({ hearings, courtrooms });
    if (conflicted.length === 0) return [];

    return conflicted.map((h) => {
      const overlapping = conflicted.filter((o) => o.id !== h.id);
      const sameJudge = overlapping.filter((o) => o.judgeId === h.judgeId).length;
      const sameRoom = overlapping.filter((o) => o.courtroom === h.courtroom).length;
      const sameParty = overlapping.filter((o) =>
        o.involvedParties?.some((p) => h.involvedParties?.includes(p)),
      ).length;

      const type: SeedConflict["type"] =
        sameJudge > 0 ? "JUDGE_OVERLAP" : sameRoom > 0 ? "COURTROOM_OVERLAP" : "LAWYER_OVERLAP";
      const severity = sameJudge + sameRoom + sameParty > 2 ? "CRITICAL" : sameJudge + sameRoom + sameParty > 1 ? "HIGH" : "MEDIUM";

      const alt = findAlternative(h, { hearings, courtrooms });
      const suggestion = alt
        ? `Move ${h.caseNumber} to the ${alt.time} slot in ${alt.courtroom} — verified conflict-free.`
        : `Adjourn ${h.caseNumber} or assign a different bench for this sitting.`;

      return {
        id: `cf-${h.id}`,
        type,
        severity,
        description: `${h.title} (${h.caseNumber}) overlaps with ${overlapping.length} other matter${overlapping.length === 1 ? "" : "s"} at ${h.time}${sameJudge ? " before the same judge" : ""}${sameRoom ? ` in ${h.courtroom}` : ""}.`,
        entities: [
          { id: h.judgeId, name: h.judgeName, type: "JUDGE" as const },
          ...(sameRoom > 0 ? [{ id: h.courtroom, name: h.courtroom, type: "COURTROOM" as const }] : []),
        ],
        suggestion,
        date: h.date,
      };
    });
  },

  async listNotifications(): Promise<SeedNotification[]> {
    return withDb(
      () => {
        // Start from the seeded notifications, then overlay anything the
        // runtime has created or mutated (created/read state) so those
        // records are visible and never lost.
        const byId = new Map<string, SeedNotification>(
          generateSeedData().notifications.map((n) => [n.id, { ...n, time: timeAgo(new Date(n.time)) }]),
        );
        for (const rec of notificationStore.values()) {
          byId.set(rec.id, { ...rec, time: timeAgo(new Date(rec.time)) });
        }
        return [...byId.values()];
      },
      async (db) => {
        const rows = await db.notification.findMany({ orderBy: { createdAt: "desc" } });
        return rows.map(fromDbNotification);
      },
    );
  },

  async listUsersPublic(): Promise<SeedUser[]> {
    return withDb(
      () => generateSeedData().users,
      async (db) => {
        const rows = await db.user.findMany({ orderBy: { createdAt: "desc" } });
        return rows.map(fromDbUser);
      },
    );
  },

  async findUserByEmail(email: string): Promise<SeedUser | null> {
    const needle = email.toLowerCase();
    return withDb(
      () => mockUsers.get(needle) ?? generateSeedData().users.find((u) => u.email.toLowerCase() === needle) ?? null,
      async (db) => {
        const row = await db.user.findUnique({ where: { email: needle } });
        return row ? fromDbUser(row) : null;
      },
    );
  },

  async getUserById(id: string): Promise<SeedUser | null> {
    return withDb(
      () => [...mockUsers.values()].find((u) => u.id === id) ?? generateSeedData().users.find((u) => u.id === id) ?? null,
      async (db) => {
        const row = await db.user.findUnique({ where: { id } });
        return row ? fromDbUser(row) : null;
      },
    );
  },

  /** Resolve an account by either a registered email address OR a registered
   *  phone number. Phone matching is normalised (strips spaces, dashes,
   *  parens, country prefix +91 and leading zero). */
  async findUserByIdentifier(identifier: string): Promise<SeedUser | null> {
    const needle = identifier.trim().toLowerCase();
    const phoneNeedle = normalizePhone(needle);
    return withDb(
      () => {
        const seededUsers = generateSeedData().users;
        const byEmail =
          [...mockUsers.values(), ...seededUsers].find((u) => u.email.toLowerCase() === needle) ?? null;
        if (byEmail) return byEmail;
        return (
          [...mockUsers.values(), ...seededUsers].find((u) => u.phone && normalizePhone(u.phone) === phoneNeedle) ?? null
        );
      },
      async (db) => {
        const byEmail = await db.user.findUnique({ where: { email: needle } });
        if (byEmail) return fromDbUser(byEmail);
        const byPhone = await db.user.findFirst({
          where: { phone: { not: null } },
        });
        const allWithPhone = byPhone ? await db.user.findMany({ where: { phone: { not: null } } }) : [];
        const match = allWithPhone.find((u) => u.phone && normalizePhone(u.phone) === phoneNeedle);
        return match ? fromDbUser(match) : null;
      },
    );
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: SeedUser["role"];
    title?: string;
    courtId?: string;
    phone?: string;
  }): Promise<SeedUser> {
    return withDb(
      () => {
        const row: SeedUser = {
          id: `u${Date.now()}`,
          name: input.name,
          email: input.email.toLowerCase(),
          passwordHash: input.passwordHash,
          role: input.role,
          title: input.title ?? "",
          courtId: input.courtId ?? "",
          phone: input.phone,
          twoFactorEnabled: false,
          status: "ACTIVE",
          lastActiveAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        mockUsers.set(row.email, row);
        return row;
      },
      async (db) => {
        const row = await db.user.create({
          data: {
            name: input.name,
            email: input.email.toLowerCase(),
            passwordHash: input.passwordHash,
            role: input.role,
            title: input.title,
            courtId: input.courtId,
            phone: input.phone,
            twoFactorEnabled: false,
            status: "ACTIVE",
          },
        });
        return fromDbUser(row);
      },
    );
  },

  async touchUserLastActive(userId: string): Promise<void> {
    return withDb(
      () => {
        const u = [...mockUsers.values()].find((x) => x.id === userId);
        if (u) u.lastActiveAt = new Date().toISOString();
      },
      async (db) => {
        await db.user.update({ where: { id: userId }, data: { lastActiveAt: new Date() } });
      },
    );
  },

  // --- OTP transactions -----------------------------------------------------

  async createOtp(input: {
    id: string;
    userId: string;
    identifier: string;
    channel: "EMAIL" | "SMS";
    otpHash: string;
    maxAttempts: number;
    expiresAt: string;
    cooldownUntil: string | null;
    ip: string | null;
  }): Promise<OtpRecord> {
    return withDb(
      () => {
        const record: OtpRecord = {
          id: input.id,
          userId: input.userId,
          identifier: input.identifier,
          channel: input.channel,
          otpHash: input.otpHash,
          attempts: 0,
          maxAttempts: input.maxAttempts,
          expiresAt: input.expiresAt,
          cooldownUntil: input.cooldownUntil,
          consumedAt: null,
          locked: false,
          ip: input.ip,
          createdAt: new Date().toISOString(),
        };
        otpStore.set(record.id, record);
        return record;
      },
      async (db) => {
        const row = await db.oTPVerification.create({
          data: {
            id: input.id,
            userId: input.userId,
            identifier: input.identifier,
            channel: input.channel,
            otpHash: input.otpHash,
            maxAttempts: input.maxAttempts,
            expiresAt: new Date(input.expiresAt),
            cooldownUntil: input.cooldownUntil ? new Date(input.cooldownUntil) : null,
            ip: input.ip,
          },
        });
        return fromDbOtp(row);
      },
    );
  },

  async getOtpById(id: string): Promise<OtpRecord | null> {
    return withDb(
      () => otpStore.get(id) ?? null,
      async (db) => {
        const row = await db.oTPVerification.findUnique({ where: { id } });
        return row ? fromDbOtp(row) : null;
      },
    );
  },

  /** Increment the failed-attempt counter. Returns true when the lock limit
   *  has been reached. */
  async recordOtpAttempt(id: string): Promise<{ locked: boolean; maxAttempts: number }> {
    return withDb(
      () => {
        const rec = otpStore.get(id);
        if (!rec) return { locked: false, maxAttempts: 0 };
        rec.attempts += 1;
        rec.locked = rec.attempts >= rec.maxAttempts;
        return { locked: rec.locked, maxAttempts: rec.maxAttempts };
      },
      async (db) => {
        const rec = await db.oTPVerification.findUnique({ where: { id } });
        if (!rec) return { locked: false, maxAttempts: 0 };
        const next = rec.attempts + 1;
        const locked = next >= rec.maxAttempts;
        await db.oTPVerification.update({ where: { id }, data: { attempts: next, locked } });
        return { locked, maxAttempts: rec.maxAttempts };
      },
    );
  },

  async consumeOtp(id: string): Promise<void> {
    return withDb(
      () => {
        const rec = otpStore.get(id);
        if (rec) rec.consumedAt = new Date().toISOString();
      },
      async (db) => {
        await db.oTPVerification.update({ where: { id }, data: { consumedAt: new Date() } });
      },
    );
  },

  /** Invalidate every outstanding OTP for a user (used after a successful
   *  verification so one user can never have two live codes). */
  async consumeOtpsForUser(userId: string): Promise<void> {
    return withDb(
      () => {
        for (const rec of otpStore.values()) {
          if (rec.userId === userId && !rec.consumedAt) rec.consumedAt = new Date().toISOString();
        }
      },
      async (db) => {
        await db.oTPVerification.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } });
      },
    );
  },

  // --- Auth sessions --------------------------------------------------------

  async createAuthSession(input: { id: string; userId: string; ip: string | null; userAgent?: string | null; expiresAt: string }): Promise<AuthSessionRecord> {
    return withDb(
      () => {
        const record: AuthSessionRecord = {
          id: input.id,
          userId: input.userId,
          ip: input.ip,
          userAgent: input.userAgent ?? null,
          expiresAt: input.expiresAt,
          revokedAt: null,
          createdAt: new Date().toISOString(),
        };
        authSessionStore.set(record.id, record);
        return record;
      },
      async (db) => {
        const row = await db.authSession.create({
          data: { id: input.id, userId: input.userId, ip: input.ip, userAgent: input.userAgent, expiresAt: new Date(input.expiresAt) },
        });
        return fromDbAuthSession(row);
      },
    );
  },

  async listAuthSessionsForUser(userId: string): Promise<AuthSessionRecord[]> {
    return withDb(
      () =>
        [...authSessionStore.values()]
          .filter((s) => s.userId === userId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      async (db) => {
        const rows = await db.authSession.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
        return rows.map(fromDbAuthSession);
      },
    );
  },

  async revokeAuthSessionsForUser(userId: string): Promise<void> {
    return withDb(
      () => {
        for (const rec of authSessionStore.values()) {
          if (rec.userId === userId && !rec.revokedAt) rec.revokedAt = new Date().toISOString();
        }
      },
      async (db) => {
        await db.authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
      },
    );
  },

  async revokeAuthSession(id: string): Promise<void> {
    return withDb(
      () => {
        const rec = authSessionStore.get(id);
        if (rec && !rec.revokedAt) rec.revokedAt = new Date().toISOString();
      },
      async (db) => {
        await db.authSession.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
      },
    );
  },

  async getAuthSession(id: string): Promise<AuthSessionRecord | null> {
    return withDb(
      () => authSessionStore.get(id) ?? null,
      async (db) => {
        const row = await db.authSession.findUnique({ where: { id } });
        return row ? fromDbAuthSession(row) : null;
      },
    );
  },

  // True when the session exists, belongs to the account, is not revoked and
  // has not expired. Used by requireAuth so a revoked session (e.g. after
  // logout-all or a password reset) invalidates its access token immediately.
  async isAuthSessionActive(id: string, userId: string): Promise<boolean> {
    const rec = await this.getAuthSession(id);
    return !!rec && rec.userId === userId && !rec.revokedAt && rec.expiresAt > new Date().toISOString();
  },

  // --- Refresh tokens -------------------------------------------------------

  async createRefreshToken(input: { id: string; tokenHash: string; userId: string; sessionId: string | null; expiresAt: string }): Promise<RefreshTokenRecord> {
    return withDb(
      () => {
        const record: RefreshTokenRecord = {
          id: input.id,
          tokenHash: input.tokenHash,
          userId: input.userId,
          sessionId: input.sessionId,
          expiresAt: input.expiresAt,
          revokedAt: null,
          createdAt: new Date().toISOString(),
        };
        refreshTokenStore.set(record.id, record);
        return record;
      },
      async (db) => {
        const row = await db.refreshToken.create({
          data: { id: input.id, tokenHash: input.tokenHash, userId: input.userId, sessionId: input.sessionId, expiresAt: new Date(input.expiresAt) },
        });
        return fromDbRefreshToken(row);
      },
    );
  },

  async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return withDb(
      () => [...refreshTokenStore.values()].find((r) => r.tokenHash === tokenHash) ?? null,
      async (db) => {
        const row = await db.refreshToken.findUnique({ where: { tokenHash } });
        return row ? fromDbRefreshToken(row) : null;
      },
    );
  },

  async revokeRefreshToken(id: string): Promise<void> {
    return withDb(
      () => {
        const rec = refreshTokenStore.get(id);
        if (rec) rec.revokedAt = new Date().toISOString();
      },
      async (db) => {
        await db.refreshToken.update({ where: { id }, data: { revokedAt: new Date() } });
      },
    );
  },

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    return withDb(
      () => {
        for (const rec of refreshTokenStore.values()) {
          if (rec.userId === userId && !rec.revokedAt) rec.revokedAt = new Date().toISOString();
        }
      },
      async (db) => {
        await db.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
      },
    );
  },

  async revokeRefreshTokensForSession(sessionId: string): Promise<void> {
    return withDb(
      () => {
        for (const rec of refreshTokenStore.values()) {
          if (rec.sessionId === sessionId && !rec.revokedAt) rec.revokedAt = new Date().toISOString();
        }
      },
      async (db) => {
        await db.refreshToken.updateMany({ where: { sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
      },
    );
  },

  // --- Login attempts & audit ----------------------------------------------

  async recordLoginAttempt(input: { identifier: string; userId?: string; ip: string | null; status: "SUCCESS" | "FAILED"; reason?: string }): Promise<void> {
    return withDb(
      () => {
        loginAttemptStore.push({
          id: publicId("la_"),
          identifier: input.identifier,
          userId: input.userId ?? null,
          ip: input.ip,
          status: input.status,
          reason: input.reason ?? null,
          createdAt: new Date().toISOString(),
        });
        if (loginAttemptStore.length > 500) loginAttemptStore.shift();
      },
      async (db) => {
        await db.loginAttempt.create({
          data: {
            identifier: input.identifier,
            userId: input.userId,
            ip: input.ip,
            status: input.status,
            reason: input.reason,
          },
        });
      },
    );
  },

  async recordAudit(input: { actorId?: string; actor: string; action: string; resource?: string; ip?: string; severity?: AuditLogRecord["severity"]; status?: AuditLogRecord["status"] }): Promise<void> {
    return withDb(
      () => {
        auditLogStore.push({
          id: publicId("aud_"),
          actorId: input.actorId ?? null,
          actor: input.actor,
          action: input.action,
          resource: input.resource ?? null,
          ip: input.ip ?? null,
          severity: input.severity ?? "INFO",
          status: input.status ?? "SUCCESS",
          createdAt: new Date().toISOString(),
        });
        if (auditLogStore.length > 500) auditLogStore.shift();
      },
      async (db) => {
        await db.auditLog.create({
          data: {
            actorId: input.actorId,
            actor: input.actor,
            action: input.action,
            resource: input.resource,
            ip: input.ip,
            severity: input.severity ?? "INFO",
            status: input.status ?? "SUCCESS",
          },
        });
      },
    );
  },

  async listAudit(): Promise<SeedAuditEntry[]> {
    return withDb(
      () =>
        auditLogStore.length > 0
          ? [...auditLogStore]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 200)
              .map((e) => ({
                id: e.id,
                actor: e.actor,
                actorRole: "SYSTEM",
                action: e.action,
                resource: e.resource ?? "",
                ip: e.ip ?? "",
                timestamp: e.createdAt,
                severity: e.severity,
                status: e.status,
              }))
          : generateSeedData().audit,
      async (db) => {
        const rows = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
        return rows.map(fromDbAuditLog);
      },
    );
  },

  // --- Users ---------------------------------------------------------------

  async updateUser(userId: string, patch: {
    name?: string;
    title?: string;
    phone?: string;
    role?: SeedUser["role"];
    status?: SeedUser["status"];
    twoFactorEnabled?: boolean;
    courtId?: string;
  }): Promise<SeedUser | null> {
    const apply = (u: SeedUser): SeedUser => ({
      ...u,
      name: patch.name ?? u.name,
      title: patch.title ?? u.title,
      phone: patch.phone ?? u.phone,
      role: patch.role ?? u.role,
      status: patch.status ?? u.status,
      twoFactorEnabled: patch.twoFactorEnabled ?? u.twoFactorEnabled,
      courtId: patch.courtId ?? u.courtId,
    });
    return withDb(
      () => {
        const seededUser = generateSeedData().users.find((u) => u.id === userId);
        const mockUser = [...mockUsers.values()].find((u) => u.id === userId);
        const target = mockUser ?? seededUser;
        if (!target) return null;
        if (mockUser) {
          mockUsers.set(mockUser.email, apply(mockUser));
          return mockUsers.get(mockUser.email)!;
        }
        return apply(target);
      },
      async (db) => {
        const row = await db.user.update({
          where: { id: userId },
          data: {
            name: patch.name,
            title: patch.title,
            phone: patch.phone,
            role: patch.role,
            status: patch.status,
            twoFactorEnabled: patch.twoFactorEnabled,
            courtId: patch.courtId,
          },
        });
        return fromDbUser(row);
      },
    );
  },

  async deleteUser(userId: string): Promise<boolean> {
    return withDb(
      () => {
        const mockUser = [...mockUsers.values()].find((u) => u.id === userId);
        if (mockUser) {
          mockUsers.delete(mockUser.email);
          return true;
        }
        return false;
      },
      async (db) => {
        try {
          await db.user.delete({ where: { id: userId } });
          return true;
        } catch {
          return false;
        }
      },
    );
  },

  async flushCaches(): Promise<void> {
    mockUsers.clear();
    documentStore.clear();
    audioStore.clear();
    notificationStore.clear();
  },

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    return withDb(
      () => {
        const mockUser = [...mockUsers.values()].find((u) => u.id === userId);
        if (mockUser) mockUsers.set(mockUser.email, { ...mockUser, passwordHash });
      },
      async (db) => {
        await db.user.update({ where: { id: userId }, data: { passwordHash } });
      },
    );
  },

  // --- Notifications --------------------------------------------------------

  async createNotification(input: {
    userId?: string;
    type: SeedNotification["type"];
    title: string;
    description: string;
    href?: string;
  }): Promise<SeedNotification> {
    const record: SeedNotification = {
      id: publicId("n_"),
      userId: input.userId,
      type: input.type,
      title: input.title,
      description: input.description,
      time: new Date().toISOString(),
      read: false,
      href: input.href ?? "/dashboard",
    };
    return withDb(
      () => {
        notificationStore.set(record.id, record);
        return record;
      },
      async (db) => {
        const row = await db.notification.create({
          data: {
            type: record.type,
            title: record.title,
            description: record.description,
            href: record.href,
            read: false,
            userId: input.userId ?? null,
          },
        });
        return { ...record, id: row.id };
      },
    );
  },

  async markNotificationRead(id: string, userId?: string): Promise<boolean> {
    return withDb(
      () => {
        const rec =
          notificationStore.get(id) ?? generateSeedData().notifications.find((n) => n.id === id) ?? undefined;
        if (rec) {
          notificationStore.set(id, { ...rec, read: true });
        }
        return !!rec;
      },
      async (db) => {
        const res = await db.notification.updateMany({
          where: { id, ...(userId ? { userId } : {}) },
          data: { read: true },
        });
        return res.count > 0;
      },
    );
  },

  async markAllNotificationsRead(userId?: string): Promise<void> {
    return withDb(
      () => {
        for (const rec of generateSeedData().notifications) {
          if (!userId || rec.userId == null || rec.userId === userId) {
            notificationStore.set(rec.id, { ...rec, read: true });
          }
        }
        for (const rec of notificationStore.values()) {
          if (!userId || rec.userId == null || rec.userId === userId) {
            rec.read = true;
          }
        }
      },
      async (db) => {
        await db.notification.updateMany({
          where: userId ? { userId } : {},
          data: { read: true },
        });
      },
    );
  },

  // --- Documents ------------------------------------------------------------

  async listDocuments(caseId?: string): Promise<SeedDocument[]> {
    const seed = generateSeedData();
    const base = seed.cases.slice(0, 12).map((c, i) => ({
      id: `doc-${i}`,
      caseId: c.id,
      caseNumber: c.caseNumber,
      title: ["Petition", "Written submissions", "Evidence compilation", "Court fee receipt", "Affidavit in reply"][i % 5],
      kind: "FILING",
      mimeType: "application/pdf",
      sizeBytes: 150_000 + Math.round(seeded(`docsz-${i}`) * 800_000),
      uploadedBy: "Registry",
      uploadedAt: daysFromNow(-Math.floor(seeded(`docd-${i}`) * 30)),
      versions: [{ id: `doc-${i}-v1`, sizeBytes: 120_000, uploadedAt: daysFromNow(-40) }],
      url: `#doc-${i}`,
    }));
    const mock = [...documentStore.values()];
    const all = [...mock, ...base];
    return caseId ? all.filter((d) => d.caseId === caseId) : all;
  },

  async uploadDocument(input: {
    caseId: string;
    title: string;
    kind: string;
    mimeType: string;
    sizeBytes: number;
    uploadedBy: string;
    url: string;
  }): Promise<SeedDocument> {
    const caseRow = (await this.listCases()).find((c) => c.id === input.caseId);
    const record: SeedDocument = {
      id: publicId("doc_"),
      caseId: input.caseId,
      caseNumber: caseRow?.caseNumber ?? input.caseId,
      title: input.title,
      kind: input.kind,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      uploadedBy: input.uploadedBy,
      uploadedAt: new Date().toISOString(),
      versions: [{ id: publicId("v_"), sizeBytes: input.sizeBytes, uploadedAt: new Date().toISOString() }],
      url: input.url,
    };
    return withDb(
      () => {
        documentStore.set(record.id, record);
        return record;
      },
      async (db) => {
        if (!db.document) return record;
        const row = await db.document.create({
          data: {
            caseId: input.caseId,
            title: input.title,
            kind: input.kind,
            mimeType: input.mimeType,
            sizeBytes: input.sizeBytes,
            uploadedBy: input.uploadedBy,
            url: input.url,
          },
        });
        return { ...record, id: row.id };
      },
    );
  },

  async deleteDocument(id: string): Promise<boolean> {
    return withDb(
      () => documentStore.delete(id) !== undefined,
      async (db) => {
        if (!db.document) return false;
        try {
          await db.document.delete({ where: { id } });
          return true;
        } catch {
          return false;
        }
      },
    );
  },

  // --- Audio summaries --------------------------------------------------------

  async listAudioByOrder(orderId: string): Promise<SeedAudioFile[]> {
    return [...audioStore.values()].filter((a) => a.orderId === orderId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createAudioRecord(input: {
    orderId: string;
    caseNumber: string;
    languageCode: string;
    language: string;
    title: string;
    provider: string;
    url: string;
    durationSec: number;
  }): Promise<SeedAudioFile> {
    const record: SeedAudioFile = {
      id: publicId("aud_"),
      orderId: input.orderId,
      caseNumber: input.caseNumber,
      languageCode: input.languageCode,
      language: input.language,
      title: input.title,
      status: "READY",
      provider: input.provider,
      durationSec: input.durationSec,
      url: input.url,
      createdAt: new Date().toISOString(),
    };
    return withDb(
      () => {
        audioStore.set(record.id, record);
        return record;
      },
      async (db) => {
        if (!db.audioFile) return record;
        const row = await db.audioFile.create({
          data: {
            orderId: input.orderId,
            caseNumber: input.caseNumber,
            languageCode: input.languageCode,
            language: input.language,
            title: input.title,
            provider: input.provider,
            durationSec: input.durationSec,
            url: input.url,
          },
        });
        return { ...record, id: row.id };
      },
    );
  },

  // --- Courts / courtrooms ----------------------------------------------------

  async listCourts() {
    return withDb(
      () => generateSeedData().courts ?? [],
      async (db) => db.court.findMany({ orderBy: { name: "asc" } }),
    );
  },

  async listCourtrooms() {
    return withDb(
      () => COURTROOMS,
      async (db) => db.courtroom.findMany({ orderBy: { name: "asc" } }),
    );
  },

  async listJudges() {
    return withDb(
      () => JUDGES,
      async (db) => db.judge.findMany({ orderBy: { name: "asc" } }),
    );
  },

  async listLawyers() {
    return LAWYERS;
  },

  // --- System health -----------------------------------------------------------

  async getCourtUtilization() {
    const hearings = await this.listHearings();
    return COURTROOMS.map((r) => {
      const roomHearings = hearings.filter((h) => h.courtroom === r.name && h.status !== "ADJOURNED");
      const totalMins = roomHearings.reduce((s, h) => s + h.durationMins, 0);
      return { courtroom: r.name, utilization: Math.min(100, Math.round((totalMins / (7 * 60)) * 100)), hours: Math.round(totalMins / 60) };
    });
  },

  async getJudgeWorkload() {
    return JUDGES.map((j, i) => ({
      judgeId: j.id,
      judgeName: `${j.honorific} ${j.name}`,
      pending: 120 + Math.round(seeded(`jw-${i}`) * 220),
      disposed30: 22 + Math.round(seeded(`jd-${i}`) * 40),
      workloadIndex: Math.round(55 + seeded(`jwi-${i}`) * 45),
      avgTimeMins: 30 + Math.round(seeded(`jat-${i}`) * 70),
      utilization: Math.round(55 + seeded(`ju-${i}`) * 40),
    }));
  },

  async getSystemHealth(): Promise<Record<string, SystemServiceStatus>> {
    const now = new Date().toISOString();
    const db = getPrisma();
    let dbStatus: SystemServiceStatus = { status: "unavailable", detail: "Mock runtime active", checkedAt: now };
    if (db) {
      const ok = await isDbReady().catch(() => false);
      dbStatus = ok
        ? { status: "operational", detail: "PostgreSQL reachable", checkedAt: now }
        : { status: "unavailable", detail: "Database unreachable", checkedAt: now };
    }
    const llm = llmConfigured();
    return {
      api: { status: "operational", detail: "API responding", checkedAt: now },
      database: dbStatus,
      redis: { status: "unavailable", detail: "Redis not configured", checkedAt: now },
      ai: llm
        ? { status: "operational", detail: `LLM provider: ${activeProvider()}`, checkedAt: now }
        : { status: "degraded", detail: "No LLM provider configured — deterministic fallbacks in use", checkedAt: now },
      storage: { status: "operational", detail: `${config.storageProvider} storage`, checkedAt: now },
      email: config.emailProvider !== "none"
        ? { status: "operational", detail: `Provider: ${config.emailProvider}`, checkedAt: now }
        : { status: "unavailable", detail: "Email provider not configured", checkedAt: now },
      sms: config.smsProvider !== "none"
        ? { status: "operational", detail: `Provider: ${config.smsProvider}`, checkedAt: now }
        : { status: "unavailable", detail: "SMS provider not configured", checkedAt: now },
      whatsapp: config.whatsappApiKey
        ? { status: "operational", detail: "WhatsApp provider configured", checkedAt: now }
        : { status: "unavailable", detail: "WhatsApp provider not configured", checkedAt: now },
    };
  },

  // --- Analytics ---------------------------------------------------------------

  async getAnalytics() {
    const [cases, hearings, orders, conflicts] = await Promise.all([
      this.listCases(),
      this.listHearings(),
      this.listOrders(),
      this.listConflicts(),
    ]);

    const pending = cases.filter((c) => c.status !== "DISPOSED").length;
    const disposed = cases.filter((c) => c.status === "DISPOSED").length;
    const todayHearings = hearings.filter((h) => h.date === todayISO()).length;
    const adjourned = hearings.filter((h) => h.status === "ADJOURNED").length;
    const completedWithDuration = hearings.filter((h) => h.status === "COMPLETED");
    const avgDurationMins =
      completedWithDuration.length > 0
        ? Math.round(completedWithDuration.reduce((s, h) => s + h.durationMins, 0) / completedWithDuration.length)
        : 0;

    const courtroomUtilization = COURTROOMS.map((r) => {
      const roomHearings = hearings.filter((h) => h.courtroom === r.name && h.status !== "ADJOURNED");
      const totalMins = roomHearings.reduce((s, h) => s + h.durationMins, 0);
      const utilization = Math.min(100, Math.round((totalMins / (7 * 60)) * 100));
      return { courtroom: r.name, utilization, hours: Math.round(totalMins / 60) };
    });

    const caseTypeDistribution = Object.entries(
      cases.reduce<Record<string, number>>((acc, c) => {
        acc[c.type] = (acc[c.type] ?? 0) + 1;
        return acc;
      }, {}),
    ).map(([label, value]) => ({ label, value }));

    return {
      totalCases: cases.length,
      pendingCases: pending,
      disposedCases: disposed,
      todayHearings,
      adjournments: adjourned,
      conflicts: conflicts.length,
      avgHearingDurationMins: avgDurationMins,
      courtUtilization: courtroomUtilization,
      caseTypeDistribution,
      conflictBreakdown: Object.entries(
        conflicts.reduce<Record<string, number>>((acc, c) => {
          acc[c.type] = (acc[c.type] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([label, value]) => ({ label, value })),
      ordersDisposed: orders.filter((o) => o.type === "FINAL").length,
      ordersByType: Object.entries(
        orders.reduce<Record<string, number>>((acc, o) => {
          acc[o.type] = (acc[o.type] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([label, value]) => ({ label, value })),
    };
  },

  async getDashboard() {
    const [orders, hearings, cases, conflicts] = await Promise.all([
      repo.listOrders(),
      repo.listHearings(),
      repo.listCases(),
      repo.listConflicts(),
    ]);
    const seed = generateSeedData();

    const judgeWorkload = JUDGES.slice(0, 6).map((j, i) => ({
      judgeId: j.id,
      judgeName: `${j.honorific} ${j.name}`,
      pending: 120 + Math.round(seeded(`jw-${i}`) * 220),
      disposed30: 22 + Math.round(seeded(`jd-${i}`) * 40),
      workloadIndex: Math.round(55 + seeded(`jwi-${i}`) * 45),
      avgTimeMins: 30 + Math.round(seeded(`jat-${i}`) * 70),
      utilization: Math.round(55 + seeded(`ju-${i}`) * 40),
    }));

    const courtUtilization = COURTROOMS.map((r, i) => ({
      courtroom: r.name,
      utilization: Math.round(45 + seeded(`cu-${i}`) * 55),
      hours: Math.round(3 + seeded(`ch-${i}`) * 4),
    }));

    const today = todayISO();
    const pendingCases = cases.filter((c) => c.status !== "DISPOSED").length;
    const disposedCases = cases.filter((c) => c.status === "DISPOSED").length;
    const hearingsToday = hearings.filter((h) => h.date === today);

    return {
      ...seed.metrics,
      pendingCases,
      disposalRate: cases.length > 0 ? Math.round((disposedCases / cases.length) * 1000) / 10 : 0,
      todayHearings: hearingsToday.length,
      ordersAwaitingReview: orders.filter((o) => o.status === "REVIEW").length,
      translationsToday: orders.length > 0 ? orders.length * 12 : 0,
      hearingsToday,
      recentOrders: orders.slice(0, 5),
      judgeWorkload,
      courtUtilization,
      activities: generateActivities(),
      conflicts,
    };
  },
};

// ---------------------------------------------------------------------------
// Serializers
// ---------------------------------------------------------------------------

function withDb<T>(fallback: () => T, fn: (db: PrismaClient) => Promise<T>): Promise<T> {
  const db = getPrisma();
  if (!db) return Promise.resolve(fallback());
  return isDbReady().then((ready) => {
    if (!ready) return fallback();
    return fn(db).catch((err) => {
      console.warn("[nyayaflow] Query failed, falling back to mock:", err instanceof Error ? err.message : String(err));
      return fallback();
    });
  });
}

function toApiCase(src: SeedCase): ApiCase {
  const disposed = src.status === "DISPOSED";
  return {
    ...src,
    predictedDurationMins: 25 + Math.round(src.riskScore * 0.9),
    stages: [
      { label: "Filing", status: "COMPLETE", date: src.filedAt },
      { label: "Admission", status: "COMPLETE", date: src.lastHearingAt },
      { label: "Pleadings", status: disposed ? "COMPLETE" : "ACTIVE", date: disposed ? src.lastHearingAt : undefined },
      { label: "Arguments", status: disposed ? "COMPLETE" : "PENDING" },
      { label: "Judgment", status: disposed ? "COMPLETE" : "PENDING" },
    ],
    tags: ["video-conference", "mature", "priority-2"],
  };
}

async function judgeNames(db: PrismaClient): Promise<Map<string, string>> {
  const judges = await db.judge.findMany({ select: { id: true, name: true } });
  return new Map(judges.map((j) => [j.id, j.name]));
}

function fromDbCase(row: DbCase, names: Map<string, string>): SeedCase {
  return {
    id: row.id,
    caseNumber: row.caseNumber,
    title: row.title,
    parties: { petitioner: row.petitioner, respondent: row.respondent },
    type: row.type,
    status: row.status as SeedCase["status"],
    priority: row.priority as SeedCase["priority"],
    judgeId: row.judgeId,
    judgeName: names.get(row.judgeId) ?? "",
    lawyerIds: row.lawyerIds,
    courtId: row.courtId,
    nextHearing: row.nextHearing?.toISOString(),
    filedAt: row.filedAt.toISOString(),
    lastHearingAt: row.lastHearingAt?.toISOString(),
    riskScore: row.riskScore,
    summary: row.summary ?? undefined,
  };
}

function fromDbHearing(row: DbHearing & { judge: { name: string } | null }): SeedHearing {
  return {
    id: row.id,
    caseId: row.caseId,
    caseNumber: row.caseNumber,
    title: row.title,
    judgeId: row.judgeId,
    judgeName: row.judge?.name ?? "",
    courtroom: row.courtroom,
    date: row.date.toISOString().slice(0, 10),
    time: row.time,
    durationMins: row.durationMins,
    type: row.type,
    priority: row.priority,
    status: row.status as SeedHearing["status"],
    conflict: row.conflict,
    involvedParties: row.involvedParties,
  };
}

function fromDbOrder(row: DbOrder): SeedOrder {
  const deadlineDate = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  return {
    id: row.id,
    caseId: row.caseId,
    caseNumber: row.caseNumber,
    caseTitle: row.caseTitle,
    judgeId: row.judgeId,
    judgeName: row.judgeName,
    date: row.date.toISOString(),
    type: row.type as SeedOrder["type"],
    originalText: row.originalText,
    aiSummary: row.aiSummary,
    keyFindings: row.keyFindings,
    directions: row.directions,
    nextHearing: row.nextHearing?.toISOString(),
    deadlines: [
      { label: "Respondent's reply", date: deadlineDate(7), status: "PENDING" },
      { label: "Document exchange", date: deadlineDate(14), status: "PENDING" },
      { label: "Compliance report", date: deadlineDate(21), status: "PENDING" },
    ],
    risk: { level: (row.riskLevel as SeedOrder["risk"]["level"]) ?? "LOW", reason: row.riskReason ?? "Reviewed by the AI engine" },
    status: row.status as SeedOrder["status"],
  };
}

function fromDbUser(row: DbUser): SeedUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role as SeedUser["role"],
    title: row.title ?? "",
    courtId: row.courtId ?? "",
    phone: row.phone ?? undefined,
    twoFactorEnabled: row.twoFactorEnabled,
    status: row.status as SeedUser["status"],
    lastActiveAt: row.lastActiveAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

function fromDbOtp(row: DbOtpVerification): OtpRecord {
  return {
    id: row.id,
    userId: row.userId,
    identifier: row.identifier,
    channel: row.channel as OtpRecord["channel"],
    otpHash: row.otpHash,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    expiresAt: row.expiresAt.toISOString(),
    cooldownUntil: row.cooldownUntil?.toISOString() ?? null,
    consumedAt: row.consumedAt?.toISOString() ?? null,
    locked: row.locked,
    ip: row.ip,
    createdAt: row.createdAt.toISOString(),
  };
}

function fromDbAuthSession(row: DbAuthSession): AuthSessionRecord {
  return {
    id: row.id,
    userId: row.userId,
    ip: row.ip,
    userAgent: row.userAgent ?? null,
    expiresAt: row.expiresAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function fromDbRefreshToken(row: DbRefreshToken): RefreshTokenRecord {
  return {
    id: row.id,
    tokenHash: row.tokenHash,
    userId: row.userId,
    sessionId: row.sessionId,
    expiresAt: row.expiresAt.toISOString(),
    revokedAt: row.revokedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function fromDbNotification(row: DbNotification): SeedNotification {
  return {
    id: row.id,
    type: row.type as SeedNotification["type"],
    title: row.title,
    description: row.description,
    time: timeAgo(row.createdAt),
    read: row.read,
    href: row.href,
  };
}

function fromDbAuditLog(row: DbAuditLog): SeedAuditEntry {
  return {
    id: row.id,
    actor: row.actor,
    actorRole: "SYSTEM",
    action: row.action,
    resource: row.resource ?? "",
    ip: row.ip ?? "",
    timestamp: row.createdAt.toISOString(),
    severity: row.severity as SeedAuditEntry["severity"],
    status: row.status as SeedAuditEntry["status"],
  };
}

export interface SearchResult {
  id: string;
  type: "CASE" | "ORDER" | "HEARING";
  title: string;
  subtitle: string;
  date: string;
  score: number;
  href: string;
}

function textScore(doc: string, query: string): number {
  const q = query.toLowerCase().trim();
  const d = doc.toLowerCase();
  if (!q) return 0;
  if (d.includes(q)) return 92;
  const tokens = q.split(/\s+/).filter((t) => t.length > 1);
  if (tokens.length === 0) return 0;
  const hits = tokens.filter((t) => d.includes(t)).length;
  return Math.round((hits / tokens.length) * 80) + (d.includes(tokens[0]) ? 5 : 0);
}

function recencyAdjusted(score: number, dateStr: string): number {
  const ageDays = Math.max(0, (Date.now() - new Date(dateStr).getTime()) / 86_400_000);
  return Math.max(0, score - Math.min(ageDays / 365 * 10, 10));
}

function timeAgo(date: Date): string {
  const diff = Date.now() - date.getTime();
  const mins = Math.max(1, Math.round(diff / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function generateActivities() {
  const templates: [string, string, string][] = [
    ["scheduled a hearing for", "WP(C) 4521/2025", "SCHEDULING"],
    ["published an AI-generated order summary for", "CS(OS) 1188/2024", "ORDER"],
    ["translated an order into", "Hindi, Tamil and 10 other languages", "TRANSLATION"],
    ["resolved a scheduling conflict between", "Justice Meera Krishnan and Courtroom 4", "SCHEDULING"],
    ["updated the cause list for", "tomorrow's sitting", "SYSTEM"],
    ["granted access to", "the Litigant Portal for 12 new users", "USER"],
    ["flagged a high-risk case for", "review by the Chief Justice", "SYSTEM"],
    ["generated a voice summary in", "Bengali for order #ORD-2025-0412", "TRANSLATION"],
    ["synced court calendar with", "the District Court registry", "SYSTEM"],
    ["approved audit log entries for", "the weekly compliance report", "AUDIT"],
  ];
  return templates.map(([action, target, type], i) => ({
    id: `act_${i + 1}`,
    actor: JUDGES[Math.floor(seeded(`actor-${i}`) * JUDGES.length)].name,
    actorRole: i % 3 === 0 ? "JUDGE" : i % 3 === 1 ? "ADMIN" : "STAFF",
    action,
    target,
    timestamp: daysFromNow(-i),
    type,
  }));
}
