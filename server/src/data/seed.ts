// Deterministic mock data runtime.
// Mirrors web/src/lib/mock/* so the API and UI stay in sync when USE_MOCK=true.
//
// NOTE: seeded demo users carry a REAL bcrypt hash (never a "demo:" bypass)
// so password verification follows exactly the same path as the database
// runtime. Their credentials are DEV_DEMO_PASSWORD / "nyayaflow123" and every
// demo account is clearly a synthetic demo record — never a real person.

import bcrypt from "bcryptjs";
import { config } from "../config.js";

export type Role = "SUPER_ADMIN" | "ADMIN" | "JUDGE" | "LAWYER" | "LITIGANT" | "STAFF";

export interface SeedUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  title: string;
  courtId: string;
  phone?: string;
  twoFactorEnabled: boolean;
  status: "ACTIVE" | "SUSPENDED";
  lastActiveAt: string;
  createdAt: string;
}

export interface SeedCase {
  id: string;
  caseNumber: string;
  title: string;
  parties: { petitioner: string; respondent: string };
  type: string;
  status: "PENDING" | "ADJOURNED" | "DISPOSED" | "HEARING" | "TRANSFERRED";
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  judgeId: string;
  judgeName: string;
  lawyerIds: string[];
  courtId: string;
  nextHearing?: string;
  filedAt: string;
  lastHearingAt?: string;
  riskScore: number;
  summary?: string;
}

export interface SeedHearing {
  id: string;
  caseId: string;
  caseNumber: string;
  title: string;
  judgeId: string;
  judgeName: string;
  courtroom: string;
  date: string;
  time: string;
  durationMins: number;
  type: string;
  priority: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "ADJOURNED";
  conflict?: boolean;
  involvedParties: string[];
}

export interface SeedOrder {
  id: string;
  caseId: string;
  caseNumber: string;
  caseTitle: string;
  judgeId: string;
  judgeName: string;
  date: string;
  type: "INTERIM" | "FINAL" | "ADJOURNMENT" | "DIRECTION" | "APPOINTMENT";
  originalText: string;
  aiSummary: string;
  keyFindings: string[];
  directions: string[];
  nextHearing?: string;
  deadlines: { label: string; date: string; status: "PENDING" | "COMPLIED" | "OVERDUE" }[];
  risk: { level: "LOW" | "MEDIUM" | "HIGH"; reason: string };
  status: "DRAFT" | "REVIEW" | "PUBLISHED" | "SENT";
}

export interface SeedTranslation {
  language: string;
  languageCode: string;
  title: string;
  body: string;
  status: "COMPLETE" | "PROCESSING";
  confidence: number;
}

export interface SeedConflict {
  id: string;
  type: "JUDGE_OVERLAP" | "LAWYER_OVERLAP" | "COURTROOM_OVERLAP" | "UNREALISTIC_BACKLOG";
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  description: string;
  entities: { id: string; name: string; type: "JUDGE" | "LAWYER" | "COURTROOM" }[];
  suggestion: string;
  date: string;
}

export interface SeedNotification {
  id: string;
  type: "HEARING" | "ORDER" | "CONFLICT" | "REMINDER" | "SYSTEM" | "TRANSLATION";
  title: string;
  description: string;
  time: string;
  read: boolean;
  href: string;
  userId?: string;
}

