import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { CompletionState } from "@/types/learning";
import { cn } from "@/lib/utils";

export function DimensionToggle({ label, description, state, onToggle, icon, disabled, testId }: { label: string; description: string; state: CompletionState; onToggle: () => void; icon: React.ReactNode; disabled?: boolean; testId: string }) {
  const done = state === "completed";
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.98 }}
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={done}
      data-testid={testId}
      className={cn(
        "flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-colors disabled:opacity-50",
        done ? "border-emerald/50 bg-emerald/[0.07]" : "border-border bg-ivory hover:border-gold",
      )}
    >
      <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", done ? "bg-emerald text-ivory" : "bg-parchment text-forest")}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-muted-foreground">{done ? "Marked complete — tap to undo" : state === "in_progress" ? "In progress · " + description : description}</p>
      </div>
      <div className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors", done ? "border-emerald bg-emerald" : "border-gold/60")}>
        <motion.span initial={false} animate={{ scale: done ? 1 : 0, opacity: done ? 1 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
          <Check className="h-4 w-4 text-ivory" strokeWidth={3} />
        </motion.span>
      </div>
    </motion.button>
  );
}
