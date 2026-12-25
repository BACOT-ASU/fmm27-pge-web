import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSaveFms, savePersonName, type SaveFms } from '../src/core/formats/save/saveFms';
import { findStaffTraits, readStaffTraits, STAFF_TRAITS, writeStaffTraits } from '../src/core/formats/save/staffTraits';
import { pythonAvailable, runPythonJson, samplePath, sha256 } from './helpers';

describe('trait staf — data sintetis', () => {
  const N = 10;
  const make = (tables = 1) => {
    const bytes = new Uint8Array(400).fill(0xff);
    const dv = new DataView(bytes.buffer);
    for (let t = 0; t < tables; t++) {
      dv.setUint32(33 + t * 150, N, true);
      for (let k = 0; k < N; k++) dv.setBigUint64(37 + t * 150 + k * 8, k === 9 ? (1n << 19n) | (1n << 52n) : 1n << 3n, true);
    }
    const people = Array.from({ length: N + 1 }, (_, i) => ({ coachIndex: i < N ? i : -1, clubIndex: 1 }));
    return { bytes, people } as unknown as SaveFms;
  };
  it('cari, baca, ubah; bit tanpa nama dan staf lain utuh', () => {
    const s = make();
    const before = s.bytes.slice();
    const t = findStaffTraits(s);
    expect(t).toBe(33);
    expect(readStaffTraits(s, t, 9)).toEqual([19, 52]);
    writeStaffTraits(s, t, 9, [19, 52]);
    expect(s.bytes).toEqual(before);
    writeStaffTraits(s, t, 9, [47, 3]);
    expect(readStaffTraits(s, t, 9)).toEqual([3, 47, 52]);
    expect(s.bytes.subarray(0, 109)).toEqual(before.subarray(0, 109));
    expect(s.bytes.subarray(117)).toEqual(before.subarray(117));
    writeStaffTraits(s, t, 9, STAFF_TRAITS.map((x) => x.bit));
    expect(findStaffTraits(s)).toBe(33);
  });
  it('tolak trait tak dikenal, orang bukan staf, dan tabel ganda', () => {
    const s = make();
    expect(() => writeStaffTraits(s, 33, 9, [50])).toThrow();
    expect(() => readStaffTraits(s, 33, N)).toThrow();
    expect(findStaffTraits(make(2))).toBe(-1);
  });
});

const sample = samplePath(join('save', 'fmm_save_1.fms'));
describe.skipIf(!sample)('trait staf (save asli)', () => {
  it.skipIf(!pythonAvailable)('Nova Arianto = Comes Deep To Get Ball; sama dengan Python; edit hanya 8 byte', () => {
    const orig = new Uint8Array(readFileSync(sample!));
    const s = parseSaveFms(orig.slice());
    const t = findStaffTraits(s);
    const g = runPythonJson<{ offset: number; masks: string[] }>('trait_staf_json.py', [sample!]);
    expect(t).toBe(g.offset);
    s.people.forEach((r, i) => {
      if (r.coachIndex < 0) return;
      const mask = readStaffTraits(s, t, i).reduce((m, b) => m | (1n << BigInt(b)), 0n);
      if (String(mask) !== g.masks[r.coachIndex]) throw new Error(`beda di orang ${i}`);
    });
    const nova = s.people.findIndex((r, i) => r.coachIndex >= 0 && r.clubIndex === 7053 && savePersonName(s, i) === 'Nova Arianto');
    const names = readStaffTraits(s, t, nova).map((b) => STAFF_TRAITS.find((x) => x.bit === b)!.name);
    expect(names).toEqual(['Comes Deep To Get Ball']);
    writeStaffTraits(s, t, nova, STAFF_TRAITS.map((x) => x.bit));
    const p = t + 4 + s.people[nova]!.coachIndex * 8;
    expect(sha256(s.bytes.subarray(0, p))).toBe(sha256(orig.subarray(0, p)));
    expect(sha256(s.bytes.subarray(p + 8))).toBe(sha256(orig.subarray(p + 8)));
    expect(findStaffTraits(parseSaveFms(s.bytes.slice()))).toBe(t);
  }, 60000);
});
