import { ItemKind, type Item } from '../../../../../../inspect/src/host/ai/transcript';
import { ToolStatus } from '../../../../../../inspect/src/host/ai/agent-session';
import { Verdict, type DeckCard } from '../../../../../../inspect/src/webview/review-deck';
import { ProposalState, type Proposal } from '../../../../../../inspect/src/host/proposals/proposal';
import { Size } from '../../../../../../inspect/src/webview/sizes';
import type { AgentDef } from '../../../../../../inspect/src/agents/agent-def';
import type { ViewTab } from '../../../../../../inspect/src/webview/views';
import { ViewKind, ViewIcon } from '../../../../../../inspect/src/webview/views';
import { Channel, type Frame } from './timeline';

export const PROJECT = 'lumen';
export const ISSUE = 'button hard to find';
export const SITE_BEFORE = '/site/hero-demo';
export const SITE_AFTER = '/site/hero-demo-fixed';
export const SITE_ROUTE = '/index.html';

const DONE = 0.5;
const SHOWN = 0.5;

export const AGENT: AgentDef = { slug: 'claude', name: 'Claude', role: 'designer', provider: 'claude', instructions: '' };

export const TABS: ViewTab[] = [{ id: ViewKind.Editor, kind: ViewKind.Editor, title: PROJECT, icon: ViewIcon.House, closable: false, active: true }];

export const DESKTOP = { width: 1440, height: 900 };
export const PHONE = { width: 390, height: 844 };
const GAP = 90;

export type DemoFrame = { key: string; route: string; size: Size; dynamic: boolean; target: string; x: number; y: number; width: number; height: number; pageHeight: number };

const desktopFrame: DemoFrame = { key: 'desktop', route: '/', size: Size.Desktop, dynamic: false, target: SITE_ROUTE, x: 0, y: 0, ...DESKTOP, pageHeight: DESKTOP.height };
const phoneFrame: DemoFrame = { key: 'phone', route: '/', size: Size.Phone, dynamic: false, target: SITE_ROUTE, x: DESKTOP.width + GAP, y: 0, ...PHONE, pageHeight: PHONE.height };

export const FRAMES_WIDE: DemoFrame[] = [desktopFrame, phoneFrame];
export const FRAMES_NARROW: DemoFrame[] = [{ ...phoneFrame, x: 0 }];

export const boundsOf = (frames: DemoFrame[]) => {
  const right = Math.max(...frames.map((f) => f.x + f.width));

  return { x: 0, y: 0, width: right, height: DESKTOP.height };
};

const tool = (id: string, title: string, kind: string, status: ToolStatus): Item => ({ kind: ItemKind.Tool, tool: { id, title, kind, status, diffs: [] } });

const statusOf = (finished: number): ToolStatus => (finished >= DONE ? ToolStatus.Done : ToolStatus.Running);

export const itemsAt = (frame: Frame): Item[] => {
  const items: Item[] = [];

  if (frame[Channel.Ask] >= SHOWN) {
    items.push({ kind: ItemKind.User, text: ISSUE, context: null });
  }

  const steps: [Channel, Channel, string, string, string][] = [
    [Channel.ToolA, Channel.DoneA, 'a', 'Read Hero.svelte', 'read'],
    [Channel.ToolB, Channel.DoneB, 'b', 'Edit button style', 'edit'],
    [Channel.ToolC, Channel.DoneC, 'c', 'Edit phone layout', 'edit']
  ];

  for (const [started, finished, id, title, kind] of steps) {
    if (frame[started] >= SHOWN) {
      items.push(tool(id, title, kind, statusOf(frame[finished])));
    }
  }

  if (frame[Channel.Reply] >= SHOWN) {
    items.push({ kind: ItemKind.Agent, text: 'Done. The start button is now solid blue in the desktop and phone frames.' });
  }

  return items;
};

export const isWorking = (frame: Frame): boolean => frame[Channel.Ask] >= SHOWN && frame[Channel.Reply] < SHOWN;

const PROPOSAL: Proposal = {
  id: 'hero-1',
  agent: 'Claude',
  project: PROJECT,
  route: SITE_ROUTE,
  line: 'Make the start button easy to find',
  variant: 'fixed',
  signal: { kind: 'issue', fingerprint: 'button-hard-to-find' },
  state: ProposalState.Ready,
  at: '2026-12-20T09:00:00.000Z'
};

export const DECK: DeckCard[] = [
  {
    key: PROPOSAL.id,
    takes: [
      {
        proposal: PROPOSAL,
        shape: { routes: [SITE_ROUTE], files: 1 },
        run: { pr: null, prompt: 'Make the start button easy to find', summary: 'The start button was a pale link. It is now a solid blue button, larger on desktop and phone.', files: ['src/routes/+page.svelte'] }
      }
    ]
  }
];

export const variantUrl = (): string => SITE_AFTER;

export const ACCEPT = Verdict.Accept;
