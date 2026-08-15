import type {
  ApiNotification,
  AudioFile,
  Case,
  Court,
  Courtroom,
  DashboardMetrics,
  Hearing,
  Judge,
  Lawyer,
  Order,
  ScheduleConflict,
  SystemHealth,
  Translation,
  User,
} from "@/lib/types";
import {
  generateAuditLogs,
  generateCases,
  generateConflicts,
  generateDashboardMetrics,
  generateHearings,
  generateNotifications,
  generateOrders,
  generateTranslations,
  generateUsers,
  type AdminUser,
  type AuditEntry,
} from "@/lib/mock/data";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

function delay(ms = 350): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 250));
}

async function mockRequest<T>(producer: () => T, ms?: number): Promise<T> {
  await delay(ms);
  return producer();
}

function networkError(endpoint: string): never {
  throw new Error(`[mock] No mock implementation for endpoint: ${endpoint}`);
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("nyayaflow.session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
}

function readSession(): { token: string; refreshToken: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("nyayaflow.session");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string; refreshToken?: string };
    if (!parsed.token || !parsed.refreshToken) return null;
    return { token: parsed.token, refreshToken: parsed.refreshToken };
  } catch {
    return null;
  }
}

function writeSession(next: { token: string; refreshToken: string; user?: unknown }): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem("nyayaflow.session");
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    window.localStorage.setItem("nyayaflow.session", JSON.stringify({ ...parsed, ...next }));
  } catch {
    /* ignore */
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const session = readSession();
  if (!session) return false;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
        if (!res.ok) return false;
        const body = (await res.json()) as { token?: string; refreshToken?: string; user?: unknown };
        if (!body.token || !body.refreshToken) return false;
        writeSession({ token: body.token, refreshToken: body.refreshToken, user: body.user });
        return true;
      } catch {
        return false;
      }
    })();
    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }
  return refreshPromise;
}

