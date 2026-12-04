import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const common = (await import(`./locales/${locale}/common.json`)).default;
  const editor = (await import(`./locales/${locale}/editor.json`)).default;
  return { locale, messages: { ...common, editor } };
});
