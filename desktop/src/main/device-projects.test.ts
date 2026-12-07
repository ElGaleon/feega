import { describe, expect, it } from 'vitest';
import { localProjects } from './device-projects';
import type { AccountProject } from './home-projects';

const account = (id: string, repo: string | null): AccountProject => ({ id, name: id, framework: null, repo, branch: null, lastOpenedAt: '', lastEditedAt: null, lastEditedBy: null, presence: [], links: { live: 0, viewers: 0 } });
const recent = (dir: string, repo: string | null) => ({ dir, name: dir, framework: '', at: 0, repo });

describe('localProjects', () => {
  const projects = [account('p1', 'ada/shop'), account('p2', 'ada/blog'), account('p3', null)];
  const recents = [recent('/work/shop', 'ada/shop'), recent('/work/other', 'ada/other')];

  it('knows only the account projects whose repo is already open on this computer', () => {
    expect(localProjects(recents, projects).known()).toEqual(['p1']);
  });

  it('maps a project id to the folder this computer opened, never to a path the web sent', () => {
    expect(localProjects(recents, projects).dirOf('p1')).toBe('/work/shop');
    expect(localProjects(recents, projects).dirOf('p2')).toBeNull();
    expect(localProjects(recents, projects).dirOf('/etc')).toBeNull();
  });

  it('knows nothing while the account projects are not loaded', () => {
    expect(localProjects(recents, null).known()).toEqual([]);
  });
});
