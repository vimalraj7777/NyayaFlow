"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  GitBranch,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Undo2,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useHearings, useConflicts, useAiSchedule } from "@/hooks/use-data";
import type { Hearing } from "@/lib/types";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { CUSTOM_COURTROOMS } from "@/lib/mock/data";
import { toast } from "sonner";

const DAY_START = 10;
const DAY_END = 17;
const HOURS = Array.from({ length: DAY_END - DAY_START + 1 }, (_, i) => DAY_START + i);

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function SchedulerPage() {
  const { data: hearings, isLoading } = useHearings();
  const { data: conflicts } = useConflicts();
  const aiSchedule = useAiSchedule();
  const [view, setView] = React.useState<"day" | "gantt">("day");
  const [schedule, setSchedule] = React.useState<Hearing[]>([]);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [history, setHistory] = React.useState<Hearing[][]>([]);
  const [aiSuggestions, setAiSuggestions] = React.useState<string[]>([]);
  const [resolving, setResolving] = React.useState(false);

  React.useEffect(() => {
    if (hearings) setSchedule(hearings);
  }, [hearings]);

  const pushHistory = React.useCallback(() => {
    setHistory((h) => [schedule, ...h].slice(0, 20));
  }, [schedule]);

  const undo = () => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const [prev, ...rest] = h;
      setSchedule(prev);
      toast.info("Change reverted");
      return rest;
    });
  };

  const moveHearing = (hearingId: string, newTime: string, newRoom: string) => {
    pushHistory();
    setSchedule((s) =>
      s.map((h) => {
        if (h.id !== hearingId) return h;
        const conflict = detectConflict(s, h, newTime, newRoom);
        return { ...h, time: newTime, courtroom: newRoom, conflict };
      }),
    );
    toast.success("Hearing rescheduled");
  };

  const applySuggestion = (suggestion: string) => {
    pushHistory();
    const match = suggestion.match(/([A-Z]{2,5}[A-Z().]* \d+\/\d{4})/);
    if (!match) {
      toast.error("Could not parse the suggestion");
      return;
    }
    const caseNum = match[1];
    setSchedule((s) => {
      let moved = false;
      return s.map((h) => {
        if (h.caseNumber === caseNum && !moved) {
          moved = true;
          const timeMatch = suggestion.match(/(\d{1,2}):(\d{2}) (AM|PM)/);
          const roomMatch = suggestion.match(/Courtroom \d+/);
          return {
            ...h,
            time: timeMatch ? convert12to24(timeMatch[1], timeMatch[2], timeMatch[3]) : h.time,
            courtroom: roomMatch ? roomMatch[0] : h.courtroom,
            conflict: false,
          };
        }
        return h;
      });
    });
    toast.success("AI suggestion applied");
  };

  const runAiOptimisation = async () => {
    setResolving(true);
    const res = await aiSchedule.mutateAsync();
    setAiSuggestions(res.suggestions.map((s) => s.item));
    setResolving(false);
  };

  const rows = view === "day" ? CUSTOM_COURTROOMS.map((c) => c.name) : [...new Set(schedule.map((h) => h.judgeName))];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Scheduler"
        description="AI-assisted cause list scheduling with conflict detection, drag-and-drop and explainable decisions."
        breadcrumbs={[{ label: "Cause List", href: "/cause-list" }, { label: "Smart Scheduler" }]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={undo} disabled={history.length === 0} className="gap-1.5">
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </Button>
            <Button variant="primary" size="sm" onClick={runAiOptimisation} disabled={resolving} className="gap-1.5">
              {resolving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Auto-optimise
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <div className="space-y-4 xl:col-span-3">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Scheduling Board</CardTitle>
                <CardDescription>{formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" })} · Drag hearings between lanes</CardDescription>
              </div>
              <Tabs value={view} onValueChange={(v) => setView(v as "day" | "gantt")}>
                <TabsList>
                  <TabsTrigger value="day" className="gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> By Courtroom</TabsTrigger>
                  <TabsTrigger value="gantt" className="gap-1.5"><GitBranch className="h-3.5 w-3.5" /> By Bench</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="overflow-x-auto pt-2">
              <div className="min-w-[820px]">
                <div className="mb-2 flex">
                  <div className="w-36 shrink-0" />
                  {HOURS.map((h) => (
                    <div key={h} className="flex-1 border-l border-border/40 px-1 text-center text-[10px] font-medium text-muted-foreground">
                      {String(h).padStart(2, "0")}:00
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {rows.map((lane) => (
                    <div key={lane} className="flex items-stretch rounded-xl bg-muted/30">
                      <div className="flex w-36 shrink-0 items-center px-2 text-[11px] font-medium text-muted-foreground">
                        <span className="truncate">{lane}</span>
                      </div>
                      <div className="relative h-16 flex-1">
                        {HOURS.map((h) => (
                          <DropCell
                            key={h}
                            lane={lane}
                            hour={h}
                            schedule={schedule}
                            onDrop={(hearingId, minutes) => {
                              const target = schedule.find((s) => s.id === hearingId);
                              if (target && minutesToTime(minutes) !== target.time) {
                                moveHearing(hearingId, minutesToTime(minutes), view === "day" ? lane : target.courtroom);
                              }
                            }}
                          />
                        ))}
                        {schedule
                          .filter((h) => (view === "day" ? h.courtroom === lane : h.judgeName === lane))
                          .map((h) => (
                            <HearingBlock
                              key={h.id}
                              hearing={h}
                              isDragging={dragging === h.id}
                              onDragStart={() => setDragging(h.id)}
                              onDragEnd={() => setDragging(null)}
                            />
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <RefreshCw className="h-3 w-3" /> Last synced with registry · just now
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-electric" /> Scheduled</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-rose-500" /> Conflict</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-500" /> Resolved</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-brand-electric" /> AI Suggestions
                </CardTitle>
                <CardDescription>Explainable scheduling decisions computed against live constraints</CardDescription>
              </div>
              {aiSuggestions.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setAiSuggestions([])}>Dismiss all</Button>
              )}
            </CardHeader>
            <CardContent>
              {resolving ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <Loader2 className="mb-3 h-8 w-8 animate-spin text-brand-electric" />
                  <p className="text-sm font-medium">Optimising 3,000+ constraints…</p>
                  <p className="mt-1 text-xs text-muted-foreground">Checking judge availability, lawyer calendars and courtroom capacity</p>
                </div>
              ) : aiSuggestions.length > 0 ? (
                <div className="space-y-2">
                  {aiSuggestions.map((s, i) => (
                    <motion.div
                      key={s}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-center gap-3 rounded-xl border border-brand-electric/20 bg-brand-electric/[0.04] p-3"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-royal to-brand-electric text-white">
                        <Lightbulb className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{s}</p>
                        <p className="text-[11px] text-muted-foreground">Saves ~35 min of court time · respects all availability</p>
                      </div>
                      <Button size="sm" onClick={() => applySuggestion(s)} className="gap-1">
                        <Check className="h-3.5 w-3.5" /> Apply
                      </Button>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                  <Sparkles className="h-4 w-4 shrink-0 text-brand-electric" />
                  Run <span className="font-medium text-foreground">Auto-optimise</span> to let the AI engine propose conflict-free schedules and explain each change.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="border-destructive/20">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" /> Conflicts
                </CardTitle>
                <CardDescription>{conflicts?.length ?? 0} active clashes</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0">
              {conflicts?.map((c) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border p-3"
                  style={{ borderColor: c.severity === "CRITICAL" ? "rgba(244,63,94,0.3)" : c.severity === "HIGH" ? "rgba(245,158,11,0.3)" : "rgba(148,163,184,0.3)" }}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant={c.severity === "CRITICAL" ? "destructive" : c.severity === "HIGH" ? "warning" : "secondary"}>
                      {c.severity}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">{c.type.replace(/_/g, " ")}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed">{c.description}</p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    <span className="font-medium text-brand-electric">Suggestion:</span> {c.suggestion}
                  </p>
                  <Button size="sm" variant="outline" className="mt-2.5 w-full" onClick={() => applySuggestion(c.suggestion)}>
                    Resolve automatically
                  </Button>
                </motion.div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Why this schedule?</CardTitle>
              <CardDescription>Decision transparency</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0 text-xs">
              {[
                "Priority cases listed before 12:00 PM",
                "Criminal appeals assigned to specialised benches",
                "No lawyer appears in two courtrooms at once",
                "Statutory matters listed within 30 days",
                "Courtroom 5 reserved for video-conference matters",
              ].map((r, i) => (
                <div key={r} className="flex items-start gap-2 rounded-lg bg-muted/40 p-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-[9px] font-bold text-emerald-500">{i + 1}</span>
                  <span className="leading-relaxed text-muted-foreground">{r}</span>
                </div>
              ))}
              <Separator />
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Sparkles className="h-3 w-3 text-brand-electric" /> Every override is logged to the audit trail
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function detectConflict(schedule: Hearing[], moving: Hearing, newTime: string, newRoom: string): boolean {
  const start = timeToMinutes(newTime);
  const end = start + (moving.durationMins ?? 45);
  return schedule.some((h) => {
    if (h.id === moving.id) return false;
    if (h.courtroom !== newRoom) return false;
    const hs = timeToMinutes(h.time);
    const he = hs + (h.durationMins ?? 45);
    return start < he && end > hs;
  });
}

function convert12to24(h: string, m: string, period: string): string {
  let hour = parseInt(h, 10);
  if (period === "PM" && hour !== 12) hour += 12;
  if (period === "AM" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${m}`;
}

function DropCell({
  lane,
  hour,
  schedule,
  onDrop,
}: {
  lane: string;
  hour: number;
  schedule: Hearing[];
  onDrop: (hearingId: string, minutes: number) => void;
}) {
  const [over, setOver] = React.useState(false);
  const hourStart = hour * 60;
  const hasBlock = schedule.some((h) => {
    const start = timeToMinutes(h.time);
    const end = start + (h.durationMins ?? 45);
    return hourStart >= start && hourStart < end;
  });
  const ref = React.useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      className={cn("absolute h-full border-l border-border/20 transition-colors", over && "bg-brand-electric/10")}
      style={{ left: `${((hour - DAY_START) / (HOURS.length - 1)) * 100}%`, width: `${(1 / (HOURS.length - 1)) * 100}%` }}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const id = e.dataTransfer.getData("text/hearing");
        if (id) onDrop(id, hourStart);
      }}
    />
  );
}

function HearingBlock({
  hearing,
  isDragging,
  onDragStart,
  onDragEnd,
}: {
  hearing: Hearing;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const start = timeToMinutes(hearing.time);
  const duration = hearing.durationMins ?? 45;
  const left = ((start - DAY_START * 60) / ((HOURS.length - 1) * 60)) * 100;
  const width = Math.max((duration / ((HOURS.length - 1) * 60)) * 100, 4);

  return (
    <motion.div
      layout
      className={cn(
        "absolute top-1.5 flex h-[52px] flex-col justify-center overflow-hidden rounded-lg border px-2.5",
        hearing.conflict
          ? "border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/15"
          : "border-brand-electric/30 bg-gradient-to-r from-brand-royal/15 to-brand-electric-bright/10 hover:from-brand-royal/25",
        isDragging && "opacity-40 ring-2 ring-brand-electric",
      )}
      style={{ left: `calc(${left}% + 2px)`, width: `calc(${width}% - 4px)` }}
      initial={false}
    >
      <div
        className="flex h-full w-full cursor-grab flex-col justify-center active:cursor-grabbing"
        draggable
        onDragStart={(e: React.DragEvent) => {
          e.dataTransfer.setData("text/hearing", hearing.id);
          e.dataTransfer.effectAllowed = "move";
          onDragStart();
        }}
        onDragEnd={onDragEnd}
      >
        <p className="truncate text-[11px] font-semibold leading-tight">{hearing.caseNumber}</p>
        <p className="truncate text-[10px] text-muted-foreground">
          {formatTime(hearing.time)} · {hearing.durationMins}m
        </p>
      </div>
    </motion.div>
  );
}
