"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useEditor, type PanelId } from "@/editor/store";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { InspectorBody } from "./inspector";
import { PANEL_TABS, PanelBody } from "./side-panel";
import type { Layout } from "./use-layout";

/** Phones: one row of large tabs under the timeline. Each opens its panel in a bottom sheet; "Edit" opens the inspector. */
export function MobileBar() {
  const t = useTranslations("editor");
  const sheet = useEditor((s) => s.sheet);
  const selected = useEditor((s) => s.selection.length > 0);
  const open = (id: PanelId | "inspector") => {
    const next = sheet === id ? null : id;
    useEditor.setState(id === "inspector" ? { sheet: next } : { sheet: next, panel: id });
    if (next && id !== "inspector") trackVideo("video_panel_opened", { panel: id });
  };
  const tab = "flex min-w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-card px-1.5 text-[11px] font-medium";
  return (
    <nav aria-label={t("panels.label")} className="flex h-16 shrink-0 items-stretch gap-1 overflow-x-auto border-t border-night-border bg-night-raised px-2 py-1.5 md:hidden" data-mobile-bar>
      <button
        type="button"
        onClick={() => open("inspector")}
        aria-expanded={sheet === "inspector"}
        className={cn(tab, sheet === "inspector" ? "bg-brand/30 text-surface" : selected ? "bg-surface/10 text-surface" : "text-surface/70")}
        data-mobile-tab="inspector"
      >
        <SlidersHorizontal className="size-5" aria-hidden="true" />
        {selected ? t("mobile.edit") : t("mobile.settings")}
      </button>
      <span className="my-2 w-px shrink-0 bg-night-border" />
      {PANEL_TABS.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => open(id)}
          aria-expanded={sheet === id}
          className={cn(tab, sheet === id ? "bg-brand/30 text-surface" : "text-surface/70")}
          data-mobile-tab={id}
        >
          <Icon className="size-5" aria-hidden="true" />
          {t(`panels.${id}`)}
        </button>
      ))}
    </nav>
  );
}

/**
 * Bottom sheet (phones) or side drawer (tablets) with a panel or the inspector. The preview stays visible above it,
 * so changes show while you make them.
 */
export function Sheet({ layout, onPickFiles, onPickAudio }: { layout: Layout; onPickFiles: () => void; onPickAudio: () => void }) {
  const t = useTranslations("editor");
  const sheet = useEditor((s) => s.sheet);
  const close = () => useEditor.setState({ sheet: null });
  useEffect(() => {
    if (layout === "desktop" && sheet) useEditor.setState({ sheet: null });
  }, [layout, sheet]);
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);
  if (!sheet || layout === "desktop") return null;
  const title = sheet === "inspector" ? t("inspector.label") : t(`panels.${sheet}`);
  const phone = layout === "phone";
  return (
    <div
      role="dialog"
      aria-label={title}
      data-sheet={sheet}
      className={cn(
        "fixed z-40 flex flex-col border-night-border bg-night-raised text-surface shadow-float",
        phone ? "inset-x-0 bottom-16 max-h-[58dvh] rounded-t-[20px] border-t" : "end-0 top-14 bottom-0 w-[22rem] border-s",
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-night-border px-4 py-2">
        {phone ? <span className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-pill bg-surface/25" aria-hidden="true" /> : null}
        <p className="flex-1 pt-1 text-sm font-semibold">{title}</p>
        <button type="button" onClick={close} aria-label={t("mobile.close")} className="grid size-10 place-items-center rounded-pill text-surface/70 hover:bg-surface/10 hover:text-surface">
          <X className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4 [&>h2:first-child]:hidden">
        {sheet === "inspector" ? <InspectorBody /> : <PanelBody panel={sheet} onPickFiles={onPickFiles} onPickAudio={onPickAudio} />}
      </div>
    </div>
  );
}
