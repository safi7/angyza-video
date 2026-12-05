import { getLocale, getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { TASK_PAGES } from "@/content/tasks";
import type { Locale } from "@/content/types";
import { docsUrl } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { HeaderLocaleSwitch } from "./language-links";
import { MobileNav } from "./mobile-nav";
import { OpenEditor } from "./open-editor";

export async function SiteHeader() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations();
  const tools = TASK_PAGES.map((p) => ({ href: `/${p.slug}`, label: p.copy[locale].navTitle }));
  const links = [
    { href: "/#tools", label: t("nav.tools") },
    { href: "/templates", label: t("nav.templates") },
    { href: "/projects", label: t("nav.projects") },
  ];
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 min-w-0 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Logo />
        <nav className="hidden min-w-0 items-center gap-1 text-sm font-medium text-muted lg:flex" aria-label={t("nav.main")}>
          <div className="group relative">
            <button className="rounded-pill px-3 py-2 hover:text-ink" aria-haspopup="true">
              {t("nav.tools")}
            </button>
            <div className="invisible absolute top-full start-0 grid w-[46rem] translate-y-1 grid-cols-3 gap-0.5 rounded-card border border-border bg-surface p-2 opacity-0 shadow-float transition-all group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
              {tools.map((item) => (
                <Link key={item.href} href={item.href} className="block rounded-card px-3 py-2 text-sm text-ink hover:bg-ink-soft">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
          <Link href="/templates" className="rounded-pill px-3 py-2 hover:text-ink">
            {t("nav.templates")}
          </Link>
          <Link href="/projects" className="rounded-pill px-3 py-2 hover:text-ink">
            {t("nav.projects")}
          </Link>
          <a href={docsUrl} className="rounded-pill px-3 py-2 hover:text-ink">
            {t("nav.help")}
          </a>
        </nav>
        <div className="ms-auto flex shrink-0 items-center gap-2">
          <HeaderLocaleSwitch />
          <OpenEditor page="header" placement="nav" size="sm" className="hidden sm:inline-flex">
            {t("nav.openEditor")}
          </OpenEditor>
          <MobileNav links={links} tools={tools} helpHref={docsUrl} />
        </div>
      </div>
    </header>
  );
}
