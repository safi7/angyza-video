import type { Locale } from "@/i18n/routing";

/** Names shown in the language menu. Page copy lives in the locale JSON files. */
export const LOCALE_META: Record<Locale, { name: string; htmlLang: string }> = {
  en: { name: "English", htmlLang: "en" },
  ps: { name: "پښتو", htmlLang: "ps" },
  fa: { name: "دری", htmlLang: "fa-AF" },
};
