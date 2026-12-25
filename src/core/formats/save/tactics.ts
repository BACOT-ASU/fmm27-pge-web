import { PLAYER_POSITIONS, readPlayer } from '../people/fixedRecords';
import { POSITION_GRID } from './tacticGrid';
import { savePlayerRecord, type SaveFms } from './saveFms';

/**
 * Taktik di save .fms (log 118). Tiap taktik: penanda 0x07f4b976, nama 32 byte, 11 × u16 posisi utama (+36),
 * 11 byte tanda (+58), 11 × u16 posisi kedua (+69), lalu data lain (opaque). Ditulis oleh 0x159f2c4 di libgame.
 * Game asli selalu menyamakan posisi kedua dengan yang utama. Dengan `patch_libgame_formasi_oop.py`,
 * posisi kedua menjadi formasi tanpa bola di pertandingan.
 */
const MAGIC = [0x76, 0xb9, 0xf4, 0x07];
const NAME = 4;
const MAIN = 36;
const FLAGS = 58;
const SECOND = 69;
const GRID = 91; // 11 × 24 titik (x, y) u16
const GRID_VALUES = 48;
const USER_PAIR_GAP = 1265; // taktik klub lalu taktik timnas milik manajer pengguna
export const SLOTS = 11;

const LINES: Record<string, number> = { D: 4, DM: 8, M: 0x10, AM: 0x20, ST: 0x40 };
const SIDES: Record<string, number> = { L: 0x80, CL: 0x100, C: 0x200, CR: 0x400, R: 0x800 };
export const LINE_ORDER = ['ST', 'AM', 'M', 'DM', 'D'] as const;
export const SIDE_ORDER = ['L', 'CL', 'C', 'CR', 'R'] as const;
const CODE = new Map<string, number>([['GK', 1]]);
for (const l of LINE_ORDER) for (const s of SIDE_ORDER) CODE.set(l + s, LINES[l]! | SIDES[s]!);
const NAME_OF = new Map([...CODE].map(([k, v]) => [v, k]));

/** Posisi yang bisa tersambung garis relasi, dibaca dari 0x1839ab4 (gabungan dua arah, 97 pasangan). */
const NEIGHBOURS: Record<string, string> = {
  GK: 'DL DCL DC DCR DR',
  DL: 'DML ML DCL DMCL',
  DML: 'ML AML DMCL MCL',
  ML: 'AML MCL AMCL MC',
  AML: 'STL AMCL STCL AMC STC',
  STL: 'STCL',
  DCL: 'DML DMCL MCL DC DMC MC DCR',
  DMCL: 'ML MCL DMC MC DMCR',
  MCL: 'AML AMCL MC AMC MCR',
  AMCL: 'STL STCL AMC STC AMCR',
  STCL: 'STC STCR',
  DC: 'DMCL DMC DCR DMCR',
  DMC: 'MCL MC DMCR MCR',
  MC: 'AMCL AMC MCR AMCR MR',
  AMC: 'STCL STC AMCR STCR AMR',
  STC: 'STCR',
  DCR: 'DMCL DMC MC DMCR MCR DR DMR',
  DMCR: 'MC MCR DMR MR',
  MCR: 'AMC AMCR MR AMR',
  AMCR: 'STC STCR AMR STR',
  STCR: 'STR',
  DR: 'DMCR DMR MR',
  DMR: 'MCR MR AMR',
  MR: 'AMCR AMR',
  AMR: 'STC STCR STR',
};
const LINKED = new Set(Object.entries(NEIGHBOURS).flatMap(([a, list]) => list.split(' ').map((b) => [a, b].sort().join())));

export interface SaveTactic { offset: number; name: string; main: string[]; second: string[] }

const u16 = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8);

function readPositions(b: Uint8Array, o: number): string[] | null {
  const out = Array.from({ length: SLOTS }, (_, i) => NAME_OF.get(u16(b, o + i * 2)));
  return out.every((x) => x !== undefined) ? (out as string[]) : null;
}

export function readTactic(b: Uint8Array, offset: number): SaveTactic | null {
  if (offset < 0 || offset + SECOND + SLOTS * 2 > b.length || MAGIC.some((m, k) => b[offset + k] !== m)) return null;
  const main = readPositions(b, offset + MAIN);
  const second = readPositions(b, offset + SECOND);
  if (!main || !second) return null;
  let end = offset + NAME;
  while (end < offset + MAIN && b[end]) end++;
  return { offset, name: new TextDecoder().decode(b.subarray(offset + NAME, end)), main, second };
}

/** Taktik milik manajer pengguna: [klub, timnas]. Kosong kalau tidak ketemu tepat satu pasang. */
export function findUserTactics(s: SaveFms): SaveTactic[] {
  const b = s.bytes;
  const found: SaveTactic[][] = [];
  for (let o = b.indexOf(MAGIC[0]!); o >= 0; o = b.indexOf(MAGIC[0]!, o + 1)) {
    const club = readTactic(b, o);
    const nation = club && readTactic(b, o + USER_PAIR_GAP);
    if (club && nation) found.push([club, nation]);
  }
  return found.length === 1 ? found[0]! : [];
}

