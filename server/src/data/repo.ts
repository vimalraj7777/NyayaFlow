import type { PrismaClient, AuditEntry as DbAuditEntry, Case as DbCase, Hearing as DbHearing, Notification as DbNotification, Order as DbOrder, User as DbUser } from "@prisma/client";
import { getPrisma, isDbReady } from "../lib/prisma.js";
import {
  COURTROOMS,
  JUDGES,
  daysFromNow,
  generateSeedData,
  seeded,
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

  async listTranslations(): Promise<SeedTranslation[]> {
    return withDb(
      () => generateSeedData().translations,
      async (db) => {
        const rows = await db.translation.findMany({ orderBy: { confidence: "desc" } });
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

  async listTranslationsByOrder(orderId: string): Promise<SeedTranslation[]> {
    return withDb(
      () => generateSeedData().translations,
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

  async listConflicts(): Promise<SeedConflict[]> {
    return generateSeedData().conflicts;
  },

  async listNotifications(): Promise<SeedNotification[]> {
    return withDb(
      () => generateSeedData().notifications.map((n) => ({ ...n, time: timeAgo(new Date(n.time)) })),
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

  async listAudit(): Promise<SeedAuditEntry[]> {
    return withDb(
      () => generateSeedData().audit,
      async (db) => {
        const rows = await db.auditEntry.findMany({ orderBy: { timestamp: "desc" }, take: 200 });
        return rows.map(fromDbAudit);
      },
    );
  },

  async createUser(input: {
    name: string;
    email: string;
    role: SeedUser["role"];
    title?: string;
    courtId?: string;
  }): Promise<SeedUser> {
    return withDb(
      () => {
        const row: SeedUser = {
          id: `u${Date.now()}`,
          name: input.name,
          email: input.email.toLowerCase(),
          passwordHash: "",
          role: input.role,
          title: input.title ?? "",
          courtId: input.courtId ?? "",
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
            passwordHash: "$2a$10$placeholder-not-used",
            role: input.role,
            title: input.title,
            courtId: input.courtId,
            twoFactorEnabled: false,
            status: "ACTIVE",
          },
        });
        return fromDbUser(row);
      },
    );
  },

  async getDashboard() {
    const orders = await repo.listOrders();
    const hearings = await repo.listHearings();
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

    return {
      ...seed.metrics,
      ordersAwaitingReview: orders.filter((o) => o.status === "REVIEW").length,
      translationsToday: 36,
      hearingsToday: hearings.slice(0, 8),
      recentOrders: orders.slice(0, 5),
      judgeWorkload,
      courtUtilization,
      activities: generateActivities(),
      conflicts: seed.conflicts,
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

function fromDbAudit(row: DbAuditEntry): SeedAuditEntry {
  return {
    id: row.id,
    actor: row.actor,
    actorRole: row.actorRole,
    action: row.action,
    resource: row.resource,
    ip: row.ip,
    timestamp: row.timestamp.toISOString(),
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
