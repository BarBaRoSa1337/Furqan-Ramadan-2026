import { cn } from "@/lib/utils";

/** Restrained eight-pointed star (khatam), drawn as two overlapping squares. */
export function StarMark({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} aria-hidden="true">
      <g fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <rect x="5" y="5" width="14" height="14" />
        <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
      </g>
      <circle cx="12" cy="12" r="2.2" fill={filled ? "#F8F5ED" : "currentColor"} />
    </svg>
  );
}

export function OrnamentRule({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-gold", className)} aria-hidden="true">
      <div className="gold-rule flex-1" />
      <StarMark className="h-4 w-4" />
      <div className="gold-rule flex-1" />
    </div>
  );
}

/** Arched niche frame, echoing a mihrab, used to hold Quranic text. */
export function ArchFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative rounded-t-[999px] rounded-b-[28px] border border-gold/50 bg-card p-1.5 shadow-md", className)}>
      <div className="rounded-t-[999px] rounded-b-[22px] border border-gold/25 px-5 pb-7 pt-14 sm:px-8">
        {children}
      </div>
    </div>
  );
}
