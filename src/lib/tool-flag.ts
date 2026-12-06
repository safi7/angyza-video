/**
 * Whether a tool is switched on in the CRM (table `tool_flags` in the shared Supabase project, public read).
 * Used by src/proxy.ts to keep the editor closed while the tool is off. Cached for a minute per server instance,
 * and fails open: if Supabase is missing, slow or down, the tool counts as on.
 */
const TTL_MS = 60_000;
const cache = new Map<string, { at: number; on: boolean }>();
const pending = new Map<string, Promise<boolean>>();

export function toolEnabled(slug: string): Promise<boolean> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < TTL_MS) return Promise.resolve(hit.on);
  let p = pending.get(slug);
  if (!p) {
    p = load(slug).finally(() => pending.delete(slug));
    pending.set(slug, p);
  }
  return p;
}

async function load(slug: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return true;
  let on = cache.get(slug)?.on ?? true;
  try {
    const res = await fetch(`${url}/rest/v1/tool_flags?slug=eq.${encodeURIComponent(slug)}&select=enabled`, {
      headers: { apikey: key },
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const rows = (await res.json()) as { enabled: boolean }[];
      on = rows[0]?.enabled !== false;
    }
  } catch {
    // keep the last known value (or "on")
  }
  cache.set(slug, { at: Date.now(), on });
  return on;
}
