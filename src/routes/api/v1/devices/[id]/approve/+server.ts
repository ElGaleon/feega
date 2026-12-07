import type { RequestHandler } from './$types';
import { approve } from '$lib/server/devices/handlers';

export const POST: RequestHandler = ({ request, params }) => approve(request, params.id);
