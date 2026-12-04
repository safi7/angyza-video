import type { Metadata } from "next";
import Link from "next/link";
import { sora, vazirmatn } from "@/assets/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found | AngCut",
  description: "We couldn't find that page.",
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${sora.variable} ${vazirmatn.variable}`}>
      <body className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 py-16 text-center font-sans text-ink antialiased">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="AngCut">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mark.svg" alt="" width={32} height={32} className="size-8" />
          <span className="text-lg font-semibold" dir="ltr">
            Ang<span className="text-sunset">Cut</span>
          </span>
        </Link>
        <p className="mt-12 text-sm font-semibold text-brand">404</p>
        <h1 className="mt-2 text-3xl font-semibold">We couldn&apos;t find that page</h1>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-pill bg-brand px-5 py-2.5 text-sm font-semibold text-surface">
            English
          </Link>
          <Link href="/ps" className="rounded-pill border border-border px-5 py-2.5 text-sm font-semibold" lang="ps">
            پښتو
          </Link>
          <Link href="/fa" className="rounded-pill border border-border px-5 py-2.5 text-sm font-semibold" lang="fa-AF">
            دری
          </Link>
        </div>
        <p className="mt-8 text-sm text-muted">
          <Link href="/editor" className="hover:text-ink">
            Open the editor
          </Link>
        </p>
      </body>
    </html>
  );
}
