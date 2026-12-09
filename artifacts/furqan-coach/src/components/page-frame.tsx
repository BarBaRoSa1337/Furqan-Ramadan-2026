import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { StarMark } from "@/components/ornament";

export function PageFrame({ children, backHref, backLabel = "Back", title, eyebrow }: { children: React.ReactNode; backHref?: string; backLabel?: string; title?: string; eyebrow?: string }) {
  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-xl px-5 pb-16 pt-5 sm:px-8">
      <header className="mb-8 flex items-center justify-between">
        {backHref ? (
          <Link href={backHref} data-testid="link-back" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3.5 py-2 text-sm text-ink transition-colors hover:border-gold">
            <ArrowLeft className="h-4 w-4" /> {backLabel}
          </Link>
        ) : <span />}
        <Link href="/" data-testid="link-brand" className="flex items-center gap-2 text-forest">
          <StarMark className="h-5 w-5 text-gold" />
          <span className="font-display text-[15px] tracking-tight">Furqan</span>
        </Link>
      </header>
      <motion.main initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        {(eyebrow || title) && (
          <div className="mb-8">
            {eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-emerald">{eyebrow}</p>}
            {title && <h1 className="mt-2 font-display text-[34px] leading-[1.05] tracking-tight text-forest">{title}</h1>}
          </div>
        )}
        {children}
      </motion.main>
    </div>
  );
}

export function ProseSection({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border/80 py-6 first:border-t-0 first:pt-0">
      <h2 className="font-display text-xl text-forest">{heading}</h2>
      <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink/85">{children}</div>
    </section>
  );
}
