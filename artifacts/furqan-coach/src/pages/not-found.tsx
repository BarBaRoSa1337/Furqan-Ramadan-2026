import { Link } from "wouter";
import { PageFrame } from "@/components/page-frame";
import { StarMark } from "@/components/ornament";

export default function NotFound() {
  return (
    <PageFrame>
      <div className="mt-10 text-center">
        <StarMark className="mx-auto h-12 w-12 text-gold" />
        <h1 className="mt-5 font-display text-3xl text-forest">This path doesn't lead anywhere</h1>
        <p className="mt-2 text-sm text-muted-foreground">The page you were looking for isn't here.</p>
        <Link href="/" data-testid="link-home" className="mt-6 inline-flex rounded-full bg-forest px-6 py-3 text-sm text-ivory">Return home</Link>
      </div>
    </PageFrame>
  );
}
