"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Gavel,
  LayoutDashboard,
  Moon,
  Search,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { useCases, useHearings } from "@/hooks/use-data";
import { useAuth } from "@/lib/auth-context";
import { formatDate, formatTime, getGreeting } from "@/lib/utils";

const NAV_ACTIONS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, shortcut: "G D" },
  { label: "Today's Cause List", href: "/cause-list", icon: CalendarDays, shortcut: "G C" },
  { label: "Smart Scheduler", href: "/cause-list/scheduler", icon: CalendarDays, shortcut: "G S" },
  { label: "Order Summaries", href: "/orders", icon: FileText, shortcut: "G O" },
  { label: "Analytics", href: "/analytics", icon: Sparkles, shortcut: "G A" },
  { label: "Users & Permissions", href: "/admin/users", icon: Users, shortcut: "G U" },
];

const ACTIONS = [
  { label: "Toggle theme", run: (t: (s: string) => void) => null, icon: Sun },
  { label: "Switch to dark mode", run: (t: (s: string) => void) => t("dark"), icon: Moon },
  { label: "Switch to light mode", run: (t: (s: string) => void) => t("light"), icon: Sun },
  { label: "Generate order summary", run: () => null, icon: Sparkles },
];

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { data: cases, isLoading: loadingCases } = useCases();
  const { data: hearings } = useHearings();
  const { session } = useAuth();
  const [query, setQuery] = React.useState("");

  const filteredCases = cases?.filter((c) => {
    const q = query.toLowerCase();
    return (
      !q ||
      c.caseNumber.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.parties.petitioner.toLowerCase().includes(q) ||
      c.parties.respondent.toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q)
    );
  });

  const handleAction = (run: (t: (s: string) => void) => void) => {
    run(setTheme);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command className="rounded-xl">
        <CommandInput
          placeholder="Search cases, orders, courts, people…"
          value={query}
          onValueChange={setQuery}
          autoFocus
        />
        <CommandList>
          <CommandEmpty className="py-8">
            <div className="mx-auto flex max-w-xs flex-col items-center text-center">
              <Search className="mb-2 h-5 w-5 text-muted-foreground" />
              <p className="text-sm font-medium">No results for "{query}"</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try describing the matter in plain language — NyayaFlow search understands natural queries.
              </p>
            </div>
          </CommandEmpty>

          <CommandGroup heading={`Hello, ${session?.user.name.split(" ")[0] ?? "there"} — ${getGreeting()}`}>
            {NAV_ACTIONS.map((a) => (
              <CommandItem
                key={a.href}
                value={`go ${a.label}`}
                onSelect={() => {
                  router.push(a.href);
                  onOpenChange(false);
                }}
              >
                <a.icon className="h-4 w-4" />
                {a.label}
                <CommandShortcut>{a.shortcut}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Today's hearings">
            {hearings?.slice(0, 5).map((h) => (
              <CommandItem
                key={h.id}
                value={`hearing ${h.caseNumber} ${h.title}`}
                onSelect={() => {
                  router.push("/cause-list");
                  onOpenChange(false);
                }}
              >
                <CalendarDays className="h-4 w-4 text-brand-electric" />
                <span className="font-mono text-xs text-muted-foreground">{h.caseNumber}</span>
                <span className="flex-1 truncate">{h.title}</span>
                <CommandShortcut>{formatTime(h.time)}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Cases">
            {loadingCases && <div className="px-2 py-1 text-xs text-muted-foreground">Loading cases…</div>}
            {filteredCases?.slice(0, 6).map((c) => (
              <CommandItem
                key={c.id}
                value={`case ${c.caseNumber} ${c.title} ${c.parties.petitioner} ${c.parties.respondent}`}
                onSelect={() => {
                  onOpenChange(false);
                }}
              >
                <Gavel className="h-4 w-4 text-muted-foreground" />
                <span className="font-mono text-xs text-muted-foreground">{c.caseNumber}</span>
                <span className="flex-1 truncate">{c.title}</span>
                <span className="text-xs text-muted-foreground">{formatDate(c.filedAt, { year: "numeric" })}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Actions">
            <CommandItem value="toggle theme dark light" onSelect={() => handleAction((t) => t("dark"))}>
              <Sun className="h-4 w-4" />
              Toggle theme
              <CommandShortcut>⌘⇧T</CommandShortcut>
            </CommandItem>
            <CommandItem value="generate order summary ai" onSelect={() => handleAction(() => null)}>
              <Sparkles className="h-4 w-4" />
              Generate order summary with AI
              <CommandShortcut>⌘O</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
        <div className="flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><ArrowRight className="h-3 w-3" /> navigate</span>
          <span className="flex items-center gap-1">↵ select</span>
          <span className="flex items-center gap-1">esc close</span>
          <span className="ml-auto flex items-center gap-1 text-brand-electric">
            <Sparkles className="h-3 w-3" /> semantic search enabled
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}
