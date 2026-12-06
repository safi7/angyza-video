import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/**
 * Helpers for AngCut's cloud API. The routes use the visitor's own Supabase session (no secret key), so Postgres
 * row level security decides what they can read and change. Only timeline JSON is ever sent: never media.
 */

export const MAX_PROJECT_BYTES = 256 * 1024;
export const MAX_PROJECTS = 50;

export type CloudError = "signed_out" | "bad_request" | "too_large" | "limit" | "rate_limited" | "not_found" | "conflict" | "server";

const STATUS: Record<CloudError, number> = { signed_out: 401, bad_request: 400, too_large: 413, limit: 409, rate_limited: 429, not_found: 404, conflict: 409, server: 500 };

export function fail(code: CloudError, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: code, ...extra }, { status: STATUS[code], headers: { "Cache-Control": "private, no-store" } });
}

export function ok(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** The signed-in user's Supabase client, or null when signed out. */
export async function userClient() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, user: data.user } : null;
}

/** Mutations must come from this site (the session cookie is shared across *.angyza.com). */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Read and validate a JSON body with a byte cap. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T, maxBytes: number): Promise<z.infer<T> | CloudError> {
  const text = await request.text().catch(() => "");
  if (new TextEncoder().encode(text).length > maxBytes) return "too_large";
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return "bad_request";
  }
  const parsed = schema.safeParse(json);
  return parsed.success ? parsed.data : "bad_request";
}

/** A project as sent by the editor. The JSON itself is checked lightly; the editor migrates it on open. */
export const projectBody = z.object({
  title: z.string().trim().min(1).max(120),
  data: z
    .object({
      schemaVersion: z.number().int().positive(),
      settings: z.object({ width: z.number().int().min(16).max(8192), height: z.number().int().min(16).max(8192), fps: z.number().int().min(1).max(240) }).loose(),
    })
    .loose(),
  durationUs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  /** The cloud version this save is based on; a newer one in the cloud means a conflict (unless force). */
  baseUpdatedAt: z.string().max(64).nullable().optional(),
  force: z.boolean().optional(),
});

export type ProjectBody = z.infer<typeof projectBody>;

export const rowFields = (b: ProjectBody) => ({
  title: b.title,
  schema_version: b.data.schemaVersion,
  data: b.data,
  width: b.data.settings.width,
  height: b.data.settings.height,
  fps: b.data.settings.fps,
  duration_us: b.durationUs,
});

export const uuid = z.uuid();

/** 30 saves a minute per user (Postgres-backed, so it holds across serverless instances). */
export async function saveAllowed(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.rpc("video_project_save_allowed");
  return !error && data === true;
}

/** Postgres errors from the limit trigger and the size check. */
export function dbError(message: string | undefined): CloudError {
  if (message?.includes("video_projects_limit")) return "limit";
  if (message?.includes("video_projects_data_check") || message?.includes("check constraint")) return "too_large";
  return "server";
}
