import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HomePage } from "@/components/pages/home-page";
import { HOME } from "@/content/home";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { hreflang, localePath, OG_LOCALE } from "@/lib/structured-data";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const c = HOME[locale];
  return pageMetadata({
    absoluteTitle: c.title,
    description: c.description,
    path: localePath(locale),
    languages: hreflang("/"),
    openGraphLocale: OG_LOCALE[locale],
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <HomePage locale={locale} />;
}
