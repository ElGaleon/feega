import type { RequestHandler } from './$types';
import { answer } from '$lib/server/devices/handlers';

export const POST: RequestHandler = ({ request, params }) => answer(request, params.id, params.requestId);
