"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, KeyRound, Send } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { api, ApiError, type OtpChallenge } from "@/lib/api/client";

type Step = "identifier" | "verify" | "reset";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = React.useState<Step>("identifier");
  const [pending, setPending] = React.useState(false);
  const [identifier, setIdentifier] = React.useState("");
  const [challenge, setChallenge] = React.useState<OtpChallenge & { submitted: boolean } | null>(null);
  const [otp, setOtp] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [masked, setMasked] = React.useState("");
  const [cooldown, setCooldown] = React.useState(0);

  const beginCooldown = (secs: number) => {
    setCooldown(secs);
    const id = window.setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    try {
      const res = await api.auth.forgotPassword(identifier.trim());
      setChallenge(res);
      if (res.requiresOtp && res.transactionId && res.maskedRecipient) {
        setMasked(res.maskedRecipient);
        setStep("verify");
        if (res.resendCooldownSec) beginCooldown(res.resendCooldownSec);
        toast.message("Code sent", {
          description: res.delivery?.delivered
            ? `A 6-digit code was sent to ${res.maskedRecipient}.`
            : `Delivery provider not configured (${res.delivery?.provider ?? "none"}). Code available in the server console for this transaction.`,
        });
      } else {
        setStep("reset");
        toast.success("If that account exists, a reset code has been sent.");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not request a reset");
    } finally {
      setPending(false);
    }
  };

  const resend = async () => {
    if (!challenge?.transactionId) return;
    setPending(true);
    try {
      const res = await api.auth.resendOtp(challenge.transactionId);
      setChallenge({ ...challenge, ...res });
      if (res.maskedRecipient) setMasked(res.maskedRecipient);
      if (res.resendCooldownSec) beginCooldown(res.resendCooldownSec);
      toast.message("New code sent", {
        description: res.delivery?.delivered ? `Sent to ${res.maskedRecipient}.` : "Code available in the server console for this transaction.",
      });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not resend the code");
    } finally {
      setPending(false);
    }
  };

  const verifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setPending(true);
    try {
      await api.auth.resetPassword(challenge!.transactionId, otp, newPassword);
      toast.success("Password updated");
      router.push("/auth/login");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not reset your password");
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      description={
        step === "identifier"
          ? "Enter your registered email or phone and we'll send a verification code."
          : step === "verify"
            ? `Enter the 6-digit code sent to ${masked}.`
            : "Choose a new password."
      }
    >
      {step === "identifier" && (
        <form onSubmit={requestReset} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="identifier">Registered email or phone</Label>
            <Input id="identifier" autoComplete="username" placeholder="you@court.gov.in or +91 98765 43210" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending || identifier.trim().length < 3}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send verification code
          </Button>
        </form>
      )}

      {step === "verify" && (
        <form onSubmit={verifyReset} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="otp">Verification code</Label>
            <Input
              id="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              className="text-center font-mono text-lg tracking-[0.5em]"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <Input id="newPassword" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" placeholder="Repeat the new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={pending || otp.length !== 6 || newPassword.length < 8 || newPassword !== confirm}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            Update password
          </Button>
          <button
            type="button"
            onClick={resend}
            disabled={pending || cooldown > 0}
            className="mx-auto block text-sm text-brand-electric underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </form>
      )}

      {step === "reset" && (
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <ArrowRight className="h-5 w-5 rotate-[-45deg]" />
          </div>
          <p className="text-sm font-medium">Check your inbox</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            If an account exists for that address, a reset code has been sent. Follow the on-screen steps to set a new password.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => { setStep("identifier"); setChallenge(null); }}>
            Try a different address
          </Button>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered your password?{" "}
        <Link href="/auth/login" className="font-medium text-brand-electric hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
