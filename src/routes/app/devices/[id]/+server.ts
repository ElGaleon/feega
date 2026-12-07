import type { RequestHandler } from './$types';
import { revoke } from '$lib/server/devices/handlers';
import { asSignedIn } from '$lib/server/devices/web';

export const DELETE: RequestHandler = (event) => asSignedIn(event, (request) => revoke({ request, params: { id: event.params.id } }));
