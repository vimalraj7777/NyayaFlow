"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronsLeft, ChevronDown, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { NAV_ITEMS, TOOLS, hasAccess, type NavItem } from "@/config/nav";
import { useAuth } from "@/lib/auth-context";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { session } = useAuth();
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({});
  const role = session?.user.role ?? "LITIGANT";

  const accessible = NAV_ITEMS.filter((i) => hasAccess(i, role));
  const tools = TOOLS.filter((i) => hasAccess(i, role));

  const isActive = (item: NavItem) => {
    if (item.href === "#ai") return false;
    if (item.children) return pathname.startsWith(item.children[0].href) && pathname !== item.children[0].href;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

  const toggleGroup = (title: string) => setOpenGroups((g) => ({ ...g, [title]: !g[title] }));

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 76 : 264 }}
      transition={{ type: "spring", stiffness: 300, damping: 32 }}
      className={cn(
        "relative z-30 flex h-screen shrink-0 flex-col border-r border-border/70 bg-card/40 backdrop-blur-xl",
      )}
    >
      <div className={cn("flex h-16 items-center border-b border-border/50", collapsed ? "justify-center px-2" : "justify-between px-4")}>
        <Link href="/dashboard" aria-label="NyayaFlow home">
          <Logo withWordmark={!collapsed} />
        </Link>
        {!collapsed && (
          <button
            onClick={onToggle}
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className={cn("flex-1 space-y-5 overflow-y-auto px-3 py-4 no-scrollbar", collapsed && "px-2")} aria-label="Primary">
        <div>
          <p className={cn("mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80", collapsed && "sr-only")}>
            Workspace
          </p>
          <ul className="space-y-1">
            {accessible.map((item) => (
              <SidebarItem key={item.title} item={item} collapsed={collapsed} active={isActive(item)} open={!!openGroups[item.title]} onToggle={() => toggleGroup(item.title)} pathname={pathname} />
            ))}
          </ul>
        </div>

        <div>
          <p className={cn("mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80", collapsed && "sr-only")}>
            Intelligence
          </p>
          <ul className="space-y-1">
            {tools.map((item) => (
              <SidebarItem key={item.title} item={item} collapsed={collapsed} active={false} pathname={pathname} />
            ))}
          </ul>
        </div>
      </nav>

      <div className={cn("border-t border-border/50 p-3", collapsed && "px-2")}>
        <div className={cn("rounded-xl bg-gradient-to-br from-brand-royal/10 to-brand-electric-bright/10 border border-brand-royal/10 p-3", collapsed && "hidden")}>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-electric" />
            <p className="text-xs font-semibold">AI Scheduling</p>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            Smart engine resolved 3 conflicts today.
          </p>
          <Link href="/cause-list/scheduler">
            <Button size="sm" variant="primary" className="mt-2.5 w-full">
              Optimise
            </Button>
          </Link>
        </div>
        <SidebarFooter collapsed={collapsed} />
      </div>
    </motion.aside>
  );
}

function openAssistant() {
  window.dispatchEvent(new CustomEvent("nyayaflow:open-assistant"));
}

function SidebarItem({
  item,
  collapsed,
  active,
  open,
  onToggle,
  pathname,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  open?: boolean;
  onToggle?: () => void;
  pathname: string;
}) {
  const Icon = item.icon;
  const activeChild = item.children?.some((c) => pathname === c.href);
  const inner = (
    <>
      <span
        className={cn(
          "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
          active ? "text-brand-electric" : "text-muted-foreground group-hover:text-foreground",
        )}
      >
        <Icon className="h-[18px] w-[18px]" />
      </span>
      {!collapsed && (
        <>
          <span className={cn("flex-1 truncate text-sm font-medium", active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
            {item.title}
          </span>
          {item.children && (
            <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
          )}
        </>
      )}
    </>
  );

  const className = cn(
    "group relative flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors",
    collapsed && "justify-center px-0",
    active ? "bg-accent" : "hover:bg-accent/60",
  );

  if (collapsed) {
    return (
      <li>
        <Tooltip>
          <TooltipTrigger asChild>
            {item.action === "open-assistant" ? (
              <button onClick={openAssistant} className={className}>
                {inner}
              </button>
            ) : (
              <Link href={item.href} className={className}>
                {inner}
              </Link>
            )}
          </TooltipTrigger>
          <TooltipContent side="right">{item.title}</TooltipContent>
        </Tooltip>
      </li>
    );
  }

  return (
    <li>
      {item.children ? (
        <button onClick={onToggle} className={className} aria-expanded={open}>
          {inner}
          {!collapsed && item.title === "Cause List" && <Badge variant="royal" className="px-1.5">3</Badge>}
        </button>
      ) : item.action === "open-assistant" ? (
        <button onClick={openAssistant} className={className}>
          {inner}
        </button>
      ) : (
        <Link href={item.href} className={className}>
          {inner}
        </Link>
      )}
      {active && (
        <motion.span
          layoutId="sidebar-active"
          className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-brand-royal to-brand-electric-bright"
        />
      )}
      {item.children && open && (
        <div className="ml-[26px] mt-1 space-y-0.5 border-l border-border/70 pl-3">
          {item.children.map((child) => (
            <Link
              key={child.href}
              href={child.href}
              className={cn(
                "block rounded-lg px-2 py-1.5 text-[13px] transition-colors",
                activeChild ? "text-brand-electric" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {child.title}
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const { session } = useAuth();
  return (
    <div className={cn("mt-3 flex items-center gap-2 rounded-xl border border-border/50 bg-card/60 p-2", collapsed && "justify-center")}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-emerald to-brand-electric-bright text-[11px] font-bold text-white">
        {session?.user.name.slice(0, 2).toUpperCase()}
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{session?.user.name}</p>
          <p className="truncate text-[10px] text-muted-foreground">{session?.user.title}</p>
        </div>
      )}
    </div>
  );
}

