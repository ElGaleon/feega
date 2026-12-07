import type { RequestHandler } from './$types';
import { requestStatus } from '$lib/server/devices/handlers';
import { asSignedIn } from '$lib/server/devices/web';

export const GET: RequestHandler = (event) => asSignedIn(event, (request) => requestStatus({ request, params: { id: event.params.id } }));
