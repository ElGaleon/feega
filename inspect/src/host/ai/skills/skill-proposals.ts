import { access, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { skillAt, SkillScope } from './skill-files';
import { PROPOSED_DIR } from './skill-paths';

const INSTALL_DIR = '.claude/skills';
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export type ProposedSkill = { name: string; description: string; source?: string; expires?: string };

const isExpired = (expires: string | undefined, now: number): boolean => {
  if (!expires) {
    return false;
  }

  const parsed = Date.parse(expires);
  if (Number.isNaN(parsed)) {
    return false;
  }

  return parsed <= now;
};

const safe = (name: string): string => {
  if (!SAFE_NAME.test(name)) {
    throw new Error(`invalid skill name ${name}`);
  }

  return name;
};

export const proposedSkills = async (root: string, now: number = Date.now()): Promise<ProposedSkill[]> => {
  const folders = (await readdir(join(root, PROPOSED_DIR)).catch(() => [])).sort();
  const read = await Promise.all(folders.map((folder) => skillAt(root, SkillScope.Project, PROPOSED_DIR, folder)));

  return read.flatMap((found, index) => {
    if (!found || isExpired(found.expires, now)) {
      return [];
    }

    return [{
      name: folders[index],
      description: found.description,
      ...(found.source ? { source: found.source } : {}),
      ...(found.expires ? { expires: found.expires } : {})
    }];
  });
};

export const pruneExpiredProposals = async (root: string, now: number = Date.now()): Promise<string[]> => {
  const folders = (await readdir(join(root, PROPOSED_DIR)).catch(() => [])).sort();
  const read = await Promise.all(folders.map((folder) => skillAt(root, SkillScope.Project, PROPOSED_DIR, folder)));
  const removed: string[] = [];

  for (let i = 0; i < folders.length; i += 1) {
    const found = read[i];
    if (found && isExpired(found.expires, now)) {
      await rm(join(root, PROPOSED_DIR, safe(folders[i])), { recursive: true, force: true });
      removed.push(folders[i]);
    }
  }

  return removed;
};

export const acceptProposal = async (root: string, name: string): Promise<void> => {
  const target = join(root, INSTALL_DIR, safe(name));
  if (await access(target).then(() => true, () => false)) {
    throw new Error(`skill ${name} already exists`);
  }

  await mkdir(join(root, INSTALL_DIR), { recursive: true });
  await rename(join(root, PROPOSED_DIR, name), target);
};

export const dismissProposal = async (root: string, name: string): Promise<void> => {
  await rm(join(root, PROPOSED_DIR, safe(name)), { recursive: true, force: true });
};
