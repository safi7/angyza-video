/**
 * Local file store. Imported files are copied into the browser's private storage (OPFS) so a project opens again
 * after a reload. Nothing here ever leaves the device. Falls back to memory when OPFS is not available.
 */

const memory = new Map<string, File>();
let opfsRoot: Promise<FileSystemDirectoryHandle | null> | null = null;

function root() {
  if (!opfsRoot) {
    opfsRoot = (async () => {
      try {
        if (!navigator.storage?.getDirectory) return null;
        const r = await navigator.storage.getDirectory();
        return await r.getDirectoryHandle("angcut-media", { create: true });
      } catch {
        return null;
      }
    })();
  }
  return opfsRoot;
}

/** Ask the browser to keep our storage (not cleared under pressure). Best effort. */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) await navigator.storage.persist?.();
  } catch {
    /* ignore */
  }
}

export async function putFile(key: string, file: File): Promise<"opfs" | "memory"> {
  memory.set(key, file);
  const dir = await root();
  if (!dir) return "memory";
  try {
    const handle = await dir.getFileHandle(key, { create: true });
    const writable = await handle.createWritable();
    await file.stream().pipeTo(writable);
    return "opfs";
  } catch {
    // Safari before 17 has no createWritable on the main thread; quota errors land here too.
    return "memory";
  }
}

export async function getFile(key: string, name = key, type = ""): Promise<File | null> {
  const cached = memory.get(key);
  if (cached) return cached;
  const dir = await root();
  if (!dir) return null;
  try {
    const handle = await dir.getFileHandle(key);
    const f = await handle.getFile();
    const file = new File([f], name, { type: type || f.type });
    memory.set(key, file);
    return file;
  } catch {
    return null;
  }
}

export async function deleteFile(key: string) {
  memory.delete(key);
  const dir = await root();
  try {
    await dir?.removeEntry(key);
  } catch {
    /* already gone */
  }
}

export async function storageEstimate() {
  try {
    const e = await navigator.storage.estimate();
    return { usage: e.usage ?? 0, quota: e.quota ?? 0 };
  } catch {
    return { usage: 0, quota: 0 };
  }
}
