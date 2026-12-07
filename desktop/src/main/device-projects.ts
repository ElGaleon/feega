import { localMatch, type AccountProject, type LocalRecent } from './home-projects';

export type LocalProjects = { known: () => string[]; dirOf: (projectId: string) => string | null };

export function localProjects(recents: LocalRecent[], projects: AccountProject[] | null): LocalProjects {
  const dirs = new Map<string, string>();
  for (const project of projects ?? []) {
    const local = project.repo ? localMatch(recents, project.repo) : undefined;
    if (local) {
      dirs.set(project.id, local.dir);
    }
  }

  return { known: () => [...dirs.keys()], dirOf: (projectId) => dirs.get(projectId) ?? null };
}
