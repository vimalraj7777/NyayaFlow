"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { AiAssistant } from "@/components/layout/ai-assistant";
import { useHotkeys } from "@/hooks/use-hotkeys";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useHotkeys([
    { combo: "mod+k", handler: () => setCommandOpen((o) => !o) },
    { combo: "mod+b", handler: () => setCollapsed((c) => !c) },
    { combo: "mod+shift+f", handler: () => setFullscreen((f) => !f) },
    { combo: "g d", handler: () => router.push("/dashboard") },
    { combo: "g c", handler: () => router.push("/cause-list") },
    { combo: "g s", handler: () => router.push("/cause-list/scheduler") },
    { combo: "g o", handler: () => router.push("/orders") },
    { combo: "g a", handler: () => router.push("/analytics") },
    { combo: "g u", handler: () => router.push("/admin/users") },
  ]);

  React.useEffect(() => {
    if (fullscreen) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [fullscreen]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenCommand={() => setCommandOpen(true)} onToggleSidebar={() => setCollapsed((c) => !c)} />
          <main className="relative flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        <AiAssistant />
      </div>
  );
}
