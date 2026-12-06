"use client";

import { Image as ImageIcon, Library, Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { addLibraryItem, fetchLibrary, type LibraryItem } from "@/editor/library";
import { absoluteToolUrl, hubAuthUrl } from "@/lib/hub-auth";
import { cn } from "@/lib/utils";
import { formatTime, PanelTitle, SmallButton } from "./controls";

/** Videos and images made with Angyza AI, ready to add to the project. Signed-in users only. */
export function LibraryPanel() {
  const t = useTranslations("editor");
  const toast = useToast();
  const [items, setItems] = useState<LibraryItem[] | "signed-out" | "error" | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  const load = useCallback(async () => {
    setItems(null);
    const res = await fetchLibrary();
    setItems(res ?? "error");
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const add = async (item: LibraryItem) => {
    setAdding(item.id);
    const ok = await addLibraryItem(item);
    setAdding(null);
    toast(ok ? { tone: "success", title: t("library.added") } : { tone: "error", title: t("library.addFailed") });
  };

  return (
    <>
      <PanelTitle>{t("panels.library")}</PanelTitle>
      <div className="grid gap-3 px-4 pb-4" data-library-panel>
        {items === null ? (
          <div className="grid grid-cols-2 gap-2" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton aspect-video rounded-card" />
            ))}
          </div>
        ) : items === "signed-out" ? (
          <Empty icon={Library} title={t("library.signedOutTitle")} body={t("library.signedOutBody")}>
            <a
              href={hubAuthUrl("login", absoluteToolUrl(typeof window === "undefined" ? "/editor" : window.location.pathname + window.location.search))}
              className="bg-sunset-deep inline-flex items-center justify-center rounded-pill px-4 py-2 text-xs font-semibold text-surface shadow-brand"
            >
              {t("library.signIn")}
            </a>
          </Empty>
        ) : items === "error" ? (
          <Empty icon={Library} title={t("library.errorTitle")} body={t("library.errorBody")}>
            <SmallButton onClick={() => void load()}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> {t("library.retry")}
            </SmallButton>
          </Empty>
        ) : items.length === 0 ? (
          <Empty icon={Sparkles} title={t("library.emptyTitle")} body={t("library.emptyBody")}>
            <a href="https://ai.angyza.com" target="_blank" rel="noopener" className="text-xs font-semibold text-sunset-2 hover:underline">
              {t("library.openAi")}
            </a>
          </Empty>
        ) : (
          <>
            <p className="text-[11px] leading-relaxed text-surface/50">{t("library.hint")}</p>
            <ul className="grid grid-cols-2 gap-2">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void add(item)}
                    disabled={adding !== null}
                    title={item.title || undefined}
                    data-library-item={item.id}
                    className={cn("group checkerboard relative block aspect-video w-full overflow-hidden rounded-card border border-night-border bg-ink text-start", adding === item.id && "opacity-70")}
                  >
                    {item.poster ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.poster} alt="" loading="lazy" className="size-full object-cover" />
                    ) : item.kind === "video" ? (
                      <video src={`${item.url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="m-auto size-6 text-surface/40" aria-hidden="true" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-ink/70 px-1.5 py-0.5 text-[10px] text-surface">
                      <span className="truncate" dir="auto">
                        {item.kind === "video" && item.durationUs ? <span dir="ltr">{formatTime(item.durationUs)}</span> : t(`library.kind.${item.kind}`)}
                      </span>
                      {adding === item.id ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : <Plus className="size-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />}
                    </span>
                    <span className="sr-only">{t("library.add", { name: item.title || t(`library.kind.${item.kind}`) })}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

function Empty({ icon: Icon, title, body, children }: { icon: typeof Library; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-2 rounded-card border border-dashed border-night-border px-4 py-8 text-center">
      <span className="icon-tile grid size-10 place-items-center rounded-card">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-surface">{title}</p>
      <p className="text-xs leading-relaxed text-surface/60">{body}</p>
      {children}
    </div>
  );
}
