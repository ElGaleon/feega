import type { ViewContext } from '../../messages';

const HEADING = 'Feega view';

export const viewBlock = (view: ViewContext): string => [HEADING, ...Object.entries(view).map(([field, value]) => `${field}: ${value}`)].join('\n');
