import { json, type RequestEvent } from '@sveltejs/kit';
import { Http } from '$lib/server/cloud/access';

export async function asSignedIn(event: Pick<RequestEvent, 'request' | 'locals'>, run: (request: Request) => Promise<Response>): Promise<Response> {
  const { session } = await event.locals.safeGetSession();
  if (!session) {
    return json({ error: 'signed_out' }, { status: Http.Unauthorized });
  }

  const headers = new Headers(event.request.headers);
  headers.set('authorization', `Bearer ${session.access_token}`);
  const hasBody = event.request.method !== 'GET' && event.request.method !== 'HEAD';

  return run(new Request(event.request.url, { method: event.request.method, headers, body: hasBody ? await event.request.text() : undefined }));
}