function clearSession(): void {
  try {
    window.localStorage.removeItem("nyayaflow.session");
  } catch {
    /* ignore */
  }
}

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
    ...init,
  });
  if (res.status === 401 && !path.startsWith("/auth/")) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      const retry = await fetch(`${API_URL}${path}`, {
        headers: {
          "Content-Type": "application/json",
          ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}),
          ...init?.headers,
        },
        ...init,
      });
      if (retry.ok) return retry.json() as Promise<T>;
    }
    clearSession();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/auth/")) {
      window.location.assign("/auth/login");
    }
  }
  if (!res.ok) {
    let message = `API ${res.status}: ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body?.error === "string") message = body.error;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message);
  }
  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface OtpDeliveryInfo {
  delivered: boolean;
  channel: string;
  provider: string;
}

export interface OtpChallenge {
  transactionId: string;
  maskedRecipient: string;
  channel: "EMAIL" | "SMS";
  delivery: OtpDeliveryInfo;
  environment: "development" | "production";
  expiresInSec: number;
  resendCooldownSec: number;
}

export interface LoginResponse extends Partial<OtpChallenge> {
  requiresOtp: boolean;
  token?: string;
  refreshToken?: string;
  user?: User;
}

export interface VerifyOtpResponse {
  token: string;
  refreshToken: string;
  user: User;
}

const cases = generateCases();

export const api = {
  auth: {
    login: (identifier: string, password: string) =>
      http<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      }),
    signup: (input: { name: string; email: string; password: string; phone?: string; role: string; title?: string }) =>
      http<LoginResponse>("/auth/signup", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    verifyOtp: (transactionId: string, otp: string) =>
      http<VerifyOtpResponse>("/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ transactionId, otp }),
      }),
    resendOtp: (transactionId: string) =>
      http<OtpChallenge>("/auth/resend-otp", {
        method: "POST",
        body: JSON.stringify({ transactionId }),
      }),
    devOtp: (transactionId: string) =>
      http<{ otp: string; expiresInSec: number }>(`/auth/dev-otp/${transactionId}`),
    refresh: (refreshToken: string) =>
      http<VerifyOtpResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }),
    forgotPassword: (identifier: string) =>
      http<OtpChallenge & { submitted: boolean; requiresOtp?: boolean }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ identifier }),
      }),
    resetPassword: (transactionId: string, otp: string, newPassword: string) =>
      http<{ success: boolean; message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ transactionId, otp, newPassword }),
      }),
    logout: (refreshToken?: string) =>
      http<{ success: boolean }>("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }),
    logoutAll: () =>
      http<{ success: boolean; message: string }>("/auth/logout-all", { method: "POST" }),
    me: () => http<User>("/auth/me"),
  },

  users: {
    me: () => http<User>("/users/me"),
    update: (patch: { name?: string; title?: string; phone?: string; twoFactorEnabled?: boolean }) =>
      http<User>("/users/me", { method: "PATCH", body: JSON.stringify(patch) }),
    changePassword: (currentPassword: string, newPassword: string) =>
      http<{ success: boolean; message: string }>("/users/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    sessions: () =>
      http<
        { id: string; ip: string | null; userAgent: string | null; createdAt: string; expiresAt: string; revokedAt: string | null; current: boolean }[]
      >("/users/sessions"),
    revokeSession: (id: string) =>
      http<{ success: boolean }>(`/users/sessions/${id}/revoke`, { method: "POST" }),
    revokeAllSessions: () =>
      http<{ success: boolean; message: string }>("/users/sessions/revoke-all", { method: "POST" }),
  },

  dashboard: {
    getMetrics: () =>
      USE_MOCK ? mockRequest(() => generateDashboardMetrics()) : http<DashboardMetrics>("/dashboard/metrics"),
  },

  admin: {
    users: () =>
      USE_MOCK ? mockRequest(() => generateUsers()) : http<AdminUser[]>("/admin/users"),
    createUser: (input: { name: string; email: string; role: string; title?: string; phone?: string; courtId?: string }) =>
      USE_MOCK
        ? mockRequest(() => ({ id: `u-${Date.now()}`, ...input, temporaryPassword: "nyayaflow123" }))
        : http<AdminUser & { temporaryPassword?: string }>("/admin/users", {
            method: "POST",
            body: JSON.stringify(input),
          }),
    updateUser: (id: string, patch: { name?: string; title?: string; phone?: string; role?: string; status?: string; courtId?: string }) =>
      USE_MOCK
        ? mockRequest(() => ({ id, ...patch }))
        : http<AdminUser>(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
    resetUserPassword: (id: string) =>
      USE_MOCK
        ? mockRequest(() => ({ success: true, temporaryPassword: "nyayaflow123" }))
        : http<{ success: boolean; temporaryPassword: string }>(`/admin/users/${id}/reset-password`, { method: "POST" }),
    deleteUser: (id: string) =>
      USE_MOCK
        ? mockRequest(() => ({ success: true }))
        : http<{ success: boolean }>(`/admin/users/${id}`, { method: "DELETE" }),
    audit: () =>
      USE_MOCK ? mockRequest(() => generateAuditLogs()) : http<AuditEntry[]>("/admin/audit"),
    courts: () =>
      USE_MOCK
        ? mockRequest(() => [{ id: "hc_delhi", name: "High Court of Delhi", shortName: "HC-Delhi", city: "New Delhi", state: "Delhi", type: "HC" as const, judges: 60, pendingCases: 142630, disposalRate: 82.4, utilization: 84 }])
        : http<Court[]>("/admin/courts"),
    courtrooms: () =>
      USE_MOCK
        ? mockRequest(() => [
            { id: "cr1", name: "Courtroom 1", courtId: "hc_delhi", floor: 3, capacity: 60, equipment: ["recording", "video"], isAvailable: true },
            { id: "cr2", name: "Courtroom 2", courtId: "hc_delhi", floor: 3, capacity: 45, equipment: ["recording"], isAvailable: true },
          ])
        : http<Courtroom[]>("/admin/courtrooms"),
    judges: () =>
      USE_MOCK
        ? mockRequest(() => [
            {
              id: "j1",
              honorific: "Justice",
              name: "Vikram Rathore",
              courtId: "hc_delhi",
              specialization: ["CIVIL" as const],
              availability: [{ day: 1, slots: [{ start: "10:00", end: "13:00" }] }],
              experienceYears: 22,
              pendingCases: 182,
              avgDisposalDays: 210,
              workloadIndex: 92,
              casesToday: 14,
            },
          ])
        : http<Judge[]>("/admin/judges"),
    lawyers: () =>
      USE_MOCK
        ? mockRequest(() => [{ id: "l1", name: "Advocate Karan Mehta", city: "New Delhi", pendingCases: 24 }])
        : http<Lawyer[]>("/admin/lawyers"),
    systemHealth: () =>
      USE_MOCK
        ? mockRequest(
            () =>
              ({
                api: { status: "operational", detail: "API responding", checkedAt: new Date().toISOString() },
                database: { status: "operational", detail: "Mock runtime active", checkedAt: new Date().toISOString() },
                redis: { status: "unavailable", detail: "Redis not configured", checkedAt: new Date().toISOString() },
                ai: { status: "degraded", detail: "No LLM provider configured", checkedAt: new Date().toISOString() },
                email: { status: "unavailable", detail: "SMTP not configured", checkedAt: new Date().toISOString() },
                sms: { status: "unavailable", detail: "SMS provider not configured", checkedAt: new Date().toISOString() },
                whatsapp: { status: "unavailable", detail: "WhatsApp provider not configured", checkedAt: new Date().toISOString() },
              }) as SystemHealth,
          )
        : http<SystemHealth>("/admin/system-health"),
    securityScan: () =>
      USE_MOCK
        ? mockRequest(() => ({ success: true, message: "Security scan complete. No active threats detected." }))
        : http<{ success: boolean; message: string }>("/admin/security-scan", { method: "POST" }),
    flushCache: () =>
      USE_MOCK
        ? mockRequest(() => ({ success: true }))
        : http<{ success: boolean }>("/admin/cache/flush", { method: "POST" }),
  },

  cases: {
    list: () =>
      USE_MOCK ? mockRequest(() => cases) : http<Case[]>("/cases"),
    byId: (id: string) =>
      USE_MOCK ? mockRequest(() => cases.find((c) => c.id === id)) : http<Case>(`/cases/${id}`),
  },

  hearings: {
    list: (date?: string) =>
      USE_MOCK ? mockRequest(() => generateHearings(cases, date)) : http<Hearing[]>(`/hearings?date=${date ?? ""}`),
  },

  orders: {
    list: () =>
      USE_MOCK ? mockRequest(() => generateOrders(cases)) : http<Order[]>("/orders"),
    byId: (id: string) =>
      USE_MOCK
        ? mockRequest(() => generateOrders(cases).find((o) => o.id === id))
        : http<Order>(`/orders/${id}`),
    translations: () =>
      USE_MOCK ? mockRequest(() => generateTranslations()) : http<Translation[]>("/orders/translations"),
    translationsByOrder: (orderId: string) =>
      USE_MOCK ? mockRequest(() => generateTranslations()) : http<Translation[]>(`/orders/${orderId}/translations`),
    publishTranslations: (orderId?: string) =>
      USE_MOCK
        ? mockRequest(() => ({ orderId: orderId ?? "o-1", caseNumber: "CS(OS) 1188/2024", saved: 12, languages: 12, provider: "mock" }), 1500)
        : http<{ orderId: string; caseNumber: string; saved: number; languages: number; provider: string }>("/orders/publish-translations", {
            method: "POST",
            body: JSON.stringify({ orderId }),
          }),
    generate: (caseId: string) =>
      USE_MOCK
        ? mockRequest(
            () => ({
              summary: "Order summary generated by the AI engine for " + caseId,
              keyFindings: [
                "Interim protection granted to the petitioner",
                "Status quo directed on the subject property",
                "Next hearing fixed for directions",
              ],
              directions: [
                "File a counter within two weeks",
                "Complete document exchange before the next date",
              ],
              confidence: 96,
            }),
            1400,
          )
        : http<Record<string, unknown>>("/orders/generate", { method: "POST", body: JSON.stringify({ caseId }) }),
  },

  conflicts: {
    list: () =>
      USE_MOCK ? mockRequest(() => generateConflicts(cases)) : http<ScheduleConflict[]>("/conflicts"),
  },

  notifications: {
    list: () =>
      USE_MOCK
        ? mockRequest(() =>
            generateNotifications().map((n) => ({
              id: n.id,
              type: n.type,
              title: n.title,
              description: n.description,
              time: n.time,
              read: n.read,
              href: n.href,
            })) as ApiNotification[],
          )
        : http<ApiNotification[]>("/notifications"),
    markRead: (id: string) =>
      USE_MOCK ? mockRequest(() => ({ ok: true, id, read: true })) : http<{ ok: boolean; id: string; read: boolean }>(`/notifications/${id}/read`, { method: "POST", body: JSON.stringify({ read: true }) }),
    markAllRead: () =>
      USE_MOCK ? mockRequest(() => ({ ok: true })) : http<{ ok: boolean }>("/notifications/read-all", { method: "POST" }),
    create: (input: { type: string; title: string; description: string; href?: string }) =>
      USE_MOCK
        ? mockRequest(() => ({ id: `n-${Date.now()}`, type: input.type, title: input.title, description: input.description, time: new Date().toISOString(), read: false, href: input.href }))
        : http<ApiNotification>("/notifications", { method: "POST", body: JSON.stringify(input) }),
  },

  documents: {
    list: (caseId?: string) =>
      USE_MOCK
        ? mockRequest(() => [
            { id: "doc-0", caseId: "c-1", caseNumber: "CS(OS) 1188/2024", title: "Petition", kind: "FILING", mimeType: "application/pdf", sizeBytes: 284000, uploadedBy: "Registry", uploadedAt: new Date().toISOString(), url: "#doc-0" },
          ])
        : http<unknown[]>(`/documents${caseId ? `?caseId=${encodeURIComponent(caseId)}` : ""}`),
    upload: (caseId: string, title: string, kind: string, file: File) => {
      const form = new FormData();
      form.append("file", file);
      form.append("caseId", caseId);
      form.append("title", title);
      form.append("kind", kind);
      return USE_MOCK
        ? mockRequest(() => ({ id: `doc-${Date.now()}`, caseId, title, kind, mimeType: file.type, sizeBytes: file.size, uploadedBy: "me", uploadedAt: new Date().toISOString(), url: URL.createObjectURL(file) }), 800)
        : http<unknown>("/documents/upload", { method: "POST", body: form });
    },
    remove: (id: string) =>
      USE_MOCK ? mockRequest(() => ({ success: true })) : http<{ success: boolean }>(`/documents/${id}`, { method: "DELETE" }),
  },

  audio: {
    list: (orderId: string) =>
      USE_MOCK ? mockRequest(() => []) : http<AudioFile[]>(`/audio?orderId=${encodeURIComponent(orderId)}`),
    generate: (orderId: string, languageCode: string) =>
      USE_MOCK
        ? mockRequest(() => ({ id: `aud-${Date.now()}`, orderId, languageCode, status: "FAILED" as const, provider: "mock", url: "", createdAt: new Date().toISOString(), note: "TTS provider not configured" }), 900)
        : http<AudioFile>("/audio/generate", { method: "POST", body: JSON.stringify({ orderId, languageCode }) }),
  },

  analytics: {
    get: () =>
      USE_MOCK
        ? mockRequest(() => ({ totalCases: 142630, pendingCases: 118400, disposedCases: 24230, todayHearings: 214, adjournments: 12, conflicts: 3, avgHearingDurationMins: 45, courtUtilization: [], caseTypeDistribution: [], conflictBreakdown: [], ordersDisposed: 512, ordersByType: [] }))
        : http<unknown>("/analytics"),
    courts: () =>
      USE_MOCK ? mockRequest(() => []) : http<unknown[]>("/analytics/courts"),
    judges: () =>
      USE_MOCK ? mockRequest(() => []) : http<unknown[]>("/analytics/judges"),
  },

  ai: {
    chat: (messages: { role: string; content: string }[]) => {
      const last = messages[messages.length - 1]?.content ?? "";
      return USE_MOCK
        ? mockRequest(
            () => ({
              content: aiReply(last),
              citations: [
                { label: "Cause list — Delhi HC (Today)", href: "/cause-list" },
                { label: "NJDG Annual Report 2024", href: "/analytics" },
              ],
            }),
            900,
          )
        : http<{ content: string; citations: { label: string; href: string }[] }>("/ai/chat", {
            method: "POST",
            body: JSON.stringify({ messages }),
          });
    },
    schedule: () =>
      USE_MOCK
        ? mockRequest(
            () => ({
              suggestions: [
                { item: "CRL.A 782/2024 -> move to 4:00 PM, Courtroom 5", impact: "Resolves judge overlap", savings: "35 min" },
                { item: "CS(OS) 1188/2024 -> swap with CIV 2201/2025", impact: "Frees courtroom 4 at 2 PM", savings: "40 min" },
                { item: "WP(C) 4521/2025 -> assign junior counsel for preliminaries", impact: "Removes lawyer conflict", savings: "25 min" },
              ],
            }),
            1200,
          )
        : http<AiScheduleResponse>("/ai/schedule", { method: "POST" }),
    translate: (input: { text: string; target: string }) =>
      USE_MOCK
        ? mockRequest(
            () => ({
              translatedText: `[${input.target}] ${input.text}`,
              language: input.target,
              languageCode: input.target,
              provider: "mock",
            }),
            700,
          )
        : http<{ translatedText: string; language: string; languageCode: string; provider: string; note?: string }>(
            "/ai/translate",
            { method: "POST", body: JSON.stringify(input) },
          ),
    search: (query: string, limit = 12) =>
      USE_MOCK
        ? mockRequest(
            () => mockSearch(query, cases),
            900,
          )
        : http<{ query: string; provider: string; total: number; results: SearchApiResult[] }>("/search", {
            method: "POST",
            body: JSON.stringify({ query, limit }),
          }),
  },
};

export interface SearchApiResult {
  id: string;
  type: "CASE" | "ORDER" | "HEARING";
  title: string;
  subtitle: string;
  date: string;
  score: number;
  href: string;
}

function mockSearch(query: string, cases: Case[]): { query: string; provider: string; total: number; results: SearchApiResult[] } {
  const q = query.toLowerCase();
  const matches = cases
    .filter((c) => [c.caseNumber, c.title, c.parties.petitioner, c.parties.respondent].join(" ").toLowerCase().includes(q) || q.split(/\s+/).filter(Boolean).some((t) => t.length > 1 && [c.caseNumber, c.title, c.parties.petitioner].join(" ").toLowerCase().includes(t)))
    .slice(0, 6)
    .map((c, i) => ({
      id: c.id,
      type: "CASE" as const,
      title: c.caseNumber,
      subtitle: `${c.title} — ${c.parties.petitioner} vs ${c.parties.respondent}`,
      date: c.nextHearing ?? c.filedAt,
      score: Math.max(55, 92 - i * 4),
      href: "/litigant",
    }));
  return { query, provider: "mock", total: matches.length, results: matches };
}

export interface AiScheduleSuggestion {
  item: string;
  impact: string;
  savings: string;
}

export interface AiScheduleResponse {
  suggestions: AiScheduleSuggestion[];
}

function aiReply(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("conflict") || q.includes("schedule") || q.includes("overlap")) {
    return "I found 3 scheduling conflicts for today. The most critical is Advocate Karan Mehta being double-booked in Courtrooms 3 and 5 at 11:30 AM. I recommend moving CRL.A 782/2024 to the 4:00 PM slot in Courtroom 5, which has no other bookings and frees 35 minutes across both benches. Would you like me to apply this change?";
  }
  if (q.includes("disposal") || q.includes("statistic") || q.includes("trend")) {
    return "Disposal efficiency stands at 82.4%, up 3.2% year-on-year. Average disposal time has improved to 241 days (-9.4%). The Criminal bench under Justice Vikram Rathore has the highest throughput, while Justice Meera Krishnan's family matters bench shows a growing backlog of 142 cases — I'd suggest two additional sitting days there.";
  }
  if (q.includes("case") || q.includes("search") || q.includes("find")) {
    return "I can run a semantic search across 142,630 pending cases, orders and cause lists. Try describing the case you're looking for in plain language — for example \"the arbitration matter involving Infotech Solutions about interim relief\" — and I'll surface the closest matches with confidence scores.";
  }
  if (q.includes("translate") || q.includes("language")) {
    return "Order summaries are auto-translated into all 12 scheduled Indian languages with 88–99% confidence. The latest order for CS(OS) 1188/2024 has been published in Hindi, Tamil, Bengali and 9 more languages, and a voice summary in English and Hindi was generated for the citizen portal.";
  }
  return "I'm NyayaFlow's judicial assistant. I can help with smart scheduling, conflict detection, case statistics, order summarisation, translation and semantic case search. What would you like to explore?";
}
