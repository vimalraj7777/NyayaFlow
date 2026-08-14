import type {
  ActivityItem,
  Case,
  CourtUtilizationPoint,
  DashboardMetrics,
  Hearing,
  JudgeWorkloadPoint,
  NotificationItem,
  Order,
  ScheduleConflict,
  TimeSeriesPoint,
  Translation,
} from "@/lib/types";
import { CASE_TITLES, COURTROOMS, COURTS, JUDGES, LAWYERS } from "@/lib/mock/seeds";
import { daysFromNow, todayISO } from "@/lib/utils";

const CASE_TYPES = ["CONSTITUTIONAL", "CIVIL", "CRIMINAL", "FAMILY", "TAX", "LABOUR", "COMMERCIAL"] as const;

function seeded(seed: string | number): number {
  const s = String(seed);
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) / 4294967295;
}

function pick<T>(arr: readonly T[], n: string | number): T {
  return arr[Math.floor(seeded(n) * arr.length) % arr.length];
}

function caseNumbers(): string[] {
  const types = ["WP(C)", "CRL.A", "CIV", "CS(OS)", "MAT.APP", "ITA", "ARB.P", "FAO"];
  const out: string[] = [];
  for (let i = 0; i < 48; i++) {
    const t = types[i % types.length];
    const year = 2024 + (i % 2);
    out.push(`${t} ${1000 + i * 37}/${year}`);
  }
  return out;
}

const PARTY_NAMES = [
  "State of Delhi",
  "Union of India",
  "Infotech Solutions Pvt. Ltd.",
  "Greenvalley Developers",
  "Rajendra Prasad",
  "Meena Kumari",
  "Bharat Petroleum Ltd.",
  "Sunrise Traders",
  "Arvind Singhania",
  "Kaveri Textiles",
  "Northern Railways",
  "Apex Insurance Ltd.",
];

