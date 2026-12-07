import type { RequestHandler } from './$types';
import { list, register } from '$lib/server/devices/handlers';

export const GET: RequestHandler = (event) => list(event);

export const POST: RequestHandler = (event) => register(event);
