import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { openOrg, type OrgCall } from '$lib/server/cli-auth';
import { bodyOf, Http, reject } from '$lib/server/cloud/access';
import { safeSecretEqual } from '$lib/server/secret-compare';
import { MAX_KNOWN_PROJECTS, Platform, type Device } from '../../../../packages/devices/src/device';
import { refusalOf } from '../../../../packages/devices/src/openable';
import { DeviceEvent, DeviceState, canLink, step } from '../../../../packages/devices/src/pairing';
import { RequestEvent, RequestState, answerOf, stateAt } from '../../../../packages/devices/src/request';
import { answerRequest, approveDevice, deviceWithHash, devicesOf, markLinked, queueRequest, queuedFor, registerDevice, requestById, requestsSince, revokeDevice, secretHashOf } from './store';

export const DEVICE_HEADER = 'x-feega-device';

const TOO_MANY = 429;
const OPEN_LIMIT_PER_MINUTE = 10;
const NAME_MAX = 120;
const FAILURE_MAX = 200;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const registerSchema = z.object({ name: z.string().trim().min(1).max(NAME_MAX), platform: z.enum(Platform) });
const linkSchema = z.object({ known: z.array(z.string().regex(ID)).max(MAX_KNOWN_PROJECTS) });
const answerSchema = z.object({ event: z.enum(RequestEvent), sessionId: z.string().min(1).max(64).optional(), failure: z.string().max(FAILURE_MAX).optional() });
const openSchema = z.object({ deviceId: z.string().regex(ID) });

type Event = { request: Request; params?: Record<string, string> };

type DeviceCall = { call: OrgCall; device: Device };

async function openDevice(request: Request, id: string): Promise<DeviceCall | Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const { call } = opened;
  const [claimedId, secret = ''] = (request.headers.get(DEVICE_HEADER) ?? '').split(':');
  const found = await deviceWithHash(call.supabase, call.orgId, call.user.id, id);
  const proven = found && claimedId === id && safeSecretEqual(secretHashOf(secret), found.secretHash);
  if (!found || !proven || !canLink(found.device.state)) {
    return reject('device_unauthorized', Http.Unauthorized);
  }

  return { call, device: found.device };
}

export async function list({ request }: Event): Promise<Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const { supabase, user, orgId } = opened.call;

  return json({ devices: await devicesOf(supabase, orgId, user.id) }, { status: Http.Ok });
}

export async function register({ request }: Event): Promise<Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const input = registerSchema.safeParse(await bodyOf(request));
  if (!input.success) {
    return reject('invalid_device', Http.BadRequest);
  }

  const { supabase, user, orgId } = opened.call;
  const { device, secret } = await registerDevice(supabase, orgId, user.id, input.data);

  return json({ id: device.id, secret }, { status: Http.Created });
}

export async function approve(request: Request, id: string): Promise<Response> {
  const opened = await openDevice(request, id);
  if (opened instanceof Response) {
    return opened;
  }

  if (step(opened.device.state, DeviceEvent.Approve) !== DeviceState.Approved) {
    return reject('already_approved', Http.Conflict);
  }

  const secret = (request.headers.get(DEVICE_HEADER) ?? '').split(':')[1] ?? '';
  const done = await approveDevice(opened.call.supabase, id, secretHashOf(secret));

  return done ? json({ ok: true }, { status: Http.Ok }) : reject('approval_refused', Http.Conflict);
}

export async function revoke({ request, params }: Event): Promise<Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const { supabase, user, orgId } = opened.call;
  const found = await deviceWithHash(supabase, orgId, user.id, params?.id ?? '');
  if (!found || step(found.device.state, DeviceEvent.Revoke) === null) {
    return reject('device_not_found', Http.NotFound);
  }

  await revokeDevice(supabase, found.device.id, new Date());

  return json({ ok: true }, { status: Http.Ok });
}

async function knownIn(call: OrgCall, ids: string[]): Promise<string[]> {
  if (!ids.length) {
    return [];
  }

  const { data } = await call.supabase.from('team_projects').select('id').eq('org_id', call.orgId).in('id', ids);

  return ((data ?? []) as { id: string }[]).map((row) => row.id);
}

export async function link(request: Request, id: string): Promise<Response> {
  const opened = await openDevice(request, id);
  if (opened instanceof Response) {
    return opened;
  }

  const input = linkSchema.safeParse(await bodyOf(request));
  if (!input.success) {
    return reject('invalid_link', Http.BadRequest);
  }

  const { call } = opened;
  await markLinked(call.supabase, id, await knownIn(call, input.data.known), new Date());
  const queued = opened.device.state === DeviceState.Approved ? await queuedFor(call.supabase, id) : [];
  const live = queued.filter((item) => stateAt(item, Date.now()) === RequestState.Queued);

  return json({ state: opened.device.state, requests: live.map(({ id: requestId, projectId }) => ({ id: requestId, projectId })) }, { status: Http.Ok });
}

export async function answer(request: Request, id: string, requestId: string): Promise<Response> {
  const opened = await openDevice(request, id);
  if (opened instanceof Response) {
    return opened;
  }

  const input = answerSchema.safeParse(await bodyOf(request));
  const body = input.success ? input.data : null;
  if (!body || (body.event === RequestEvent.Opened && !body.sessionId)) {
    return reject('invalid_answer', Http.BadRequest);
  }

  const { supabase, user, orgId } = opened.call;
  const found = await requestById(supabase, orgId, user.id, requestId);
  if (!found || found.deviceId !== id) {
    return reject('request_not_found', Http.NotFound);
  }

  await answerRequest(supabase, requestId, { state: answerOf(body), sessionId: body.sessionId, failure: body.failure }, new Date());

  return json({ ok: true }, { status: Http.Ok });
}

export async function openOn({ request, params }: Event): Promise<Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const input = openSchema.safeParse(await bodyOf(request));
  const projectId = params?.id ?? '';
  if (!input.success || !ID.test(projectId)) {
    return reject('invalid_open', Http.BadRequest);
  }

  const { supabase, user, orgId } = opened.call;
  const found = await deviceWithHash(supabase, orgId, user.id, input.data.deviceId);
  if (!found) {
    return reject('device_not_found', Http.NotFound);
  }

  const refusal = refusalOf(found.device, projectId, Date.now());
  if (refusal) {
    return reject(refusal, Http.Conflict);
  }

  if ((await requestsSince(supabase, user.id, new Date())) >= OPEN_LIMIT_PER_MINUTE) {
    return reject('rate_limited', TOO_MANY);
  }

  const queued = await queueRequest(supabase, { orgId, userId: user.id, deviceId: found.device.id, projectId });

  return json({ requestId: queued.id }, { status: Http.Created });
}

export async function requestStatus({ request, params }: Event): Promise<Response> {
  const opened = await openOrg(request);
  if (opened.error) {
    return opened.error;
  }

  const { supabase, user, orgId } = opened.call;
  const found = await requestById(supabase, orgId, user.id, params?.id ?? '');
  if (!found) {
    return reject('request_not_found', Http.NotFound);
  }

  return json({ state: stateAt(found, Date.now()), sessionId: found.sessionId, failure: found.failure }, { status: Http.Ok });
}