export interface SeedAuditEntry {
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

export interface SeedMetrics {
  pendingCases: number;
  pendingDelta: number;
  todayHearings: number;
  todayHearingsDelta: number;
  activeJudges: number;
  disposalRate: number;
  disposalDelta: number;
  avgDisposalDays: number;
  avgDisposalDelta: number;
  ordersAwaitingReview: number;
  translationsToday: number;
  litigantEngagement: number;
  caseTypes: { label: string; value: number }[];
  disposalTrend: { date: string; filed: number; disposed: number; pending: number }[];
  riskBreakdown: { label: string; value: number }[];
}

const JUDGES: { id: string; name: string; honorific: string; courtId: string; specialization: string[]; experienceYears: number }[] = [
  { id: "j1", name: "Ananya Sharma", honorific: "Justice", courtId: "hc_delhi", specialization: ["CONSTITUTIONAL", "CIVIL"], experienceYears: 24 },
  { id: "j2", name: "Vikram Rathore", honorific: "Justice", courtId: "hc_delhi", specialization: ["CRIMINAL", "COMMERCIAL"], experienceYears: 19 },
  { id: "j3", name: "Meera Krishnan", honorific: "Justice", courtId: "hc_delhi", specialization: ["FAMILY", "CIVIL"], experienceYears: 22 },
  { id: "j4", name: "Rohit Malhotra", honorific: "Justice", courtId: "hc_delhi", specialization: ["TAX", "COMMERCIAL"], experienceYears: 17 },
  { id: "j5", name: "Priya Deshmukh", honorific: "Justice", courtId: "hc_bombay", specialization: ["CRIMINAL"], experienceYears: 21 },
  { id: "j6", name: "Arjun Nair", honorific: "Justice", courtId: "hc_karnataka", specialization: ["LABOUR", "CIVIL"], experienceYears: 18 },
  { id: "j7", name: "S. Balasubramanian", honorific: "Justice", courtId: "sc", specialization: ["CONSTITUTIONAL"], experienceYears: 27 },
  { id: "j8", name: "Farhan Ali", honorific: "Judge", courtId: "dc_central", specialization: ["CRIMINAL", "CIVIL"], experienceYears: 14 },
  { id: "j9", name: "Divya Menon", honorific: "Judge", courtId: "dc_central", specialization: ["FAMILY", "LABOUR"], experienceYears: 12 },
];

const LAWYERS: { id: string; name: string; firm: string; specialization: string; cases: number }[] = [
  { id: "l1", name: "Karan Mehta", firm: "Mehta & Associates", specialization: "Constitutional Law", cases: 34 },
  { id: "l2", name: "Shreya Iyer", firm: "Iyer Chambers", specialization: "Commercial Litigation", cases: 27 },
  { id: "l3", name: "Aditya Rao", firm: "Rao Law Partners", specialization: "Criminal Defense", cases: 41 },
  { id: "l4", name: "Nandini Ghosh", firm: "Ghosh & Co.", specialization: "Family Law", cases: 22 },
  { id: "l5", name: "Rahul Kapoor", firm: "Kapoor Legal", specialization: "Tax Litigation", cases: 18 },
  { id: "l6", name: "Tanvi Joshi", firm: "Joshi Associates", specialization: "Employment & Labour", cases: 25 },
  { id: "l7", name: "Ishaan Verma", firm: "Verma Law Chambers", specialization: "Corporate & Commercial", cases: 30 },
  { id: "l8", name: "Sana Khan", firm: "Khan & Partners", specialization: "Civil Litigation", cases: 19 },
];

const COURTROOMS = [
  { id: "cr1", name: "Courtroom 1", courtId: "hc_delhi", floor: 3, capacity: 60 },
  { id: "cr2", name: "Courtroom 2", courtId: "hc_delhi", floor: 3, capacity: 45 },
  { id: "cr3", name: "Courtroom 3", courtId: "hc_delhi", floor: 4, capacity: 50 },
  { id: "cr4", name: "Courtroom 4", courtId: "hc_delhi", floor: 4, capacity: 35 },
  { id: "cr5", name: "Courtroom 5", courtId: "hc_delhi", floor: 5, capacity: 40 },
  { id: "cr6", name: "Courtroom 6", courtId: "hc_delhi", floor: 5, capacity: 30 },
];

const COURTS = [
  { id: "sc", name: "Supreme Court of India", shortName: "SC", city: "New Delhi", state: "Delhi", type: "SC", judges: 34, pendingCases: 78214, disposalRate: 79.2, utilization: 87 },
  { id: "hc_delhi", name: "High Court of Delhi", shortName: "HC-Delhi", city: "New Delhi", state: "Delhi", type: "HC", judges: 60, pendingCases: 142630, disposalRate: 82.4, utilization: 84 },
  { id: "hc_bombay", name: "High Court of Bombay", shortName: "HC-Bombay", city: "Mumbai", state: "Maharashtra", type: "HC", judges: 94, pendingCases: 410215, disposalRate: 76.8, utilization: 79 },
  { id: "hc_karnataka", name: "High Court of Karnataka", shortName: "HC-Karnataka", city: "Bengaluru", state: "Karnataka", type: "HC", judges: 62, pendingCases: 287104, disposalRate: 81.1, utilization: 82 },
  { id: "dc_central", name: "District Court — Central Delhi", shortName: "DC-Central", city: "New Delhi", state: "Delhi", type: "DISTRICT", judges: 88, pendingCases: 196540, disposalRate: 74.6, utilization: 71 },
];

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

const CASE_TITLES: Record<string, string[]> = {
  CONSTITUTIONAL: ["Writ petition challenging validity of Section 66A", "Matter relating to privacy safeguards in digital services law", "Public interest litigation on air quality"],
  CIVIL: ["Specific performance of agreement to sell", "Recovery of possession and mesne profits", "Partition suit of ancestral property"],
  CRIMINAL: ["Criminal appeal against conviction under NDPS Act", "Anticipatory bail in economic offences matter", "Appeal against acquittal in cheque dishonour case"],
  FAMILY: ["Divorce and ancillary proceedings", "Custody dispute of minor children", "Maintenance proceedings under Section 125"],
  TAX: ["Appeal against reassessment order", "GST input tax credit dispute", "Income tax appeal on capital gains"],
  LABOUR: ["Industrial dispute on wrongful termination", "Bonus and gratuity computation challenge", "Regularisation of contract workers"],
  COMMERCIAL: ["Arbitration application under Section 11", "Shareholder oppression and mismanagement", "Trademark infringement suit"],
};

function seeded(seed: string | number): number {
  const s = String(seed);
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0) / 4294967295;
}

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoToDateOnly(iso: string): string {
  return iso.slice(0, 10);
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

export function generateSeedData() {
  const nums = caseNumbers();
  const cases: SeedCase[] = nums.map((caseNumber, i) => {
    const type = (Object.keys(CASE_TITLES)[i % Object.keys(CASE_TITLES).length]) as keyof typeof CASE_TITLES;
    const title = CASE_TITLES[type][i % CASE_TITLES[type].length];
    const statuses: SeedCase["status"][] = ["PENDING", "PENDING", "HEARING", "ADJOURNED", "DISPOSED", "TRANSFERRED"];
    const priorities: SeedCase["priority"][] = ["CRITICAL", "HIGH", "HIGH", "MEDIUM", "MEDIUM", "LOW"];
    const judge = JUDGES[i % JUDGES.length];
    const filedAt = daysFromNow(-(30 + Math.floor(seeded(`filed-${i}`) * 900)));
    return {
      id: `case-${i}`,
      caseNumber,
      title,
      parties: {
        petitioner: PARTY_NAMES[Math.floor(seeded(`${type}-${i}-a`) * PARTY_NAMES.length)],
        respondent: PARTY_NAMES[Math.floor(seeded(`${type}-${i}-b`) * PARTY_NAMES.length)],
      },
      type,
      status: statuses[i % statuses.length],
      priority: priorities[i % priorities.length],
      judgeId: judge.id,
      judgeName: judge.name,
      lawyerIds: [LAWYERS[i % LAWYERS.length].id, LAWYERS[(i + 3) % LAWYERS.length].id],
      courtId: judge.courtId,
      nextHearing: statuses[i % statuses.length] === "DISPOSED" ? undefined : daysFromNow(1 + Math.floor(seeded(`nh-${i}`) * 40)),
      filedAt,
      lastHearingAt: daysFromNow(-(1 + Math.floor(seeded(`lh-${i}`) * 30))),
      riskScore: Math.round(seeded(`${type}-${i}-risk`) * 100),
      summary: `${title} between ${PARTY_NAMES[i]} and ${PARTY_NAMES[i + 1] ?? "the State"} — issues relate to ${type.toLowerCase()} law interpretation.`,
    };
  });

  const hearings: SeedHearing[] = cases.slice(0, 24).map((c, i) => {
    const judge = JUDGES[i % JUDGES.length];
    const times = ["10:00", "10:45", "11:30", "12:15", "14:00", "14:45", "15:30", "16:15"];
    const statuses: SeedHearing["status"][] = ["SCHEDULED", "SCHEDULED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "ADJOURNED"];
    return {
      id: `h-${i}`,
      caseId: c.id,
      caseNumber: c.caseNumber,
      title: c.title,
      judgeId: judge.id,
      judgeName: judge.name,
      courtroom: COURTROOMS[i % COURTROOMS.length].name,
      date: todayISO(),
      time: times[i % times.length],
      durationMins: [30, 45, 60, 90][i % 4],
      type: ["Hearing", "Mention", "Final hearing", "Interim application"][i % 4],
      priority: c.priority,
      status: statuses[i % statuses.length],
      involvedParties: [c.parties.petitioner, c.parties.respondent],
    };
  });

  const orderTypes: SeedOrder["type"][] = ["INTERIM", "FINAL", "ADJOURNMENT", "DIRECTION", "APPOINTMENT"];
  const orders: SeedOrder[] = cases.slice(0, 10).map((c, i) => {
    const judge = JUDGES[i % JUDGES.length];
    const riskLevel = (["LOW", "MEDIUM", "HIGH"] as const)[Math.floor(seeded(`ord-${i}`) * 3)];
    return {
      id: `o-${i}`,
      caseId: c.id,
      caseNumber: c.caseNumber,
      caseTitle: c.title,
      judgeId: judge.id,
      judgeName: judge.name,
      date: daysFromNow(-(i % 7)),
      type: orderTypes[i % orderTypes.length],
      originalText: `THIS COURT after hearing the counsel made the following order: ... (signed copy attached)`,
      aiSummary: `The Court heard the parties and directed that the interim arrangements continue. The respondent is to file a reply within two weeks, and the matter is listed for further hearing.`,
      keyFindings: ["Interim protection granted to the petitioner", "Status quo directed on the subject matter", "Next hearing fixed for directions"],
      directions: ["Counsel for the respondent to file a counter affidavit within two weeks", "Parties to file written submissions before the next hearing"],
      nextHearing: c.nextHearing,
      deadlines: [
        { label: "Counter affidavit", date: daysFromNow(12), status: "PENDING" as const },
        { label: "Written submissions", date: daysFromNow(20), status: "PENDING" as const },
      ],
      risk: { level: riskLevel, reason: riskLevel === "HIGH" ? "Multiple adjournments observed" : "Routine procedural directions" },
      status: (["REVIEW", "PUBLISHED", "SENT", "DRAFT"] as const)[i % 4],
    };
  });

  const translations: SeedTranslation[] = [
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
  ].map((l, i) => ({
    language: l.name,
    languageCode: l.code,
    title: `सारांश आदेश — ${l.name}`,
    body: `इस न्यायालय ने मामले की सुनवाई के बाद निम्न निर्देश जारी किए हैं। पक्षकारों को अगली सुनवाई से पहले आवश्यक दस्तावेज प्रस्तुत करने का निर्देश दिया गया है।`,
    status: i === 0 ? "PROCESSING" : "COMPLETE",
    confidence: Math.round(88 + seeded(`tr-${i}`) * 11),
  }));

  const conflicts: SeedConflict[] = [
    {
      id: "cf-1",
      type: "LAWYER_OVERLAP",
      severity: "CRITICAL",
      description: "Advocate Karan Mehta is double-booked in Courtroom 3 and Courtroom 5 at 11:30 AM.",
      entities: [{ id: "l1", name: "Karan Mehta", type: "LAWYER" }],
      suggestion: "Move CRL.A 782/2024 to the 4:00 PM slot in Courtroom 5.",
      date: todayISO(),
    },
    {
      id: "cf-2",
      type: "COURTROOM_OVERLAP",
      severity: "HIGH",
      description: "Courtroom 4 has two matters scheduled at 2:00 PM for Justice Rathore.",
      entities: [{ id: "cr4", name: "Courtroom 4", type: "COURTROOM" }],
      suggestion: "Swap CS(OS) 1188/2024 with CIV 2201/2025 to free Courtroom 4 at 2 PM.",
      date: todayISO(),
    },
    {
      id: "cf-3",
      type: "JUDGE_OVERLAP",
      severity: "MEDIUM",
      description: "Justice Meera Krishnan has overlapping final hearings across two courtrooms.",
      entities: [{ id: "j3", name: "Meera Krishnan", type: "JUDGE" }],
      suggestion: "Assign junior counsel for preliminaries in WP(C) 4521/2025.",
      date: todayISO(),
    },
  ];

  const notifications: SeedNotification[] = [
    { id: "n1", type: "CONFLICT", title: "Scheduling conflict", description: "Advocate double-booked at 11:30 AM", time: daysFromNow(0), read: false, href: "/cause-list/scheduler" },
    { id: "n2", type: "ORDER", title: "Order ready for review", description: "WP(C) 4521/2025 summary generated", time: daysFromNow(-1), read: false, href: "/orders" },
    { id: "n3", type: "TRANSLATION", title: "Translations published", description: "Batch for CS(OS) 1188/2024 in 12 languages", time: daysFromNow(-1), read: true, href: "/orders/translations" },
  ];

  const audit: SeedAuditEntry[] = [
    ["Exported case report", "reports/pendency", "INFO"],
    ["Updated user role", "users/u5", "WARNING"],
    ["Generated order summary", "orders/WP(C) 4521/2025", "INFO"],
    ["Failed sign-in attempt", "auth/session", "CRITICAL"],
    ["Approved AI rescheduling", "schedule/ai-batch-119", "INFO"],
  ].map(([action, resource, severity], i) => ({
    id: `a${1000 + i}`,
    actor: i === 3 ? "unknown" : JUDGES[i].name,
    actorRole: i === 3 ? "EXTERNAL" : "JUDGE",
    action,
    resource,
    ip: `10.20.${Math.floor(seeded(`ip-${i}`) * 255)}.${Math.floor(seeded(`ip2-${i}`) * 255)}`,
    timestamp: daysFromNow(-Math.floor(seeded(`ts-${i}`) * 14)),
    severity: severity as SeedAuditEntry["severity"],
    status: i === 3 ? "FAILED" : "SUCCESS",
  }));

  const metrics: SeedMetrics = {
    pendingCases: 142630,
    pendingDelta: -2.4,
    todayHearings: 1482,
    todayHearingsDelta: 3.1,
    activeJudges: 21,
    disposalRate: 82.4,
    disposalDelta: 3.2,
    avgDisposalDays: 241,
    avgDisposalDelta: -9.4,
    ordersAwaitingReview: 14,
    translationsToday: 128,
    litigantEngagement: 94,
    caseTypes: [
      { label: "Criminal", value: 34 },
      { label: "Civil", value: 26 },
      { label: "Constitutional", value: 12 },
      { label: "Commercial", value: 11 },
      { label: "Family", value: 8 },
      { label: "Other", value: 9 },
    ],
    disposalTrend: Array.from({ length: 12 }).map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (11 - i));
      const base = 1180 + Math.floor(seeded(`trend-${i}`) * 260);
      return {
        date: d.toISOString().slice(0, 7),
        filed: base,
        disposed: base - 40 - Math.floor(seeded(`td-${i}`) * 90),
        pending: 142000 - i * 240,
      };
    }),
    riskBreakdown: [
      { label: "Low", value: 62 },
      { label: "Medium", value: 27 },
      { label: "High", value: 11 },
    ],
  };

  return {
    users: generateUsers(),
    judges: JUDGES,
    lawyers: LAWYERS,
    courtrooms: COURTROOMS,
    courts: COURTS,
    cases,
    hearings,
    orders,
    translations,
    conflicts,
    notifications,
    audit,
    metrics,
  };
}

