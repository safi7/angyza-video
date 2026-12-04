import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { TaskPage } from "@/components/pages/task-page";
import { getTaskPage, TASK_SLUGS } from "@/content/tasks";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { hreflang, localePath, OG_LOCALE } from "@/lib/structured-data";

type Params = Promise<{ locale: string; slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => TASK_SLUGS.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const page = getTaskPage(slug);
  if (!page || !hasLocale(routing.locales, locale)) return {};
  const c = page.copy[locale];
  return pageMetadata({
    title: c.title,
    description: c.description,
    path: localePath(locale, `/${slug}`),
    languages: hreflang(`/${slug}`),
    openGraphLocale: OG_LOCALE[locale],
    fileImage: true,
  });
}

export default async function Page({ params }: { params: Params }) {
  const { locale, slug } = await params;
  const page = getTaskPage(slug);
  if (!page || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <TaskPage page={page} locale={locale} />;
}
