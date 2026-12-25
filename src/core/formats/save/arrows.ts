/** Tingkat panah di layar game, dari terburuk ke terbaik. */
export const ARROWS = ['merah', 'merah miring', 'oranye', 'kuning-hijau', 'hijau miring', 'hijau penuh'] as const;
export type Arrow = (typeof ARROWS)[number];

const MORALE_FROM = [1, 5, 8, 12, 15, 18]; // batas di bawah 8 = perkiraan pembagian "merah"

export function moraleArrow(v: number): Arrow {
  return ARROWS[Math.max(0, MORALE_FROM.filter((m) => v >= m).length - 1)]!;
}

/** Morale sesudah satu ketukan +/−: nilai tertinggi di tingkat panah berikutnya. */
export function stepMorale(v: number, dir: 1 | -1): number {
  const k = Math.max(0, Math.min(5, ARROWS.indexOf(moraleArrow(v)) + dir));
  return k === 5 ? 20 : MORALE_FROM[k + 1]! - 1;
}

/** Nilai pertama ke arah `dir` yang mengubah tingkat panah ke arah itu; null kalau tidak ada. */
export function stepToArrow(value: number, dir: 1 | -1, level: (v: number) => Arrow): number | null {
  const now = ARROWS.indexOf(level(value));
  for (let v = value + dir; v >= 1 && v <= 20; v += dir) if ((ARROWS.indexOf(level(v)) - now) * dir > 0) return v;
  return null;
}

/** Kelipatan setengah bintang berikutnya; 10 langkah sampai `max`. */
export function stepStars(value: number, dir: 1 | -1, max: number): number {
  const s = max / 10;
  return Math.max(1, Math.min(max, dir > 0 ? (Math.floor(value / s) + 1) * s : (Math.ceil(value / s) - 1) * s));
}
