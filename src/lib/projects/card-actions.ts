import type { ProjectCard } from './card';

export enum CardAction {
  OpenBrowser = 'open-browser',
  OpenDesktop = 'open-desktop',
  CopyLive = 'copy-live',
  OpenDevice = 'open-device'
}

type Actions = { primary: CardAction; overflow: CardAction[] };

export function actionsOf(project: Pick<ProjectCard, 'repo' | 'liveLinkId' | 'device'>): Actions {
  const hasBrowser = project.repo !== null;
  const onDevice = Boolean(project.device);
  const copy = project.liveLinkId ? [CardAction.CopyLive] : [];
  const primary = onDevice ? CardAction.OpenDevice : hasBrowser ? CardAction.OpenBrowser : CardAction.OpenDesktop;
  const browser = onDevice && hasBrowser ? [CardAction.OpenBrowser] : [];
  const desktop = hasBrowser || onDevice ? [CardAction.OpenDesktop] : [];

  return { primary, overflow: [...browser, ...desktop, ...copy] };
}
