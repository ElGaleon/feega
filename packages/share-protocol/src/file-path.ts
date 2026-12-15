export enum Access {
  Read = 'read',
  Write = 'write'
}

export type GuardedPath = { ok: true; path: string } | { ok: false; reason: string };

type Rule = { refuses: (raw: string, segments: string[]) => boolean; reason: string };
type Protected = { test: RegExp; blocks: readonly Access[] };

const SEPARATOR = '/';
const WINDOWS_DRIVE = /^[a-zA-Z]:/;
const PARENT = '..';
const INVALID_SEGMENT = /[:\0]|[. ]$/;

const BOTH = [Access.Read, Access.Write] as const;
const WRITE_ONLY = [Access.Write] as const;
const DECODE_PASSES = 2;
const LAUNCHERS = ['/__open-in-editor', '/__nextjs_launch-editor', '/__open-stack-frame-in-editor'];

const PROTECTED: readonly Protected[] = [
  { test: /(^|\/)\.env[^/]*$/, blocks: BOTH },
  { test: /(^|\/)\.git(\/|$)/, blocks: BOTH },
  { test: /(^|\/)\.(aws|ssh|kube|docker)(\/|$)/, blocks: BOTH },
  { test: /(^|\/)(id_(rsa|ed25519|ecdsa)[^/]*|\.dev\.vars|\.envrc|\.npmrc|\.netrc|\.pgpass|serviceaccount[^/]*\.json)$/, blocks: BOTH },
  { test: /(^|\/)\.(bash|zsh|mysql|psql|python)_history$/, blocks: BOTH },
  { test: /(^|\/)(?:[^/]+\.)?terraform\.tf(?:state|vars)[^/]*$/, blocks: BOTH },
  { test: /\.(pem|key|p12|pfx)$/, blocks: BOTH },
  { test: /(^|\/)\.github(\/|$)/, blocks: WRITE_ONLY },
  { test: /(^|\/)\.(vscode|husky|devcontainer|idea|circleci|gitlab)(\/|$)/, blocks: WRITE_ONLY },
  { test: /(^|\/)(package\.json|\.yarnrc[^/]*|\.pnpmfile\.cjs|\.gitlab-ci\.yml|lefthook\.ya?ml|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|deno\.lock|cargo\.lock|poetry\.lock|gemfile\.lock|composer\.lock)$/, blocks: WRITE_ONLY }
];

const STRUCTURE: Rule[] = [
  { refuses: (raw) => raw.includes('\0'), reason: 'The path is not valid.' },
  { refuses: (_, segments) => segments.length === 0, reason: 'The path is empty.' },
  { refuses: (raw) => raw.startsWith(SEPARATOR) || WINDOWS_DRIVE.test(raw), reason: 'The path must be relative to the project root.' },
  { refuses: (_, segments) => segments.includes(PARENT), reason: 'The path leaves the project root.' },
  { refuses: (_, segments) => segments.some((segment) => INVALID_SEGMENT.test(segment)), reason: 'The path is not valid.' }
];

const refusal = (path: string, access: Access): string => `Feega does not ${access} ${path}.`;

export function protectedPath(path: string, access: Access): boolean {
  const comparable = path.normalize('NFC').toLowerCase().replace(/\\/g, SEPARATOR);

  return PROTECTED.some((rule) => rule.blocks.includes(access) && rule.test.test(comparable));
}

function unfolded(pathname: string): string | null {
  let current = pathname;
  for (let pass = 0; pass < DECODE_PASSES; pass++) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) {
        break;
      }
      current = next;
    } catch {
      return null;
    }
  }

  return current.normalize('NFC').toLowerCase();
}

export function blockedSharePath(pathname: string): boolean {
  const path = unfolded(pathname);
  if (path === null || path.includes('\0') || path.includes('\\') || path.split(SEPARATOR).includes('..')) {
    return true;
  }
  if (LAUNCHERS.some((launcher) => path.startsWith(launcher))) {
    return true;
  }

  return protectedPath(path.replace(/^\/(@fs\/)?/, ''), Access.Read);
}

export function guardedPath(value: unknown, access: Access): GuardedPath {
  const raw = typeof value === 'string' ? value.trim().normalize('NFC').replace(/\\/g, SEPARATOR) : '';
  const segments = raw.split(SEPARATOR).filter((segment) => segment !== '' && segment !== '.');
  const broken = STRUCTURE.find((rule) => rule.refuses(raw, segments));
  if (broken) {
    return { ok: false, reason: broken.reason };
  }

  const path = segments.join(SEPARATOR);

  return protectedPath(path, access) ? { ok: false, reason: refusal(path, access) } : { ok: true, path };
}
