import type { RequestHandler } from './$types';
import { revoke } from '$lib/server/devices/handlers';

export const DELETE: RequestHandler = (event) => revoke(event);
