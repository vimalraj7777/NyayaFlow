"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { CalendarDays, Command as CommandIcon, Menu, PanelLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { NotificationCenter } from "@/components/layout/notification-center";
import { ProfileMenu } from "@/components/layout/profile-menu";
import { useAuth } from "@/lib/auth-context";
import { formatDate } from "@/lib/utils";

interface TopbarProps {
  onOpenCommand: () => void;
  onToggleSidebar: () => void;
}

export function Topbar({ onOpenCommand, onToggleSidebar }: TopbarProps) {
  const { session } = useAuth();
  const pathname = usePathname();

  const crumb = React.useMemo(() => {
    const parts = pathname.split("/").filter(Boolean);
    return parts
      .map((p) => p.replace(/-/g, " "))
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(" / ");
  }, [pathname]);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 bg-background/70 px-4 backdrop-blur-xl lg:px-6">
      <Button variant="ghost" size="icon-sm" onClick={onToggleSidebar} aria-label="Toggle sidebar" className="lg:hidden">
        <Menu className="h-4 w-4" />
      </Button>

      <div className="hidden items-center gap-2 text-sm lg:flex">
        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-medium">{formatDate(new Date(), { weekday: "long" })}</span>
        <span className="text-muted-foreground">·</span>
        <span className="text-muted-foreground">{crumb}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={onOpenCommand}
          className="hidden h-9 w-64 items-center gap-2 rounded-xl border border-border/70 bg-card/50 px-3 text-sm text-muted-foreground transition-colors hover:bg-card md:flex"
          aria-label="Open command palette"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="flex-1 text-left">Search cases, orders, courts…</span>
          <kbd className="flex h-5 items-center gap-0.5 rounded-md border bg-muted px-1.5 font-mono text-[10px]">
            <CommandIcon className="h-2.5 w-2.5" />K
          </kbd>
        </button>

        <ThemeSwitcher />
        <NotificationCenter />
        <div className="mx-1 h-6 w-px bg-border/70" aria-hidden />
        <ProfileMenu />
      </div>
    </header>
  );
}
