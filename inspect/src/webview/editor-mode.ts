import { Tab } from './tabs';

export enum EditorMode {
  Design = 'design',
  DesignSystem = 'design-system',
  Cms = 'cms',
  Personas = 'personas',
  Changes = 'changes'
}

export const DEFAULT_EDITOR_MODE = EditorMode.Design;

const SAVED_BEFORE_CMS: Record<string, EditorMode> = { content: EditorMode.Cms, data: EditorMode.Cms };

export const editorModeOf = (saved: string | undefined): EditorMode => Object.values(EditorMode).find((m) => m === saved) ?? (saved !== undefined && Object.hasOwn(SAVED_BEFORE_CMS, saved) ? SAVED_BEFORE_CMS[saved] : DEFAULT_EDITOR_MODE);

export enum SwitchMode {
  Design = 'design',
  DesignSystem = 'design-system',
  Flows = 'flows',
  Cms = 'cms',
  Personas = 'personas',
  Changes = 'changes'
}

export enum RailIcon {
  Design = 'design',
  DesignSystem = 'design-system',
  Flows = 'flows',
  Cms = 'cms',
  Personas = 'personas',
  Changes = 'changes'
}

export enum LeftPanel {
  Editor = 'editor',
  Flows = 'flows',
  Collections = 'collections',
  Changes = 'changes',
  None = 'none'
}

export enum RightPanel {
  Style = 'style',
  Preview = 'preview',
  None = 'none'
}

export enum Centre {
  Page = 'page',
  Cms = 'cms',
  DesignSystem = 'design-system',
  Personas = 'personas'
}

export enum ViewRole {
  Main = 'main',
  Preview = 'preview',
  Hidden = 'hidden'
}

type ModeSpec = { label: string; icon: RailIcon; left: LeftPanel; centre: Centre; view: ViewRole; right: RightPanel; rightAside: boolean; tabs: Tab[]; shortcut?: string; released: boolean };

export const MODES: Record<SwitchMode, ModeSpec> = {
  [SwitchMode.Design]: { label: 'Design', icon: RailIcon.Design, left: LeftPanel.Editor, centre: Centre.Page, view: ViewRole.Main, right: RightPanel.Style, rightAside: true, tabs: [Tab.Properties], released: true },
  [SwitchMode.DesignSystem]: { label: 'Design system', icon: RailIcon.DesignSystem, left: LeftPanel.None, centre: Centre.DesignSystem, view: ViewRole.Hidden, right: RightPanel.None, rightAside: false, tabs: [], released: true },
  [SwitchMode.Flows]: { label: 'Flows', icon: RailIcon.Flows, left: LeftPanel.Flows, centre: Centre.Page, view: ViewRole.Main, right: RightPanel.None, rightAside: true, tabs: [], shortcut: 'G', released: true },
  [SwitchMode.Cms]: { label: 'CMS', icon: RailIcon.Cms, left: LeftPanel.Collections, centre: Centre.Cms, view: ViewRole.Preview, right: RightPanel.Preview, rightAside: false, tabs: [], released: true },
  [SwitchMode.Personas]: { label: 'Personas', icon: RailIcon.Personas, left: LeftPanel.None, centre: Centre.Personas, view: ViewRole.Hidden, right: RightPanel.None, rightAside: false, tabs: [], released: true },
  [SwitchMode.Changes]: { label: 'Changes', icon: RailIcon.Changes, left: LeftPanel.Changes, centre: Centre.Page, view: ViewRole.Main, right: RightPanel.Style, rightAside: true, tabs: [Tab.Properties], released: true }
};

export const SWITCH_LABEL: Record<SwitchMode, string> = Object.fromEntries(Object.entries(MODES).map(([mode, spec]) => [mode, spec.label])) as Record<SwitchMode, string>;

export const SWITCH_SHOWN: SwitchMode[] = Object.values(SwitchMode).filter((mode) => MODES[mode].released);

const SWITCH_OF: Record<EditorMode, SwitchMode> = { [EditorMode.Design]: SwitchMode.Design, [EditorMode.DesignSystem]: SwitchMode.DesignSystem, [EditorMode.Cms]: SwitchMode.Cms, [EditorMode.Personas]: SwitchMode.Personas, [EditorMode.Changes]: SwitchMode.Changes };

export const switchOf = (mode: EditorMode, flowsShown: boolean): SwitchMode => (flowsShown ? SwitchMode.Flows : SWITCH_OF[mode]);

export const EDITOR_OF: Partial<Record<SwitchMode, EditorMode>> = { [SwitchMode.Design]: EditorMode.Design, [SwitchMode.DesignSystem]: EditorMode.DesignSystem, [SwitchMode.Cms]: EditorMode.Cms, [SwitchMode.Personas]: EditorMode.Personas, [SwitchMode.Changes]: EditorMode.Changes };

export const tabsOfSwitch = (mode: EditorMode, flowsShown: boolean): Tab[] => MODES[switchOf(mode, flowsShown)].tabs;

export const panelsOf = (mode: EditorMode, flowsShown: boolean) => MODES[switchOf(mode, flowsShown)];

export const modeOn = (mode: SwitchMode, editor: EditorMode, flowsShown: boolean): boolean => switchOf(editor, flowsShown) === mode;
