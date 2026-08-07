"use client";

import * as React from "react";

interface Hotkey {
  combo: string;
  handler: () => void;
}

function normalize(combo: string): string[] {
  return combo
    .toLowerCase()
    .split(/\s+/)
    .map((c) => {
      const parts = c.split("+").filter(Boolean);
      const normalized = parts.map((p) => {
        if (p === "mod") return "mod";
        if (p === "ctrl") return "ctrl";
        if (p === "shift") return "shift";
        if (p === "alt") return "alt";
        if (p === "cmd" || p === "meta") return "meta";
        return p;
      });
      return normalized.sort().join("+");
    });
}

export function useHotkeys(hotkeys: Hotkey[]) {
  const handlers = React.useRef(hotkeys);
  handlers.current = hotkeys;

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

      for (const { combo, handler } of handlers.current) {
        const keys = normalize(combo);
        for (const k of keys) {
          const parts = k.split("+");
          const hasMod = parts.includes("mod");
          const hasShift = parts.includes("shift");
          const hasAlt = parts.includes("alt");
          const keyName = parts.find((p) => !["mod", "ctrl", "shift", "alt", "meta"].includes(p));

          if (hasMod && !mod) continue;
          if (!hasMod && (e.metaKey || e.ctrlKey)) continue;
          if (hasShift && !e.shiftKey) continue;
          if (!hasShift && e.shiftKey) continue;
          if (hasAlt && !e.altKey) continue;
          if (!hasAlt && e.altKey) continue;
          if (keyName && key !== keyName) continue;

          if (hasMod && isTyping(e.target)) continue;
          e.preventDefault();
          handler();
          return;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
