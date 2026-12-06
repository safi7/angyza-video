"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { LOCALE_META } from "@/i18n/meta";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

// All three languages are in the menu.

const MENU_LOCALES: readonly Locale[] = routing.locales;

/** Dropdown language switch. Keeps the current path and only changes the locale. */
export function LocaleMenu({ compact = false, className }: { compact?: boolean; className?: string }) {
  const t = useTranslations("lang");
  const pathname = usePathname() || "/";
  const current = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const label = t("label");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (MENU_LOCALES.length < 2) return null;

  return (
    <div className={cn("relative", className)} ref={ref}>
      <button
        type="button"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface font-semibold text-ink transition-colors hover:bg-ink-soft",
          compact ? "h-9 gap-1 px-2.5 text-xs" : "h-9 px-3 text-sm",
        )}
        aria-label={`${LOCALE_META[current].name}, ${label}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <Languages className={cn("shrink-0 text-muted", compact ? "size-3.5" : "size-4")} aria-hidden="true" />
        <span className={cn(compact && "hidden sm:inline")} lang={LOCALE_META[current].htmlLang}>
          {LOCALE_META[current].name}
        </span>
        <ChevronDown className={cn("text-muted transition-transform", open && "rotate-180", compact ? "size-3.5" : "size-4")} aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={menuId}
          role="listbox"
          aria-label={label}
          className="absolute end-0 z-50 mt-2 min-w-[11rem] animate-fade-up overflow-hidden rounded-card border border-border bg-surface py-1 shadow-float"
        >
          {MENU_LOCALES.map((l) => {
            const active = l === current;
            return (
              <Link
                key={l}
                href={pathname}
                locale={l}
                role="option"
                aria-selected={active}
                lang={LOCALE_META[l].htmlLang}
                hrefLang={LOCALE_META[l].htmlLang}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 text-sm transition-colors",
                  active ? "bg-brand-soft font-semibold text-brand" : "text-ink hover:bg-ink-soft",
                )}
                onClick={() => setOpen(false)}
              >
                <span className="flex-1">{LOCALE_META[l].name}</span>
                {active ? <Check className="size-4 shrink-0" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** Footer language picker. Locale pages keep a way back to English. */
export function LanguageLinks({ className }: { className?: string }) {
  const t = useTranslations("lang");
  const pathname = usePathname() || "/";
  const current = useLocale();
  if (MENU_LOCALES.length < 2) {
    if (current === "en") return null;
    return (
      <Link href={pathname} locale="en" className={cn("inline-flex min-h-6 items-center text-sm font-medium text-muted hover:text-ink", className)} hrefLang="en" lang="en">
        English
      </Link>
    );
  }
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <span className="text-xs text-muted">{t("label")}</span>
      <LocaleMenu />
    </div>
  );
}

/** Compact header language switch. */
export function HeaderLocaleSwitch({ className }: { className?: string }) {
  return <LocaleMenu compact className={className} />;
}