export function generateCases(): Case[] {
  const nums = caseNumbers();
  return CASE_TYPES.flatMap((type, typeIdx) =>
    Array.from({ length: 6 }, (_, i) => {
      const idx = typeIdx * 6 + i;
      const judge = pick(JUDGES, `${type}-${idx}`);
      const title = CASE_TITLES[type][i % CASE_TITLES[type].length];
      const filedOffset = -30 - Math.floor(seeded(`${type}-${i}-f`) * 900);
      const priority = (["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const)[Math.floor(seeded(`${type}-${i}-p`) * 4)];
      const disposed = seeded(`${type}-${i}-d`) > 0.55;
      return {
        id: `case_${idx + 1}`,
        caseNumber: nums[idx % nums.length],
        title,
        parties: {
          petitioner: PARTY_NAMES[Math.floor(seeded(`${type}-${i}-a`) * PARTY_NAMES.length)],
          respondent: PARTY_NAMES[Math.floor(seeded(`${type}-${i}-b`) * PARTY_NAMES.length)],
        },
        type,
        status: disposed ? "DISPOSED" : i % 4 === 0 ? "HEARING" : "PENDING",
        priority,
        judgeId: judge.id,
        lawyerIds: [pick(LAWYERS, `${type}-${i}-l1`).id, pick(LAWYERS, `${type}-${i}-l2`).id],
        courtId: judge.courtId,
        nextHearing: disposed ? undefined : daysFromNow(Math.floor(seeded(`${type}-${i}-n`) * 30) + 1),
        filedAt: daysFromNow(filedOffset),
        lastHearingAt: disposed ? daysFromNow(-Math.floor(seeded(`${type}-${i}-lh`) * 20) - 1) : daysFromNow(-Math.floor(seeded(`${type}-${i}-lh2`) * 21) - 2),
        predictedDurationMins: 25 + Math.floor(seeded(`${type}-${i}-dur`) * 120),
        stages: [
          { label: "Filing", status: "COMPLETE", date: daysFromNow(filedOffset) },
          { label: "Admission", status: "COMPLETE", date: daysFromNow(filedOffset + 15) },
          { label: "Pleadings", status: disposed ? "COMPLETE" : "ACTIVE", date: disposed ? daysFromNow(-10) : undefined },
          { label: "Arguments", status: disposed ? "COMPLETE" : "PENDING" },
          { label: "Judgment", status: disposed ? "COMPLETE" : "PENDING" },
        ],
        tags: ["video-conference", "mature", "priority-2"],
        riskScore: Math.round(seeded(`${type}-${i}-risk`) * 100),
        summary: `${title} between ${PARTY_NAMES[i]} and ${PARTY_NAMES[i + 1] ?? "the State"} — issues relate to ${type.toLowerCase()} law interpretation.`,
      };
    }),
  );
}

export function generateHearings(cases: Case[], date = todayISO()): Hearing[] {
  const relevant = cases.filter((c) => c.status !== "DISPOSED").slice(0, 18);
  const times = ["10:00", "10:45", "11:30", "12:15", "14:00", "14:45", "15:30", "16:15"];
  return relevant.map((c, i) => {
    const judge = JUDGES.find((j) => j.id === c.judgeId)!;
    const room = COURTROOMS[i % COURTROOMS.length];
    const status: Hearing["status"] = i < 3 ? "SCHEDULED" : i < 6 ? "IN_PROGRESS" : "SCHEDULED";
    return {
      id: `hr_${i + 1}`,
      caseId: c.id,
      caseNumber: c.caseNumber,
      title: c.title,
      judgeId: judge.id,
      judgeName: `${judge.honorific} ${judge.name}`,
      courtroom: room.name,
      date,
      time: times[i % times.length],
      durationMins: c.predictedDurationMins ?? 45,
      type: c.type,
      priority: c.priority,
      status,
      conflict: seeded(`conflict-${i}`) > 0.82,
      involvedParties: [c.parties.petitioner, c.parties.respondent],
    };
  });
}

export function generateOrders(cases: Case[]): Order[] {
  const nums = caseNumbers();
  return Array.from({ length: 8 }, (_, i) => {
    const c = cases[i * 2];
    const judge = JUDGES.find((j) => j.id === c.judgeId)!;
    const type = (["INTERIM", "DIRECTION", "ADJOURNMENT", "APPOINTMENT", "FINAL"] as const)[i % 5];
    const riskLevel = (["LOW", "MEDIUM", "HIGH"] as const)[Math.floor(seeded(`ord-${i}`) * 3)];
    return {
      id: `ord_${i + 1}`,
      caseNumber: nums[i * 3 % nums.length],
      caseTitle: c.title,
      judgeId: judge.id,
      judgeName: `${judge.honorific} ${judge.name}`,
      date: daysFromNow(-i),
      type,
      originalText: `After hearing learned counsel for the parties and perusing the records, this court makes the following order...`,
      aiSummary: `The court considered the submissions on ${c.title.toLowerCase()}. The next hearing was scheduled and directions were issued to the parties for compliance before the next date.`,
      keyFindings: [
        "Contentions on maintainability were recorded",
        "No prejudice found in granting interim relief at this stage",
        "Parties directed to preserve status quo on the subject matter",
      ],
      directions: [
        "Counsel for the respondent to file a counter affidavit within two weeks",
        "Petitioner to supply copies of additional documents before next hearing",
        "Matter listed for directions on the next date of hearing",
      ],
      nextHearing: daysFromNow(12 + i),
      deadlines: [
        { label: "Counter affidavit", date: daysFromNow(14 + i), status: "PENDING" },
        { label: "Document exchange", date: daysFromNow(10 + i), status: "PENDING" },
      ],
      risk: {
        level: riskLevel,
        reason: riskLevel === "HIGH" ? "Multiple adjournments observed" : "Routine procedural directions",
      },
      status: (["REVIEW", "PUBLISHED", "SENT", "DRAFT"] as const)[i % 4],
    };
  });
}

export function generateConflicts(cases: Case[]): ScheduleConflict[] {
  const judges = [JUDGES[0], JUDGES[1], JUDGES[2]];
  return [
    {
      id: "cf_1",
      type: "JUDGE_OVERLAP",
      severity: "HIGH",
      description: `${judges[0].name} has two hearings at the same time slot (11:30 AM) in Courtroom 3.`,
      entities: [{ id: judges[0].id, name: judges[0].name, type: "JUDGE" }],
      suggestion: "Shift CRL.A 782/2024 to 4:00 PM slot in Courtroom 5.",
      date: todayISO(),
    },
    {
      id: "cf_2",
      type: "LAWYER_OVERLAP",
      severity: "CRITICAL",
      description: "Advocate Karan Mehta is booked in two concurrent hearings in different courtrooms.",
      entities: [{ id: LAWYERS[0].id, name: LAWYERS[0].name, type: "LAWYER" }],
      suggestion: "Move the second matter to 3:30 PM or assign junior counsel.",
      date: todayISO(),
    },
    {
      id: "cf_3",
      type: "COURTROOM_OVERLAP",
      severity: "MEDIUM",
      description: "Courtroom 4 is double-booked for 2:00 PM while courtroom 2 is free.",
      entities: [{ id: COURTROOMS[3].id, name: COURTROOMS[3].name, type: "COURTROOM" }],
      suggestion: "Reassign the 2:00 PM matter to Courtroom 2.",
      date: todayISO(),
    },
    {
      id: "cf_4",
      type: "UNREALISTIC_BACKLOG",
      severity: "HIGH",
      description: `${judges[1].name} has a backlog of 142 cases; expected disposal time exceeds statutory limits.`,
      entities: [{ id: judges[1].id, name: judges[1].name, type: "JUDGE" }],
      suggestion: "Allocate two additional sitting days for this court's criminal matters.",
      date: todayISO(),
    },
  ];
}

export function generateActivities(): ActivityItem[] {
  const templates: [string, string, ActivityItem["type"]][] = [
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
    actor: pick(JUDGES, `actor-${i}`).name,
    actorRole: i % 3 === 0 ? "JUDGE" : i % 3 === 1 ? "ADMIN" : "STAFF",
    action,
    target,
    timestamp: daysFromNow(-i),
    type,
  }));
}

