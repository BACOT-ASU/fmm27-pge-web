import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dayYearToIso, readPlayer, writePlayer } from '../src/core/formats/people/fixedRecords';
import { withPerson } from '../src/core/formats/people/peopleDat';
import { ageOn, readGameDate, addLikes, calmPlayers, findInfluence, readMood, findStatus, influenceValues, likes, findNationalSquads, findMorale, readMorale, setHierarchy, writeMorale, bondAll, orderPair, clubMembers, findChemistry, maxInfluence, syncInfluence, readChemistry, setChemistry, parseSaveFms, savePersonName, savePlayerRecord, writeSaveBirthday, writeSavePerson, writeSavePlayerRecord } from '../src/core/formats/save/saveFms';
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
  it('tanggal karier dan umur', () => {
    const text = (t: string) => [t.length, 0, 0, 0, ...new TextEncoder().encode(t)];
    const pad = [1, 2, 3, 4, 5, 6, 7, 8];
    const head = [...text('Gresik United FC'), ...text('Gresik'), ...text('GRE'), ...pad, ...text('Indonesia'), ...text('Indonesia'), ...text('IDN'), ...pad];
    expect(readGameDate(Uint8Array.from([...head, 167, 0, 0xee, 7]))).toBe('2030-06-17');
    expect(readGameDate(Uint8Array.from([...head, 167, 0, 0, 0]))).toBeNull();
    expect(readGameDate(Uint8Array.from(head))).toBeNull();
    expect([ageOn('2010-09-06', '2030-06-17'), ageOn('2001-02-07', '2030-06-17'), ageOn('2010-06-17', '2030-06-17'), ageOn('2010-06-18', '2030-06-17')]).toEqual([19, 29, 20, 19]);
  });
  it('tanggal lahir: hanya 4 byte, tanggal salah ditolak', () => {
    const s = parseSaveFms(orig.slice(), SMALL);
    const at = s.people[1]!.offset;
    for (const iso of ['2008-02-29', '2009-12-31', '2010-01-01']) {
      writeSaveBirthday(s, 1, iso);
      const p = parseSaveFms(s.bytes.slice(), SMALL).people[1]!;
      expect(dayYearToIso(p.dobDay, p.dobYear)).toBe(iso);
    }
    s.bytes.forEach((v, k) => { if (v !== orig[k]) expect(k >= at + 20 && k < at + 24).toBe(true); });
    for (const bad of ['', '2009-02-29', '2009-13-01', '1700-01-01', 'abc']) expect(() => writeSaveBirthday(s, 1, bad)).toThrow();
  });
  it.skipIf(!pythonAvailable)('golden: sama dengan scripts/save/riset_save_fms.py', () => {
    checkGolden(orig, runPythonJson<Golden>('save_json.py', [fixture, 'kecil']), SMALL);
  });
});

