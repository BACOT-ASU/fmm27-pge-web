import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findNationalSquads, parseSaveFms, savePersonName, type SaveFms } from '../src/core/formats/save/saveFms';
import { canLink, findLineup, findRoles, findUserTactics, formationError, positionLabel, positionSpot, slotOrder, writeFormations, writePhases } from '../src/core/formats/save/tactics';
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
  it('formasi dasar: taktik, susunan, dan peran pindah bersama, urut seperti game', () => {
    const s = make();
    const [lineup, roles] = [2700, 2800];
    const b = s.bytes;
    const dv = new DataView(b.buffer);
    b.fill(0, 2799, 3000); // daftar klub 1 taktik, lalu daftar timnas kosong
    b[2799] = 1;
    b.set(new TextEncoder().encode('4-1-2-2-1'), roles + 33);
    for (let i = 0; i < 11; i++) {
      dv.setUint32(lineup + i * 4, 500 + i, true);
      b.set([i, 0, 255], roles + i * 3);
      b[100 + 1251 + i] = i;
    }
    expect(findRoles(s, '4-1-2-2-1', 0)).toBe(roles);
    expect(findRoles(s, '4-1-2-2-1', 1)).toBe(-1);
    const before = b.slice();
    writeFormations(s, 100, { base: F41221, attack: F41221, defend: F41221 }, lineup, roles);
    expect(b).toEqual(before);
    // DR naik ke MR, AML bertukar dengan STC: urutan baru GK DL DCR DCL DMC MR MCR MCL AMR AML STC
    const base = 'GK MR DL DCR DCL DMC MCR MCL AMR STC AML'.split(' ');
    const order = [0, 2, 3, 4, 5, 1, 6, 7, 8, 10, 9];
    expect(slotOrder(base)).toEqual(order);
    expect(() => writeFormations(s, 100, { base, attack: base, defend: base }, -1, roles)).toThrow();
    expect(b).toEqual(before);
    writeFormations(s, 100, { base, attack: base, defend: F41221 }, lineup, roles);
    const t = findUserTactics(s)[0]!;
    expect(t.main).toEqual(order.map((i) => base[i]));
    expect(t.attack).toEqual(t.main);
    expect(t.defend).toEqual(order.map((i) => F41221[i]));
    for (let k = 0; k < 11; k++) {
      expect(dv.getUint32(lineup + k * 4, true)).toBe(500 + order[k]!);
      expect([b[roles + k * 3], b[100 + 1251 + k]]).toEqual([order[k], order[k]]);
    }
  });
  it('label posisi seperti di game', () => {
    expect(F41221.map(positionLabel)).toEqual('GK DR DL DC DC DMC MC MC AMR AML ST'.split(' '));
    expect(['STCR', 'STCL', 'STC', 'AMCL', 'STR'].map(positionSpot)).toEqual(['ST kanan', 'ST kiri', 'ST', 'AMC kiri', 'STR']);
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
    const names = (l: number[] | undefined) => l?.map((i) => (i < 0 ? '-' : savePersonName(s, i).split(' ').pop()));
    expect(names(findLineup(s, own, t[0]!.main)?.players)).toEqual('Yudo Feriawan Saihitua Suharto - Zamorano Furqon Ayaramatan Agong Herlian Rishandy'.split(' '));
    const nation = findNationalSquads(s, s.people[own[0]!]!.nation)[0]!;
    expect(names(findLineup(s, nation, t[1]!.main)?.players)).toEqual('Yudo Wandik Gemilang Anam Idzes Kubia Alamsyah Ayaramatan Novangga Dusay Eriono'.split(' '));
    writePhases(s, t[0]!.offset, ATTACK, DEFEND);
    expect(t[0]!.main).toEqual(F41221);
    const p = t[0]!.offset + 69;
    expect(sha256(s.bytes.subarray(0, p))).toBe(sha256(orig.subarray(0, p)));
    expect(sha256(s.bytes.subarray(p + 22))).toBe(sha256(orig.subarray(p + 22)));
    writePhases(s, t[0]!.offset, F41221, F41221);
    expect(sha256(s.bytes)).toBe(sha256(orig));
  }, 60000);
  it.skipIf(!pythonAvailable)('formasi dasar klub dan timnas: sama dengan Python, hanya taktik, susunan, dan peran yang berubah', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const t = findUserTactics(s);
    const own = s.people.flatMap((r, i) => (r.playerIndex >= 0 && r.clubIndex === 7053 ? [i] : []));
    const squads = [own, findNationalSquads(s, s.people[own[0]!]!.nation)[0]!];
    const bases = ['GK MR DL DCR DCL DMC MCR MCL AMR STC AML', 'GK DL DR DCL DCR DMC MCR MCL AMCR AMCL STC'];
    const places = ([0, 1] as const).map((k) => [findLineup(s, squads[k]!, t[k]!.main)!.offset, findRoles(s, t[k]!.name, k)] as const);
    const golden = runPythonJson<string[]>('taktik_dasar_json.py', [sample!, ...bases.flatMap((b, k) => [['klub', 'timnas'][k]!, b, String(places[k]![0])])]);
    bases.forEach((text, k) => {
      const base = text.split(' ');
      const [lineup, roles] = places[k]!;
      expect(roles).toBeGreaterThan(0);
      const at = t[k]!.offset;
      writeFormations(s, at, { base, attack: base, defend: base }, lineup, roles);
      expect(sha256(s.bytes)).toBe(golden[k]);
      expect(findLineup(s, squads[k]!, base)?.offset).toBe(lineup);
      for (const [o, len] of [[at, 1262], [lineup, 44], [roles, 33]] as const) s.bytes.set(orig.subarray(o, o + len), o);
      expect(sha256(s.bytes)).toBe(sha256(orig));
    });
  }, 60000);
});