export function generateNotifications(): NotificationItem[] {
  return [
    { id: "n1", type: "CONFLICT", title: "Conflict detected", description: "Courtroom 4 double-booked at 2:00 PM", time: "12m ago", read: false, href: "/cause-list/scheduler" },
    { id: "n2", type: "ORDER", title: "Order summary ready for review", description: "CS(OS) 1188/2024 — interim order", time: "38m ago", read: false, href: "/orders" },
    { id: "n3", type: "HEARING", title: "Next hearing in 24 hours", description: "WP(C) 4521/2025 — 11:30 AM, Courtroom 3", time: "1h ago", read: false, href: "/cause-list" },
    { id: "n4", type: "TRANSLATION", title: "Translations published", description: "Order now available in 12 languages", time: "3h ago", read: true, href: "/orders" },
    { id: "n5", type: "SYSTEM", title: "Cause list published", description: "Tomorrow's cause list is live for 6 courtrooms", time: "5h ago", read: true, href: "/cause-list" },
    { id: "n6", type: "REMINDER", title: "Deadline approaching", description: "Counter affidavit due for CRL.A 782/2024", time: "1d ago", read: true, href: "/orders" },
  ];
}

function timeSeries(): TimeSeriesPoint[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - 11 + i);
    const month = d.toLocaleDateString("en-IN", { month: "short" });
    const base = 820 - i * 14;
    const filed = Math.round(base + seeded(`ts-f-${i}`) * 180);
    const disposed = Math.round(base * 0.82 + seeded(`ts-d-${i}`) * 160);
    return {
      date: month,
      filed,
      disposed,
      pending: Math.round(base * 6 + seeded(`ts-p-${i}`) * 300),
    };
  });
}

export function generateDashboardMetrics(): DashboardMetrics {
  const cases = generateCases();
  const hearingsToday = generateHearings(cases);
  const orders = generateOrders(cases);
  const conflicts = generateConflicts(cases);
  const activities = generateActivities();

  const judgeWorkload: JudgeWorkloadPoint[] = JUDGES.slice(0, 6).map((j, i) => ({
    judgeId: j.id,
    judgeName: `${j.honorific} ${j.name}`,
    pending: 120 + Math.round(seeded(`jw-${i}`) * 220),
    disposed30: 22 + Math.round(seeded(`jd-${i}`) * 40),
    workloadIndex: Math.round(55 + seeded(`jwi-${i}`) * 45),
    avgTimeMins: 30 + Math.round(seeded(`jat-${i}`) * 70),
    utilization: Math.round(55 + seeded(`ju-${i}`) * 40),
  }));

  const courtUtilization: CourtUtilizationPoint[] = COURTROOMS.map((r, i) => ({
    courtroom: r.name,
    utilization: Math.round(45 + seeded(`cu-${i}`) * 55),
    hours: Math.round(3 + seeded(`ch-${i}`) * 4),
  }));

  const caseTypes = [
    { label: "Criminal", value: 34 },
    { label: "Civil", value: 26 },
    { label: "Constitutional", value: 12 },
    { label: "Commercial", value: 11 },
    { label: "Family", value: 8 },
    { label: "Tax", value: 6 },
    { label: "Labour", value: 3 },
  ];

  return {
    pendingCases: 142630,
    pendingDelta: -2.4,
    todayHearings: hearingsToday.length,
    todayHearingsDelta: 8.1,
    activeJudges: JUDGES.length,
    disposalRate: 82.4,
    disposalDelta: 3.2,
    avgDisposalDays: 241,
    avgDisposalDelta: -9.4,
    ordersAwaitingReview: orders.filter((o) => o.status === "REVIEW").length,
    translationsToday: generateTranslations().length,
    litigantEngagement: (() => {
      const all = generateNotifications();
      return Math.round((all.filter((n) => n.read).length / Math.max(all.length, 1)) * 100);
    })(),
    caseTypes,
    judgeWorkload,
    courtUtilization,
    disposalTrend: timeSeries(),
    hearingsToday,
    activities,
    conflicts,
    recentOrders: orders,
    riskBreakdown: [
      { label: "Low", value: 62 },
      { label: "Medium", value: 27 },
      { label: "High", value: 11 },
    ],
  };
}

