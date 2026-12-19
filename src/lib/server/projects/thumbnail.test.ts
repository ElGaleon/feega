import { describe, expect, it } from 'vitest';
import { fakeDb } from '$lib/server/cloud/testing/fake-db';
import { parseThumbnail, saveThumbnail, signThumbnails, THUMB_BUCKET, ThumbOutcome } from './thumbnail';

const ORG = 'org-1';
const PROJECT = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-05T10:00:00Z');
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

function storageOf(failing = false) {
  const uploads: { bucket: string; path: string; bytes: Uint8Array; options: unknown }[] = [];
  const storage = {
    from: (bucket: string) => ({
      upload: async (path: string, bytes: Uint8Array, options: unknown) => {
        uploads.push({ bucket, path, bytes, options });

        return { error: failing ? { message: 'Bucket not found' } : null };
      },
      createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: `https://files.test/${path}?t=1`, error: null })), error: null })
    })
  };

  return { uploads, storage };
}

function dbWith(storage: unknown, projects = [{ id: PROJECT, org_id: ORG, name: 'shop' }]) {
  return Object.assign(fakeDb({ team_projects: projects }), { storage });
}

describe('parseThumbnail', () => {
  it('decodes a base64 jpeg', () => {
    expect(parseThumbnail({ jpeg: Buffer.from(JPEG).toString('base64') })).toEqual(JPEG);
  });

  it.each([
    ['no body field', {}],
    ['a png', { jpeg: Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64') }],
    ['an oversized image', { jpeg: Buffer.from([0xff, 0xd8, 0xff, ...new Array(400_000).fill(1)]).toString('base64') }]
  ])('rejects %s', (_label, body) => {
    expect(parseThumbnail(body)).toBeNull();
  });
});

describe('saveThumbnail', () => {
  it('stores the image under the org folder and records the path on the project', async () => {
    const { uploads, storage } = storageOf();
    const db = dbWith(storage);

    const outcome = await saveThumbnail(db as never, ORG, PROJECT, JPEG, NOW);

    expect(outcome).toBe(ThumbOutcome.Done);
    expect(uploads).toEqual([expect.objectContaining({ bucket: THUMB_BUCKET, path: `${ORG}/${PROJECT}.jpg`, options: expect.objectContaining({ upsert: true, contentType: 'image/jpeg' }) })]);
    expect(db.tables.team_projects[0]).toMatchObject({ thumbnail_path: `${ORG}/${PROJECT}.jpg`, thumbnail_at: NOW.toISOString() });
  });

  it('answers NotFound for a project of another org and uploads nothing', async () => {
    const { uploads, storage } = storageOf();

    expect(await saveThumbnail(dbWith(storage) as never, 'org-2', PROJECT, JPEG, NOW)).toBe(ThumbOutcome.NotFound);
    expect(uploads).toHaveLength(0);
  });

  it('answers Unavailable and leaves the project alone when storage fails', async () => {
    const { storage } = storageOf(true);
    const db = dbWith(storage);

    expect(await saveThumbnail(db as never, ORG, PROJECT, JPEG, NOW)).toBe(ThumbOutcome.Unavailable);
    expect(db.tables.team_projects[0].thumbnail_path ?? null).toBeNull();
  });
});

describe('signThumbnails', () => {
  it('maps each path to a signed url', async () => {
    const { storage } = storageOf();

    const urls = await signThumbnails(dbWith(storage) as never, ['a/b.jpg']);

    expect(urls.get('a/b.jpg')).toBe('https://files.test/a/b.jpg?t=1');
  });

  it('does not touch storage when there is nothing to sign', async () => {
    expect((await signThumbnails({} as never, [])).size).toBe(0);
  });
});
