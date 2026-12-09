import { motion } from "framer-motion";
import { AlertTriangle, KeyRound, RotateCcw, Compass } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

export function SkeletonBlock({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3" data-testid="state-loading" aria-busy="true">
      <Skeleton className="h-28 w-full rounded-3xl bg-parchment" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-4 rounded-full bg-parchment" style={{ width: `${88 - i * 14}%` }} />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-destructive/25 bg-card p-6 text-center shadow-sm" data-testid="state-error">
      <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="font-display text-lg text-forest">Content could not be reached</p>
      <p className="mt-1 text-sm text-muted-foreground">{message ?? "The learning service did not respond. Your progress on this device is safe."}</p>
      {onRetry && (
        <button onClick={onRetry} data-testid="button-retry" className="mt-4 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm text-ivory transition-transform active:scale-95">
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
      )}
    </motion.div>
  );
}

/** Clearly labelled placeholder. Never contains Quranic text. */
export function NonQuranicPlaceholder({ title, message, compact = false }: { title?: string; message?: string | null; compact?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-dashed border-gold bg-parchment/60 p-5" data-testid="state-placeholder">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-ivory px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
        <KeyRound className="h-3 w-3" /> Non-Quranic Placeholder
      </span>
      <p className="mt-3 font-display text-base text-forest">{title ?? "Quranic content is not connected yet"}</p>
      {!compact && (
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {message ?? "Quran Foundation API credentials (QF_CLIENT_ID and QF_CLIENT_SECRET) are not yet configured on the server."} No verse text, translation, or recitation is shown in its place — authentic content only appears once it can be fetched from the Quran Foundation.
        </p>
      )}
    </div>
  );
}

export function UnsupportedSurah({ chapter }: { chapter: string | number }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-7 text-center shadow-sm" data-testid="state-unsupported">
      <Compass className="mx-auto h-7 w-7 text-gold" />
      <p className="mt-3 font-display text-xl text-forest">Chapter {chapter} isn't on this path yet</p>
      <p className="mt-1 text-sm text-muted-foreground">This Ramadan, the journey begins with Surah Al-Fil.</p>
      <Link href="/surah/105" data-testid="link-al-fil" className="mt-5 inline-flex rounded-full bg-forest px-5 py-2.5 text-sm text-ivory">Go to Surah Al-Fil</Link>
    </div>
  );
}