export function generateTranslations(): Translation[] {
  const languages = [
    { name: "Hindi", code: "hi", speakers: "601M" },
    { name: "Bengali", code: "bn", speakers: "98M" },
    { name: "Telugu", code: "te", speakers: "96M" },
    { name: "Marathi", code: "mr", speakers: "83M" },
    { name: "Tamil", code: "ta", speakers: "79M" },
    { name: "Gujarati", code: "gu", speakers: "62M" },
    { name: "Kannada", code: "kn", speakers: "61M" },
    { name: "Malayalam", code: "ml", speakers: "38M" },
    { name: "Odia", code: "or", speakers: "37M" },
    { name: "Punjabi", code: "pa", speakers: "34M" },
    { name: "Assamese", code: "as", speakers: "16M" },
    { name: "Urdu", code: "ur", speakers: "68M" },
  ];
  return languages.map((l, i) => ({
    language: l.name,
    languageCode: l.code,
    title: `सारांश आदेश — ${l.name}`,
    body: `इस न्यायालय ने मामले की सुनवाई के बाद निम्न निर्देश जारी किए हैं। पक्षकारों को अगली सुनवाई से पहले आवश्यक दस्तावेज प्रस्तुत करने का निर्देश दिया गया है। अगली सुनवाई की तिथि निर्धारित कर दी गई है।`,
    status: i === 0 ? "PROCESSING" : "COMPLETE",
    confidence: Math.round(88 + seeded(`tr-${i}`) * 11),
  }));
}

export const CUSTOM_COURTS = COURTS.map((c) => ({ ...c }));
export const CUSTOM_JUDGES = JUDGES.map((j) => ({ ...j }));
export const CUSTOM_LAWYERS = LAWYERS.map((l) => ({ ...l }));
export const CUSTOM_COURTROOMS = COURTROOMS.map((r) => ({ ...r }));

