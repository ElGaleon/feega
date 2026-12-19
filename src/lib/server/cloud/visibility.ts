export enum Visibility {
  Link = 'link',
  Org = 'org'
}

type Rule = { needsCloud: boolean; orgOnly: boolean };

const RULES: Record<Visibility, Rule> = {
  [Visibility.Link]: { needsCloud: false, orgOnly: false },
  [Visibility.Org]: { needsCloud: true, orgOnly: true }
};

export function isVisibility(value: unknown): value is Visibility {
  return typeof value === 'string' && Object.hasOwn(RULES, value);
}

export function needsCloud(visibility: Visibility): boolean {
  return RULES[visibility].needsCloud;
}

export function mayVisit(visibility: Visibility, who: { inHostOrg: boolean }): boolean {
  return !RULES[visibility].orgOnly || who.inHostOrg;
}