/** Alasan formasi tidak sah, atau null. Satu kiper di slot pertama, tidak ada posisi dobel. */
export function formationError(pos: readonly string[]): string | null {
  if (pos.length !== SLOTS || pos.some((p) => !CODE.has(p))) return 'Formasi harus berisi 11 posisi yang dikenal.';
  if (pos[0] !== 'GK' || pos.lastIndexOf('GK') !== 0) return 'Kiper harus satu dan tetap di posisinya.';
  if (new Set(pos).size !== SLOTS) return 'Ada dua pemain di posisi yang sama.';
  return null;
}

function writePositions(b: Uint8Array, o: number, pos: readonly string[]): void {
  pos.forEach((p, i) => {
    const v = CODE.get(p)!;
    b[o + i * 2] = v & 0xff;
    b[o + i * 2 + 1] = v >> 8;
  });
}

/**
 * Menulis formasi utama (dengan bola) dan formasi kedua (tanpa bola). Slot utama yang berubah juga mendapat 24 titik
 * lapangan milik posisi barunya, sama seperti saat pemain digeser di game. Peran dan instruksi tidak disentuh.
 */
export function writeFormations(s: SaveFms, offset: number, main: readonly string[], second: readonly string[]): void {
  const e = formationError(main) ?? formationError(second);
  if (e) throw new Error(e);
  const old = readTactic(s.bytes, offset);
  if (!old) throw new Error('Taktik tidak ditemukan di tempatnya.');
  const b = s.bytes;
  main.forEach((p, i) => {
    if (p === old.main[i]) return;
    b[offset + FLAGS + i] = 1;
    const o = offset + GRID + i * GRID_VALUES * 2;
    [...POSITION_GRID[p]!].forEach((c, k) => { b[o + k * 2] = parseInt(c, 36); b[o + k * 2 + 1] = 0; });
  });
  writePositions(b, offset + MAIN, main);
  writePositions(b, offset + SECOND, second);
}

/** Garis relasi bisa digambar antara dua posisi ini? CL–CR satu lini hanya kalau tengahnya kosong. */
export function canLink(a: string, b: string, formation: readonly string[]): boolean {
  if (!LINKED.has([a, b].sort().join())) return false;
  const line = /^(D|DM|M|AM|ST)C[LR]$/;
  const la = line.exec(a)?.[1];
  return !(la && la === line.exec(b)?.[1] && a !== b && formation.includes(`${la}C`));
}

/** Kecocokan pemain (1–20) untuk satu posisi taktik; CL/C/CR memakai kolom tengah lini itu. */
export function familiarity(positions: readonly number[], pos: string): number {
  const m = /^(D|DM|M|AM|ST)(L|R)$/.exec(pos);
  const central = /^(D|DM|M|AM|ST)/.exec(pos)?.[1];
  const names = PLAYER_POSITIONS as readonly string[];
  const key = pos === 'GK' ? 'GK' : m && names.includes(pos) ? pos : (names.find((n) => n === central || n === `${central}C`) ?? '');
  return positions[names.indexOf(key)] ?? 0;
}

const GK_MIN = 15;

const EMPTY = 0xffffffff;
const FILLED_MIN = 7;

/**
 * Susunan 11 pemain, urut slot taktik: 11 × u32 indeks orang anggota `squad` (slot kosong 0xffffffff → −1), slot pertama
 * kiper, dan paling cocok dengan posisi `main`. null kalau tidak ada atau seri.
 */
export function findLineup(s: SaveFms, squad: readonly number[], main: readonly string[]): number[] | null {
  const b = s.bytes;
  const skill = new Map<number, number[]>();
  for (const i of squad) {
    const rec = savePlayerRecord(s, i);
    if (rec) skill.set(i, readPlayer(rec).positions);
  }
  const keepers = new Set([...skill].filter(([, pos]) => familiarity(pos, 'GK') >= GK_MIN).map(([i]) => i));
  const low = new Uint8Array(256); // saringan cepat byte pertama
  for (const i of keepers) low[i & 0xff] = 1;
  const at = (o: number) => (b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16) | (b[o + 3]! << 24)) >>> 0;
  let best: number[] | null = null;
  let top = 0;
  let tie = false;
  for (let o = 0; o + SLOTS * 4 <= b.length; o++) {
    if (low[b[o]!] === 0 || b[o + 3] !== 0 || !keepers.has(at(o))) continue;
    const run: number[] = [];
    for (let k = 0; k < SLOTS; k++) {
      const v = at(o + k * 4);
      if (v !== EMPTY && !skill.has(v)) break;
      run.push(v === EMPTY ? -1 : v);
    }
    const real = run.filter((v) => v >= 0);
    if (run.length < SLOTS || real.length < FILLED_MIN || new Set(real).size !== real.length) continue;
    const score = run.reduce((t, i, k) => t + (i < 0 ? 0 : familiarity(skill.get(i)!, main[k]!)), 0);
    if (score > top) { top = score; best = run; tie = false; }
    else if (score === top && best?.join() !== run.join()) tie = true;
  }
  return tie ? null : best;
}
