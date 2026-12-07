import type { RequestHandler } from './$types';
import { link } from '$lib/server/devices/handlers';

export const POST: RequestHandler = ({ request, params }) => link(request, params.id);
