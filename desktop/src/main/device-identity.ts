import { Platform } from '../../../packages/devices/src/device';

const PLATFORMS: Partial<Record<NodeJS.Platform, Platform>> = { darwin: Platform.Mac, win32: Platform.Windows };

export const platformOf = (platform: NodeJS.Platform): Platform => PLATFORMS[platform] ?? Platform.Linux;

export const ALLOW = 0;

export const consentOptions = (name: string) => ({
  type: 'question' as const,
  message: `Use ${name} as a host for your Feega projects?`,
  detail: 'Your account will be able to open the projects you already opened here, from any device you sign in on, while Feega runs on this computer. Nothing else on this computer is reachable. Revoke it any time from your Projects page.',
  buttons: ['Allow', 'Not now'],
  defaultId: 1,
  cancelId: 1
});
