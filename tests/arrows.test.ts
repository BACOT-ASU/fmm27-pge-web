import { describe, expect, it } from 'vitest';
import { moraleArrow, stepMorale, stepStars, stepToArrow } from '../src/core/formats/save/arrows';

describe('langkah ikon', () => {
  it('morale: tiap ketukan pindah satu tingkat panah', () => {
    expect([20, 17, 14, 11, 7, 1].map(moraleArrow)).toEqual(['hijau penuh', 'hijau miring', 'kuning-hijau', 'oranye', 'merah miring', 'merah']);
    expect([20, 17, 14, 11, 7].map((v) => stepMorale(v, -1))).toEqual([17, 14, 11, 7, 4]);
    expect([1, 7, 12, 15, 20].map((v) => stepMorale(v, 1))).toEqual([7, 11, 17, 20, 20]);
  });
  it('bintang: setengah bintang per ketukan', () => {
    expect([180, 185, 200, 1].map((v) => stepStars(v, 1, 200))).toEqual([200, 200, 200, 20]);
    expect([200, 185, 20, 1].map((v) => stepStars(v, -1, 200))).toEqual([180, 180, 1, 1]);
    expect([stepStars(13, 1, 20), stepStars(13, -1, 20)]).toEqual([14, 12]);
  });
  it('atribut: langsung ke nilai yang mengganti panah', () => {
    const level = (v: number) => (v >= 16 ? 'hijau penuh' : v <= 5 ? 'merah' : 'oranye');
    expect([stepToArrow(10, 1, level), stepToArrow(10, -1, level), stepToArrow(20, 1, level)]).toEqual([16, 5, null]);
  });
});
