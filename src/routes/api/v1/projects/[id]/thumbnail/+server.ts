import type { RequestHandler } from './$types';
import { markThumbnail } from '$lib/server/projects/handlers';

export const POST: RequestHandler = ({ request, params }) => markThumbnail(request, params.id);
