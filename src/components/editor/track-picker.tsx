"use client";

import { Crosshair } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { useToast } from "@/components/ui/toast";
import { pickTrackBox, trackAndAttach, type TrackError } from "@/editor/motion-track";
import { useEditor } from "@/editor/store";

/**
 * Motion tracking, step 2: over the preview, the person drags a box around what to follow. Esc cancels. On release
 * the box is followed through the rest of the clip and the chosen text, sticker or blur is attached to it.
 */
export function TrackPicker({ boxW, boxH }: { boxW: number; boxH: number }) {
  const t = useTranslations("editor.smart.track");
  const toast = useToast();
  const pick = useEditor((s) => s.trackPick);
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  useEffect(() => {
    if (!pick) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setDrag(null);
      pickTrackBox(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pick]);

  if (!pick) return null;

  const at = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  };
  const finish = async (d: NonNullable<typeof drag>) => {
    setDrag(null);
    const box = { x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) };
    if (box.w * boxW < 8 || box.h * boxH < 8) return toast({ title: t("tooSmall") });
    pickTrackBox(null);
    const r = await trackAndAttach(pick.clipId, box, pick.kind, { text: t("defaultText"), char: "⭐" }, t("working"));
    if (r === "canceled") return;
    if (typeof r === "string") return toast({ tone: "error", title: t(`error.${r as Exclude<TrackError, "canceled">}`) });
    // Lost before the end of the clip (a cut, or it left the frame): say how far it got.
    const short = r.seconds < r.wanted - 0.5;
    toast({ tone: "success", title: t(`done.${pick.kind}`), description: short ? t("partly", { s: r.seconds.toFixed(1) }) : undefined });
  };

  const rect = drag
    ? { left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }
    : null;
  return (
    <div
      ref={ref}
      data-track-picker
      role="application"
      aria-label={t("pickHelp")}
      className="absolute inset-0 z-30 cursor-crosshair touch-none bg-ink/30"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = at(e);
        setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
      }}
      onPointerMove={(e) => {
        if (!drag) return;
        const p = at(e);
        setDrag({ ...drag, x1: p.x, y1: p.y });
      }}
      onPointerUp={() => drag && void finish(drag)}
    >
      <p className="pointer-events-none absolute inset-x-2 top-2 flex items-center justify-center gap-2 rounded-card bg-ink/80 px-3 py-2 text-center text-xs text-surface">
        <Crosshair className="size-3.5 shrink-0 text-sunset-1" aria-hidden="true" />
        {t("pickHelp")}
      </p>
      {rect ? <div className="pointer-events-none absolute rounded-[4px] border-2 border-sunset-1 bg-sunset-1/15" style={rect} /> : null}
    </div>
  );
}
