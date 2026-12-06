import { fail, ok, userClient } from "@/lib/cloud-api";

/**
 * The signed-in user's Library: videos made with Angyza AI (`video_library`) and images made with Angyza AI
 * (`assets`, read only). Files stay where they are; the answer holds short-lived links the editor downloads into
 * the browser when the user adds an item.
 */
export async function GET() {
  const u = await userClient();
  if (!u) return fail("signed_out");
  const [videos, images] = await Promise.all([
    u.supabase
      .from("video_library")
      .select("id, title, status, video_url, poster_url, width, height, duration_us, expires_at, created_at")
      .eq("status", "ready")
      .order("created_at", { ascending: false })
      .limit(60),
    u.supabase.from("assets").select("id, title, storage_path, mime_type, width, height, created_at").eq("kind", "generated").like("mime_type", "image/%").order("created_at", { ascending: false }).limit(60),
  ]);
  if (videos.error && images.error) return fail("server");
  const now = Date.now();
  const items: LibraryItem[] = [];
  for (const v of videos.data ?? []) {
    if (!v.video_url || (v.expires_at && Date.parse(v.expires_at) < now)) continue;
    items.push({ id: `v:${v.id}`, kind: "video", title: v.title ?? "", url: v.video_url, poster: v.poster_url, width: v.width, height: v.height, durationUs: v.duration_us, createdAt: v.created_at });
  }
  const imgs = images.data ?? [];
  if (imgs.length) {
    const { data: signed } = await u.supabase.storage.from("media").createSignedUrls(
      imgs.map((i) => i.storage_path),
      60 * 60,
    );
    const byPath = new Map((signed ?? []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl]));
    for (const i of imgs) {
      const url = byPath.get(i.storage_path);
      if (url) items.push({ id: `i:${i.id}`, kind: "image", title: i.title ?? "", url, poster: url, width: i.width, height: i.height, durationUs: null, createdAt: i.created_at });
    }
  }
  items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return ok({ items });
}

export type LibraryItem = {
  id: string;
  kind: "video" | "image";
  title: string;
  url: string;
  poster: string | null;
  width: number | null;
  height: number | null;
  durationUs: number | null;
  createdAt: string;
};
