import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { TemplatesIndexPage } from "@/components/pages/templates-page";
import { TEMPLATES_INDEX } from "@/content/templates";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { hreflang, localePath, OG_LOCALE } from "@/lib/structured-data";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const c = TEMPLATES_INDEX[locale];
  return pageMetadata({
    title: c.title,
    description: c.description,
    path: localePath(locale, "/templates"),
    languages: hreflang("/templates"),
    openGraphLocale: OG_LOCALE[locale],
  });
}

export default async function Page({ params }: { params: Params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <TemplatesIndexPage locale={locale} />;
}
