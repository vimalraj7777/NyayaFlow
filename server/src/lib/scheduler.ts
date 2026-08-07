/**
 * Constraint-based scheduling engine for courtroom cause lists.
 *
 * Detects conflicts across three constraint dimensions and, for each
 * conflicting hearing, searches a set of candidate slots (courtroom x time)
 * for the nearest conflict-free alternative. Pure TS — no external solver.
 */

import type { SeedHearing } from "../data/seed.js";

export interface SchedulerSuggestion {
  item: string;
  impact: string;
  savings: string;
}

export interface DetectConflictInput {
  hearings: SeedHearing[];
  lawyers?: Map<string, string[]>; // judgeId -> involvedParty names, if available
  courtrooms?: string[];
  dayStart?: number; // hour (24h)
  dayEnd?: number;
  slotMins?: number;
}

const DEFAULT_SLOTS = ["10:00", "10:45", "11:30", "12:15", "13:00", "14:00", "14:45", "15:30", "16:15"];

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

function to12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function tryParseCaseNumber(item: string): string | null {
  const m = item.match(/([A-Z]{2,5}[A-Z().]*\s*\d+\/\d{4})/);
  return m ? m[1] : null;
}

/**
 * Detect all hard conflicts among hearings (judge, courtroom, and party overlaps).
 */
export function detectConflicts(input: DetectConflictInput): SeedHearing[] {
  const { hearings } = input;
  const conflicted = new Set<string>();

  const byJudge = new Map<string, SeedHearing[]>();
  const byRoom = new Map<string, SeedHearing[]>();
  const byParty = new Map<string, SeedHearing[]>();

  for (const h of hearings) {
    if (h.status === "COMPLETED" || h.status === "ADJOURNED") continue;
    if (byJudge.has(h.judgeId)) byJudge.get(h.judgeId)!.push(h);
    else byJudge.set(h.judgeId, [h]);
    if (byRoom.has(h.courtroom)) byRoom.get(h.courtroom)!.push(h);
    else byRoom.set(h.courtroom, [h]);
    for (const p of h.involvedParties ?? []) {
      if (byParty.has(p)) byParty.get(p)!.push(h);
      else byParty.set(p, [h]);
    }
  }

  const mark = (h: SeedHearing, other: SeedHearing) => {
    if (h.id === other.id) return;
    const hs = toMinutes(h.time);
    const he = hs + h.durationMins;
    const os = toMinutes(other.time);
    const oe = os + other.durationMins;
    if (overlaps(hs, he, os, oe)) {
      conflicted.add(h.id);
      conflicted.add(other.id);
    }
  };

  for (const list of byJudge.values()) {
    for (const a of list) for (const b of list) mark(a, b);
  }
  for (const list of byRoom.values()) {
    for (const a of list) for (const b of list) mark(a, b);
  }
  for (const list of byParty.values()) {
    for (const a of list) for (const b of list) mark(a, b);
  }

  return hearings.filter((h) => conflicted.has(h.id));
}

/**
 * For a single hearing, find the nearest conflict-free (courtroom, slot) pair.
 */
export function findAlternative(
  hearing: SeedHearing,
  input: DetectConflictInput,
): { courtroom: string; time: string; conflicts: string[] } | null {
  const courtrooms = input.courtrooms ?? [...new Set(input.hearings.map((h) => h.courtroom))];
  const slots = DEFAULT_SLOTS.filter((s) => {
    const mins = toMinutes(s);
    const hour = mins / 60;
    return hour >= (input.dayStart ?? 10) && hour + (hearing.durationMins ?? 45) / 60 <= (input.dayEnd ?? 17);
  });

  const conflictsIn = (h: SeedHearing, room: string, time: string): string[] => {
    const hs = toMinutes(time);
    const he = hs + h.durationMins;
    const bad: string[] = [];
    for (const o of input.hearings) {
      if (o.id === h.id || o.status === "COMPLETED" || o.status === "ADJOURNED") continue;
      const os = toMinutes(o.time);
      const oe = os + o.durationMins;
      if (!overlaps(hs, he, os, oe)) continue;
      if (o.courtroom === room) bad.push(`${o.caseNumber} in ${o.courtroom}`);
      if (o.judgeId === h.judgeId) bad.push(`${o.caseNumber} with same judge`);
      if (o.involvedParties?.some((p) => h.involvedParties?.includes(p))) bad.push(`${o.caseNumber} with same party`);
    }
    return bad;
  };

  // Prefer same courtroom first, then the original time in another room, then any slot.
  const candidates: Array<[string, string]> = [];
  for (const slot of slots) candidates.push([hearing.courtroom, slot]);
  for (const room of courtrooms) if (room !== hearing.courtroom) candidates.push([room, hearing.time]);
  for (const room of courtrooms) for (const slot of slots) candidates.push([room, slot]);

  const seen = new Set<string>();
  for (const [room, time] of candidates) {
    const key = `${room}|${time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const conflicts = conflictsIn(hearing, room, time);
    if (conflicts.length === 0) {
      return { courtroom: room, time, conflicts: [] };
    }
  }
  return null;
}

function savingsMins(hearing: SeedHearing): string {
  const mins = hearing.durationMins ?? 45;
  if (mins >= 90) return "90+ min";
  if (mins >= 60) return "60 min";
  return `${mins} min`;
}

/**
 * Generate a full set of human-readable, machine-parseable scheduling suggestions.
 * Suggestion strings follow the shape parsed by the scheduler UI:
 *   "Move <CASE NUMBER> to the <H:MM AM/PM> slot in Courtroom N."
 */
export function optimiseSchedule(input: DetectConflictInput): { suggestions: SchedulerSuggestion[] } {
  const conflicted = detectConflicts(input);
  const suggestions: SchedulerSuggestion[] = [];
  const resolved = new Set<string>();

  for (const h of conflicted) {
    if (resolved.has(h.id)) continue;
    const alt = findAlternative(h, input);
    if (!alt) continue;
    resolved.add(h.id);
    suggestions.push({
      item: `Move ${h.caseNumber} to the ${to12h(alt.time)} slot in ${alt.courtroom}.`,
      impact: `Resolves ${h.priority?.toLowerCase() ?? "scheduled"} matter ${h.caseNumber} (${h.title}) — no judge, courtroom or party clash at the new slot.`,
      savings: savingsMins(h),
    });
  }

  // Deduplicate by case number.
  const seenCases = new Set<string>();
  const unique = suggestions.filter((s) => {
    const cn = tryParseCaseNumber(s.item);
    if (cn && seenCases.has(cn)) return false;
    if (cn) seenCases.add(cn);
    return true;
  });

  return { suggestions: unique };
}
