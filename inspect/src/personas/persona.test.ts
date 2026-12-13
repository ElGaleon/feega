import { describe, expect, it } from 'vitest';
import { Device, avatarSeedOf, blankPersona, duplicateOf, parsePersona, serializePersona, slugOf, type BuyerPersona } from './persona';

const mia: BuyerPersona = { slug: 'mia', name: 'Mia', role: 'Head of design', companyType: 'Agency, 12 people', goals: 'Ship faster\nKeep clients happy', frustrations: 'Handoffs: always late', techSavvy: 4, device: Device.Desktop, patience: 2, priceSensitivity: 5, wouldPay: '20 euro a month', notes: 'Reads docs first.\n\nHates popups.' };

describe('persona files', () => {
  it('reads back what it wrote', () => {
    expect(parsePersona('mia', serializePersona(mia))).toEqual(mia);
  });

  it('writes a markdown file with frontmatter and the notes as the body', () => {
    const text = serializePersona(mia);

    expect(text.startsWith('---\n')).toBe(true);
    expect(text).toContain('price_sensitivity: 5');
    expect(text.endsWith('Reads docs first.\n\nHates popups.\n')).toBe(true);
  });

  it('reads a hand written file', () => {
    const text = '---\nname: Leo\nrole: Founder\ndevice: phone\npatience: 3\n---\nLikes short pages.\n';

    expect(parsePersona('leo', text)).toMatchObject({ slug: 'leo', name: 'Leo', role: 'Founder', device: Device.Phone, patience: 3, techSavvy: 3, priceSensitivity: 3, notes: 'Likes short pages.' });
  });

  it('keeps levels between 1 and 5 and falls back on a bad device', () => {
    const text = '---\nname: X\ndevice: watch\npatience: 9\ntech_savvy: 0\n---\n';

    expect(parsePersona('x', text)).toMatchObject({ device: Device.Desktop, patience: 5, techSavvy: 1 });
  });

  it('names a file without a name after its slug', () => {
    expect(parsePersona('the-founder', '---\nrole: Founder\n---\n')?.name).toBe('The Founder');
    expect(parsePersona('x', 'just text')).toMatchObject({ name: 'X', notes: 'just text' });
  });

  it('makes a slug from a name', () => {
    expect(slugOf('Mia the Designer!')).toBe('mia-the-designer');
    expect(slugOf('  ')).toBe('persona');
  });
});

describe('new personas', () => {
  const taken = (names: string[]) => names.map((name) => ({ ...mia, name, slug: slugOf(name) }));

  it('starts a blank persona with a name nobody has', () => {
    expect(blankPersona([]).name).toBe('New persona');
    expect(blankPersona(taken(['New persona'])).name).toBe('New persona 2');
    expect(blankPersona(taken(['New persona', 'New persona 2'])).name).toBe('New persona 3');
  });

  it('copies a persona under a free name and without the slug', () => {
    const copy = duplicateOf(mia, taken(['Mia', 'Mia copy']));

    expect(copy).toMatchObject({ ...mia, slug: '', name: 'Mia copy 2' });
  });
});

describe('avatar seed', () => {
  it('is stored in the file when set, and left out when not', () => {
    expect(serializePersona(mia)).not.toContain('seed');
    expect(parsePersona('mia', serializePersona({ ...mia, seed: 'k3j9x2' }))).toMatchObject({ seed: 'k3j9x2' });
  });

  it('falls back on the slug', () => {
    expect(avatarSeedOf(mia)).toBe('mia');
    expect(avatarSeedOf({ ...mia, seed: 'abc' })).toBe('abc');
  });

  it('takes the name from the heading when the file has no frontmatter', () => {
    const found = parsePersona('mia-rossi', '# Mia Rossi\n\nHead of design at an agency.\n');

    expect(found).toMatchObject({ slug: 'mia-rossi', name: 'Mia Rossi', notes: 'Head of design at an agency.' });
  });

  it('takes the name from the slug when there is no frontmatter and no heading', () => {
    expect(parsePersona('leo-k', 'Likes short pages.')).toMatchObject({ name: 'Leo K', notes: 'Likes short pages.' });
  });

  it('takes the name from the heading when the frontmatter has none', () => {
    expect(parsePersona('x', '---\nrole: Founder\n---\n# Leo\nShort pages.')).toMatchObject({ name: 'Leo', role: 'Founder', notes: 'Short pages.' });
  });

  it('maps the keys agents write to the persona fields', () => {
    const text = '---\nname: Leo\ntitle: Founder\ncompany: Two person studio\nwouldPay: 10 a month\ntech-savvy: 5\nPrice Sensitivity: 4/5\ndevice: Mobile\n---\n';

    expect(parsePersona('leo', text)).toMatchObject({ role: 'Founder', companyType: 'Two person studio', wouldPay: '10 a month', techSavvy: 5, priceSensitivity: 4, device: Device.Phone });
  });

  it('maps pay to would pay', () => {
    expect(parsePersona('leo', '---\nname: Leo\npay: 20 euro\n---\n')?.wouldPay).toBe('20 euro');
  });

  it('cannot read an empty file', () => {
    expect(parsePersona('leo', '  \n')).toBeNull();
  });
});
