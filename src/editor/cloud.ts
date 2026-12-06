"use client";

/**
 * Cloud projects for signed-in users. The timeline JSON (never media) is copied to the user's Angyza account a few
 * seconds after each local save, so the project can be opened on another device (where the user links the same
 * files again). The browser copy stays the main one: the editor works the same signed out or offline.
 *
 * Conflicts: each save says which cloud version it started from. If another device saved since, the API answers
 * 409 and the editor asks: keep this version, or open the newer one.
 */
import { migrate } from "@/engine/migrate";
import { saveProject } from "@/engine/storage/projects";
import { projectDuration, uid } from "@/engine/timeline";
import type { Project } from "@/engine/types";
import { trackVideo } from "@/lib/analytics";
import { hasSessionCookie } from "@/lib/supabase/cookie";
import { useEditor } from "./store";

export type CloudSummary = { id: string; title: string; width: number; height: number; fps: number; duration_us: number; updated_at: string };
type Link = { id: string; updatedAt: string };

const LINKS_KEY = "angcut:cloud-links";
const SYNC_DELAY = 4000;

export function isSignedIn() {
  return typeof document !== "undefined" && hasSessionCookie(document.cookie.split("; ").map((c) => c.split("=")[0]!));
}

function links(): Record<string, Link> {
  try {
    return JSON.parse(localStorage.getItem(LINKS_KEY) ?? "{}") as Record<string, Link>;
  } catch {
    return {};
  }
}
function setLink(localId: string, link: Link | null) {
  const all = links();
  if (link) all[localId] = link;
  else delete all[localId];
  localStorage.setItem(LINKS_KEY, JSON.stringify(all));
}
export const cloudLinkOf = (localId: string) => links()[localId] ?? null;
export const localIdOfCloud = (cloudId: string) => Object.entries(links()).find(([, l]) => l.id === cloudId)?.[0] ?? null;

/** Light copies (proxies) are made again on each device, so they don't go to the cloud. */
function cloudData(p: Project): Project {
  const proxyIds = new Set(p.media.filter((m) => m.derived?.kind === "proxy").map((m) => m.id));
  return proxyIds.size ? { ...p, media: p.media.filter((m) => !proxyIds.has(m.id)) } : p;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: Project | null = null;
let inFlight = false;

/** Called after each local save. Signed-out users: nothing happens. */
export function scheduleCloudSave(p: Project) {
  if (!isSignedIn()) {
    if (useEditor.getState().cloud.status !== "off") useEditor.setState({ cloud: { status: "off" } });
    return;
  }
  // Stopped on conflict until the user picks a version.
  if (useEditor.getState().cloud.status === "conflict") return;
  pending = p;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), SYNC_DELAY);
}

async function flush(force = false) {
  timer = null;
  if (inFlight || !pending) return;
  const p = pending;
  pending = null;
  inFlight = true;
  useEditor.setState({ cloud: { status: "saving" } });
  try {
    const status = await push(p, force);
    useEditor.setState({ cloud: { status, at: Date.now() } });
  } finally {
    inFlight = false;
    if (pending && useEditor.getState().cloud.status === "saved") void flush();
  }
}

async function push(p: Project, force: boolean): Promise<EditorCloudStatus> {
  const link = cloudLinkOf(p.id);
  const body = JSON.stringify({ title: p.title.slice(0, 120) || "Untitled video", data: cloudData(p), durationUs: Math.round(projectDuration(p)), baseUpdatedAt: link?.updatedAt ?? null, force });
  let res: Response;
  try {
    res = await fetch(link ? `/api/projects/${link.id}` : "/api/projects", { method: link ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body });
  } catch {
    pending ??= p;
    return "offline";
  }
  if (res.ok) {
    const { id, updatedAt } = (await res.json()) as { id: string; updatedAt: string };
    setLink(p.id, { id, updatedAt });
    if (!link) trackVideo("video_project_saved", { storage: "cloud" });
    return "saved";
  }
  const err = ((await res.json().catch(() => ({}))) as { error?: string }).error;
  if (err === "not_found" && link) {
    // Deleted in the cloud from another device: save it as a new cloud project.
    setLink(p.id, null);
    return push(p, false);
  }
  if (err === "signed_out") return "off";
  if (err === "conflict") return "conflict";
  if (err === "limit") return "limit";
  if (err === "too_large") return "too_large";
  if (err === "rate_limited") {
    pending ??= p;
    if (!timer) timer = setTimeout(() => void flush(), 20_000);
    return "saving";
  }
  return "error";
}
type EditorCloudStatus = ReturnType<typeof useEditor.getState>["cloud"]["status"];

/** Conflict answer 1: keep the version in this browser and overwrite the cloud one. */
export async function keepMine() {
  const p = useEditor.getState().project;
  if (!p) return;
  pending = p;
  useEditor.setState({ cloud: { status: "saving" } });
  trackVideo("video_project_action", { action: "conflict_keep_mine" });
  await flush(true);
}

/** Conflict answer 2: replace the open project with the newer cloud version (same local project). */
export async function takeCloud(): Promise<boolean> {
  const p = useEditor.getState().project;
  const link = p && cloudLinkOf(p.id);
  if (!p || !link) return false;
  const cloud = await fetchCloud(link.id);
  if (!cloud) return false;
  const next = { ...cloud.project, id: p.id };
  await saveProject(next, { width: next.settings.width, height: next.settings.height, duration: projectDuration(next) });
  setLink(p.id, { id: link.id, updatedAt: cloud.updatedAt });
  useEditor.getState().load(next);
  useEditor.setState({ cloud: { status: "saved", at: Date.now() } });
  trackVideo("video_project_action", { action: "conflict_take_cloud" });
  return true;
}

async function fetchCloud(cloudId: string): Promise<{ project: Project; updatedAt: string } | null> {
  try {
    const res = await fetch(`/api/projects/${cloudId}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { title: string; data: Project; updatedAt: string };
    const project = migrate({ ...json.data, title: json.title });
    return { project, updatedAt: json.updatedAt };
  } catch {
    return null;
  }
}

/** Cloud projects of the signed-in user, or null when signed out / offline. */
export async function listCloud(): Promise<{ projects: CloudSummary[]; limit: number } | null> {
  if (!isSignedIn()) return null;
  try {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as { projects: CloudSummary[]; limit: number };
  } catch {
    return null;
  }
}

/**
 * Bring a cloud project into this browser and return its local id (re-using the local copy linked to it, updated
 * when the cloud one is newer).
 */
export async function openCloud(cloudId: string): Promise<string | null> {
  const cloud = await fetchCloud(cloudId);
  if (!cloud) return null;
  const localId = localIdOfCloud(cloudId) ?? uid();
  const p = { ...cloud.project, id: localId };
  await saveProject(p, { width: p.settings.width, height: p.settings.height, duration: projectDuration(p) });
  setLink(localId, { id: cloudId, updatedAt: cloud.updatedAt });
  trackVideo("video_project_opened", { storage: "cloud" });
  return localId;
}

export async function deleteCloud(cloudId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/projects/${cloudId}`, { method: "DELETE" });
    if (!res.ok) return false;
    const local = localIdOfCloud(cloudId);
    if (local) setLink(local, null);
    return true;
  } catch {
    return false;
  }
}

/** Forget the cloud link when the local project is deleted (the cloud copy stays until deleted there). */
export const forgetLink = (localId: string) => setLink(localId, null);
