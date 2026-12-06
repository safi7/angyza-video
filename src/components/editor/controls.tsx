"use client";

/** Small controls for the dark editor workspace. Tokens only (night surfaces, brand accents). */
import type { LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { VIDEO_SWATCHES } from "@/config/video-palette";
import { cn } from "@/lib/utils";

/**
 * Hover / focus tooltip: name, shortcut and an optional one-line explanation. Drawn in a portal with fixed
 * position, so scrolling toolbars (overflow) don't clip it. Shows after a short delay, hides on press.
 */
export function Tooltip({ label, shortcut, hint, children }: { label: string; shortcut?: string; hint?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>(0);
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = ref.current?.firstElementChild ?? ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const below = r.top < 90;
      setPos({ x: r.left + r.width / 2, y: below ? r.bottom + 6 : r.top - 6, below });
    }, 250);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setPos(null);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <span ref={ref} className="contents" onPointerEnter={show} onPointerLeave={hide} onPointerDown={hide} onFocus={show} onBlur={hide}>
      {children}
      {pos
        ? createPortal(
            <span
              role="tooltip"
              className="pointer-events-none fixed z-[110] w-max max-w-64 rounded-card border border-night-border bg-night-raised px-2.5 py-1.5 text-start text-xs text-surface shadow-float"
              style={{
                left: Math.min(Math.max(8, pos.x), window.innerWidth - 8),
                top: pos.y,
                transform: `translate(-50%, ${pos.below ? "0" : "-100%"})`,
              }}
            >
              <span className="flex items-center gap-2 font-semibold">
                {label}
                {shortcut ? (
                  <kbd className="rounded border border-night-border px-1 font-sans text-[10px] font-medium text-surface/70" dir="ltr">
                    {shortcut}
                  </kbd>
                ) : null}
              </span>
              {hint ? <span className="mt-0.5 block font-normal text-surface/70">{hint}</span> : null}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}

export function IconButton({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
  className,
  size = "md",
  shortcut,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md";
  shortcut?: string;
  /** One plain sentence on what the button does, shown in the tooltip. */
  hint?: string;
}) {
  return (
    <Tooltip label={label} shortcut={shortcut} hint={hint}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active}
        aria-keyshortcuts={shortcut}
        className={cn(
          // Disabled buttons keep pointer events (but no hover style) so their tooltip still explains them.
          "grid shrink-0 place-items-center rounded-card text-surface/80 transition-colors hover:bg-surface/10 hover:text-surface disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent",
          size === "sm" ? "size-7" : "size-9",
          active && "bg-brand/30 text-surface",
          className,
        )}
      >
        <Icon className={size === "sm" ? "size-4" : "size-[18px]"} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-night-border px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-surface/60 uppercase">{title}</h3>
        {action}
      </div>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  onStart,
  onEnd,
  format = (v) => v.toFixed(2),
  extra,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  onStart?: () => void;
  onEnd?: () => void;
  format?: (v: number) => string;
  /** Shown after the value (keyframe button). */
  extra?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
      <label htmlFor={id} className="text-xs text-surface/75">
        {label}
      </label>
      <span className="flex items-center gap-1 text-xs text-surface/60 tabular-nums" dir="ltr">
        {format(value)}
        {extra}
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={onStart}
        onPointerUp={onEnd}
        onKeyDown={onStart}
        onKeyUp={onEnd}
        onChange={(e) => onChange(Number(e.target.value))}
        onDoubleClick={() => onChange(Math.min(max, Math.max(min, 0)))}
        className="col-span-2 h-1.5 w-full cursor-pointer accent-[var(--sunset-2)]"
      />
    </div>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (raw: string) => {
    const n = Number(raw);
    setDraft(null);
    if (!Number.isFinite(n)) return;
    onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n)));
  };
  return (
    <label htmlFor={id} className="flex min-w-0 items-center gap-2 rounded-card border border-night-border bg-surface/5 px-2.5 py-1.5 focus-within:border-sunset-2/60">
      <span className="shrink-0 text-xs text-surface/60">{label}</span>
      <input
        id={id}
        dir="ltr"
        inputMode="decimal"
        value={draft ?? String(Math.round(value * 100) / 100)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value + (e.key === "ArrowUp" ? step : -step))));
          }
          e.stopPropagation();
        }}
        className="w-full min-w-0 bg-transparent text-end text-sm text-surface tabular-nums outline-none"
      />
      {suffix ? <span className="text-xs text-surface/50">{suffix}</span> : null}
    </label>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-surface/75">{label}</span>
        <label htmlFor={id} className="relative size-6 cursor-pointer overflow-hidden rounded-pill border border-night-border" style={{ background: value }}>
          <span className="sr-only">{label}</span>
          <input id={id} type="color" value={toHex(value)} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {VIDEO_SWATCHES.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            onClick={() => onChange(c)}
            className={cn("size-5 rounded-pill border border-night-border transition-transform hover:scale-110", toHex(value).toLowerCase() === c.toLowerCase() && "ring-2 ring-sunset-2")}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

/** <input type=color> needs #rrggbb. Named colours (white, black) are converted. */
function toHex(v: string) {
  if (/^#[0-9a-f]{6}$/i.test(v)) return v;
  if (typeof document === "undefined") return VIDEO_SWATCHES[0];
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return VIDEO_SWATCHES[0];
  ctx.fillStyle = v;
  return /^#[0-9a-f]{6}$/i.test(ctx.fillStyle) ? ctx.fillStyle : VIDEO_SWATCHES[0];
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-surface/75">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-5 w-9 rounded-pill transition-colors", checked ? "bg-sunset-2" : "bg-surface/20")}
      >
        <span className={cn("absolute top-0.5 size-4 rounded-pill bg-surface transition-all", checked ? "start-[18px]" : "start-0.5")} />
      </button>
    </label>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
  columns,
}: {
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
  columns?: number;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("gap-1.5", columns ? "grid" : "flex flex-wrap")} style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-card border px-2.5 py-1.5 text-xs font-medium transition-colors",
            o.value === value ? "border-sunset-2 bg-brand/30 text-surface" : "border-night-border bg-surface/5 text-surface/75 hover:bg-surface/10",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Diamond button: adds or removes a keyframe at the playhead. Filled when there is one, outlined when animated. */
export function KeyButton({ state, onClick, label }: { state: "none" | "animated" | "key"; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={state === "key"}
      title={label}
      className={cn("grid size-5 shrink-0 place-items-center rounded-[4px] hover:bg-surface/10", state === "none" ? "text-surface/55" : "text-sunset-1")}
    >
      <span className={cn("block size-2 rotate-45 rounded-[1px] border border-current", state === "key" && "bg-current")} />
    </button>
  );
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="grid gap-1 text-xs text-surface/75">
      {label}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className="rounded-card border border-night-border bg-ink px-2.5 py-2 text-sm text-surface">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SmallButton({ children, onClick, disabled, tone = "plain", className }: { children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: "plain" | "accent"; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40",
        tone === "accent" ? "bg-sunset-deep text-surface shadow-brand" : "border border-night-border text-surface hover:bg-surface/10",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PanelTitle({ children }: { children: ReactNode }) {
  return <h2 className="px-4 pt-4 pb-2 text-sm font-semibold text-surface">{children}</h2>;
}

export function formatTime(us: number, fps = 30, withFrames = false) {
  const total = Math.max(0, us) / 1_000_000;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const base = `${m}:${String(s).padStart(2, "0")}`;
  if (!withFrames) return base;
  const f = Math.floor((total % 1) * fps);
  return `${base}.${String(f).padStart(2, "0")}`;
}
