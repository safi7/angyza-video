"use client";

import { Music2, Pause, Play, Plus, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useEditor } from "@/editor/store";
import { addStock, onPreviewChange, previewStock, stopPreview } from "@/editor/stock";
import { STOCK, stockSeconds, type StockId, type StockKind } from "@/engine/audio/stock";
import { cn } from "@/lib/utils";

/** Audio panel: AngCut's own free music and sound effects. Play to hear a preview, + to add at the playhead. */
export function StockSounds() {
  const t = useTranslations("editor.stock");
  const toast = useToast();
  // Opened from the sound effects page: start on the effects.
  const [kind, setKind] = useState<StockKind>(() => (useEditor.getState().tool === "sound-effects" ? "sfx" : "music"));
  const [playing, setPlaying] = useState<StockId | null>(null);
  const [adding, setAdding] = useState<StockId | null>(null);
  useEffect(() => {
    const off = onPreviewChange(setPlaying);
    return () => {
      off();
      stopPreview();
    };
  }, []);

  const add = async (id: StockId) => {
    setAdding(id);
    const ok = await addStock(id, t(`items.${id}`));
    setAdding(null);
    toast(ok ? { tone: "success", title: t("added", { name: t(`items.${id}`) }) } : { tone: "error", title: t("failed") });
  };

  const items = STOCK.filter((x) => x.kind === kind);
  return (
    <section className="grid gap-2 border-t border-night-border p-4" data-stock-panel>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-surface/80">
        <Music2 className="size-3.5 text-sunset-1" aria-hidden="true" />
        {t("title")}
      </h3>
      <p className="text-[11px] leading-relaxed text-surface/60">{t("hint")}</p>
      <div className="grid grid-cols-2 gap-1 rounded-pill bg-surface/5 p-1" role="radiogroup" aria-label={t("title")}>
        {(["music", "sfx"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={cn("rounded-pill px-3 py-1.5 text-xs font-semibold", kind === k ? "bg-surface/15 text-surface" : "text-surface/65 hover:text-surface")}
          >
            {t(k)}
          </button>
        ))}
      </div>
      <ul className="grid gap-1.5">
        {items.map((x) => {
          const name = t(`items.${x.id}`);
          const on = playing === x.id;
          return (
            <li key={x.id} className="flex items-center gap-2 rounded-card border border-night-border bg-surface/5 px-2 py-1.5">
              <button
                type="button"
                onClick={() => (on ? stopPreview() : void previewStock(x.id))}
                aria-label={on ? t("stop", { name }) : t("play", { name })}
                aria-pressed={on}
                className={cn("grid size-7 shrink-0 place-items-center rounded-pill", on ? "bg-sunset-2 text-surface" : "bg-surface/10 text-surface/85 hover:bg-surface/20")}
              >
                {on ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              </button>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-xs text-surface/90">{name}</span>
                <span className="truncate text-[10px] text-surface/60">
                  {x.kind === "music" ? `${t(`mood.${x.mood}`)} · ` : ""}
                  <span className="tabular-nums" dir="ltr">
                    {x.kind === "music" ? `${Math.round(stockSeconds(x.id))} s · ${x.bpm} BPM` : `${stockSeconds(x.id).toFixed(1)} s`}
                  </span>
                </span>
              </span>
              <button
                type="button"
                disabled={adding !== null}
                onClick={() => void add(x.id)}
                aria-label={t("add", { name })}
                className="grid size-7 shrink-0 place-items-center rounded-pill bg-sunset-2 text-surface disabled:opacity-50"
              >
                {adding === x.id ? <Sparkles className="size-3.5 animate-pulse" /> : <Plus className="size-3.5" />}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[10px] leading-relaxed text-surface/60">{t("licence")}</p>
    </section>
  );
}
