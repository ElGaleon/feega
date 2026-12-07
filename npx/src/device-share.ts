export const DEVICE_SHARE_ENV = 'FEEGA_DEVICE_SHARE';

const ON = '1';
const PREFIX = 'feega: share session ';
const LINE = /^feega: share session (\S+) (\S+)$/;

export type SharedSession = { id: string; url: string };

export const deviceShareWanted = (env: NodeJS.ProcessEnv): boolean => env[DEVICE_SHARE_ENV] === ON;

export const shareLine = ({ id, url }: SharedSession): string => `${PREFIX}${id} ${url}`;

export function shareLineOf(line: string): SharedSession | null {
  const match = LINE.exec(line.trim());

  return match ? { id: match[1], url: match[2] } : null;
}
