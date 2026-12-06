import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditorLoader } from "@/components/editor/editor-loader";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import "@/components/editor/video-fonts.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("editorPage");
  return pageMetadata({ title: t("title"), description: t("meta"), noindex: true });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("editorPage");
  return (
    <main>
      <h1 className="sr-only">{t("title")}</h1>
      <Suspense fallback={<EditorFallback label={t("loading")} />}>
        <EditorLoader />
      </Suspense>
    </main>
  );
}

function EditorFallback({ label }: { label: string }) {
  return (
    <div className="grid h-dvh place-items-center bg-night text-sm text-surface/70" role="status">
      {label}
    </div>
  );
}
