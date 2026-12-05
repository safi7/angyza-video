import { getLocale, getTranslations } from "next-intl/server";
import { ByAngyza, Logo } from "@/components/brand/logo";
import { docsUrl, supportEmail } from "@/config/site";
import { TASK_PAGES } from "@/content/tasks";
import type { Locale } from "@/content/types";
import { Link } from "@/i18n/navigation";
import { LanguageLinks } from "./language-links";

export async function SiteFooter() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();
  const half = Math.ceil(TASK_PAGES.length / 2);
  const cols = [TASK_PAGES.slice(0, half), TASK_PAGES.slice(half)];
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{t("footer.tagline")}</p>
          <ByAngyza className="mt-4" />
        </div>
        {cols.map((col, i) => (
          <div key={i}>
            <p className="text-sm font-semibold">{i === 0 ? t("footer.tools") : t("footer.moreTools")}</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {col.map((p) => (
                <li key={p.slug}>
                  <Link href={`/${p.slug}`} className="hover:text-ink">
                    {p.copy[locale].navTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="text-sm font-semibold">{t("footer.angyza")}</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <Link href="/templates" className="hover:text-ink">
                {t("nav.templates")}
              </Link>
            </li>
            <li>
              <a href={docsUrl} className="hover:text-ink">
                {t("footer.help")}
              </a>
            </li>
            <li>
              <a href="https://www.angyza.com/changelog/angcut" className="hover:text-ink">
                {t("footer.changelog")}
              </a>
            </li>
            <li>
              <a href="https://www.angyza.com/tools" className="hover:text-ink">
                {t("footer.allTools")}
              </a>
            </li>
            <li>
              <a href={`mailto:${supportEmail}`} className="hover:text-ink">
                {t("footer.contact")}
              </a>
            </li>
            <li>
              <a href="https://www.angyza.com/privacy" className="hover:text-ink">
                {t("footer.privacy")}
              </a>
            </li>
            <li>
              <a href="https://www.angyza.com/terms" className="hover:text-ink">
                {t("footer.terms")}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-5 text-xs text-muted sm:px-6">
          <span>{t("footer.rights")}</span>
          <LanguageLinks />
        </div>
      </div>
    </footer>
  );
}
