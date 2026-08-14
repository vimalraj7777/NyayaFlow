import Link from "next/link";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="font-display text-xl font-bold tracking-tight">
            Nyaya<span className="text-brand-electric">Flow</span>
          </Link>
          <Link href="/auth/login" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Sign in
          </Link>
        </div>
        {children}
        <p className="mt-12 border-t border-border/60 pt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} NyayaFlow. A judicial technology initiative. ·{" "}
          <Link href="/legal/terms" className="underline-offset-4 hover:underline">Terms</Link> ·{" "}
          <Link href="/legal/privacy" className="underline-offset-4 hover:underline">Privacy</Link>
        </p>
      </div>
    </div>
  );
}
