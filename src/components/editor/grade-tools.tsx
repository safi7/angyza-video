"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { CHANNEL_COLORS } from "@/config/video-palette";
import { useEditor } from "@/editor/store";
import { curveAt, emptyGrade, IDENTITY_CURVE, NEUTRAL_WHEEL, wheelColor } from "@/engine/grade";
import type { AdjustmentClip, CurvePoints, Grade, MediaClip, Wheel } from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { Chips, Section, SliderRow } from "./controls";

const begin = () => useEditor.getState().beginGesture();
const end = () => useEditor.getState().endGesture();

type Channel = "master" | "r" | "g" | "b";

function setGrade(clipId: string, fn: (g: Grade) => void, history = true) {
  useEditor.getState().update(
    (d) => {
      const c = d.clips.find((x) => x.id === clipId) as MediaClip | AdjustmentClip | undefined;
      if (!c) return;
      const g = (c.grade ??= emptyGrade());
      fn(g);
    },
    { history },
  );
}

/** Drag on an SVG: calls `move` with the pointer in the element's 0..1 box (y up) until release. */
function drag(svg: SVGSVGElement, onMove: (x: number, y: number) => void) {
  const r = svg.getBoundingClientRect();
  const pos = (e: PointerEvent) => onMove(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)));
  begin();
  const up = () => {
    window.removeEventListener("pointermove", pos);
    window.removeEventListener("pointerup", up);
    end();
  };
  window.addEventListener("pointermove", pos);
  window.addEventListener("pointerup", up);
}

/** Curves (all channels, red, green, blue) and colour wheels (shadows, midtones, highlights) for a clip. */
export function GradeSection({ clip }: { clip: MediaClip | AdjustmentClip }) {
  const t = useTranslations("editor.grade");
  const [tab, setTab] = useState<"curves" | "wheels">("curves");
  const g = clip.grade ?? emptyGrade();
  const changed = Boolean(g.curves || g.wheels);
  return (
    <Section
      title={t("title")}
      action={
        changed ? (
          <button type="button" className="text-[11px] text-surface/60 hover:text-surface" onClick={() => setGrade(clip.id, (x) => ((x.curves = null), (x.wheels = null)))}>
            {t("reset")}
          </button>
        ) : undefined
      }
    >
      <div data-grade>
        <Chips label={t("title")} value={tab} onChange={setTab} columns={2} options={[{ value: "curves", label: t("curves") }, { value: "wheels", label: t("wheels") }]} />
        <div className="mt-3">{tab === "curves" ? <Curves clip={clip} grade={g} /> : <Wheels clip={clip} grade={g} />}</div>
      </div>
    </Section>
  );
}

function Curves({ clip, grade }: { clip: MediaClip | AdjustmentClip; grade: Grade }) {
  const t = useTranslations("editor.grade");
  const ref = useRef<SVGSVGElement>(null);
  const [ch, setCh] = useState<Channel>("master");
  const curves = grade.curves ?? { master: IDENTITY_CURVE, r: IDENTITY_CURVE, g: IDENTITY_CURVE, b: IDENTITY_CURVE };
  const pts = curves[ch];
  const S = 200;
  const write = (next: CurvePoints, history: boolean) =>
    setGrade(
      clip.id,
      (x) => {
        x.curves ??= { master: IDENTITY_CURVE, r: IDENTITY_CURVE, g: IDENTITY_CURVE, b: IDENTITY_CURVE };
        x.curves[ch] = next;
      },
      history,
    );
  const path = Array.from({ length: 65 }, (_, i) => {
    const x = i / 64;
    return `${i ? "L" : "M"}${(x * S).toFixed(1)},${((1 - Math.min(1, Math.max(0, curveAt(pts, x)))) * S).toFixed(1)}`;
  }).join(" ");
  const startDrag = (index: number, list: CurvePoints) => {
    const edge = index === 0 || index === list.length - 1;
    drag(ref.current!, (x, y) => {
      const lo = index > 0 ? list[index - 1]![0] + 0.02 : 0;
      const hi = index < list.length - 1 ? list[index + 1]![0] - 0.02 : 1;
      const next = list.map((p, j) => (j === index ? ([edge ? p[0] : Math.min(hi, Math.max(lo, x)), y] as [number, number]) : p));
      write(next, false);
    });
  };
  return (
    <div className="grid gap-2" data-grade-curves>
      <Chips
        label={t("channel")}
        value={ch}
        onChange={setCh}
        columns={4}
        options={(["master", "r", "g", "b"] as const).map((c) => ({ value: c, label: t(`ch.${c}`) }))}
      />
      <svg
        ref={ref}
        viewBox={`0 0 ${S} ${S}`}
        className="aspect-square w-full cursor-crosshair touch-none rounded-card border border-night-border bg-ink"
        role="img"
        aria-label={t("curves")}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget) return;
          // Add a point on the curve under the pointer and drag it.
          const r = ref.current!.getBoundingClientRect();
          const x = Math.min(0.98, Math.max(0.02, (e.clientX - r.left) / r.width));
          const y = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
          const list = [...pts, [x, y] as [number, number]].sort((a, b) => a[0] - b[0]);
          write(list, true);
          trackVideo("video_effect_added", { effect: "curves" });
          startDrag(list.findIndex((p) => p[0] === x), list);
        }}
      >
        {[0.25, 0.5, 0.75].map((v) => (
          <g key={v} className="stroke-surface/10" pointerEvents="none">
            <line x1={v * S} x2={v * S} y1={0} y2={S} />
            <line y1={v * S} y2={v * S} x1={0} x2={S} />
          </g>
        ))}
        <line x1={0} y1={S} x2={S} y2={0} className="stroke-surface/15" strokeDasharray="3 3" pointerEvents="none" />
        <path d={path} fill="none" style={{ stroke: CHANNEL_COLORS[ch] }} strokeWidth={2} pointerEvents="none" />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p[0] * S}
            cy={(1 - p[1]) * S}
            r={6}
            className="cursor-grab fill-ink stroke-surface"
            strokeWidth={2}
            data-curve-point={i}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (i > 0 && i < pts.length - 1) write(pts.filter((_, j) => j !== i), true);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const edge = i === 0 || i === pts.length - 1;
              if (e.altKey && !edge) {
                write(pts.filter((_, j) => j !== i), true);
                return;
              }
              startDrag(i, pts);
            }}
          />
        ))}
      </svg>
      <p className="text-[11px] leading-relaxed text-surface/50">{t("curvesHint")}</p>
    </div>
  );
}

