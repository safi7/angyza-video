import { dbError, fail, MAX_PROJECT_BYTES, ok, projectBody, readBody, rowFields, sameOrigin, saveAllowed, userClient, uuid } from "@/lib/cloud-api";

type Ctx = { params: Promise<{ id: string }> };

/** One cloud project with its timeline. */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) return fail("not_found");
  const u = await userClient();
  if (!u) return fail("signed_out");
  const { data, error } = await u.supabase.from("video_projects").select("id, title, data, updated_at").eq("id", id).maybeSingle();
  if (error) return fail("server");
  if (!data) return fail("not_found");
  return ok({ id: data.id, title: data.title, data: data.data, updatedAt: data.updated_at });
}

/**
 * Save over a cloud project. When the cloud copy is newer than the version this save started from (it was saved on
 * another device), the answer is 409 conflict with the cloud time, unless `force` (the user chose to keep theirs).
 */
export async function PUT(request: Request, { params }: Ctx) {
  if (!sameOrigin(request)) return fail("bad_request");
  const { id } = await params;
  if (!uuid.safeParse(id).success) return fail("not_found");
  const u = await userClient();
  if (!u) return fail("signed_out");
  const body = await readBody(request, projectBody, MAX_PROJECT_BYTES + 4096);
  if (typeof body === "string") return fail(body);
  if (!(await saveAllowed(u.supabase))) return fail("rate_limited");
  if (!body.force) {
    const { data: current, error } = await u.supabase.from("video_projects").select("updated_at").eq("id", id).maybeSingle();
    if (error) return fail("server");
    if (!current) return fail("not_found");
    if (body.baseUpdatedAt && Date.parse(current.updated_at) > Date.parse(body.baseUpdatedAt)) return fail("conflict", { updatedAt: current.updated_at });
  }
  const { data, error } = await u.supabase.from("video_projects").update(rowFields(body)).eq("id", id).select("updated_at").maybeSingle();
  if (error) return fail(dbError(error.message));
  if (!data) return fail("not_found");
  return ok({ id, updatedAt: data.updated_at });
}

/** Delete a cloud project (the copy in this browser stays). */
export async function DELETE(request: Request, { params }: Ctx) {
  if (!sameOrigin(request)) return fail("bad_request");
  const { id } = await params;
  if (!uuid.safeParse(id).success) return fail("not_found");
  const u = await userClient();
  if (!u) return fail("signed_out");
  const { data, error } = await u.supabase.from("video_projects").delete().eq("id", id).select("id");
  if (error) return fail("server");
  // Row level security hides other people's projects: nothing deleted means not found.
  if (!data?.length) return fail("not_found");
  return ok({ ok: true });
}
