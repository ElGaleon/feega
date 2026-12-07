import { describe, expect, it } from 'vitest';
import { asSignedIn } from './web';

const event = (session: { access_token: string } | null, request = new Request('https://oh.feega.app/x', { method: 'POST', body: '{"a":1}' })) => ({ request, locals: { safeGetSession: async () => ({ session }) } }) as never;

describe('asSignedIn', () => {
  it('refuses a signed-out visitor without calling the handler', async () => {
    let called = false;

    const response = await asSignedIn(event(null), async () => ((called = true), new Response()));

    expect(response.status).toBe(401);
    expect(called).toBe(false);
  });

  it('hands the handler a request carrying the session token and the body', async () => {
    let seen: Request | null = null;

    await asSignedIn(event({ access_token: 'tok' }), async (request) => ((seen = request), new Response()));

    expect((seen as unknown as Request).headers.get('authorization')).toBe('Bearer tok');
    expect(await (seen as unknown as Request).text()).toBe('{"a":1}');
  });
});
