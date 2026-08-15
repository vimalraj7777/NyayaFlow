"use client";

import * as React from "react";

interface Hotkey {
  combo: string;
  handler: () => void;
}

const MODIFIER_KEYS = ["mod", "ctrl", "shift", "alt", "meta"] as const;
const SEQUENCE_TIMEOUT_MS = 1500;

function isModifierKey(key: string): boolean {
  return (MODIFIER_KEYS as readonly string[]).includes(key);
}

/** "g d" -> ["g", "d"]; "mod+k" -> ["mod+k"]; "mod+shift+f" -> ["f+mod+shift"] */
function normalize(combo: string): string[] {
  return combo
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((chord) =>
      chord
        .split("+")
        .map((part) => (part === "cmd" || part === "meta" ? "mod" : part))
        .sort()
        .join("+"),
    );
}

export function useHotkeys(hotkeys: Hotkey[]) {
  const handlers = React.useRef(hotkeys);
  handlers.current = hotkeys;
  const sequence = React.useRef<Record<string, { index: number; last: number }>>({});

  React.useEffect(() => {
    const isTyping = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "backspace" || key === "delete") return;

      const mod = e.metaKey || e.ctrlKey;
      const editing = isTyping(e.target);
      const now = Date.now();

      for (const { combo, handler } of handlers.current) {
        const keys = normalize(combo);

        // Sequential combos ("g d" = press g, then d). A bare first or second
        // key must never trigger, and sequences never fire while the user is
        // typing inside an input.
        if (keys.length > 1) {
          const hasChord = keys.some((k) => k.includes("+"));
          if (hasChord) continue;
          if (editing) {
            sequence.current[combo] = { index: 0, last: now };
            continue;
          }
          const state = sequence.current[combo] ?? { index: 0, last: 0 };
          const expired = now - state.last > SEQUENCE_TIMEOUT_MS;
          const step = expired ? 0 : state.index;
          const targetKey = keys[step];

          if (targetKey === key) {
            if (step + 1 >= keys.length) {
              sequence.current[combo] = { index: 0, last: now };
              e.preventDefault();
              handler();
              return;
            }
            sequence.current[combo] = { index: step + 1, last: now };
          } else {
            sequence.current[combo] = { index: 0, last: now };
          }
          continue;
        }

        // Single-chord combos: "mod+k", "mod+shift+f", or a bare key.
        const chord = keys[0];
        if (!chord) continue;
        const parts = chord.split("+");
        const hasMod = parts.includes("mod");
        const hasShift = parts.includes("shift");
        const hasAlt = parts.includes("alt");
        const keyName = parts.find((part) => !isModifierKey(part));

        if (hasMod !== mod) continue;
        if (hasShift !== e.shiftKey) continue;
        if (hasAlt !== e.altKey) continue;
        if (keyName && key !== keyName) continue;

        // Modifier shortcuts (e.g. Cmd/Ctrl+K) keep working while typing;
        // bare letter shortcuts must never fire inside an input.
        if (!hasMod && editing) continue;

        e.preventDefault();
        handler();
        return;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
