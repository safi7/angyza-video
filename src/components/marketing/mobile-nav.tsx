"use client";

import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { HeaderLocaleSwitch } from "./language-links";
import { OpenEditor } from "./open-editor";

type NavLink = { href: string; label: string };

/** Menu for small screens. The desktop nav in SiteHeader is hidden below lg. */
export function MobileNav({ links, tools, helpHref }: { links: NavLink[]; tools: NavLink[]; helpHref: string }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
        className="grid size-9 place-items-center rounded-pill text-ink hover:bg-ink-soft"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <nav id="mobile-menu" aria-label={t("nav.main")} className="absolute inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-surface px-4 pt-2 pb-6 shadow-float">
          <ul className="space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={close} className="block rounded-card px-3 py-2.5 font-medium text-ink hover:bg-ink-soft">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={helpHref} className="block rounded-card px-3 py-2.5 font-medium text-ink hover:bg-ink-soft">
                {t("nav.help")}
              </a>
            </li>
          </ul>
          <p className="mt-4 px-3 text-xs font-semibold text-muted">{t("nav.tools")}</p>
          <ul className="mt-1 grid grid-cols-2 gap-1">
            {tools.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={close} className="block rounded-card px-3 py-2 text-sm text-ink hover:bg-ink-soft">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-3 px-1">
            <HeaderLocaleSwitch />
          </div>
          <div className="mt-4 grid">
            <OpenEditor page="mobile_nav" placement="nav" size="md">
              {t("nav.openEditor")}
            </OpenEditor>
          </div>
        </nav>
      )}
    </div>
  );
}
