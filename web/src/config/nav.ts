import {
  BarChart3,
  CalendarDays,
  FileText,
  Gavel,
  Landmark,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  Shield,
  Scale,
  Users,
  Languages,
  ScrollText,
  Activity,
} from "lucide-react";
import type { Role } from "@/lib/types";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
  badge?: () => string;
  action?: "open-assistant";
  children?: { title: string; href: string; roles: Role[] }[];
}

const ALL: Role[] = ["SUPER_ADMIN", "ADMIN", "JUDGE", "LAWYER", "LITIGANT", "STAFF"];
const COURT_STAFF: Role[] = ["SUPER_ADMIN", "ADMIN", "JUDGE", "STAFF"];
const PRO: Role[] = ["SUPER_ADMIN", "ADMIN", "JUDGE", "LAWYER", "STAFF"];

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: PRO,
  },
  {
    title: "Cause List",
    href: "/cause-list",
    icon: CalendarDays,
    roles: COURT_STAFF,
    children: [
      { title: "Today's Cause List", href: "/cause-list", roles: COURT_STAFF },
      { title: "Smart Scheduler", href: "/cause-list/scheduler", roles: COURT_STAFF },
    ],
  },
  {
    title: "Order Summaries",
    href: "/orders",
    icon: FileText,
    roles: COURT_STAFF,
  },
  {
    title: "My Cases",
    href: "/litigant",
    icon: Scale,
    roles: ["LITIGANT"],
  },
  {
    title: "Advocate Desk",
    href: "/advocate",
    icon: Gavel,
    roles: ["LAWYER"],
  },
  {
    title: "Bench Portal",
    href: "/judge",
    icon: Landmark,
    roles: ["JUDGE"],
  },
  {
    title: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    roles: COURT_STAFF,
  },
  {
    title: "Admin Console",
    href: "/admin",
    icon: Settings,
    roles: ["SUPER_ADMIN", "ADMIN"],
    children: [
      { title: "Overview", href: "/admin", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Users & Permissions", href: "/admin/users", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Courts", href: "/admin/courts", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Courtrooms", href: "/admin/courtrooms", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Cases", href: "/admin/cases", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Judges", href: "/admin/judges", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Lawyers", href: "/admin/lawyers", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Orders", href: "/admin/orders", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Notifications", href: "/admin/notifications", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Integrations", href: "/admin/integrations", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "AI Configuration", href: "/admin/ai", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Audit Log", href: "/admin/audit", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "System Health", href: "/admin/system-health", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Reports", href: "/admin/reports", roles: ["SUPER_ADMIN", "ADMIN"] },
      { title: "Settings", href: "/admin/settings", roles: ["SUPER_ADMIN", "ADMIN"] },
    ],
  },
];

export const TOOLS: NavItem[] = [
  {
    title: "Semantic Search",
    href: "/search",
    icon: Activity,
    roles: ALL,
  },
  {
    title: "Translations",
    href: "/orders/translations",
    icon: Languages,
    roles: COURT_STAFF,
  },
  {
    title: "AI Assistant",
    href: "#ai",
    icon: MessageSquareText,
    roles: ALL,
    action: "open-assistant",
  },
];

export const SYSTEM: NavItem[] = [
  {
    title: "Security Centre",
    href: "/admin/security",
    icon: Shield,
    roles: ["SUPER_ADMIN", "ADMIN"],
  },
  {
    title: "Users",
    href: "/admin/users",
    icon: Users,
    roles: ["SUPER_ADMIN", "ADMIN"],
  },
  {
    title: "Audit Trail",
    href: "/admin/audit",
    icon: ScrollText,
    roles: ["SUPER_ADMIN", "ADMIN"],
  },
];

export function hasAccess(item: NavItem, role: Role): boolean {
  return item.roles.includes(role);
}