function Wheels({ clip, grade }: { clip: MediaClip | AdjustmentClip; grade: Grade }) {
  const t = useTranslations("editor.grade");
  const w = grade.wheels ?? { lift: NEUTRAL_WHEEL, gamma: NEUTRAL_WHEEL, gain: NEUTRAL_WHEEL };
  const write = (k: "lift" | "gamma" | "gain", v: Wheel, history: boolean) =>
    setGrade(
      clip.id,
      (x) => {
        x.wheels ??= { lift: NEUTRAL_WHEEL, gamma: NEUTRAL_WHEEL, gain: NEUTRAL_WHEEL };
        x.wheels[k] = v;
      },
      history,
    );
  return (
    <div className="grid gap-3" data-grade-wheels>
      <div className="grid grid-cols-3 gap-2">
        {(["lift", "gamma", "gain"] as const).map((k) => (
          <ColorWheel key={k} label={t(`wheel.${k}`)} value={w[k]} onChange={(v, h) => write(k, v, h)} />
        ))}
      </div>
      {(["lift", "gamma", "gain"] as const).map((k) => (
        <SliderRow
          key={k}
          label={t("brightness", { name: t(`wheel.${k}`) })}
          value={w[k].l}
          min={-1}
          max={1}
          onChange={(v) => write(k, { ...w[k], l: v }, false)}
          onStart={begin}
          onEnd={end}
          format={(v) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2))}
        />
      ))}
      <p className="text-[11px] leading-relaxed text-surface/50">{t("wheelsHint")}</p>
    </div>
  );
}