let usersCache: SeedUser[] | null = null;
let usersHashCache: string | null = null;

export function generateUsers(): SeedUser[] {
  if (usersCache) return usersCache;
  if (!usersHashCache) usersHashCache = bcrypt.hashSync(config.devDemoPassword, 10);
  const hash = usersHashCache;

  const rows = [
    ["u1", "Ananya Sharma", "a.sharma@hc-delhi.nic.in", "JUDGE", "Justice, High Court of Delhi", "hc_delhi", "+91 90000 00001"],
    ["u2", "Vikram Rathore", "v.rathore@hc-delhi.nic.in", "JUDGE", "Justice, High Court of Delhi", "hc_delhi", "+91 90000 00002"],
    ["u3", "Meera Krishnan", "m.krishnan@hc-delhi.nic.in", "JUDGE", "Justice, High Court of Delhi", "hc_delhi", "+91 90000 00003"],
    ["u4", "Rohit Malhotra", "r.malhotra@hc-delhi.nic.in", "JUDGE", "Justice, High Court of Delhi", "hc_delhi", "+91 90000 00004"],
    ["u5", "Karan Mehta", "karan@mehtaassociates.in", "LAWYER", "Senior Advocate, Mehta & Associates", "hc_delhi", "+91 90000 00005"],
    ["u6", "Shreya Iyer", "shreya@iyerchambers.in", "LAWYER", "Advocate, Iyer Chambers", "hc_delhi", "+91 90000 00006"],
    ["u7", "Aditya Rao", "aditya@raolaw.in", "LAWYER", "Advocate, Rao Law Partners", "hc_delhi", "+91 90000 00007"],
    ["u8", "Nandini Ghosh", "nandini@ghoshco.in", "LAWYER", "Advocate, Ghosh & Co.", "hc_delhi", "+91 90000 00008"],
    ["u9", "S. Balasubramanian", "s.bala@supremecourt.nic.in", "JUDGE", "Justice, Supreme Court of India", "sc", "+91 90000 00009"],
    ["u10", "Priya Deshmukh", "p.deshmukh@hc-bombay.nic.in", "JUDGE", "Justice, High Court of Bombay", "hc_bombay", "+91 90000 00010"],
    ["u11", "Ramesh Kulkarni", "ramesh.kulkarni@nic.in", "STAFF", "Court Master, Delhi HC", "hc_delhi", "+91 90000 00011"],
    ["u12", "Farhan Ali", "f.ali@dc-central.nic.in", "JUDGE", "Judge, District Court — Central", "dc_central", "+91 90000 00012"],
    ["u13", "Divya Menon", "d.menon@dc-central.nic.in", "JUDGE", "Judge, District Court — Central", "dc_central", "+91 90000 00013"],
    ["u14", "Sana Khan", "sana@khanpartners.in", "LAWYER", "Advocate, Khan & Partners", "hc_delhi", "+91 90000 00014"],
    ["u15", "Rajendra Prasad", "rajendra.prasad@gmail.com", "LITIGANT", "Litigant", "hc_delhi", "+91 90000 00015"],
    ["u16", "Meena Kumari", "meena.kumari@gmail.com", "LITIGANT", "Litigant", "hc_delhi", "+91 90000 00016"],
    ["u17", "Ishaan Verma", "ishaan@vermalaw.in", "LAWYER", "Advocate, Verma Law Chambers", "hc_delhi", "+91 90000 00017"],
    ["u18", "Tanvi Joshi", "tanvi@joshiassociates.in", "LAWYER", "Advocate, Joshi Associates", "hc_delhi", "+91 90000 00018"],
    ["u19", "Aisha Verma", "aisha@nyayaflow.nic.in", "SUPER_ADMIN", "Platform Administrator", "hc_delhi", "+91 90000 00019"],
    ["u20", "Dev Kapoor", "dev@nyayaflow.nic.in", "ADMIN", "System Administrator", "hc_delhi", "+91 90000 00020"],
    ["u21", "Ananya Sharma", "judge@nyayaflow.in", "JUDGE", "Justice, High Court of Delhi", "hc_delhi", "+91 90000 00021"],
    ["u22", "Karan Mehta", "lawyer@nyayaflow.in", "LAWYER", "Senior Advocate, Mehta & Associates", "hc_delhi", "+91 90000 00022"],
    ["u23", "Rajendra Prasad", "citizen@nyayaflow.in", "LITIGANT", "Litigant", "hc_delhi", "+91 90000 00023"],
    ["u24", "Priya Deshmukh", "admin@nyayaflow.in", "ADMIN", "Court Administrator", "hc_delhi", "+91 90000 00024"],
  ] as const;

  return (usersCache = rows.map(([id, name, email, role, title, courtId, phone], i) => ({
    id,
    name,
    email,
    passwordHash: hash,
    role: role as Role,
    title,
    courtId,
    phone,
    twoFactorEnabled: seeded(`mfa-${i}`) > 0.25,
    status: seeded(`st-${i}`) > 0.94 ? "SUSPENDED" : "ACTIVE",
    lastActiveAt: daysFromNow(-Math.floor(seeded(`act-${i}`) * 3)),
    createdAt: daysFromNow(-60 - Math.floor(seeded(`crt-${i}`) * 700)),
  })));
}

export { JUDGES, LAWYERS, COURTROOMS, COURTS, seeded, daysFromNow, todayISO, isoToDateOnly };
