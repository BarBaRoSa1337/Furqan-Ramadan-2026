import { cn } from "@/lib/utils";

/** Every Quranic Arabic container: RTL, Arabic language, never machine-translated. */
export function QuranText({ children, className, as = "p", testId }: { children: React.ReactNode; className?: string; as?: "p" | "h2" | "span" | "div"; testId?: string }) {
  const Tag = as;
  return (
    <Tag dir="rtl" lang="ar" translate="no" data-testid={testId} className={cn("quran-text notranslate text-ink", className)}>
      {children}
    </Tag>
  );
}