const sample = samplePath(join('save', 'fmm_save_1.fms'));
describe.skipIf(!sample)('save karier asli (samples/save/fmm_save_1.fms)', () => {
  const orig = sample ? new Uint8Array(readFileSync(sample)) : new Uint8Array(); // isi describe tetap jalan walau dilewati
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
  it('cari, ubah (urutan A/B mengikuti masukan), tambah; tolak nilai & orang yang tidak sah', () => {
    const s = make();
    expect(findChemistry(s)).toBe(100);
    setChemistry(s, 100, [{ a: 0, b: 2, value: 99 }]);
    expect(s.bytes.length).toBe(200);
    expect(readChemistry(s, 100)[1]).toEqual({ a: 0, b: 2, value: 99 });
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
    const mates = s.people.flatMap((r, k) => (r.clubIndex === 7053 && r.playerIndex >= 0 ? [k] : []));
    const hier = (x: typeof s) => mates.map((m) => { const p = findInfluence(x, chem, m); return p < 0 ? 0 : x.bytes[p + 12]!; });
    const before = hier(s);
    const lead = readPlayer(savePlayerRecord(s, i)!).attrs.leadership;
    maxInfluence(s, chem, mates);
    expect(s.bytes.length).toBe(orig.length);
    const back = parseSaveFms(s.bytes.slice());
    expect(hier(back)).toEqual(before);
    expect(back.people[i]!.personality).toEqual([12, 11, 20, 20, 9, 20, 15, 12]);
    const src = parseSaveFms(orig);
    for (const [k, m] of mates.entries()) {
      const [a0, a1] = [src, back].map((x) => readPlayer(savePlayerRecord(x, m)!).attrs.leadership);
      expect(a1).toBe(before[k] === 2 ? 20 : a0);
      if (before[k]) influenceValues(src, chem, m)!.forEach((v, r) => expect(influenceValues(back, chem, m)![r], `${m} baris ${r}`).toBeGreaterThanOrEqual(v));
    }
    expect(lead).toBeGreaterThan(0);
    // rasa suka baru: file bergeser 8 byte per relasi, tabel lain ikut
    const morale = findMorale(s)!;
    const shift = addLikes(s, [[mates[0]!, i], [mates[1]!, i]]);
    expect(shift).toBe(16);
    const moved = parseSaveFms(s.bytes.slice());
    expect([mates[0]!, mates[1]!].every((m) => likes(moved, m, i))).toBe(true);
    expect(findChemistry(moved)).toBe(chem + shift);
    expect(findMorale(moved)).toEqual(morale.map((o) => o + shift));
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
    // garis Tactics: penyerang tengah harus di urutan kedua terhadap pemain sayap (log 115)
    const id = (n: string) => team.find((i) => savePersonName(s, i) === n)!;
    const st = id('Gatot Eriono');
    for (const n of ['Minhyeok Dusay', 'Rafi Herlian', 'Wahyu Agong']) {
      expect(orderPair(s, st, id(n))).toEqual([id(n), st]);
      expect(got.some((p) => p.a === id(n) && p.b === st)).toBe(true);
    }
    expect(sha256(s.bytes.subarray(chem + 4 + got.length * 10))).toBe(sha256(orig.subarray(oldEnd)));
    expect(findChemistry(parseSaveFms(s.bytes.slice()))).toBe(chem);
    expect([...clubMembers(s, chem).keys()]).toEqual(team);
  }, 60000);
});

describe.skipIf(!sample)('morale semua pemain (save asli)', () => {
  it.skipIf(!pythonAvailable)('sama dengan Python, dan edit hanya mengubah 1 byte', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const t = findMorale(s)!;
    expect(t).toHaveLength(s.playerOffsets.length);
    const g = runPythonJson<{ morale: number[] }>('../save/morale_fms.py', [sample!]);
    expect(sha256(Uint8Array.from(t, (o) => s.bytes[o]!))).toBe(sha256(Uint8Array.from(g.morale)));
    const i = s.people.findIndex((r) => r.playerIndex >= 0 && s.bytes[t[r.playerIndex]!] !== 20);
    writeMorale(s, t, i, 20);
    expect(readMorale(s, t, i)).toBe(20);
    expect(() => writeMorale(s, t, i, 21)).toThrow();
    let diff = 0;
    for (let k = 0; k < orig.length; k++) if (orig[k] !== s.bytes[k]) diff++;
    expect(diff).toBe(1);
    const chem = findChemistry(s);
    const m = [...clubMembers(s, chem)][0]!;
    setHierarchy(s, chem, m[0], 2);
    expect([...s.bytes.subarray(m[1] + 12, m[1] + 16)]).toEqual([2, 0, 0, 0]);
  }, 60000);
});

