# Own devices as project hosts

Status: spec + local prototype (branch `feat/own-devices`, nothing pushed, migration not applied).

## Goal

A user registers their own computer (the Feega desktop app) in Feega Cloud. Opening a project from
`/app`, on any device including a phone, runs it on that computer through the existing relay.
Sandbox cost is zero. The Cloud sandbox stays as the fallback.

## Flow

1. **Pair.** The desktop app, signed in, shows a native prompt: "Use MacBook as a host for your
   Feega projects?" Only after **Allow** it registers the device and approves it, using the secret
   it just received. Declining registers nothing and the prompt is not repeated until restart.
2. **List.** `/app` shows "Your computers": name, Online or Offline, Revoke. Pending devices show
   "Waiting for approval on the computer".
3. **Open.** The card of a project shows **Open on MacBook** when an approved, online device
   already knows the project. The click queues an open request, the card says "Waking MacBook…",
   and `/app` follows the request until the device returns a session, then goes to `/s/<id>`.
4. **Fallback.** No qualifying device: the card keeps today's actions. Device refused, failed or
   silent for 60 s: the card says so and offers **Open in Cloud** (the sandbox path, unchanged).
5. **Offline.** A device that missed its link for 45 s is Offline. It is never chosen, never asked.
   A request already queued expires after 60 s; a late device never opens a project hours later.
6. **MCP.** Remote MCP (`agent-tools.ts`, `cloud-ask.ts`) already treats a project with a fresh
   relay session as `Surface.Relay`, "the user's computer". Once the device opened its session, every
   tool works unchanged. Not built: `open_project` and the wake loop must call the same
   `chooseRuntime` and queue a request instead of starting a sandbox.

## Decision: device or sandbox

One pure function, `chooseRuntime` (`packages/devices/src/runtime.ts`): the most recently seen
device that is approved, online and knows the project; otherwise Sandbox. A device the user picked
is honoured and never silently swapped for another. The web and MCP both call it.

## Data model

Migration `supabase/migrations/20261207140000_devices.sql` (not applied):

- `devices`: `id, org_id, user_id, name, platform (mac|windows|linux), state (pending|approved|revoked),
  secret_hash, known_projects uuid[] (max 200), created_at, approved_at, revoked_at, last_seen_at`.
- `device_requests`: `id, org_id, user_id, device_id, project_id, state (queued|ready|failed|expired),
  session_id, failure, created_at, answered_at`.
- RLS: `user_id = auth.uid() and org_id in auth_org_ids()` on both. A teammate never sees a device.
- Trigger `devices_guard`: identity columns are immutable; `pending -> approved` only through
  `approve_device(id, secret_hash)`, which matches the hash; `-> revoked` by the owner.
- No service-role use: every call carries the owner's JWT.

## Protocol

- Registration and approval: `POST /api/v1/devices`, `POST /api/v1/devices/:id/approve`.
- The device link, every 15 s while the app runs: `POST /api/v1/devices/:id/link` with
  `{known: [projectId]}`. It updates `last_seen_at` and `known_projects` (intersected server-side
  with the org's projects) and returns queued requests `[{id, projectId}]`.
- Answer: `POST /api/v1/devices/:id/requests/:rid` with `{event: opened, sessionId}` or
  `{event: failed, failure}`.
- Web: `POST /app/devices/open/:project {deviceId}` queues; `GET /app/devices/requests/:id` returns
  `{state, sessionId, failure}`; `DELETE /app/devices/:id` revokes.
- Device calls carry the account bearer and `x-feega-device: <id>:<secret>`.
- The device resolves `projectId` to a folder from its own recents and account projects. It
  starts the editor with `FEEGA_DEVICE_SHARE=1`, which shares the project with visibility `org`
  and prints `feega: share session <id> <url>`. The app reads that line and answers.
- **Target transport:** the same messages over a relay WebSocket (`/device`, new `Audience.Device`
  token), so the open request arrives in under a second and the link is push, not poll. The
  prototype polls over HTTP. The messages and the state machine do not change.

## Security

- **Only the owner.** Devices and requests are RLS-scoped to the user. An open request names a
  device the caller owns; the session is created by the owner's account.
- **Approved on the device.** The web cannot approve: approval needs the secret that only the
  registering device received (stored hashed, shown once, encrypted at rest with the OS keychain).
- **Only projects already opened there.** The server refuses a project not in the device's reported
  `known` list. The device refuses it again: the request carries a project id, never a path, and the
  folder comes from the device's own table. No arbitrary path or command ever comes from the web.
- **Revocation.** The owner revokes from `/app`; the next link answers `device_unauthorized`, the
  app deletes its credentials and stops. Revoked is terminal; re-pairing makes a new device.
- **Rate limits.** 10 open requests per user per minute (429); one answer per request; requests
  expire after 60 s; 200 known projects per device.
- **Visibility.** Device sessions are shared as `org`, never `link`.
- **What the relay sees.** It already carries the live session: editor frames, files the editor
  opens and the app preview, in clear to the relay process, as for every Live link. It does not see
  the device secret (HTTP to the web app only), and it gets no new capability. What it cannot do:
  start a session (host token signed by the web app), reach a folder that is not served by the
  editor, or act as the device.
- **What the web app sees.** Device names, platform, known project ids, request outcome. Never paths.

## Prototype: real versus faked

Real: domain rules and tests, devices API and handlers over a Supabase client, `/app` Devices
section and card action with polling and fallback, the desktop link (consent, register, approve,
link, answer), credentials in the OS keychain, the editor started with a share session, the
`FEEGA_DEVICE_SHARE` switch in `npx/src/cli.ts`.

Faked or absent: no live DB (migration unapplied; handler tests use the in-memory `fakeDb`), no
real relay round trip in tests, HTTP polling instead of a relay WebSocket, the native dialog is
only shown by the packaged app, no tray (link stops when the app quits).

## Not in scope here

Windows/Linux specifics, project folders without a GitHub repo (known list is repo-backed), sleep
and wake handling, multi-user devices, docs page and changelog (added when it ships).
