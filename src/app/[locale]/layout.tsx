import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { sora, vazirmatn } from "@/assets/fonts";
import { AnalyticsBody, AnalyticsHead } from "@/components/analytics/analytics";
import { ToastProvider } from "@/components/ui/toast";
import { ServiceWorker } from "@/components/pwa/service-worker";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { brand, pageTitle } from "@/config/brand";
import { siteUrl } from "@/config/site";
import { routing } from "@/i18n/routing";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: pageTitle(), template: `%s | ${brand.name}` },
  description: brand.shortDescription,
  applicationName: brand.name,
  openGraph: {
    type: "website",
    siteName: brand.name,
    locale: "en_US",
    title: pageTitle(),
    description: brand.tagline,
    images: [{ url: "/brand/og-default.png", width: 1200, height: 630, alt: brand.tagline }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle(),
    description: brand.tagline,
    images: ["/brand/og-default.png"],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: brand.themeColor,
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  const dir = locale === "en" ? "ltr" : "rtl";
  const lang = locale === "fa" ? "fa-AF" : locale;

  return (
    <html lang={lang} dir={dir} className={`${sora.variable} ${vazirmatn.variable}`}>
      <head>
        <AnalyticsHead />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ToastProvider>{children}</ToastProvider>
          <AnalyticsBody />
          <ServiceWorker />
          <SpeedInsights />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
