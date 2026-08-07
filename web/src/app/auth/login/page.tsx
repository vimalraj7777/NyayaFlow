"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

const schema = z.object({
  email: z.string().email("Enter a valid official email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  remember: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

const DEMO_ACCOUNTS = [
  { label: "Judge", email: "judge@nyayaflow.in", icon: "⚖️" },
  { label: "Advocate", email: "lawyer@nyayaflow.in", icon: "👩‍⚖️" },
  { label: "Citizen", email: "citizen@nyayaflow.in", icon: "🧑‍💼" },
  { label: "Admin", email: "admin@nyayaflow.in", icon: "🛡️" },
];

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "judge@nyayaflow.in", password: "nyayaflow123", remember: true } });

  const onSubmit = async (values: FormValues) => {
    setPending(true);
    try {
      const { requiresOtp } = await signIn(values.email, values.password);
      if (requiresOtp) {
        router.replace("/auth/verify");
        return;
      }
      toast.success("Signed in successfully");
      router.replace("/dashboard");
    } catch {
      toast.error("Sign-in failed. Please check your credentials.");
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell title="Sign in to NyayaFlow" description="Welcome back. Enter your official credentials to continue.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@court.gov.in" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/auth/forgot-password" className="text-xs font-medium text-brand-electric hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Checkbox defaultChecked {...register("remember")} onCheckedChange={(c) => setValue("remember", c === true)} />
            Remember me for 30 days
          </label>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Protected by 2FA
          </span>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        OR CONTINUE WITH
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="outline" className="gap-2">
          <KeyRound className="h-4 w-4" /> Digital Signature
        </Button>
        <Button variant="outline" className="gap-2">
          <Sparkles className="h-4 w-4 text-brand-electric" /> e-Sanad SSO
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-8 rounded-2xl border border-brand-electric/15 bg-brand-electric/5 p-3"
      >
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-electric">
          <Sparkles className="h-3 w-3" /> Demo environments
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => setValue("email", a.email)}
              className="rounded-full border border-border/70 bg-card/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand-electric/40 hover:text-foreground"
            >
              {a.icon} {a.label}
            </button>
          ))}
        </div>
      </motion.div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to NyayaFlow?{" "}
        <Link href="/auth/signup" className="font-medium text-brand-electric hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
