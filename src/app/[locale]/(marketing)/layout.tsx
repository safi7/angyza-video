import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { WebVitals } from "@/components/marketing/web-vitals";

export default async function MarketingLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  // Pages here are static: next-intl reads the locale from this call instead of request headers.
  setRequestLocale((await params).locale);
  return (
    <div className="flex min-h-dvh flex-col">
      <WebVitals />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
