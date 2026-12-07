import { join } from 'node:path';
import { SETTINGS_FILE_ENV } from '../../../inspect/src/settings';
import { Editor, SURFACE_ENV } from '../../../inspect/src/host/usage';
import { editorSettingsPath } from './editor-settings';
import { DEVICE_SHARE_ENV } from '../../../npx/src/device-share';

const STOP_ON_STDIN_END = 'FEEGA_STOP_ON_STDIN_END';
const ON = '1';
const CACHE_DIR = 'editor-data';

export type EnvOptions = { editorPort: number; cloud: boolean; deviceShare?: boolean };

export function cliEnv(base: NodeJS.ProcessEnv, options: EnvOptions, userData: string): NodeJS.ProcessEnv {
  const { FEEGA_CLOUD: _inherited, [DEVICE_SHARE_ENV]: _share, ...rest } = base;
  return {
    ...rest,
    ELECTRON_RUN_AS_NODE: ON,
    [STOP_ON_STDIN_END]: ON,
    FORCE_COLOR: '0',
    XDG_CACHE_HOME: join(userData, CACHE_DIR),
    [SETTINGS_FILE_ENV]: editorSettingsPath(userData),
    [SURFACE_ENV]: Editor.Desktop,
    ...(options.cloud ? { FEEGA_CLOUD: ON } : {}),
    ...(options.deviceShare ? { [DEVICE_SHARE_ENV]: ON } : {})
  };
}
