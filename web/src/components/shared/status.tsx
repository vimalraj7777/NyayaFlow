import { Badge } from "@/components/ui/badge";
import type { CaseStatus, Priority } from "@/lib/types";

export function CaseStatusBadge({ status }: { status: CaseStatus | string }) {
  const map: Record<string, { label: string; variant: "secondary" | "success" | "warning" | "info" | "destructive" | "default" }> = {
    PENDING: { label: "Pending", variant: "secondary" },
    HEARING: { label: "In Hearing", variant: "info" },
    ADJOURNED: { label: "Adjourned", variant: "warning" },
    DISPOSED: { label: "Disposed", variant: "success" },
    TRANSFERRED: { label: "Transferred", variant: "secondary" },
  };
  const s = map[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const map: Record<Priority, { label: string; variant: "destructive" | "warning" | "default" | "secondary" }> = {
    CRITICAL: { label: "Critical", variant: "destructive" },
    HIGH: { label: "High", variant: "warning" },
    MEDIUM: { label: "Medium", variant: "default" },
    LOW: { label: "Low", variant: "secondary" },
  };
  const s = map[priority];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, { variant: "destructive" | "warning" | "default" }> = {
    CRITICAL: { variant: "destructive" },
    HIGH: { variant: "warning" },
    MEDIUM: { variant: "default" },
  };
  return <Badge variant={map[severity]?.variant ?? "default"}>{severity.charAt(0) + severity.slice(1).toLowerCase()}</Badge>;
}

export function ConfidenceBadge({ value }: { value: number }) {
  const tone = value >= 92 ? "success" : value >= 85 ? "warning" : "destructive";
  return <Badge variant={tone as "success" | "warning" | "destructive"}>{value}%</Badge>;
}