function ColorWheel({ label, value, onChange }: { label: string; value: Wheel; onChange: (v: Wheel, history: boolean) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const R = 40;
  const [r, g, b] = wheelColor(value).map((x) => Math.round(128 + x * 127));
  return (
    <div className="grid justify-items-center gap-1">
      <svg
        ref={ref}
        viewBox={`${-R - 4} ${-R - 4} ${2 * R + 8} ${2 * R + 8}`}
        className="aspect-square w-full max-w-24 cursor-crosshair touch-none"
        role="slider"
        aria-label={label}
        aria-valuetext={`${Math.round(Math.hypot(value.x, value.y) * 100)}%`}
        tabIndex={0}
        data-wheel={label}
        onDoubleClick={() => onChange({ ...value, x: 0, y: 0 }, true)}
        onKeyDown={(e) => {
          const step = 0.05;
          const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
          if (!d) return;
          e.preventDefault();
          e.stopPropagation();
          onChange({ ...value, x: Math.max(-1, Math.min(1, value.x + d[0]!)), y: Math.max(-1, Math.min(1, value.y + d[1]!)) }, true);
        }}
        onPointerDown={(e) => {
          const set = (fx: number, fy: number) => {
            let x = fx * 2 - 1;
            let y = fy * 2 - 1;
            const len = Math.hypot(x, y);
            if (len > 1) [x, y] = [x / len, y / len];
            onChange({ ...value, x, y }, false);
          };
          const rect = ref.current!.getBoundingClientRect();
          set((e.clientX - rect.left) / rect.width, 1 - (e.clientY - rect.top) / rect.height);
          drag(ref.current!, set);
        }}
      >
        <defs>
          <radialGradient id="wheel-fade">
            <stop offset="0" stopColor="white" stopOpacity="0.9" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Hue ring: 0° = red on the right, as wheelColor reads it. */}
        {Array.from({ length: 36 }, (_, i) => {
          const a0 = (i * 10 * Math.PI) / 180;
          const a1 = ((i + 1) * 10 * Math.PI) / 180;
          const [cr, cg, cb] = wheelColor({ x: Math.cos(a0 + 0.087), y: Math.sin(a0 + 0.087), l: 0 }).map((x) => Math.round(128 + x * 127));
          return <path key={i} d={`M0,0 L${R * Math.cos(a0)},${-R * Math.sin(a0)} A${R},${R} 0 0,0 ${R * Math.cos(a1)},${-R * Math.sin(a1)} Z`} fill={`rgb(${cr},${cg},${cb})`} />;
        })}
        <circle r={R} fill="url(#wheel-fade)" />
        <circle r={R} fill="none" className="stroke-night-border" />
        <circle cx={value.x * R} cy={-value.y * R} r={5} fill={`rgb(${r},${g},${b})`} className="stroke-ink" strokeWidth={2} />
      </svg>
      <span className="text-[11px] text-surface/70">{label}</span>
    </div>
  );
}

/** Ease curve for a keyframe: drag the two handles; the line shows how the value moves from this key to the next. */
export function BezierEditor({ value, onChange }: { value: [number, number, number, number]; onChange: (v: [number, number, number, number], final: boolean) => void }) {
  const t = useTranslations("editor");
  const ref = useRef<SVGSVGElement>(null);
  const W = 200;
  const H = 200;
  // y from -0.5 to 1.5 so overshoot fits.
  const sy = (y: number) => H - ((y + 0.5) / 2) * H;
  const [x1, y1, x2, y2] = value;
  const handle = (which: 0 | 1) => {
    const svg = ref.current!;
    const r = svg.getBoundingClientRect();
    begin();
    const move = (e: PointerEvent) => {
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1.5, Math.max(-0.5, (1 - (e.clientY - r.top) / r.height) * 2 - 0.5));
      const next: [number, number, number, number] = which === 0 ? [x, y, x2, y2] : [x1, y1, x, y];
      onChange(next.map((n) => Math.round(n * 100) / 100) as [number, number, number, number], false);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      end();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const presets: [string, [number, number, number, number]][] = [
    ["smooth", [0.42, 0, 0.58, 1]],
    ["snappy", [0.2, 0.9, 0.3, 1]],
    ["slowStart", [0.7, 0, 0.9, 0.6]],
    ["overshoot", [0.3, 1.4, 0.6, 1]],
  ];
  return (
    <div className="grid gap-2" data-bezier>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="aspect-square w-full touch-none rounded-card border border-night-border bg-ink" role="img" aria-label={t("easing.bezier")}>
        <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="stroke-surface/15" />
        <line x1={0} x2={W} y1={sy(1)} y2={sy(1)} className="stroke-surface/15" />
        <line x1={0} y1={sy(0)} x2={x1 * W} y2={sy(y1)} className="stroke-surface/40" />
        <line x1={W} y1={sy(1)} x2={x2 * W} y2={sy(y2)} className="stroke-surface/40" />
        <path d={`M0,${sy(0)} C${x1 * W},${sy(y1)} ${x2 * W},${sy(y2)} ${W},${sy(1)}`} fill="none" className="stroke-sunset-1" strokeWidth={2.5} />
        {[
          [x1, y1],
          [x2, y2],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={x! * W}
            cy={sy(y!)}
            r={7}
            className="cursor-grab fill-sunset-2 stroke-surface"
            strokeWidth={2}
            data-bezier-handle={i}
            onPointerDown={(e) => {
              e.preventDefault();
              handle(i as 0 | 1);
            }}
          />
        ))}
      </svg>
      <div className="flex flex-wrap gap-1">
        {presets.map(([id, v]) => (
          <button key={id} type="button" className="rounded-pill border border-night-border px-2 py-0.5 text-[11px] text-surface/75 hover:bg-surface/10" onClick={() => onChange(v, true)}>
            {t(`easing.preset.${id}`)}
          </button>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-surface/50" dir="ltr">
        {value.map((n) => n.toFixed(2)).join(", ")}
      </p>
    </div>
  );
}
