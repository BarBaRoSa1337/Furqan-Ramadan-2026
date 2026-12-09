import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Check,
  ChevronRight,
  CircleDot,
  ExternalLink,
  FileText,
  Headphones,
  Languages,
  Mic2,
  RotateCcw,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import {
  getGetContentSourcesQueryKey,
  useGetContentSources,
} from "@workspace/api-client-react";
import type { SourceDescriptor } from "@workspace/api-client-react";
import { PageFrame } from "@/components/page-frame";
import {
  ErrorState,
  NonQuranicPlaceholder,
} from "@/components/content-states";
import { Skeleton } from "@/components/ui/skeleton";
import {
  progressStore,
  setPreferredReciter,
} from "@/lib/progress-store";
import { useProgressState } from "@/hooks/use-progress";
import { audioManager } from "@/lib/audio-manager";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

function SourceRow({
  icon,
  label,
  source,
  testId,
}: {
  icon: React.ReactNode;
  label: string;
  source: SourceDescriptor | null;
  testId: string;
}) {
  return (
    <div className="flex gap-3.5 py-4" data-testid={testId}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-parchment text-forest">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[10.5px] uppercase tracking-[0.18em] text-emerald">
          {label}
        </p>
        {source ? (
          <>
            <p className="font-display text-[17px] text-forest">
              {source.authorOrReciter ?? source.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {source.name}
              {source.style ? ` · ${source.style}` : ""} · {source.language} · #
              {source.id}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Not configured</p>
        )}
      </div>
    </div>
  );
}

export default function Settings() {
  const q = useGetContentSources({
    query: { queryKey: getGetContentSourcesQueryKey() },
  });
  const progressState = useProgressState();
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const data = q.data;

  const activeReciterId =
    progressState.preferredReciterId ??
    data?.availableReciters.find((r) => r.isDefault)?.id ??
    null;

  const handleSelectReciter = (id: number, name: string) => {
    audioManager.stop();
    progressStore.set((s) => setPreferredReciter(s, id));
    toast({
      title: "Reciter updated",
      description: `Recitations will now stream from ${name}.`,
    });
  };

  const reset = () => {
    audioManager.stop();
    progressStore.reset();
    setOpen(false);
    toast({
      title: "Progress cleared",
      description: "Your path begins anew on this device.",
    });
  };

  return (
    <PageFrame
      backHref="/"
      backLabel="Home"
      eyebrow="Settings"
      title="Sources & care"
    >
      {data && data.availableReciters.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl text-forest">
            Preferred reciter
          </h2>
          <div className="space-y-2" data-testid="reciter-selector">
            {data.availableReciters.map((r) => {
              const selected = activeReciterId === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectReciter(r.id, r.name)}
                  data-testid={`settings-reciter-${r.id}`}
                  aria-pressed={selected}
                  className={cn(
                    "flex w-full items-center justify-between rounded-2xl border px-5 py-4 text-left transition-colors",
                    selected
                      ? "border-forest bg-forest text-ivory shadow-sm"
                      : "border-card-border bg-card text-forest hover:border-gold",
                  )}
                >
                  <div>
                    <p className="font-display text-[17px]">{r.name}</p>
                    <p
                      className={cn(
                        "text-xs",
                        selected ? "text-ivory/75" : "text-muted-foreground",
                      )}
                    >
                      {r.style ?? "Murattal"} · Ayah #{r.id}
                      {r.chapterReciterId
                        ? ` · Chapter #${r.chapterReciterId}`
                        : ""}
                    </p>
                  </div>
                  {selected && <Check className="h-5 w-5 text-gold" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl text-forest">Content sources</h2>
          {data && (
            <span
              className={
                "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] " +
                (data.configured
                  ? "bg-emerald/10 text-emerald"
                  : "bg-gold/20 text-ink")
              }
              data-testid="status-configured"
            >
              <CircleDot className="h-3 w-3" />{" "}
              {data.configured ? "Connected" : "Not connected"} ·{" "}
              {data.environment}
            </span>
          )}
        </div>
        <div className="rounded-[26px] border border-card-border bg-card px-5 shadow-sm">
          {q.isLoading ? (
            <div className="space-y-4 py-5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 rounded-2xl bg-parchment" />
              ))}
            </div>
          ) : q.isError ? (
            <div className="py-5">
              <ErrorState onRetry={() => q.refetch()} />
            </div>
          ) : data ? (
            <div className="divide-y divide-border">
              <SourceRow
                testId="source-reciter"
                icon={<Mic2 className="h-[18px] w-[18px]" />}
                label="Ayah Recitation"
                source={data.resources?.recitation ?? null}
              />
              <SourceRow
                testId="source-chapter-reciter"
                icon={<Headphones className="h-[18px] w-[18px]" />}
                label="Full Surah Recitation"
                source={data.resources?.chapterReciter ?? null}
              />
              <SourceRow
                testId="source-translation"
                icon={<Languages className="h-[18px] w-[18px]" />}
                label="Translation"
                source={data.resources?.translation ?? null}
              />
              <SourceRow
                testId="source-tafsir"
                icon={<ScrollText className="h-[18px] w-[18px]" />}
                label="Tafsir"
                source={data.resources?.tafsir ?? null}
              />
            </div>
          ) : null}
        </div>
        {data && !data.configured && (
          <div className="mt-3">
            <NonQuranicPlaceholder
              compact
              title="QF_CLIENT_ID and QF_CLIENT_SECRET are not yet configured"
            />
          </div>
        )}
      </section>

      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="girih-bg relative mt-8 overflow-hidden rounded-[26px] bg-forest p-6 text-ivory"
      >
        <p className="text-[10.5px] uppercase tracking-[0.2em] text-gold">
          Attribution
        </p>
        <p className="mt-2 text-[15px] leading-relaxed" data-testid="text-attribution">
          {data?.attribution ??
            "Quranic text, translation, tafsir, and recitation are provided by the Quran Foundation."}
        </p>
        {data?.termsUrl && (
          <a
            href={data.termsUrl}
            target="_blank"
            rel="noreferrer"
            data-testid="link-qf-terms"
            className="mt-4 inline-flex items-center gap-1.5 text-sm text-gold underline-offset-4 hover:underline"
          >
            Quran Foundation developer terms{" "}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        {data?.privacySummary && (
          <p className="mt-4 border-t border-ivory/15 pt-4 text-xs text-ivory/70">
            {data.privacySummary}
          </p>
        )}
      </motion.section>

      <section className="mt-8 space-y-2">
        <Link
          href="/privacy"
          data-testid="link-privacy"
          className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-4 text-forest hover:border-gold"
        >
          <span className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald" /> Privacy Policy
          </span>
          <ChevronRight className="h-4 w-4" />
        </Link>
        <Link
          href="/terms"
          data-testid="link-terms"
          className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-4 text-forest hover:border-gold"
        >
          <span className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-emerald" /> Terms of Use
          </span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="mt-10 rounded-[26px] border border-destructive/25 p-5">
        <h2 className="font-display text-lg text-forest">
          Reset learning progress
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Clears every mark stored in this browser. This cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="button-reset-progress"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/5"
        >
          <RotateCcw className="h-4 w-4" /> Reset progress
        </button>
      </section>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="rounded-[28px] border-card-border bg-ivory">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl text-forest">
              Begin again?
            </AlertDialogTitle>
            <AlertDialogDescription>
              All Understanding and Memorization marks for Surah Al-Fil will be
              removed from this device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-testid="button-reset-cancel"
              className="rounded-full"
            >
              Keep my progress
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-reset-confirm"
              onClick={reset}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageFrame>
  );
}
