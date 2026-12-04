import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { LinkButton } from "@/components/ui/button";
import { TASK_PAGES } from "@/content/tasks";
import type { Locale } from "@/content/types";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("errors");
  return pageMetadata({ title: t("notFoundTitle"), description: t("notFoundMeta"), noindex: true });
}

export default async function NotFound() {
  const t = await getTranslations("errors");
  const locale = (await getLocale()) as Locale;
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      <Logo />
      <p className="mt-12 text-sm font-semibold text-brand">404</p>
      <h1 className="mt-2 text-3xl font-semibold">{t("notFoundTitle")}</h1>
      <p className="mt-3 max-w-md text-muted">{t("notFoundBody")}</p>
      <div className="mt-8 flex gap-3">
        <LinkButton href="/">{t("goHome")}</LinkButton>
        <LinkButton href="/editor" variant="secondary">
          {t("openEditor")}
        </LinkButton>
      </div>
      <ul className="mt-10 flex max-w-2xl flex-wrap justify-center gap-2">
        {TASK_PAGES.map((p) => (
          <li key={p.slug}>
            <Link href={`/${p.slug}`} className="rounded-pill border border-border bg-surface px-3 py-1.5 text-sm text-ink hover:border-brand/40">
              {p.copy[locale].navTitle}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
