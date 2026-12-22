import { describe, expect, it, vi } from 'vitest';
import { PenpotError, PenpotFailure, type PenpotLink } from '../../../inspect/src/host/penpot/client';
import { penpotCredentials } from '../../../inspect/src/host/penpot/credentials';
import { penpotTools } from './penpot-tools';

const INSTANCE = 'https://penpot.acme.test';
const FILE_ID = '22222222-2222-4222-8222-222222222222';
const LINK = `${INSTANCE}/#/workspace?file-id=${FILE_ID}`;
const ROOT = '00000000-0000-0000-0000-000000000000';
const TOKEN = 'secret-token';

const DESIGN = {
  name: 'Kit',
  data: {
    pages: ['p1'],
    pagesIndex: { p1: { name: 'Components', objects: { [ROOT]: { shapes: ['b1'] }, b1: { id: 'b1', type: 'frame', name: 'Checkbox' } } } },
    tokensLib: { core: { color: { primary: { $type: 'color', $value: '#ff0000' } } } }
  }
};

function toolsWith(vars: Record<string, string>, read = vi.fn(async (_link: PenpotLink, _key: string): Promise<unknown> => DESIGN)) {
  const keys = { get: () => null, set: vi.fn(), drop: vi.fn() };

  return { read, keys, tools: penpotTools({ credentials: penpotCredentials({ vars: async () => vars, keys }), read }) };
}

describe('feega_penpot tools', () => {
  it('lists the boards of the file with the .env token', async () => {
    const { tools, read } = toolsWith({ PENPOT_TOKEN: TOKEN });

    expect(await tools.feega_penpot_file.run({ url: LINK })).toEqual({ name: 'Kit', pages: [{ id: 'p1', name: 'Components', boards: [{ id: 'b1', name: 'Checkbox' }] }] });
    expect(read).toHaveBeenCalledWith({ base: INSTANCE, fileId: FILE_ID }, TOKEN);
  });

  it('falls back to PENPOT_URL and reads one board', async () => {
    const { tools } = toolsWith({ PENPOT_TOKEN: TOKEN, PENPOT_URL: LINK });

    expect(await tools.feega_penpot_board.run({ board: 'b1' })).toMatchObject({ id: 'b1', name: 'Checkbox', type: 'frame' });
    await expect(tools.feega_penpot_board.run({ board: 'nope' })).rejects.toThrow(/no board nope/);
  });

  it('reads the tokens as the import does', async () => {
    const { tools } = toolsWith({ PENPOT_TOKEN: TOKEN });

    expect(await tools.feega_penpot_tokens.run({ url: LINK })).toMatchObject({ tokens: [expect.objectContaining({ name: '--color-primary' })] });
  });

  it('says where to put a token, and never echoes one', async () => {
    await expect(toolsWith({}).tools.feega_penpot_file.run({ url: LINK })).rejects.toThrow(/PENPOT_TOKEN/);
    await expect(toolsWith({ PENPOT_TOKEN: TOKEN }).tools.feega_penpot_file.run({})).rejects.toThrow(/PENPOT_URL/);

    const refused = toolsWith({ PENPOT_TOKEN: TOKEN }, vi.fn(async () => Promise.reject(new PenpotError(PenpotFailure.Refused))));
    const failure = await refused.tools.feega_penpot_file.run({ url: LINK }).catch((error: Error) => error.message);
    expect(failure).toMatch(/refused/);
    expect(failure).not.toContain(TOKEN);
    expect(refused.keys.drop).not.toHaveBeenCalled();
  });
});
