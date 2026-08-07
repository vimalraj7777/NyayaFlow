"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAiChat } from "@/hooks/use-data";
import type { ChatMessage } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { LogoMark } from "@/components/brand";

const SUGGESTIONS = [
  "Find scheduling conflicts for today",
  "How is the disposal rate trending?",
  "Translate the latest order into Tamil",
  "Search for an arbitration case",
];

export function AiAssistant() {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: "m0",
      role: "assistant",
      content:
        "Namaste. I'm NyayaFlow's judicial assistant. I can schedule hearings conflict-free, summarise and translate orders, and search across 142K pending cases. How can I help?",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = React.useState("");
  const chat = useAiChat();
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const open = () => setOpen(true);
    window.addEventListener("nyayaflow:open-assistant", open);
    return () => window.removeEventListener("nyayaflow:open-assistant", open);
  }, []);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content) return;
    setInput("");
    const userMsg: ChatMessage = { id: `u${Date.now()}`, role: "user", content, timestamp: new Date().toISOString() };
    const history = [...messages, userMsg];
    setMessages((m) => [...m, userMsg]);
    setMessages((m) => [...m, { id: `typing${Date.now()}`, role: "assistant", content: "", timestamp: new Date().toISOString() }]);
    try {
      const res = await chat.mutateAsync(history.map(({ role, content }) => ({ role, content })));
      setMessages((m) => [
        ...m.slice(0, -1),
        { id: `a${Date.now()}`, role: "assistant", content: res.content, timestamp: new Date().toISOString(), citations: res.citations },
      ]);
    } catch {
      setMessages((m) => [...m.slice(0, -1), { id: `a${Date.now()}`, role: "assistant", content: "I'm sorry, I couldn't process that request. Please try again.", timestamp: new Date().toISOString() }]);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6, type: "spring", stiffness: 300, damping: 20 }}
        className="fixed bottom-6 right-6 z-40"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="flex h-[560px] w-[380px] flex-col overflow-hidden rounded-3xl border bg-card shadow-lift"
            >
              <div className="flex items-center gap-3 border-b bg-gradient-to-r from-brand-royal/10 via-transparent to-brand-electric-bright/10 px-4 py-3">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-royal to-brand-electric-bright text-white shadow-glow">
                  <Bot className="h-4.5 w-4.5" />
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-card" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">NyayaFlow Assistant</p>
                  <p className="text-[11px] text-emerald-500">Online · contextual · multilingual</p>
                </div>
                <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close assistant">
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="flex-1" ref={scrollRef as React.Ref<HTMLDivElement>}>
                <div className="space-y-3 p-4">
                  {messages.map((m) =>
                    m.content === "" ? (
                      <TypingIndicator key={m.id} />
                    ) : (
                      <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                            m.role === "user"
                              ? "rounded-br-md bg-gradient-to-r from-brand-royal to-brand-electric text-white shadow-glow"
                              : "rounded-bl-md bg-muted/70",
                          )}
                        >
                          {m.content}
                          {m.citations && (
                            <div className="mt-2 space-y-1">
                              {m.citations.map((c) => (
                                <div key={c.label} className="flex items-center gap-1.5 text-[11px] text-brand-electric">
                                  <Sparkles className="h-3 w-3" />
                                  <span className="underline decoration-dotted">{c.label}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          <p className="mt-1 text-[10px] opacity-50">{relativeTime(m.timestamp)}</p>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </ScrollArea>

              <div className="border-t p-3">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-brand-electric/40 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex items-end gap-2">
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    placeholder="Ask anything about the judiciary…"
                    className="max-h-24 min-h-[44px] resize-none text-[13px]"
                    rows={1}
                  />
                  <Button
                    size="icon"
                    variant="primary"
                    onClick={() => send()}
                    disabled={!input.trim() || chat.isPending}
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.button
              key="fab"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setOpen(true)}
              aria-label="Open AI assistant"
              className="group relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-royal to-brand-electric-bright text-white shadow-glow transition-transform hover:scale-105 active:scale-95"
            >
              <span className="absolute inset-0 rounded-2xl bg-gradient-to-br from-brand-royal to-brand-electric-bright opacity-60 blur-md transition-opacity group-hover:opacity-90" aria-hidden />
              <Bot className="relative h-6 w-6" />
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-background bg-emerald-400" />
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-background/40 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>
    </>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-muted/70 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
            className="h-1.5 w-1.5 rounded-full bg-brand-electric"
          />
        ))}
      </div>
    </div>
  );
}
