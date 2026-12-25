/**
 * Atribut bertanda (−128..127 di save) ↔ angka 1–20 di layar game. Terjemahan libgame 27.1.0 `0x1a939b8` dan `0x1a93fd8`;
 * sama dengan `scripts/save/nilai_layar.py` (diuji lawan emulasi kode game). Lihat research/format_specs/atribut_layar.md.
 */
export interface AttrContext {
  ca: number;
  pa: number;
  /** Umur versi game (`gameAge`). */
  age: number;
  /** Index orang di save. */
  index: number;
  positions: readonly number[];
  /** u16 di record pemain offset 70: tanda "+10" per atribut. */
  flags: number;
}

const BIT: Record<string, number> = {
  crossing: 0, dribbling: 1, passing: 2, finishing: 3, tackling: 4, handling: 5, kicking: 6, aerial_ability: 7,
  reflexes: 8, throwing: 9, creativity: 10, decisions: 11, movement: 12, positioning: 13, long_shots: 14,
};
const f32 = Math.fround;
const clamp20 = (v: number) => Math.max(1, Math.min(20, v));

/** Umur versi game; hari ulang tahun sendiri belum dihitung. Hari = 0 untuk 1 Januari. */
export function gameAge(today: { day: number; year: number }, born: { day: number; year: number }): number {
  return today.year - born.year - (born.day < today.day ? 0 : 1);
}

function mainFormula(value: number, c: AttrContext, flag: boolean): number {
  const limit = Math.min(c.pa, 200);
  let v = value;
  if (flag && (v < 0 || (v <= 0x6d && limit <= 0x68))) v += 10;
  const knee = flag ? 35 : 25;
  const over = v - knee;
  if (over > 0) {
    let a = c.age + (c.index % 4 === 0 ? 1 : c.index % 3 === 0 ? -1 : 0);
    if (c.positions[12]! >= 19) a += 1;
    else if (Math.max(c.positions[2]!, c.positions[3]!, c.positions[4]!) >= 15 || c.positions[0]! >= 15) a -= 1;
    const keep = a >= 36 || a <= 18 ? 0.25 : a >= 34 || a <= 20 ? 0.5 : a >= 32 || a <= 23 ? 0.75 : 1;
    v = knee + Math.trunc(over * keep);
  }
  let s = f32(f32(f32(v * 0.1) + 5.5) + f32(c.ca * 0.05));
  if (flag && (limit >= 0x6a ? c.ca > Math.trunc(limit * 0.95) : v <= 0x1d || c.ca > limit - 10)) s = Math.ceil(s);
  return Math.trunc(s);
}

function secondFormula(value: number, ca: number): number {
  const s = (ca * 0.1 + 2 * value) * 0.05 + 10;
  return Math.trunc(Math.max(1, Math.min(20, (s * s * 0.1 + s) * f32(0.333) + 0.5)));
}

/** Angka layar untuk satu atribut bertanda. */
export function shownAttr(name: string, value: number, c: AttrContext): number {
  const gk = c.positions[0]!;
  const swapped = name === 'crossing' || name === 'finishing' ? gk === 20
    : name === 'aerial_ability' ? gk !== 20
    : (name === 'handling' || name === 'reflexes') && gk < 15;
  if (swapped) return clamp20(secondFormula(value, c.ca));
  const n = mainFormula(value, c, name in BIT && ((c.flags >> BIT[name]!) & 1) === 1);
  if (gk === 20 && (name === 'dribbling' || name === 'movement')) return clamp20(Math.trunc((n + secondFormula(value, c.ca)) / 2));
  return clamp20(n);
}

/** Nilai save (−100..100) yang tampil paling dekat dengan `target`; bila ada beberapa, yang paling dekat dengan nilai sekarang. */
export function rawForShown(name: string, target: number, current: number, c: AttrContext): number {
  if (shownAttr(name, current, c) === target) return current;
  let best = 0;
  let bestScore = Infinity;
  for (let v = -100; v <= 100; v++) {
    const score = Math.abs(shownAttr(name, v, c) - target) * 1000 + Math.abs(v - current);
    if (score < bestScore) { best = v; bestScore = score; }
  }
  return best;
}
