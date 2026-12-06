"use client";

import { Cloud, CloudOff, Copy, Film, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatTime } from "@/components/editor/controls";
import { deleteProject, duplicateProject, listProjects, renameProject, type ProjectSummary } from "@/engine/storage/projects";
import { uid } from "@/engine/timeline";
import { cloudLinkOf, deleteCloud, forgetLink, isSignedIn, listCloud, type CloudSummary } from "@/editor/cloud";
import { absoluteToolUrl, hubAuthUrl } from "@/lib/hub-auth";
import { Link } from "@/i18n/navigation";
import { trackVideo } from "@/lib/analytics";
import { cn } from "@/lib/utils";

/** Projects saved in this browser (IndexedDB). Nothing here is on a server. */
export function ProjectsList() {
  const t = useTranslations("projects");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const toast = useToast();
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [cloud, setCloud] = useState<{ projects: CloudSummary[]; limit: number } | null | "signed-out">(null);

  const refresh = useCallback(async () => {
    try {
      setItems(await listProjects());
    } catch {
      setItems([]);
      toast({ tone: "error", title: t("loadError") });
    }
  }, [t, toast]);

  const refreshCloud = useCallback(async () => {
    if (!isSignedIn()) return setCloud("signed-out");
    setCloud(await listCloud());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    void refreshCloud();
  }, [refresh, refreshCloud]);

  const onDeleteCloud = async (c: CloudSummary) => {
    if (!window.confirm(t("cloud.confirmDelete", { name: c.title }))) return;
    if (await deleteCloud(c.id)) {
      trackVideo("video_project_action", { action: "delete_cloud" });
      toast({ tone: "success", title: t("deleted") });
    } else toast({ tone: "error", title: t("cloud.error") });
    void refreshCloud();
  };

  const onDelete = async (p: ProjectSummary) => {
    setMenu(null);
    if (!window.confirm(t("confirmDelete", { name: p.title }))) return;
    await deleteProject(p.id);
    forgetLink(p.id);
    trackVideo("video_project_action", { action: "delete" });
    toast({ tone: "success", title: t("deleted") });
    void refresh();
  };
  const onDuplicate = async (p: ProjectSummary) => {
    setMenu(null);
    await duplicateProject(p.id, uid(), t("copyOf", { name: p.title }));
    trackVideo("video_project_action", { action: "duplicate" });
    void refresh();
  };
  const onRename = async (p: ProjectSummary, title: string) => {
    setRenaming(null);
    const v = title.trim().slice(0, 120);
    if (!v || v === p.title) return;
    await renameProject(p.id, v);
    trackVideo("video_project_action", { action: "rename" });
    void refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-xl text-muted">{t("intro")}</p>
        </div>
        <Link href="/editor" prefetch={false} className={buttonClass("primary", "md")} onClick={() => trackVideo("video_page_cta", { page: "projects", placement: "new" })}>
          <Plus className="size-4" aria-hidden="true" />
          {t("new")}
        </Link>
      </div>

      {items === null ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton aspect-video rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-card border border-dashed border-border bg-surface px-6 py-16 text-center">
          <span className="icon-tile mx-auto grid size-12 place-items-center rounded-card">
            <Film className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted">{t("emptyBody")}</p>
          <Link href="/editor" prefetch={false} className={cn(buttonClass("primary", "md"), "mt-6")}>
            {t("new")}
          </Link>
        </div>
      ) : (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id} className="group relative overflow-hidden rounded-card border border-border bg-surface shadow-card">
              <Link
                href={{ pathname: "/editor", query: { project: p.id } }}
                prefetch={false}
                className="block"
                onClick={() => trackVideo("video_project_opened", { source: "projects" })}
              >
                <div className="checkerboard relative grid aspect-video place-items-center overflow-hidden bg-night">
                  {p.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover} alt="" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <Film className="size-8 text-surface/40" aria-hidden="true" />
                  )}
                  <span className="absolute end-2 bottom-2 rounded-[6px] bg-ink/70 px-1.5 py-0.5 text-xs text-surface" dir="ltr">
                    {formatTime(p.duration)}
                  </span>
                </div>
              </Link>
              <div className="flex items-start gap-2 p-4">
                <div className="min-w-0 flex-1">
                  {renaming === p.id ? (
                    <RenameField initial={p.title} label={t("rename")} onDone={(v) => onRename(p, v)} />
                  ) : (
                    <p className="truncate font-semibold" dir="auto">
                      {p.title}
                    </p>
                  )}
                  <p className="mt-0.5 text-sm text-muted">
                    <span dir="ltr">
                      {p.width}×{p.height}
                    </span>{" "}
                    · {format.relativeTime(p.updatedAt, now)}
                    {cloudLinkOf(p.id) ? (
                      <span className="ms-1.5 inline-flex items-center gap-1 align-middle text-xs" title={t("cloud.inAccount")}>
                        <Cloud className="size-3.5" aria-hidden="true" />
                        <span className="sr-only">{t("cloud.inAccount")}</span>
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenu((m) => (m === p.id ? null : p.id))}
                    aria-label={t("actions", { name: p.title })}
                    aria-expanded={menu === p.id}
                    className="grid size-8 place-items-center rounded-pill text-muted hover:bg-ink-soft hover:text-ink"
                  >
                    <MoreHorizontal className="size-4" />
                  </button>
                  {menu === p.id ? (
                    <div className="absolute end-0 bottom-full z-10 mb-1 w-44 rounded-card border border-border bg-surface p-1 shadow-float" onMouseLeave={() => setMenu(null)}>
                      <MenuItem icon={Pencil} onClick={() => (setMenu(null), setRenaming(p.id))}>
                        {t("rename")}
                      </MenuItem>
                      <MenuItem icon={Copy} onClick={() => onDuplicate(p)}>
                        {t("duplicate")}
                      </MenuItem>
                      <MenuItem icon={Trash2} onClick={() => onDelete(p)} danger>
                        {t("delete")}
                      </MenuItem>
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <CloudSection state={cloud} localIds={items?.map((p) => p.id) ?? []} onDelete={onDeleteCloud} />
      <p className="mt-10 text-sm text-muted">{t("storageNote")}</p>
    </div>
  );
}

function MenuItem({ icon: Icon, children, onClick, danger }: { icon: typeof Copy; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-start text-sm hover:bg-ink-soft", danger && "text-error")}>
      <Icon className="size-4" aria-hidden="true" />
      {children}
    </button>
  );
}

function RenameField({ initial, label, onDone }: { initial: string; label: string; onDone: (v: string) => void }) {
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.select(), []);
  return (
    <input
      ref={ref}
      value={v}
      aria-label={label}
      dir="auto"
      onChange={(e) => setV(e.target.value)}
      onBlur={() => onDone(v)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onDone(v);
        if (e.key === "Escape") onDone(initial);
      }}
      className="w-full rounded-[8px] border border-border px-2 py-1 font-semibold focus:border-brand focus:outline-none"
    />
  );
}