const ADMIN_USERS: Array<{
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "JUDGE" | "LAWYER" | "LITIGANT" | "STAFF";
  title: string;
  court: string;
}> = [
  { id: "u1", name: "Ananya Sharma", email: "a.sharma@hc-delhi.nic.in", role: "JUDGE", title: "Justice, High Court of Delhi", court: "hc_delhi" },
  { id: "u2", name: "Vikram Rathore", email: "v.rathore@hc-delhi.nic.in", role: "JUDGE", title: "Justice, High Court of Delhi", court: "hc_delhi" },
  { id: "u3", name: "Meera Krishnan", email: "m.krishnan@hc-delhi.nic.in", role: "JUDGE", title: "Justice, High Court of Delhi", court: "hc_delhi" },
  { id: "u4", name: "Rohit Malhotra", email: "r.malhotra@hc-delhi.nic.in", role: "JUDGE", title: "Justice, High Court of Delhi", court: "hc_delhi" },
  { id: "u5", name: "Karan Mehta", email: "karan@mehtaassociates.in", role: "LAWYER", title: "Senior Advocate, Mehta & Associates", court: "hc_delhi" },
  { id: "u6", name: "Shreya Iyer", email: "shreya@iyerchambers.in", role: "LAWYER", title: "Advocate, Iyer Chambers", court: "hc_delhi" },
  { id: "u7", name: "Aditya Rao", email: "aditya@raolaw.in", role: "LAWYER", title: "Advocate, Rao Law Partners", court: "hc_delhi" },
  { id: "u8", name: "Nandini Ghosh", email: "nandini@ghoshco.in", role: "LAWYER", title: "Advocate, Ghosh & Co.", court: "hc_delhi" },
  { id: "u9", name: "S. Balasubramanian", email: "s.bala@supremecourt.nic.in", role: "JUDGE", title: "Justice, Supreme Court of India", court: "sc" },
  { id: "u10", name: "Priya Deshmukh", email: "p.deshmukh@hc-bombay.nic.in", role: "JUDGE", title: "Justice, High Court of Bombay", court: "hc_bombay" },
  { id: "u11", name: "Ramesh Kulkarni", email: "ramesh.kulkarni@nic.in", role: "STAFF", title: "Court Master, Delhi HC", court: "hc_delhi" },
  { id: "u12", name: "Farhan Ali", email: "f.ali@dc-central.nic.in", role: "JUDGE", title: "Judge, District Court — Central", court: "dc_central" },
  { id: "u13", name: "Divya Menon", email: "d.menon@dc-central.nic.in", role: "JUDGE", title: "Judge, District Court — Central", court: "dc_central" },
  { id: "u14", name: "Sana Khan", email: "sana@khanpartners.in", role: "LAWYER", title: "Advocate, Khan & Partners", court: "hc_delhi" },
  { id: "u15", name: "Rajendra Prasad", email: "rajendra.prasad@gmail.com", role: "LITIGANT", title: "Litigant", court: "hc_delhi" },
  { id: "u16", name: "Meena Kumari", email: "meena.kumari@gmail.com", role: "LITIGANT", title: "Litigant", court: "hc_delhi" },
  { id: "u17", name: "Ishaan Verma", email: "ishaan@vermalaw.in", role: "LAWYER", title: "Advocate, Verma Law Chambers", court: "hc_delhi" },
  { id: "u18", name: "Tanvi Joshi", email: "tanvi@joshiassociates.in", role: "LAWYER", title: "Advocate, Joshi Associates", court: "hc_delhi" },
];

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "JUDGE" | "LAWYER" | "LITIGANT" | "STAFF";
  title: string;
  courtId: string;
  twoFactorEnabled: boolean;
  lastActiveAt: string;
  createdAt: string;
  status: "ACTIVE" | "SUSPENDED";
  mfaRecoveryCodesLeft: number;
}

export function generateUsers(): AdminUser[] {
  return ADMIN_USERS.map((u, i) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    title: u.title,
    courtId: u.court,
    twoFactorEnabled: seeded(`mfa-${i}`) > 0.35,
    lastActiveAt: daysFromNow(-Math.floor(seeded(`act-${i}`) * 3)),
    createdAt: daysFromNow(-60 - Math.floor(seeded(`crt-${i}`) * 700)),
    status: seeded(`st-${i}`) > 0.94 ? "SUSPENDED" : "ACTIVE",
    mfaRecoveryCodesLeft: Math.floor(seeded(`rec-${i}`) * 9),
  }));
}

export interface AuditEntry {
  id: string;
  actor: string;
  actorRole: string;
  action: string;
  resource: string;
  ip: string;
  timestamp: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  status: "SUCCESS" | "FAILED";
}

export function generateAuditLogs(): AuditEntry[] {
  const actions = [
    ["Exported case report", "reports/pendency"],
    ["Updated user role", "users/u5"],
    ["Generated order summary", "orders/WP(C) 4521/2025"],
    ["Published translation batch", "translations/orders-2026-02"],
    ["Failed sign-in attempt", "auth/session"],
    ["Modified courtroom schedule", "schedule/courtroom-3"],
    ["Approved AI rescheduling", "schedule/ai-batch-119"],
    ["Downloaded audit log", "audit/export"],
    ["Deleted stale session", "auth/sessions"],
    ["Changed permission group", "rbac/staff-group"],
  ];
  return actions.map(([action, resource], i) => ({
    id: `a${1000 + i}`,
    actor: ADMIN_USERS[i % ADMIN_USERS.length].name,
    actorRole: ADMIN_USERS[i % ADMIN_USERS.length].role,
    action,
    resource,
    ip: `10.20.${Math.floor(seeded(`ip-${i}`) * 255)}.${Math.floor(seeded(`ip2-${i}`) * 255)}`,
    timestamp: daysFromNow(-Math.floor(seeded(`ts-${i}`) * 14)),
    severity: i % 7 === 3 ? "CRITICAL" : i % 3 === 0 ? "WARNING" : "INFO",
    status: i % 5 === 4 ? "FAILED" : "SUCCESS",
  }));
}
