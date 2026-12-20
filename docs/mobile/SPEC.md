# Feega mobile

Expo / React Native app in `mobile/`. Agents first: chat and Swipes. The editor is out of scope.

## Screens

| Route | What |
|---|---|
| `(tabs)/index` Chats | Threads list: agent, title, last line, project, age, "Working" in orange while a run is live. |
| `(tabs)/swipes` Swipes | Card stack of agent proposals, mirroring the editor `ReviewDeck`. |
| `thread/[id]` | Messages, tool-step rows, preview cards, proposal cards, composer (text, voice placeholder). |
| `page` | Full-screen WebView of a page. Opened by tapping any preview thumbnail. |

Tabs are Chats and Swipes. Chat is the default. Swipes gets a badge with the ready count once the real transport lands.

### Swipes

Content, actions and states follow `inspect/src/webview/ReviewDeck.svelte` and `review-deck.ts`.

- Card: agent, suggestion title ("Why not cut the clicks from 3 to 1?"), route, change summary, file count, before and after thumbnails. Tap a thumbnail to open it full screen.
- Drag right: accept. Left: discard. Up: another version (the editor's Tweak and Another collapse into Another on a phone, there is no editor to tweak in). Same actions as buttons under the stack. Commit threshold 90 px, same as the deck (`DRAG_COMMIT_PX`).
- Stamps (ACCEPT, DISCARD, ANOTHER) fade in with the drag; the card tilts.
- Accept and discard sit in a 4 s undo window before they reach the transport. Another version is sent at once.
- Progress bar and "n of total". Empty state: "Nothing new right now".
- Proposal states: `ready`, `accepted`, `discarded`, `redoing`. The host owns the editor's `ProposalState` (`ready`, `accepted`, `discarded`, `failed`); `redoing` is the mobile view of a pending redo.
- Gestures: `react-native-gesture-handler` (`usePanGesture`) and Reanimated shared values.

Proposal cards also appear inline in a thread, with accept and reject.

## Transport port

One interface, two adapters, chosen by a table (`transport/choose.ts`), never by scattered ifs.

```
Transport
  route: 'host' | 'cloud'
  listThreads(): Thread[]
  history(threadId): Item[]
  watch(threadId, onEvent): Unsubscribe
  send(threadId, text)
  proposals(): Proposal[]
  decide(proposalId, 'accept' | 'discard' | 'redo')
```

Events (`ThreadEvent`): `said`, `delta`, `tool`, `preview`, `proposal`, `finished`. A pure reducer (`state/thread.ts`) folds them into `Item[]`, like `inspect/src/host/ai/transcript.ts` (agent text grows, a tool step is replaced by id).

Selection: `chooseTransport(adapters, presence)`: host online uses `HostTransport`, otherwise `CloudTransport`. Rows: `{online: host, offline: cloud}`.

| Adapter | Status | Maps to | Needs |
|---|---|---|---|
| `FixtureTransport` | working, demo data | | |
| `HostTransport` | stub | Host mode attach protocol: session event log, sequence numbers, reattach (#3788); editor protocol frames over the relay (#3789) | #3785 registry, #3786 pairing, #3787 relay admission, #3788 attach. Mobile joins as a client with the member's role; viewers cannot run agents |
| `CloudTransport` | stub | Feega Cloud team host (#3795), same attach protocol against a Cloud host | #3795, plus a mobile-scoped endpoint on `oh.feega.app` |

Mapping from the host: `ai-chat.ts` and `transcript.ts` items to `Item`; `RunView` (`inspect/src/host/agent-runs/run-view.ts`) and `Proposal` (`inspect/src/host/proposals/proposal.ts`) to `Proposal`. Mobile defines its own types and never imports host code: a test (`src/no-app-imports.test.ts`) fails if `mobile/` imports outside itself.

## Auth

- Now (phase 3): Supabase sign-in on the project the web app uses, via `expo-auth-session` and `expo-web-browser`. Magic link or OAuth, return through the `feega://` scheme. The session goes to `expo-secure-store`.
- The token is the Supabase JWT the API already accepts as Bearer (`src/lib/server/cli-auth.ts`). Host and Cloud admission use the same session: org membership decides which hosts the user sees.
- Later: native Sign in with Apple (needs an Apple Developer account; not started).
- Sign-in unlocks Cloud, sync and push. The fixture demo needs none.

## Push notifications

`expo-notifications`. The device registers an Expo push token with the account (new table, migration, a later ticket). Sent for:

- a new proposal (deep link to Swipes, focused on it, like the deck `focus` prop);
- a finished run (deep link to the thread);
- a run that needs a permission answer.

Sent by the server, because the host may be offline. No push before the registry exists.

## Out of scope

- The editor: canvas, selection, properties bar, CMS, Flows, git, deploy.
- Running dev servers or agents on the phone.
- Tablets and landscape.
- Store submission and EAS builds.

## Phases

1. This PR: spec, scaffold, fixture transport, tests.
2. `HostTransport` over the relay, once #3785 to #3788 land. Cloud adapter after #3795.
3. Auth and push.
4. Voice input, share extension, Swipes badge.