/** Projects in the user's Angyza account (timelines only; the videos stay on each device). */
function CloudSection({ state, localIds, onDelete }: { state: { projects: CloudSummary[]; limit: number } | null | "signed-out"; localIds: string[]; onDelete: (c: CloudSummary) => void }) {
  const t = useTranslations("projects");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  if (state === null) return null;
  if (state === "signed-out") {
    return (
      <section className="mt-12 rounded-card border border-border bg-surface p-6" data-cloud-section="signed-out">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CloudOff className="size-5" aria-hidden="true" />
          {t("cloud.title")}
        </h2>
        <p className="mt-2 max-w-xl text-muted">{t("cloud.signedOutBody")}</p>
        <a href={hubAuthUrl("login", absoluteToolUrl("/projects"))} className={cn(buttonClass("secondary", "md"), "mt-4")}>
          {t("cloud.signIn")}
        </a>
      </section>
    );
  }
  // Projects already in this browser show above (with a cloud mark); here only the ones from other devices.
  const linked = new Set(localIds.map((id) => cloudLinkOf(id)?.id).filter(Boolean));
  const others = state.projects.filter((c) => !linked.has(c.id));
  return (
    <section className="mt-12" data-cloud-section="signed-in">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Cloud className="size-5" aria-hidden="true" />
        {t("cloud.title")}
      </h2>
      <p className="mt-1 max-w-xl text-sm text-muted">
        {t("cloud.body")} {t("cloud.count", { count: state.projects.length, limit: state.limit })}
      </p>
      {others.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t("cloud.noOthers")}</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {c.title}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  <span dir="ltr">
                    {c.width}×{c.height} · {formatTime(c.duration_us)}
                  </span>{" "}
                  · {format.relativeTime(new Date(c.updated_at), now)}
                </p>
              </div>
              <Link href={{ pathname: "/editor", query: { cloud: c.id } }} prefetch={false} className={buttonClass("secondary", "sm")}>
                {t("cloud.open")}
              </Link>
              <button type="button" onClick={() => onDelete(c)} aria-label={t("cloud.deleteLabel", { name: c.title })} className="grid size-8 place-items-center rounded-pill text-muted hover:bg-ink-soft hover:text-error">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
