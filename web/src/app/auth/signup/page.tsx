"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { BadgeCheck, Gavel, Landmark, Loader2, Scale, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(3, "Enter your full name"),
  email: z.string().email("Enter a valid email"),
  organization: z.string().min(2, "Enter your court, firm or organisation"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  terms: z.boolean().refine((v) => v === true, "Please accept the terms"),
});

type FormValues = z.infer<typeof schema>;

const ROLES = [
  { id: "JUDGE", label: "Judge / Bench", icon: Landmark, desc: "Cause lists, orders, analytics" },
  { id: "LAWYER", label: "Advocate", icon: Gavel, desc: "Calendar, clients, conflicts" },
  { id: "LITIGANT", label: "Citizen / Litigant", icon: UserRound, desc: "Track my cases" },
  { id: "ADMIN", label: "Court Administrator", icon: ShieldCheck, desc: "Registry, users, audit" },
];

export default function SignupPage() {
  const { signUp } = useAuth();
  const router = useRouter();
  const [role, setRole] = React.useState<string>("JUDGE");
  const [pending, setPending] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setPending(true);
    try {
      await signUp({
        name: values.name,
        email: values.email,
        password: values.password,
        role,
        title: values.organization,
      });
      toast.success("Account created — a verification code has been sent");
      router.replace("/auth/verify");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create your account.";
      toast.error(message);
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell title="Create your account" description="Choose your role to personalise NyayaFlow for your work.">
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map((r, i) => (
          <motion.button
            key={r.id}
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => setRole(r.id)}
            className={cn(
              "rounded-2xl border p-3 text-left transition-all",
              role === r.id
                ? "border-brand-electric/50 bg-brand-electric/5 shadow-glow"
                : "border-border/70 bg-card/50 hover:border-border hover:bg-card",
            )}
          >
            <r.icon className={cn("mb-2 h-4 w-4", role === r.id ? "text-brand-electric" : "text-muted-foreground")} />
            <p className="text-xs font-semibold leading-tight">{r.label}</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">{r.desc}</p>
          </motion.button>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" autoComplete="name" placeholder="Ananya Sharma" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="organization">Court / Firm</Label>
            <Input id="organization" autoComplete="organization" placeholder="High Court of Delhi" {...register("organization")} />
            {errors.organization && <p className="text-xs text-destructive">{errors.organization.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Official email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@court.gov.in" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" placeholder="Min. 8 characters" {...register("password")} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5">
            <BadgeCheck className="h-4 w-4 text-brand-electric" /> Verify your email instantly
          </Label>
          <p className="text-xs text-muted-foreground">
            If your domain matches a registered court, you'll be approved automatically — no waitlist.
          </p>
        </div>

        <div className="space-y-1">
          <label className="flex cursor-pointer items-start gap-2 text-sm text-muted-foreground">
            <Checkbox {...register("terms")} onCheckedChange={(c) => setValue("terms", c === true)} className="mt-0.5" />
            <span>
              I agree to the{" "}
              <Link href="/legal/terms" className="font-medium text-brand-electric hover:underline">Terms of Service</Link> and{" "}
              <Link href="/legal/privacy" className="font-medium text-brand-electric hover:underline">Privacy Policy</Link>
            </span>
          </label>
          {errors.terms && <p className="text-xs text-destructive">{errors.terms.message}</p>}
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/auth/login" className="font-medium text-brand-electric hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
