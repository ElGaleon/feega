import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

export const THUMB_BUCKET = 'project-thumbnails';

export const THUMB_MAX_BYTES = 256 * 1024;

export const THUMB_URL_TTL_S = 60 * 60;

const JPEG_MAGIC = [0xff, 0xd8, 0xff];

export enum ThumbOutcome {
  Done = 'done',
  NotFound = 'not_found',
  Unavailable = 'unavailable'
}

const bodySchema = z.object({ jpeg: z.string().min(1) });

const isJpeg = (bytes: Uint8Array): boolean => JPEG_MAGIC.every((byte, i) => bytes[i] === byte);

export function parseThumbnail(body: unknown): Uint8Array | null {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return null;
  }

  const bytes = new Uint8Array(Buffer.from(parsed.data.jpeg, 'base64'));

  return bytes.length <= THUMB_MAX_BYTES && isJpeg(bytes) ? bytes : null;
}

export const thumbPathOf = (orgId: string, projectId: string): string => `${orgId}/${projectId}.jpg`;

export async function saveThumbnail(db: SupabaseClient, orgId: string, projectId: string, jpeg: Uint8Array, now: Date): Promise<ThumbOutcome> {
  const project = await db.from('team_projects').select('id').eq('id', projectId).eq('org_id', orgId).maybeSingle();
  if (!project.data) {
    return ThumbOutcome.NotFound;
  }

  const path = thumbPathOf(orgId, projectId);
  const stored = await db.storage.from(THUMB_BUCKET).upload(path, jpeg, { contentType: 'image/jpeg', upsert: true });
  if (stored.error) {
    return ThumbOutcome.Unavailable;
  }

  const saved = await db.from('team_projects').update({ thumbnail_path: path, thumbnail_at: now.toISOString() }).eq('id', projectId).eq('org_id', orgId);

  return saved.error ? ThumbOutcome.Unavailable : ThumbOutcome.Done;
}

export async function signThumbnails(db: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  if (!paths.length) {
    return new Map();
  }

  const { data } = await db.storage.from(THUMB_BUCKET).createSignedUrls(paths, THUMB_URL_TTL_S);

  return new Map((data ?? []).flatMap((row) => (row.signedUrl && row.path ? [[row.path, row.signedUrl] as const] : [])));
}
