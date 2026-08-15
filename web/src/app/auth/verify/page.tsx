"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertTriangle, Loader2, Mail, MailCheck, Phone, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api/client";
import { toast } from "sonner";

export default function VerifyPage() {
  const router = useRouter();
  const { pending, hydrated, completeLogin, setPending } = useAuth();
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [verifying, setVerifying] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [resendIn, setResendIn] = React.useState(pending?.resendCooldownSec ?? 60);
  const [devCode, setDevCode] = React.useState<string | null>(null);
  const inputs = React.useRef<(HTMLInputElement | null)[]>([]);

  React.useEffect(() => {
    if (!hydrated) return;
    if (!pending) {
      router.replace("/auth/login");
    }
  }, [hydrated, pending, router]);

  React.useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  // Development convenience: when no delivery provider is configured the code
  // lives only in the server's in-memory dev mailbox (and console). Read it
  // back and prefill the boxes so the local flow completes without watching
  // the API console. This endpoint is a hard 404 in production.
  const devReadable = pending?.environment === "development" && !pending.delivery?.delivered;
  React.useEffect(() => {
    if (!devReadable || !pending) return;
    let cancelled = false;
    api.auth
      .devOtp(pending.transactionId)
      .then(({ otp }) => {
        if (cancelled) return;
        setDevCode(otp);
        setDigits(otp.split(""));
      })
      .catch(() => {
        /* no dev code — the transaction may have come from another server */
      });
    return () => {
      cancelled = true;
    };
  }, [devReadable, pending?.transactionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const resendCode = async () => {
    if (!pending) return;
    setResending(true);
    try {
      const fresh = await api.auth.resendOtp(pending.transactionId);
      setResendIn(fresh.resendCooldownSec);
      const nextPending = {
        ...pending,
        transactionId: fresh.transactionId,
        maskedRecipient: fresh.maskedRecipient,
        channel: fresh.channel,
        delivery: fresh.delivery,
        environment: fresh.environment,
        expiresInSec: fresh.expiresInSec,
        resendCooldownSec: fresh.resendCooldownSec,
      };
      setPending(nextPending);
      if (pending.environment === "development" && !fresh.delivery?.delivered) {
        api.auth
          .devOtp(fresh.transactionId)
          .then(({ otp }) => {
            setDevCode(otp);
            setDigits(otp.split(""));
          })
          .catch(() => setDevCode(null));
      } else {
        setDevCode(null);
      }
      toast.success("A fresh verification code has been sent");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Could not resend the code. Please try again.";
      toast.error(message);
    } finally {
      setResending(false);
    }
  };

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
    if (!valid || !pending) return;
    setVerifying(true);
    try {
      const session = await api.auth.verifyOtp(pending.transactionId, code);
      completeLogin(session);
      toast.success("Identity verified — welcome to NyayaFlow");
      router.replace("/dashboard");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Verification failed. Please check the code and try again.";
      toast.error(message);
      setDigits(["", "", "", "", "", ""]);
      inputs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  if (!pending && !hydrated) return null;
  if (!pending) return null;

  const RecipientIcon = pending.channel === "EMAIL" ? Mail : Phone;

  return (
    <AuthShell title="Verify your identity" description="A 6-digit code was sent to your registered contact.">
      <div className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-electric/10 text-brand-electric">
            <RecipientIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium">Code sent to</p>
            <p className="text-xs text-muted-foreground">{pending.maskedRecipient}</p>
          </div>
        </div>
        {devReadable && (
          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-400">
            <p className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Development server — no delivery provider is configured.
            </p>
            {devCode ? (
              <p className="mt-1">
                Your code is <code className="rounded bg-card px-1.5 py-0.5 font-mono text-sm font-bold tracking-widest text-amber-900 dark:text-amber-200">{devCode}</code>{" "}
                (auto-filled below).
              </p>
            ) : (
              <p className="mt-1">The code is printed in the API console. If you don't see it here, it was issued by a different server instance.</p>
            )}
          </div>
        )}
        {pending.environment === "development" && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <MailCheck className="h-3 w-3" /> Development environment
          </p>
        )}
      </div>

      <div className="mt-5 flex justify-between gap-2" role="group" aria-label="One-time password">
        {digits.map((d, i) => (
          <Input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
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

      <Button variant="primary" size="lg" className="mt-4 w-full" disabled={!valid || verifying} onClick={submit}>
        {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        Verify & continue
      </Button>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Didn't receive it?{" "}
        <button
          onClick={resendCode}
          disabled={resendIn > 0 || resending}
          className={
            resendIn > 0 || resending
              ? "cursor-default text-muted-foreground"
              : "font-medium text-brand-electric hover:underline"
          }
        >
          {resending ? (
            <>
              <Loader2 className="mr-1 inline h-3 w-3 animate-spin" /> Resending…
            </>
          ) : resendIn > 0 ? (
            `Resend in ${resendIn}s`
          ) : (
            "Resend now"
          )}
        </button>
      </p>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Having trouble?{" "}
        <Link href="/auth/login" className="font-medium text-brand-electric hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
