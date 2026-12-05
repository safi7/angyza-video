/**
 * Projects saved in this browser (IndexedDB). Each record is the project JSON (no media bytes) plus a small cover
 * image. Media copies live in the local file store (media/store.ts) and are deleted with their last project.
 */
import { deleteFile } from "../media/store";
import { migrate } from "../migrate";
import type { Project } from "../types";

export { migrate };

const DB = "angcut";
const STORE = "projects";

export type ProjectSummary = { id: string; title: string; updatedAt: number; width: number; height: number; duration: number; cover?: string };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

type Row = { id: string; project: Project; summary: ProjectSummary };

export async function saveProject(project: Project, summary: Omit<ProjectSummary, "id" | "title" | "updatedAt">) {
  const row: Row = {
    id: project.id,
    project,
    summary: { id: project.id, title: project.title, updatedAt: project.updatedAt, ...summary },
  };
  await tx("readwrite", (s) => s.put(row));
}

export async function loadProject(id: string): Promise<Project | null> {
  const row = await tx<Row | undefined>("readonly", (s) => s.get(id));
  return row ? migrate(row.project) : null;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const rows = await tx<Row[]>("readonly", (s) => s.getAll());
  return rows.map((r) => r.summary).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteProject(id: string) {
  const all = await tx<Row[]>("readonly", (s) => s.getAll());
  const target = all.find((r) => r.id === id);
  await tx("readwrite", (s) => s.delete(id));
  if (!target) return;
  // Delete media copies no other project uses.
  const keysOf = (p: Project) => [...p.media.map((m) => m.storeKey), ...(p.luts ?? []).map((l) => l.storeKey), ...(p.fonts ?? []).map((f) => f.storeKey)];
  const usedElsewhere = new Set(all.filter((r) => r.id !== id).flatMap((r) => keysOf(r.project)));
  for (const key of keysOf(target.project)) if (!usedElsewhere.has(key)) await deleteFile(key);
}

export async function renameProject(id: string, title: string) {
  const row = await tx<Row | undefined>("readonly", (s) => s.get(id));
  if (!row) return;
  row.project.title = title;
  row.summary.title = title;
  await tx("readwrite", (s) => s.put(row));
}

export async function duplicateProject(id: string, newId: string, title: string) {
  const row = await tx<Row | undefined>("readonly", (s) => s.get(id));
  if (!row) return;
  const project = { ...structuredClone(row.project), id: newId, title, updatedAt: Date.now(), createdAt: Date.now() };
  await tx("readwrite", (s) => s.put({ id: newId, project, summary: { ...row.summary, id: newId, title, updatedAt: project.updatedAt } }));
}
