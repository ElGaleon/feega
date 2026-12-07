import type { RequestHandler } from './$types';
import { requestStatus } from '$lib/server/devices/handlers';

export const GET: RequestHandler = (event) => requestStatus(event);
