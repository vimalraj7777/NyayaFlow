"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api/client";
import { toast } from "sonner";

function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  return `${name.slice(0, 2)}***@${domain}`;
}

export default function VerifyPage() {
  const router = useRouter();
  const { updateUser, completeLogin } = useAuth();
  const [pending, setPending] = React.useState<{ token: string; user: { email?: string } } | null>(null);
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [pendingState, setPendingState] = React.useState(false);
  const [mode, setMode] = React.useState<"otp" | "authenticator">("otp");
  const inputs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem("nyayaflow.pending");
      if (raw) setPending(JSON.parse(raw));
    } catch {
      /* no pending login */
    }
  }, []);

  const handleDigit = (i: number, value: string) => {
    const v = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
  };

  const code = digits.join("");
  const valid = code.length === 6;

  const submit = async () => {
    if (!valid) return;
    setPendingState(true);
    try {
      if (pending) {
        await api.auth.verify(pending.token, code);
        completeLogin();
      } else {
        await new Promise((r) => setTimeout(r, 900));
        updateUser({ twoFactorEnabled: true });
      }
      toast.success("Identity verified — welcome to NyayaFlow");
      router.replace("/dashboard");
    } catch {
      toast.error("Verification failed. Please check the code and try again.");
    } finally {
      setPendingState(false);
    }
  };

  return (
    <AuthShell title="Verify your identity" description="A 6-digit code was sent to your registered email and mobile.">
      <div className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric">
            <MailCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium">Code sent to</p>
            <p className="text-xs text-muted-foreground">
              {pending?.user?.email ? maskEmail(pending.user.email) : "an***@hc.delhi.gov.in · +91 98765•••••"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex gap-1 rounded-xl bg-muted/70 p-1">
        {(["otp", "authenticator"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            {m === "otp" ? "SMS / Email" : "Authenticator"}
          </button>
        ))}
      </div>

      {mode === "otp" ? (
        <>
          <div className="mt-5 flex justify-between gap-2" role="group" aria-label="One-time password">
            {digits.map((d, i) => (
              <Input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigit(i, e.target.value)}
                onKeyDown={(e) => handleKey(i, e)}
                onFocus={(e) => e.target.select()}
                aria-label={`Digit ${i + 1}`}
                className="h-14 w-full text-center font-mono text-xl"
              />
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: valid ? 1 : 0 }}
            className="mt-3 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400"
          >
            Code looks right — proceed to verify
          </motion.div>
          <Button variant="primary" size="lg" className="mt-4 w-full" disabled={!valid || pendingState} onClick={submit}>
            {pendingState ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Verify & continue
          </Button>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Didn't receive it?{" "}
            <button className="font-medium text-brand-electric hover:underline">Resend in 29s</button>
          </p>
        </>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl border-4 border-dashed border-brand-electric/30">
            <div className="text-center">
              <p className="font-mono text-[10px] text-muted-foreground">nyaya</p>
              <p className="font-display text-lg font-bold tracking-widest text-brand-electric">flow</p>
              <p className="mt-1 text-[10px] text-muted-foreground">6-digit code</p>
            </div>
          </div>
          <Input inputMode="numeric" placeholder="Enter 6-digit authenticator code" className="text-center font-mono tracking-[0.4em]" maxLength={6} />
          <Button variant="primary" size="lg" className="w-full">
            <ShieldCheck className="h-4 w-4" /> Verify with authenticator
          </Button>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Having trouble?{" "}
        <Link href="/auth/forgot-password" className="font-medium text-brand-electric hover:underline">
          Recover your account
        </Link>
      </p>
    </AuthShell>
  );
}
