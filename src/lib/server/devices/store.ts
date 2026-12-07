import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Device, Platform } from '../../../../packages/devices/src/device';
import type { DeviceState } from '../../../../packages/devices/src/pairing';
import { RequestState } from '../../../../packages/devices/src/request';

export type NewDevice = { name: string; platform: Platform };

export type OpenRequest = { id: string; deviceId: string; projectId: string; state: RequestState; sessionId: string | null; failure: string | null; createdAt: string };

type DeviceRow = { id: string; name: string; platform: Platform; state: DeviceState; secret_hash: string; known_projects: string[]; last_seen_at: string | null };

type RequestRow = { id: string; device_id: string; project_id: string; state: RequestState; session_id: string | null; failure: string | null; created_at: string };

const SECRET_BYTES = 32;
const MINUTE_MS = 60_000;

function failure(error: { message: string }): Error {
  return new Error(`devices: ${error.message}`);
}

const hashOf = (secret: string): string => createHash('sha256').update(secret).digest('hex');

const deviceOf = (row: DeviceRow): Device => ({ id: row.id, name: row.name, platform: row.platform, state: row.state, lastSeenAt: row.last_seen_at, known: row.known_projects });

const requestOf = (row: RequestRow): OpenRequest => ({ id: row.id, deviceId: row.device_id, projectId: row.project_id, state: row.state, sessionId: row.session_id, failure: row.failure, createdAt: row.created_at });

export const secretHashOf = hashOf;

export async function registerDevice(db: SupabaseClient, orgId: string, userId: string, input: NewDevice): Promise<{ device: Device; secret: string }> {
  const secret = randomBytes(SECRET_BYTES).toString('hex');
  const { data, error } = await db.from('devices').insert({ org_id: orgId, user_id: userId, name: input.name, platform: input.platform, state: 'pending', secret_hash: hashOf(secret) }).select('*').single();
  if (error || !data) {
    throw failure(error ?? { message: 'no row' });
  }

  return { device: deviceOf(data as DeviceRow), secret };
}

export async function devicesOf(db: SupabaseClient, orgId: string, userId: string): Promise<Device[]> {
  const { data, error } = await db.from('devices').select('*').eq('org_id', orgId).eq('user_id', userId).order('created_at', { ascending: false });
  if (error) {
    throw failure(error);
  }

  return ((data ?? []) as DeviceRow[]).map(deviceOf);
}

export async function deviceWithHash(db: SupabaseClient, orgId: string, userId: string, id: string): Promise<{ device: Device; secretHash: string } | null> {
  const { data } = await db.from('devices').select('*').eq('id', id).eq('org_id', orgId).eq('user_id', userId).maybeSingle();
  const row = data as DeviceRow | null;

  return row ? { device: deviceOf(row), secretHash: row.secret_hash } : null;
}

export async function approveDevice(db: SupabaseClient, id: string, secretHash: string): Promise<boolean> {
  const { data, error } = await db.rpc('approve_device', { p_id: id, p_secret_hash: secretHash });
  if (error) {
    throw failure(error);
  }

  return data === true;
}

export async function revokeDevice(db: SupabaseClient, id: string, now: Date): Promise<void> {
  const { error } = await db.from('devices').update({ state: 'revoked', revoked_at: now.toISOString() }).eq('id', id);
  if (error) {
    throw failure(error);
  }
}

export async function markLinked(db: SupabaseClient, id: string, known: string[], now: Date): Promise<void> {
  const { error } = await db.from('devices').update({ last_seen_at: now.toISOString(), known_projects: known }).eq('id', id);
  if (error) {
    throw failure(error);
  }
}

export async function queuedFor(db: SupabaseClient, deviceId: string): Promise<OpenRequest[]> {
  const { data, error } = await db.from('device_requests').select('*').eq('device_id', deviceId).eq('state', RequestState.Queued).order('created_at', { ascending: true });
  if (error) {
    throw failure(error);
  }

  return ((data ?? []) as RequestRow[]).map(requestOf);
}

export async function requestsSince(db: SupabaseClient, userId: string, now: Date): Promise<number> {
  const since = new Date(now.getTime() - MINUTE_MS).toISOString();
  const { data, error } = await db.from('device_requests').select('id').eq('user_id', userId).gte('created_at', since);
  if (error) {
    throw failure(error);
  }

  return (data ?? []).length;
}

export async function queueRequest(db: SupabaseClient, ask: { orgId: string; userId: string; deviceId: string; projectId: string }): Promise<OpenRequest> {
  const { data, error } = await db.from('device_requests').insert({ org_id: ask.orgId, user_id: ask.userId, device_id: ask.deviceId, project_id: ask.projectId, state: RequestState.Queued }).select('*').single();
  if (error || !data) {
    throw failure(error ?? { message: 'no row' });
  }

  return requestOf(data as RequestRow);
}

export async function requestById(db: SupabaseClient, orgId: string, userId: string, id: string): Promise<OpenRequest | null> {
  const { data } = await db.from('device_requests').select('*').eq('id', id).eq('org_id', orgId).eq('user_id', userId).maybeSingle();

  return data ? requestOf(data as RequestRow) : null;
}

export async function answerRequest(db: SupabaseClient, id: string, answer: { state: RequestState; sessionId?: string; failure?: string }, now: Date): Promise<void> {
  const { error } = await db.from('device_requests').update({ state: answer.state, session_id: answer.sessionId ?? null, failure: answer.failure ?? null, answered_at: now.toISOString() }).eq('id', id).eq('state', RequestState.Queued);
  if (error) {
    throw failure(error);
  }
}
