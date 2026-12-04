/**
 * Projects saved in this browser (IndexedDB). Each record is the project JSON (no media bytes) plus a small cover
 * image. Media copies live in the local file store (media/store.ts) and are deleted with their last project.
 */
import { deleteFile } from "../media/store";
import type { Project } from "../types";
import { SCHEMA_VERSION } from "../types";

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

/** Upgrade older project files. Version 1 is the first. */
export function migrate(p: Project): Project {
  if (!p.schemaVersion) p.schemaVersion = SCHEMA_VERSION;
  for (const m of p.media) m.rotation ??= 0;
  return p;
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
  const usedElsewhere = new Set(all.filter((r) => r.id !== id).flatMap((r) => r.project.media.map((m) => m.storeKey)));
  for (const m of target.project.media) if (!usedElsewhere.has(m.storeKey)) await deleteFile(m.storeKey);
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
