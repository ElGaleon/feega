import { colorFrom, faceFrom, type AvatarFace } from './avatar-look';
import { teamRoster, type Teammate } from './team-roster';

export type AgentDef = { slug: string; name: string; role: string; provider: string; instructions: string; face?: AvatarFace; color?: string };

export const AGENTS_DIR = '.feega/agents';
export const QUICK_ASK_SLUG = 'ui-polisher';

const DEFAULT_PROVIDER = 'claude';
const FRONT = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
const NEW_NAME = 'New agent';

export const DEFAULT_AGENTS: AgentDef[] = [
  { slug: 'ux-reviewer', name: 'UX Reviewer', role: 'Reviews flows and pages for usability', provider: DEFAULT_PROVIDER, instructions: 'Look for confusing steps, dead ends and missing feedback. Say what a first-time visitor would stumble on, then propose the smallest fix.' },
  { slug: QUICK_ASK_SLUG, name: 'UI Polisher', role: 'Makes the interface tidy and consistent', provider: DEFAULT_PROVIDER, instructions: 'Fix spacing, alignment, sizes and colours so the page follows its own design system. Change only what was asked and keep the diff small.' },
  { slug: 'copy-editor', name: 'Copy Editor', role: 'Tightens the words on the page', provider: DEFAULT_PROVIDER, instructions: 'Cut filler, fix grammar and keep one voice. Never invent claims. Keep headings short.' },
  { slug: 'flow-tester', name: 'Flow Tester', role: 'Runs the flows and reports what breaks', provider: DEFAULT_PROVIDER, instructions: 'Walk the flows as a visitor with a goal. Report every step that fails or confuses, with the page and the element.' }
];

export const slugOf = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function uniqueSlug(name: string, taken: string[]): string {
  const base = slugOf(name) || slugOf(NEW_NAME);
  let slug = base;
  for (let n = 2; taken.includes(slug); n++) {
    slug = `${base}-${n}`;
  }

  return slug;
}

export function agentToMarkdown(agent: AgentDef): string {
  const look = (agent.face ? `face: ${agent.face}\n` : '') + (agent.color ? `color: ${agent.color}\n` : '');

  return `---\nname: ${agent.name}\nrole: ${agent.role}\nprovider: ${agent.provider}\n${look}---\n${agent.instructions}\n`;
}

export function agentFromMarkdown(slug: string, text: string): AgentDef | null {
  const match = FRONT.exec(text.replace(/\r\n/g, '\n'));
  if (!match) {
    return null;
  }
  const fields = Object.fromEntries(match[1].split('\n').flatMap((line) => {
    const at = line.indexOf(':');

    return at < 0 ? [] : [[line.slice(0, at).trim(), line.slice(at + 1).trim()]];
  }));
  if (!fields.name) {
    return null;
  }

  const face = faceFrom(fields.face);
  const color = colorFrom(fields.color);

  return { slug, name: fields.name, role: fields.role ?? '', provider: fields.provider || DEFAULT_PROVIDER, instructions: match[2].trim(), ...(face && { face }), ...(color && { color }) };
}

export function rolePrompt(agent: AgentDef, team: Teammate[] = []): string {
  const base = `You are ${agent.name}: ${agent.role}.\n\n${agent.instructions}`;
  const roster = teamRoster(team, agent.slug);

  return roster ? `${base}\n\n${roster}` : base;
}

export const newAgent = (taken: string[]): AgentDef => ({ slug: uniqueSlug(NEW_NAME, taken), name: NEW_NAME, role: 'Describe what this agent does', provider: DEFAULT_PROVIDER, instructions: 'Write the instructions this agent follows.' });
