import { Pause, Scissors, Type, Music, Image as ImageIcon, Layers, Download } from "lucide-react";

/** A drawn (not screenshot) picture of the editor for the home hero. Purely decorative. */
export function EditorMock() {
  const clips = [
    { w: "28%", cls: "bg-brand/70" },
    { w: "22%", cls: "bg-sunset-2/60" },
    { w: "34%", cls: "bg-sunset-3/60" },
  ];
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-[20px] border border-night-border bg-night text-surface shadow-device" dir="ltr">
      <div className="flex h-10 items-center gap-2 border-b border-night-border bg-night-raised px-3">
        <span className="size-2.5 rounded-full bg-surface/20" />
        <span className="size-2.5 rounded-full bg-surface/20" />
        <span className="size-2.5 rounded-full bg-surface/20" />
        <span className="ms-3 text-xs font-semibold">
          Ang<span className="text-sunset">Cut</span>
        </span>
        <span className="ms-auto inline-flex items-center gap-1.5 rounded-pill bg-sunset-deep px-3 py-1 text-[11px] font-semibold">
          <Download className="size-3" /> Export
        </span>
      </div>
      <div className="grid grid-cols-[3rem_1fr] sm:grid-cols-[3rem_1fr_9rem]">
        <div className="flex flex-col items-center gap-3 border-e border-night-border bg-night-raised py-3 text-surface/60">
          <Layers className="size-4 text-surface" />
          <Type className="size-4" />
          <ImageIcon className="size-4" />
          <Music className="size-4" />
          <Scissors className="size-4" />
        </div>
        <div className="grid place-items-center p-4">
          <div className="sunset-night relative aspect-video w-full max-w-md overflow-hidden rounded-card">
            <div className="glow-blob absolute -top-10 -left-10 size-40 opacity-70" />
            <div className="absolute inset-x-0 bottom-6 text-center">
              <span className="rounded-[6px] bg-ink/60 px-3 py-1 text-sm font-semibold">Summer trip 2026</span>
            </div>
          </div>
        </div>
        <div className="hidden space-y-3 border-s border-night-border bg-night-raised p-3 text-[11px] sm:block">
          {["Scale", "Opacity", "Speed", "Volume"].map((l, i) => (
            <div key={l}>
              <div className="flex justify-between text-surface/70">
                <span>{l}</span>
                <span>{[100, 90, 1, 80][i]}{i === 2 ? "x" : "%"}</span>
              </div>
              <div className="mt-1 h-1 rounded-pill bg-surface/10">
                <div className="h-1 rounded-pill bg-sunset" style={{ width: `${[60, 90, 30, 80][i]}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-night-border bg-night-raised px-3 pt-2 pb-3">
        <div className="mb-2 flex items-center gap-2 text-surface/70">
          <Pause className="size-3.5" />
          <span className="text-[11px]">00:12.40</span>
        </div>
        <div className="relative space-y-1.5">
          <div className="flex h-7 gap-1">
            {clips.map((c, i) => (
              <div key={i} className={`${c.cls} rounded-[6px]`} style={{ width: c.w }} />
            ))}
          </div>
          <div className="flex h-5 gap-1 ps-[18%]">
            <div className="w-[30%] rounded-[6px] bg-surface/25" />
          </div>
          <div className="flex h-5 gap-1">
            <div className="w-[84%] rounded-[6px] bg-success/50" />
          </div>
          <div className="absolute inset-y-0 start-[41%] w-0.5 bg-surface" />
        </div>
      </div>
    </div>
  );
}
