import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_AGENTS, QUICK_ASK_SLUG, agentFromMarkdown, agentToMarkdown, type AgentDef } from '../agents/agent-def';

const DIR = join('.feega', 'agents');
const EXT = '.md';
const REMOVED_MARK = '.removed';
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

const fileOf = (root: string, slug: string): string => {
  if (!SLUG.test(slug)) {
    throw new Error(`Invalid agent name: ${slug}`);
  }

  return join(root, DIR, `${slug}${EXT}`);
};

export async function saveAgent(root: string, agent: AgentDef): Promise<void> {
  const file = fileOf(root, agent.slug);
  await mkdir(join(root, DIR), { recursive: true });
  await writeFile(file, agentToMarkdown(agent));
}

export async function removeAgent(root: string, slug: string): Promise<void> {
  await rm(fileOf(root, slug), { force: true });
  await writeFile(join(root, DIR, REMOVED_MARK), '');
}

async function names(root: string): Promise<string[] | null> {
  try {
    return await readdir(join(root, DIR));
  } catch {
    return null;
  }
}

export async function loadAgents(root: string): Promise<AgentDef[]> {
  const found = await names(root);
  if (found === null) {
    await Promise.all(DEFAULT_AGENTS.map((agent) => saveAgent(root, agent)));

    return DEFAULT_AGENTS;
  }
  const agents = await Promise.all(
    found
      .filter((name) => name.endsWith(EXT))
      .map(async (name) => agentFromMarkdown(name.slice(0, -EXT.length), await readFile(join(root, DIR, name), 'utf8'))));

  return agents.filter((agent): agent is AgentDef => agent !== null).sort((a, b) => a.name.localeCompare(b.name));
}

const hasRemovals = (root: string): Promise<boolean> => readFile(join(root, DIR, REMOVED_MARK)).then(() => true, () => false);

export async function withFirstAgent(root: string, provider: string | null): Promise<AgentDef[]> {
  const agents = await loadAgents(root);
  if (agents.length > 0 || provider === null || (await hasRemovals(root))) {
    return agents;
  }
  const first = { ...DEFAULT_AGENTS.find((agent) => agent.slug === QUICK_ASK_SLUG)!, provider };
  await saveAgent(root, first);

  return [first];
}
