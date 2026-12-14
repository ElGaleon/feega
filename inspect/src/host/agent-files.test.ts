import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_AGENTS } from '../agents/agent-def';
import { loadAgents, removeAgent, saveAgent, withFirstAgent } from './agent-files';

let root = '';

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const fresh = async () => (root = await mkdtemp(join(tmpdir(), 'feega-agents-')));

describe('agent files', () => {
  it('seeds one agent file the first time, on the given provider', async () => {
    await fresh();

    const agents = await withFirstAgent(root, 'claude');

    expect(agents.map((agent) => agent.provider)).toEqual(['claude']);
    expect(await readdir(join(root, '.feega', 'agents'))).toEqual([`${agents[0].slug}.md`]);
  });

  it('does not bring back an agent the user deleted', async () => {
    await fresh();
    const [seeded] = await withFirstAgent(root, 'claude');

    await removeAgent(root, seeded.slug);

    expect(await withFirstAgent(root, 'claude')).toEqual([]);
  });

  it('saves an edit to the markdown file so git and other agents see it', async () => {
    await fresh();
    await saveAgent(root, DEFAULT_AGENTS[0]);

    await saveAgent(root, { ...DEFAULT_AGENTS[0], instructions: 'Be blunt.' });

    expect(await readFile(join(root, '.feega', 'agents', 'ux-reviewer.md'), 'utf8')).toContain('Be blunt.');
    expect((await loadAgents(root)).find((agent) => agent.slug === 'ux-reviewer')?.instructions).toBe('Be blunt.');
  });

  it('skips files that are not agents', async () => {
    await fresh();
    await saveAgent(root, DEFAULT_AGENTS[0]);
    await writeFile(join(root, '.feega', 'agents', 'notes.md'), 'no front matter');

    expect((await loadAgents(root)).map((agent) => agent.slug)).not.toContain('notes');
  });

  it('refuses a slug that leaves the folder', async () => {
    await fresh();

    await expect(saveAgent(root, { ...DEFAULT_AGENTS[0], slug: '../evil' })).rejects.toThrow();
  });
});
