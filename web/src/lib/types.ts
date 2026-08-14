export type Role = "SUPER_ADMIN" | "ADMIN" | "JUDGE" | "LAWYER" | "LITIGANT" | "STAFF";

export type CaseStatus = "PENDING" | "ADJOURNED" | "DISPOSED" | "HEARING" | "TRANSFERRED";
export type CaseType = "CIVIL" | "CRIMINAL" | "FAMILY" | "CONSTITUTIONAL" | "TAX" | "LABOUR" | "COMMERCIAL";
export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  title?: string;
  courtId?: string;
  phone?: string;
  twoFactorEnabled: boolean;
  lastActiveAt: string;
  createdAt: string;
  status: "ACTIVE" | "SUSPENDED";
}

export interface Judge {
  id: string;
  name: string;
  honorific: string;
  courtId: string;
  specialization: CaseType[];
  availability: DayAvailability[];
  experienceYears: number;
  pendingCases: number;
  avgDisposalDays: number;
  workloadIndex: number;
  casesToday: number;
}

export interface DayAvailability {
  day: number;
  slots: { start: string; end: string }[];
}

export interface Courtroom {
  id: string;
  name: string;
  courtId: string;
  floor: number;
  capacity: number;
  equipment: string[];
  isAvailable: boolean;
}

export interface Court {
  id: string;
  name: string;
  shortName: string;
  city: string;
  state: string;
  type: "SC" | "HC" | "DISTRICT" | "TRIBUNAL";
  judges: number;
  pendingCases: number;
  disposalRate: number;
  utilization: number;
}

export interface Case {
  id: string;
  caseNumber: string;
  title: string;
  parties: { petitioner: string; respondent: string };
  type: CaseType;
  status: CaseStatus;
  priority: Priority;
  judgeId: string;
  lawyerIds: string[];
  courtId: string;
  nextHearing?: string;
  filedAt: string;
  lastHearingAt?: string;
  predictedDurationMins?: number;
  stages: CaseStage[];
  tags: string[];
  riskScore: number;
  summary?: string;
}

export interface CaseStage {
  label: string;
  status: "COMPLETE" | "ACTIVE" | "PENDING";
  date?: string;
}

export interface Hearing {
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
  priority: Priority;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "ADJOURNED";
  conflict?: boolean;
  involvedParties: string[];
}

export interface Order {
  id: string;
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
  deadlines?: Deadline[];
  risk: { level: "LOW" | "MEDIUM" | "HIGH"; reason: string };
  status: "DRAFT" | "REVIEW" | "PUBLISHED" | "SENT";
}

export interface Deadline {
  label: string;
  date: string;
  status: "PENDING" | "COMPLIED" | "OVERDUE";
}

export interface NotificationItem {
  id: string;
  type: "HEARING" | "ORDER" | "CONFLICT" | "REMINDER" | "SYSTEM" | "TRANSLATION";
  title: string;
  description: string;
  time: string;
  read: boolean;
  href: string;
}

export interface ApiNotification {
  id: string;
  type: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  href?: string;
}

export interface Lawyer {
  id: string;
  name: string;
  city: string;
  pendingCases: number;
}

export interface AudioFile {
  id: string;
  orderId: string;
  languageCode: string;
  status: "QUEUED" | "READY" | "FAILED";
  provider: string;
  url: string;
  durationSec?: number;
  note?: string;
  createdAt: string;
}

export interface SystemServiceStatus {
  status: "operational" | "degraded" | "unavailable";
  detail: string;
  checkedAt: string;
}

export type SystemHealth = Record<string, SystemServiceStatus>;

export interface ScheduleConflict {
  id: string;
  type: "JUDGE_OVERLAP" | "LAWYER_OVERLAP" | "COURTROOM_OVERLAP" | "UNREALISTIC_BACKLOG";
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  description: string;
  entities: { id: string; name: string; type: "JUDGE" | "LAWYER" | "COURTROOM" }[];
  suggestion: string;
  date: string;
}

export interface ScheduledItem {
  id: string;
  hearing: Hearing;
  start: number;
  end: number;
}

export interface AnalyticsSeries {
  label: string;
  value: number;
}

export interface TimeSeriesPoint {
  date: string;
  filed: number;
  disposed: number;
  pending: number;
}

export interface JudgeWorkloadPoint {
  judgeId: string;
  judgeName: string;
  pending: number;
  disposed30: number;
  workloadIndex: number;
  avgTimeMins: number;
  utilization: number;
}

export interface CourtUtilizationPoint {
  courtroom: string;
  utilization: number;
  hours: number;
}

export interface ActivityItem {
  id: string;
  actor: string;
  actorRole: Role;
  action: string;
  target: string;
  timestamp: string;
  type: "SCHEDULING" | "ORDER" | "SYSTEM" | "TRANSLATION" | "USER" | "AUDIT";
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  speakers: string;
  enabled: boolean;
}

export interface Translation {
  language: string;
  languageCode: string;
  title: string;
  body: string;
  status: "COMPLETE" | "PROCESSING";
  confidence: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  citations?: { label: string; href: string }[];
}

export interface DashboardMetrics {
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
  caseTypes: AnalyticsSeries[];
  judgeWorkload: JudgeWorkloadPoint[];
  courtUtilization: CourtUtilizationPoint[];
  disposalTrend: TimeSeriesPoint[];
  hearingsToday: Hearing[];
  activities: ActivityItem[];
  conflicts: ScheduleConflict[];
  recentOrders: Order[];
  riskBreakdown: AnalyticsSeries[];
}
