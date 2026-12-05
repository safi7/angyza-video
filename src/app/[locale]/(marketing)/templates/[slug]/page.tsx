import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { TemplateDetailPage } from "@/components/pages/templates-page";
import { getTemplatePage, TEMPLATE_SLUGS } from "@/content/templates";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { hreflang, localePath, OG_LOCALE } from "@/lib/structured-data";

type Params = Promise<{ locale: string; slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TEMPLATE_SLUGS.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getTemplatePage(slug);
  if (!page || !hasLocale(routing.locales, locale)) return {};
  const c = page.copy[locale];
  return pageMetadata({
    title: c.title,
    description: c.description,
    path: localePath(locale, `/templates/${slug}`),
    languages: hreflang(`/templates/${slug}`),
    openGraphLocale: OG_LOCALE[locale],
  });
}

export default async function Page({ params }: { params: Params }) {
  const { locale, slug } = await params;
  const page = getTemplatePage(slug);
  if (!page || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <TemplateDetailPage page={page} locale={locale} />;
}
