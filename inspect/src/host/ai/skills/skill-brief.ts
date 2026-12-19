import { AcpId } from '../acp-agents';
import { SkillScope, type Skill } from './skill-files';
import { PROPOSED_DIR, SKILL_FILE } from './skill-paths';

type Native = { dirs: string[]; otherProjects: boolean };

const NATIVE: Partial<Record<AcpId, Native>> = {
  [AcpId.Claude]: { dirs: ['.claude/skills'], otherProjects: true },
  [AcpId.Codex]: { dirs: ['.codex/skills', '.agents/skills'], otherProjects: false },
  [AcpId.Antigravity]: { dirs: ['.agents/skills'], otherProjects: false }
};

const NONE: Native = { dirs: [], otherProjects: false };

const loadsItself = (native: Native, skill: Skill, cwdProject: string): boolean => {
  if (!native.dirs.includes(skill.dir)) {
    return false;
  }

  return skill.scope === SkillScope.User || native.otherProjects || skill.root === cwdProject;
};

export const loadsNatively = (agent: AcpId, skill: Skill, cwdProject: string): boolean => loadsItself(NATIVE[agent] ?? NONE, skill, cwdProject);

export const skillsFor = (agent: AcpId, skills: Skill[], cwdProject: string): Skill[] => {
  const native = NATIVE[agent] ?? NONE;
  const seen = new Set<string>();

  return skills.filter((skill) => {
    if (seen.has(skill.name)) {
      return false;
    }
    seen.add(skill.name);

    return !loadsItself(native, skill, cwdProject);
  });
};

const READ_TOOL = 'feega_skill_read';

const propose = `Actively learn from mistakes, failed checks, user corrections, and new project knowledge. When you hit a recurring error, discover a non-obvious rule, or need a missing capability, draft a concise note or skill at ${PROPOSED_DIR}/<name>/${SKILL_FILE} (frontmatter with name, description, source provenance such as the file/error/correction, and optional expires YYYY-MM-DD for temporary workarounds; then: the mistake or problem, root cause, fix or steps, and how to verify it). Feega hides expired drafts and shows active ones to the user, who accepts or dismisses them. Never install a skill yourself and never fetch one from the internet.`;

const listed = (skills: Skill[]): string =>
  [`Available skills. Read one with the ${READ_TOOL} tool (by name) before following it:`, ...skills.map((s) => `- ${s.name}: ${s.description} (${s.path})`)].join('\n');

export const skillBrief = (skills: Skill[]): string => [skills.length ? listed(skills) : null, propose].filter((part) => part !== null).join('\n\n');