describe('morale — sintetis', () => {
  const rec = (morale: number, extra: number) => {
    const b = new Uint8Array(36 + extra + 83);
    b[20] = morale; b[34] = extra ? 1 : 0; b.fill(255, 36, 36 + extra);
    for (const k of [19, 24, 55, 64, 73, 77]) b.set([204, 0, 0xb3, 7], 36 + extra + k);
    return b;
  };
  const build = (parts: Uint8Array[]) => {
    const b = new Uint8Array(500 + parts.reduce((a, p) => a + p.length, 0));
    b.set([parts.length, 0, 0, 0], 200);
    let o = 204;
    for (const p of parts) { b.set(p, o); o += p.length; }
    return { bytes: b, playerOffsets: parts.map((_, k) => k) } as unknown as Parameters<typeof findMorale>[0];
  };
  it('record berpanjang beda terbaca; tabel rusak → null', () => {
    const s = build([rec(7, 0), rec(12, 33), rec(20, 0)]);
    expect(findMorale(s)!.map((o) => s.bytes[o])).toEqual([7, 12, 20]);
    expect(findMorale(build([rec(7, 0), rec(0, 0), rec(20, 0)]))).toBeNull();
  });
});

describe.skipIf(!sample)('skuad timnas (save asli)', () => {
  it('ditemukan, dan relasi antar pemain beda klub bisa ditulis', () => {
    const s = parseSaveFms(new Uint8Array(readFileSync(sample!)));
    const own = s.people[s.userManager]!.clubIndex;
    const nation = s.people.find((r) => r.playerIndex >= 0 && r.clubIndex === own)!.nation;
    const squad = findNationalSquads(s, nation)[0]!;
    expect(squad.length).toBeGreaterThanOrEqual(20);
    expect(squad.some((i) => s.people[i]!.clubIndex === own) && squad.some((i) => s.people[i]!.clubIndex !== own)).toBe(true);
    const chem = findChemistry(s);
    bondAll(s, chem, squad);
    const set = new Set(squad);
    expect(readChemistry(s, chem).filter((p) => set.has(p.a) && set.has(p.b) && p.value === 99)).toHaveLength((squad.length * (squad.length - 1)) / 2);
    expect(findChemistry(s)).toBe(chem);
  }, 60000);
});

describe.skipIf(!sample || !pythonAvailable)('panah pengaruh — golden Python', () => {
  it('nilai, status, dan tanda sama dengan scripts/save/pengaruh_fms.py', () => {
    const g = runPythonJson<{ status_base: number; members: Record<string, { flags: number; computed: number; values: number[] }>; mood: number[][] }>('pengaruh_json.py', [sample!]);
    const s = parseSaveFms(new Uint8Array(readFileSync(sample!)));
    const chem = findChemistry(s);
    expect(findStatus(s)).toBe(g.status_base);
    expect(Object.keys(g.members)).toHaveLength(60);
    for (const [k, m] of Object.entries(g.members)) {
      expect(m.computed).toBe(m.flags);
      expect(influenceValues(s, chem, Number(k)), k).toEqual(m.values);
    }
    expect(g.mood.length).toBeGreaterThan(1000);
    for (const [i, ...m] of g.mood) {
      const v = readMood(s, g.status_base, i!);
      if ([v.concerns, v.playing, v.level, v.happy, v.dislikes].join() !== m.join()) expect.fail(`orang ${i}`);
    }
    // hapus penahan morale: panjang tetap, hanya orang yang dipilih yang berubah
    const pick = g.mood.filter((m) => m[5]! > 0).slice(0, 5).map((m) => m[0]!);
    expect(pick.length).toBeGreaterThan(0);
    const size = s.bytes.length;
    calmPlayers(s, g.status_base, pick);
    const back = parseSaveFms(s.bytes.slice());
    expect(back.bytes.length).toBe(size);
    for (const i of pick) {
      expect(readMood(back, g.status_base, i)).toEqual({ concerns: 0, playing: 100, level: 0, happy: 100, dislikes: 0 });
      expect(back.people[i]!.personality[4]).toBe(20);
    }
    const orig = parseSaveFms(new Uint8Array(readFileSync(sample!)));
    expect(orig.people.filter((r, k) => sha256(r.raw) !== sha256(back.people[k]!.raw)).length).toBeLessThanOrEqual(pick.length);
  }, 60000);
});
