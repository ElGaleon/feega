import type { RequestHandler } from './$types';
import { openOn } from '$lib/server/devices/handlers';

export const POST: RequestHandler = (event) => openOn(event);
