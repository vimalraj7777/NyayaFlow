import { cn } from "@/lib/utils";

export function Logo({ className, withWordmark = false }: { className?: string; withWordmark?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-navy via-brand-navy-light to-brand-royal shadow-[0_4px_16px_-4px_rgba(15,26,60,0.55)] ring-1 ring-white/10">
        <ScaleMark className="h-[22px] w-[22px] text-brand-gold-light" />
      </div>
      {withWordmark && (
        <div className="leading-none">
          <span className="font-display text-[17px] font-bold tracking-tight text-foreground">
            Nyaya<span className="text-brand-gold">Flow</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return <ScaleMark className={cn("h-5 w-5", className)} />;
}

function ScaleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="1.9" r="1.15" fill="currentColor" stroke="none" />
      <path
        d="M12 3.05v6.1M8.5 4.4h7M10.25 6.5h3.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3.5 11.5h17M12 9.15v2.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 11.5v2.1M18 11.5v2.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M3.6 13.6c.6 1.5 1.7 2.35 2.9 2.35s2.3-.85 2.9-2.35"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 13.6c.6 1.5 1.7 2.35 2.9 2.35s2.3-.85 2.9-2.35"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
