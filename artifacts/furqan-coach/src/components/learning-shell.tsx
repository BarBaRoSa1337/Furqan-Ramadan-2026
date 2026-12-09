import { motion } from "framer-motion";
import { X } from "lucide-react";
import { Link } from "wouter";
import type { LearningActivity } from "@/types/learning";
import { cn } from "@/lib/utils";

interface LearningShellProps {
  closeHref: string;
  onClose?: () => void;
  stepLabel: string;
  progress: number;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Shared frame for every learning step: close, session progress, scrolling activities, sticky footer. */
export function LearningShell({ closeHref, onClose, stepLabel, progress, children, footer }: LearningShellProps) {
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col">
      <div className="sticky top-0 z-20 bg-ivory/85 px-5 pb-3 pt-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-4">
          <Link href={closeHref} onClick={onClose} aria-label="Close and return to roadmap" data-testid="button-close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-card text-ink transition-transform hover:border-gold active:scale-90">
            <X className="h-[18px] w-[18px]" />
          </Link>
          <div className="flex-1">
            <div className="relative h-2.5 overflow-hidden rounded-full bg-parchment" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} data-testid="progress-session">
              <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald to-forest" initial={false} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} />
            </div>
          </div>
          <span className="w-12 text-right text-xs tabular-nums text-muted-foreground" data-testid="text-step">{stepLabel}</span>
        </div>
      </div>
      <motion.div className="flex-1 px-5 pb-36 pt-4 sm:px-8" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </motion.div>
      {footer && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-ivory via-ivory/95 to-ivory/0 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
          <div className="mx-auto max-w-xl px-5 sm:px-8">{footer}</div>
        </div>
      )}
    </div>
  );
}

/** Container for one activity. Future T02 activities render inside this. */
export function ActivityCard({ activity, index, children, className, aside }: { activity: LearningActivity; index: number; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <motion.section
      data-testid={`activity-${activity.id}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12 + index * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("rounded-[26px] border border-card-border bg-card p-5 shadow-sm", className)}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-emerald">{activity.title}</p>
          {activity.description && <p className="mt-0.5 text-[13px] text-muted-foreground">{activity.description}</p>}
        </div>
        {aside}
      </div>
      {children}
    </motion.section>
  );
}

export function ContinueButton({ onClick, disabled, children, hint, testId = "button-continue" }: { onClick: () => void; disabled?: boolean; children: React.ReactNode; hint?: string; testId?: string }) {
  return (
    <div>
      {hint && <p className="mb-2 text-center text-xs text-muted-foreground" data-testid="text-continue-hint">{hint}</p>}
      <motion.button
        whileTap={disabled ? undefined : { scale: 0.97 }}
        onClick={onClick}
        disabled={disabled}
        data-testid={testId}
        className="w-full rounded-full bg-forest py-4 text-[15px] font-medium tracking-wide text-ivory shadow-lg transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
      >
        {children}
      </motion.button>
    </div>
  );
}
