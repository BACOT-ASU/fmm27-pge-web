import { describe, expect, it } from 'vitest';
import { gameAge, rawForShown, shownAttr, type AttrContext } from '../src/core/formats/save/shownAttr';
import { pythonAvailable, runPythonJson } from './helpers';

const pos = (p: Record<number, number>) => Array.from({ length: 15 }, (_, i) => p[i] ?? 1);
// Dua pemain dari foto layar game 15 dan 17 Jun 2030.
const zamorano: AttrContext = { ca: 152, pa: 152, age: 29, index: 41264, positions: pos({ 3: 15, 5: 20, 7: 15 }), flags: 0xa814 };
const eriono: AttrContext = { ca: 180, pa: 180, age: 19, index: 4004, positions: pos({ 12: 20 }), flags: 0xa800 };

describe('angka atribut di layar game', () => {
  it('sama dengan foto game', () => {
    const z = { crossing: [-30, 10], dribbling: [-10, 12], passing: [73, 20], finishing: [-40, 9], tackling: [40, 18], creativity: [62, 19], decisions: [51, 19], movement: [41, 17], positioning: [51, 19] };
    const e = { crossing: [0, 14], dribbling: [60, 19], passing: [20, 16], finishing: [60, 19], tackling: [20, 16], creativity: [20, 16], decisions: [45, 19], movement: [60, 19], positioning: [45, 19] };
    for (const [k, [v, n]] of Object.entries(z)) expect([k, shownAttr(k, v!, zamorano)]).toEqual([k, n]);
    for (const [k, [v, n]] of Object.entries(e)) expect([k, shownAttr(k, v!, eriono)]).toEqual([k, n]);
  });
  it('umur game: hari ulang tahun belum dihitung', () => {
    expect([165, 166, 164].map((day) => gameAge({ day: 165, year: 2030 }, { day, year: 2010 }))).toEqual([19, 19, 20]);
  });
  it('angka layar → nilai save: tepat bila bisa, terdekat bila tidak, tetap bila tidak berubah', () => {
    expect(shownAttr('crossing', rawForShown('crossing', 17, 0, eriono), eriono)).toBe(17);
    expect(rawForShown('dribbling', 19, 60, eriono)).toBe(60);
    const low = { ...zamorano, ca: 60, pa: 120, flags: 0 };
    expect(shownAttr('crossing', rawForShown('crossing', 20, 0, low), low)).toBe(18);
    expect(shownAttr('crossing', rawForShown('crossing', 0, 0, low), low)).toBe(1);
  });
  it.skipIf(!pythonAvailable)('sama dengan Python', () => {
    const cases = runPythonJson<[string, number, number, number, number, number, number[], number, number][]>('nilai_layar_json.py', ['4000']);
    const wrong = cases.filter(([k, v, ca, pa, age, index, positions, flags, want]) => shownAttr(k, v, { ca, pa, age, index, positions, flags }) !== want);
    expect(wrong).toEqual([]);
  }, 30000);
});
