import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findNationalSquads, parseSaveFms, savePersonName, type SaveFms } from '../src/core/formats/save/saveFms';
import { canLink, findLineup, findUserTactics, formationError, writePhases } from '../src/core/formats/save/tactics';
import { pythonAvailable, runPythonJson, samplePath, sha256 } from './helpers';

const F41221 = 'GK DR DL DCR DCL DMC MCR MCL AMR AML STC'.split(' ');
const F4141 = 'GK DR DL DCR DCL DMC MCR MCL MR ML STC'.split(' ');
const ATTACK = 'GK STR STL DMCR DMCL MC AMCR AMCL STCR STCL STC'.split(' ');
const DEFEND = 'GK DR DL DCR DCL DMC MCR MCL MR ML AMC'.split(' ');
const CODES = [1, 0x804, 0x84, 0x404, 0x104, 0x208, 0x410, 0x110, 0x820, 0xa0, 0x240];

describe('taktik di save — data sintetis', () => {
  const make = () => {
    const bytes = new Uint8Array(3000).fill(0xaa);
    const dv = new DataView(bytes.buffer);
    for (const o of [100, 100 + 1265]) {
      dv.setUint32(o, 0x07f4b976, true);
      bytes.fill(0, o + 4, o + 36);
      bytes.set(new TextEncoder().encode('4-1-2-2-1'), o + 4);
      CODES.forEach((c, i) => { dv.setUint16(o + 36 + i * 2, c, true); dv.setUint16(o + 69 + i * 2, c, true); });
    }
    return { bytes } as unknown as SaveFms;
  };
  it('baca, tulis formasi sama = identik, tulis baru hanya 22 byte', () => {
    const s = make();
    const before = s.bytes.slice();
    const [club, nation] = findUserTactics(s);
    expect(club).toEqual({ offset: 100, name: '4-1-2-2-1', main: F41221, attack: F41221, defend: F41221 });
    expect(nation!.offset).toBe(1365);
    writePhases(s, 100, F41221, F41221);
    expect(s.bytes).toEqual(before);
    writePhases(s, 100, ATTACK, DEFEND);
    expect(findUserTactics(s)[0]).toMatchObject({ main: F41221, attack: ATTACK, defend: DEFEND });
    expect(new DataView(s.bytes.buffer).getUint16(171, true)).toBe(0x8000 | 4 | (4 << 3) | (0 << 6) | (4 << 9)); // slot 1: STR / DR
    expect(s.bytes.subarray(0, 169)).toEqual(before.subarray(0, 169));
    expect(s.bytes.subarray(191)).toEqual(before.subarray(191));
  });
  it('daftar kedua tanpa kode (aplikasi lama) dibaca sebagai formasi bertahan; nilai rusak = formasi dasar', () => {
    const s = make();
    const dv = new DataView(s.bytes.buffer);
    dv.setUint16(100 + 69 + 16, 0x810, true);
    expect(findUserTactics(s)[0]!.attack).toEqual(F41221);
    expect(findUserTactics(s)[0]!.defend[8]).toBe('MR');
    dv.setUint16(100 + 69 + 16, 0xffff, true);
    expect(findUserTactics(s)[0]!.defend).toEqual(F41221);
  });
  it('formasi tidak sah ditolak', () => {
    const s = make();
    expect(formationError(F4141)).toBeNull();
    for (const bad of [F4141.slice(1), ['GK', ...F4141.slice(0, 10)], [...F4141.slice(0, 10), 'ML'], [...F4141.slice(0, 10), 'XX']]) expect(() => writePhases(s, 100, F41221, bad)).toThrow();
    expect(() => writePhases(s, 101, F41221, F4141)).toThrow();
  });
  it('garis mengikuti posisi, dua arah', () => {
    expect(canLink('STC', 'AML', F41221)).toBe(true);
    expect(canLink('AML', 'STC', F41221)).toBe(true);
    expect(canLink('STC', 'ML', F4141)).toBe(false);
    expect(canLink('ML', 'DL', F4141)).toBe(true);
    expect(canLink('DCL', 'DCR', F41221)).toBe(true);
    expect(canLink('DCL', 'DCR', [...F41221, 'DC'])).toBe(false);
  });
});

const sample = samplePath(join('save', 'fmm_save_1.fms'));
describe.skipIf(!sample)('taktik (save asli)', () => {
  it.skipIf(!pythonAvailable)('sama dengan Python; susunan klub (satu slot kosong) & timnas terbaca; edit hanya 22 byte', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const t = findUserTactics(s);
    expect(t.map(({ offset, main, attack, defend }) => ({ offset, main, attack, defend }))).toEqual(runPythonJson('taktik_json.py', [sample!]));
    const own = s.people.flatMap((r, i) => (r.playerIndex >= 0 && r.clubIndex === 7053 ? [i] : []));
    const names = (l: number[] | null) => l?.map((i) => (i < 0 ? '-' : savePersonName(s, i).split(' ').pop()));
    expect(names(findLineup(s, own, t[0]!.main))).toEqual('Yudo Feriawan Saihitua Suharto - Zamorano Furqon Ayaramatan Agong Herlian Rishandy'.split(' '));
    const nation = findNationalSquads(s, s.people[own[0]!]!.nation)[0]!;
    expect(names(findLineup(s, nation, t[1]!.main))).toEqual('Yudo Wandik Gemilang Anam Idzes Kubia Alamsyah Ayaramatan Novangga Dusay Eriono'.split(' '));
    writePhases(s, t[0]!.offset, ATTACK, DEFEND);
    expect(t[0]!.main).toEqual(F41221);
    const p = t[0]!.offset + 69;
    expect(sha256(s.bytes.subarray(0, p))).toBe(sha256(orig.subarray(0, p)));
    expect(sha256(s.bytes.subarray(p + 22))).toBe(sha256(orig.subarray(p + 22)));
    writePhases(s, t[0]!.offset, F41221, F41221);
    expect(sha256(s.bytes)).toBe(sha256(orig));
  }, 60000);
});
