import { Link } from "@/i18n/navigation";
import { hubOrigin } from "@/lib/hub-auth";
import { cn } from "@/lib/utils";

/**
 * Brand kit Sunset files in public/brand (copied by `npm run brand:sync`, never edited or redrawn).
 * AngCut has no lockup file yet: the mark plus the live wordmark is the lockup.
 */

/** The Angyza mark (the A with its orbit). */
export function LogoMark({ className, variant = "color" }: { className?: string; variant?: "color" | "white" | "ink" }) {
  const src = variant === "white" ? "/brand/mark-mono-white.svg" : variant === "ink" ? "/brand/mark-mono-ink.svg" : "/brand/mark.svg";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={64} height={64} className={cn("size-8 shrink-0", className)} aria-hidden="true" />;
}

/** "AngCut" as live text: "Ang" in ink (or white), "Cut" in the Sunset gradient. Never set "Cut" in ink. */
export function Wordmark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span dir="ltr" className={cn("text-lg font-semibold tracking-tight", onDark ? "text-surface" : "text-ink", className)}>
      Ang<span className="text-sunset">Cut</span>
    </span>
  );
}

/** Small "by Angyza" link back to the hub. */
export function ByAngyza({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <a
      href={hubOrigin()}
      dir="ltr"
      lang="en"
      className={cn("inline-flex items-center gap-1.5 rounded-pill text-xs transition-colors", onDark ? "text-surface/60 hover:text-surface" : "text-muted hover:text-ink", className)}
    >
      <span>Part of</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mark.svg" alt="" width={16} height={16} className="size-4" />
      <span className={cn("font-semibold", onDark ? "text-surface/85" : "text-ink")}>Angyza</span>
    </a>
  );
}

export function Logo({ href = "/", className, onDark = false }: { href?: string; className?: string; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center gap-2", className)} aria-label="AngCut">
      <LogoMark className="size-8" variant={onDark ? "white" : "color"} />
      <Wordmark onDark={onDark} />
    </Link>
  );
}
