import type { RequestHandler } from './$types';
import { openOn } from '$lib/server/devices/handlers';
import { asSignedIn } from '$lib/server/devices/web';

export const POST: RequestHandler = (event) => asSignedIn(event, (request) => openOn({ request, params: { id: event.params.project } }));
