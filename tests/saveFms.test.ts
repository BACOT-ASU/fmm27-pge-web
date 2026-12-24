import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPlayer, writePlayer } from '../src/core/formats/people/fixedRecords';
import { withPerson } from '../src/core/formats/people/peopleDat';
import { parseSaveFms, savePersonName, savePlayerRecord, writeSavePerson, writeSavePlayerRecord } from '../src/core/formats/save/saveFms';
import { FIXTURES, pythonAvailable, runPythonJson, samplePath, sha256 } from './helpers';

interface Golden { names: number; people: number; players: number; tables: number[]; sample: { i: number; uid: number; name: string; club: number; player: number; pers: number[]; pace?: number; number?: number; ca?: number }[] }
const SMALL = { minNames: 10, minNameTables: [5, 3, 1] as [number, number, number] };
const fixture = join(FIXTURES, 'save', 'mini.fms');

function checkGolden(bytes: Uint8Array, g: Golden, opts = {}) {
  const s = parseSaveFms(bytes, opts);
  expect([s.names.length, s.people.length, s.playerOffsets.length]).toEqual([g.names, g.people, g.players]);
  expect([s.surname.length, s.firstName.length, s.commonName.length]).toEqual(g.tables);
  for (const x of g.sample) {
    const r = s.people[x.i]!;
    expect([r.uid >>> 0, savePersonName(s, x.i), r.clubIndex, r.playerIndex, r.personality]).toEqual([x.uid, x.name, x.club, x.player, x.pers]);
    if (x.pace !== undefined) {
      const p = readPlayer(savePlayerRecord(s, x.i)!);
      expect([p.attrs.pace, p.squadNumber, p.ca]).toEqual([x.pace, x.number, x.ca]);
    }
  }
}

describe('save karier .fms — fixture sintetis', () => {
  const orig = new Uint8Array(readFileSync(fixture));
  it('terbaca: nama, manajer pengguna, pemain', () => {
    const s = parseSaveFms(orig.slice(), SMALL);
    expect([s.names.length, s.people.length, s.playerOffsets.length]).toEqual([12, 3, 2]);
    expect(savePersonName(s, 0)).toBe('Jordan Zamorano');
    expect(savePersonName(s, 1)).toBe('Leo');
    expect(s.userManager).toBe(2);
    expect(savePersonName(s, 2)).toBe('Bayu Hardian');
    expect(readPlayer(savePlayerRecord(s, 0)!).attrs.pace).toBe(8);
    expect(savePlayerRecord(s, 2)).toBeNull();
  });
  it('tanpa edit = identik byte demi byte', () => {
    const s = parseSaveFms(orig.slice(), SMALL);
    expect(sha256(s.bytes)).toBe(sha256(orig));
  });
  it('edit Pace & kepribadian menimpa di tempat, byte lain tidak berubah', () => {
    const s = parseSaveFms(orig.slice(), SMALL);
    writeSavePlayerRecord(s, 0, writePlayer(savePlayerRecord(s, 0)!, { attrs: { pace: 20 } }));
    writeSavePerson(s, 1, withPerson(s.people[1]!, { personality: [20, 20, 20, 20, 20, 20, 20, 20] }));
    expect(s.bytes.length).toBe(orig.length);
    const changed: number[] = [];
    for (let k = 0; k < orig.length; k++) if (s.bytes[k] !== orig[k]) changed.push(k);
    expect(changed.length).toBe(1 + 8);
    const back = parseSaveFms(s.bytes.slice(), SMALL);
    expect(readPlayer(savePlayerRecord(back, 0)!).attrs.pace).toBe(20);
    expect(back.people[1]!.personality).toEqual([20, 20, 20, 20, 20, 20, 20, 20]);
    expect(readPlayer(savePlayerRecord(back, 1)!).attrs.pace).toBe(15);
  });
  it.skipIf(!pythonAvailable)('golden: sama dengan scripts/save/riset_save_fms.py', () => {
    checkGolden(orig, runPythonJson<Golden>('save_json.py', [fixture, 'kecil']), SMALL);
  });
});

const sample = samplePath(join('save', 'fmm_save_1.fms'));
describe.skipIf(!sample)('save karier asli (samples/save/fmm_save_1.fms)', () => {
  const orig = new Uint8Array(readFileSync(sample!));
  it('Jordan Zamorano (no. 5) terbaca, manajer Bayu Hardian', () => {
    const s = parseSaveFms(orig.slice());
    expect(savePersonName(s, s.userManager)).toBe('Bayu Hardian');
    const j = s.people.findIndex((r) => r.uid === 2100001164);
    expect(savePersonName(s, j)).toBe('Jordan Zamorano');
    expect(readPlayer(savePlayerRecord(s, j)!).squadNumber).toBe(5);
  });
  it.skipIf(!pythonAvailable)('golden: sama dengan Python', () => {
    checkGolden(orig, runPythonJson<Golden>('save_json.py', [sample!]));
  });
});

describe('writePlayer tidak mengubah atribut bertanda di luar −100..100', () => {
  it('nilai −120 tetap −120 kalau tidak diubah', () => {
    const rec = new Uint8Array(82);
    rec[35] = 136; // handling −120
    const out = writePlayer(rec, { attrs: { handling: -120, pace: 12 } });
    expect(out[35]).toBe(136);
  });
});
