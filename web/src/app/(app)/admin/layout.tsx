"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { session, hydrated } = useAuth();
  const router = useRouter();

  const role = session?.user.role;
  const allowed = role === "SUPER_ADMIN" || role === "ADMIN";

  useEffect(() => {
    if (hydrated && session && !allowed) router.replace("/dashboard");
  }, [hydrated, session, allowed, router]);

  if (!hydrated || !session) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-electric border-t-transparent" />
      </div>
    );
  }

  if (!allowed) return null;

  return <>{children}</>;
}
