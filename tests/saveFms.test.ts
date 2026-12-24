import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPlayer, writePlayer } from '../src/core/formats/people/fixedRecords';
import { withPerson } from '../src/core/formats/people/peopleDat';
import { bondAll, clubMembers, findChemistry, findInfluence, maxInfluence, syncInfluence, readChemistry, setChemistry, parseSaveFms, savePersonName, savePlayerRecord, writeSavePerson, writeSavePlayerRecord } from '../src/core/formats/save/saveFms';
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

describe.skipIf(!sample)('hubungan di lapangan (save asli)', () => {
  it('ketemu tepat satu tabel; ubah + tambah pasangan tidak merusak isi lain', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const o = findChemistry(s);
    expect(o).toBeGreaterThan(0);
    const before = readChemistry(s, o);
    const id = (n: string) => s.people.findIndex((r, i) => r.clubIndex === 7053 && r.playerIndex >= 0 && savePersonName(s, i) === n);
    const val = (x: string, y: string) => readChemistry(s, o).find((p) => (p.a === id(x) && p.b === id(y)) || (p.a === id(y) && p.b === id(x)))?.value;
    expect([val('Rionaldi Anam', 'Jordan Zamorano'), val('Asnawi Hari Yudo', 'Surya Suharto')]).toEqual([90, 39]);
    setChemistry(s, o, before);
    expect(sha256(s.bytes)).toBe(sha256(orig));
    expect(val('Shahih Rishandy', 'Rafi Herlian')).toBeUndefined();
    setChemistry(s, o, [{ a: id('Asnawi Hari Yudo'), b: id('Surya Suharto'), value: 99 }, { a: id('Shahih Rishandy'), b: id('Rafi Herlian'), value: 99 }]);
    expect(s.bytes.length).toBe(orig.length + 10);
    expect([val('Asnawi Hari Yudo', 'Surya Suharto'), val('Shahih Rishandy', 'Rafi Herlian')]).toEqual([99, 99]);
    const end = o + 4 + before.length * 10;
    expect(sha256(s.bytes.subarray(end + 10))).toBe(sha256(orig.subarray(end)));
    expect(sha256(s.bytes.subarray(0, o))).toBe(sha256(orig.subarray(0, o)));
    const back = parseSaveFms(s.bytes.slice());
    expect(findChemistry(back)).toBe(o);
  }, 60000);
});

describe('hubungan di lapangan — data sintetis', () => {
  const make = () => {
    const people = [0, 1, 2, 3, -1].map((playerIndex) => ({ playerIndex, clubIndex: 7 }));
    const bytes = new Uint8Array(200).fill(0xff);
    const dv = new DataView(bytes.buffer);
    dv.setUint32(100, 3, true);
    [[0, 1, 90], [2, 0, 39], [1, 2, 5]].forEach(([a, b, v], k) => {
      dv.setUint32(104 + k * 10, a!, true); dv.setUint32(108 + k * 10, b!, true); dv.setUint16(112 + k * 10, v!, true);
    });
    return { bytes, people, playerOffsets: [], userManager: 4 } as unknown as Parameters<typeof findChemistry>[0];
  };
  it('cari, ubah (urutan A/B bebas), tambah; tolak nilai & orang yang tidak sah', () => {
    const s = make();
    expect(findChemistry(s)).toBe(100);
    setChemistry(s, 100, [{ a: 0, b: 2, value: 99 }]);
    expect(s.bytes.length).toBe(200);
    expect(readChemistry(s, 100)[1]).toEqual({ a: 2, b: 0, value: 99 });
    setChemistry(s, 100, [{ a: 3, b: 0, value: 50 }]);
    expect(s.bytes.length).toBe(210);
    expect(readChemistry(s, 100)).toHaveLength(4);
    expect(s.bytes[144]).toBe(0xff);
    expect(() => setChemistry(s, 100, [{ a: 0, b: 1, value: 101 }])).toThrow();
    expect(() => setChemistry(s, 100, [{ a: 0, b: 4, value: 50 }])).toThrow();
  });
});

describe.skipIf(!sample || !pythonAvailable)('hubungan di lapangan — golden Python', () => {
  it('offset & isi sama dengan scripts/save/relasi_fms.py', () => {
    const g = runPythonJson<{ offset: number; pairs: number[][] }>('relasi_json.py', [sample!]);
    const s = parseSaveFms(new Uint8Array(readFileSync(sample!)));
    expect(findChemistry(s)).toBe(g.offset);
    expect(readChemistry(s, g.offset).map((p) => [p.a, p.b, p.value])).toEqual(g.pairs);
  }, 120000);
});

describe.skipIf(!sample)('pengaruh ke tim (save asli)', () => {
  it('aturan >= 16 sama dengan hitungan game untuk semua pemain; edit hanya mengubah pemain itu', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const chem = findChemistry(s);
    const n = s.people.filter((r, i) => r.playerIndex >= 0 && (r.clubIndex === 7053 || r.clubIndex === 7539) && syncInfluence(s, chem, i)).length;
    expect(n).toBe(60);
    expect(sha256(s.bytes)).toBe(sha256(orig));
    const i = s.people.findIndex((r, k) => r.clubIndex === 7053 && r.playerIndex >= 0 && savePersonName(s, k) === 'Rionaldi Anam');
    expect(maxInfluence(s, chem, i)).toBe(true);
    const diff: number[] = [];
    orig.forEach((v, k) => { if (v !== s.bytes[k]) diff.push(k); });
    expect(diff).toHaveLength(6);
    const back = parseSaveFms(s.bytes.slice());
    expect(back.people[i]!.personality).toEqual([12, 11, 20, 20, 9, 20, 15, 12]);
    const at = findInfluence(back, chem, i) + 8;
    expect([...back.bytes.subarray(at, at + 4)]).toEqual([0x1c, 0x28, 0, 0]);
  }, 60000);
});

describe.skipIf(!sample)('relasi satu klub penuh (save asli)', () => {
  it('tim utama + reserve: semua pasangan 99, isi lain utuh', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const chem = findChemistry(s);
    const oldEnd = chem + 4 + readChemistry(s, chem).length * 10;
    const team = [...clubMembers(s, chem).keys()];
    expect(team).toHaveLength(60);
    expect(bondAll(s, chem, team)).toBe(1770);
    const set = new Set(team);
    const got = readChemistry(s, chem);
    expect(got.filter((p) => set.has(p.a) && set.has(p.b) && p.value === 99)).toHaveLength(1770);
    expect(sha256(s.bytes.subarray(chem + 4 + got.length * 10))).toBe(sha256(orig.subarray(oldEnd)));
    expect(findChemistry(parseSaveFms(s.bytes.slice()))).toBe(chem);
    expect([...clubMembers(s, chem).keys()]).toEqual(team);
  }, 60000);
});
