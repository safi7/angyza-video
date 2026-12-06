"use client";

/**
 * Video Library: videos and images made with Angyza AI, for signed-in users. Adding an item downloads the file
 * into this browser and imports it like any other file, so nothing changes about how the editor works.
 */
import type { LibraryItem } from "@/app/api/library/route";
import { countBucket, trackVideo } from "@/lib/analytics";
import { isSignedIn } from "./cloud";
import { importFiles } from "./session";

export type { LibraryItem };

/** The user's Library items; "signed-out", or null when the list couldn't load. */
export async function fetchLibrary(): Promise<LibraryItem[] | "signed-out" | null> {
  if (!isSignedIn()) return "signed-out";
  try {
    const res = await fetch("/api/library", { cache: "no-store" });
    if (res.status === 401) return "signed-out";
    if (!res.ok) return null;
    const items = ((await res.json()) as { items: LibraryItem[] }).items;
    trackVideo("video_library_opened", { count_bucket: countBucket(items.length) });
    return items;
  } catch {
    return null;
  }
}

/** Download a Library item and add it to the project (and the timeline). False when the file couldn't be fetched. */
export async function addLibraryItem(item: LibraryItem, addToTimeline = true): Promise<boolean> {
  try {
    const res = await fetch(item.url);
    if (!res.ok) return false;
    const blob = await res.blob();
    const ext = blob.type.split("/")[1]?.split(";")[0] || (item.kind === "image" ? "png" : "mp4");
    const base = (item.title || (item.kind === "image" ? "Angyza AI image" : "Angyza AI video")).replace(/[\\/:*?"<>|]+/g, " ").slice(0, 60).trim();
    const file = new File([blob], `${base}.${ext}`, { type: blob.type });
    const failed = await importFiles([file], { addToTimeline });
    if (failed.length) return false;
    trackVideo("video_library_item_added", { kind: item.kind, count_bucket: "1" });
    return true;
  } catch {
    return false;
  }
}

/** `?library=<id>`: add that item to the open project. */
export async function addLibraryById(id: string): Promise<boolean> {
  const items = await fetchLibrary();
  if (!Array.isArray(items)) return false;
  const item = items.find((i) => i.id === id || i.id.slice(2) === id);
  return item ? addLibraryItem(item) : false;
}
