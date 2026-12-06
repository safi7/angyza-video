import { dbError, fail, MAX_PROJECT_BYTES, ok, projectBody, readBody, rowFields, sameOrigin, saveAllowed, userClient } from "@/lib/cloud-api";

const LIST_FIELDS = "id, title, width, height, fps, duration_us, updated_at";

/** The signed-in user's cloud projects (newest first, no timeline data). */
export async function GET() {
  const u = await userClient();
  if (!u) return fail("signed_out");
  const { data, error } = await u.supabase.from("video_projects").select(LIST_FIELDS).order("updated_at", { ascending: false }).limit(50);
  if (error) return fail("server");
  return ok({ projects: data, limit: 50 });
}

/** Save a new cloud project. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("bad_request");
  const u = await userClient();
  if (!u) return fail("signed_out");
  const body = await readBody(request, projectBody, MAX_PROJECT_BYTES + 4096);
  if (typeof body === "string") return fail(body);
  if (!(await saveAllowed(u.supabase))) return fail("rate_limited");
  const { data, error } = await u.supabase.from("video_projects").insert(rowFields(body)).select("id, updated_at").single();
  if (error) return fail(dbError(error.message));
  return ok({ id: data.id, updatedAt: data.updated_at }, 201);
}
