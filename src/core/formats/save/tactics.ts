import { PLAYER_POSITIONS, readPlayer } from '../people/fixedRecords';
import { savePlayerRecord, type SaveFms } from './saveFms';

/**
 * Taktik di save .fms (log 118, 123). Tiap taktik: penanda 0x07f4b976, nama 32 byte, 11 × u16 posisi dasar (+36),
 * 11 byte tanda (+58), 11 × u16 posisi kedua (+69), lalu data lain (opaque). Ditulis oleh 0x159f2c4 di libgame.
 * Game asli selalu menyamakan posisi kedua dengan yang dasar. Dengan `patch_libgame_formasi_oop.py` (libgame v7),
 * posisi kedua menyimpan posisi menyerang dan bertahan sekaligus:
 * bit 15 = 1 | sisi bertahan (9–11) | garis bertahan (6–8) | sisi menyerang (3–5) | garis menyerang (0–2). Kiper tetap 1.
 */
const MAGIC = [0x76, 0xb9, 0xf4, 0x07];
const NAME = 4;
const MAIN = 36;
const SECOND = 69;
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

const LINE_CODES = ['D', 'DM', 'M', 'AM', 'ST'];
const CODED = 0x8000;
const code6 = (p: string) => {
  const m = /^(ST|AM|DM|M|D)(CL|CR|C|L|R)$/.exec(p)!;
  return LINE_CODES.indexOf(m[1]!) | (SIDE_ORDER.indexOf(m[2] as (typeof SIDE_ORDER)[number]) << 3);
};
const from6 = (v: number) => {
  const line = LINE_CODES[v & 7];
  const side = SIDE_ORDER[(v >> 3) & 7];
  return line && side ? line + side : undefined;
};

/** `main` = formasi dasar (tampil di game), `attack` = dengan bola, `defend` = tanpa bola. */
export interface SaveTactic { offset: number; name: string; main: string[]; attack: string[]; defend: string[] }

const u16 = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8);

function readPositions(b: Uint8Array, o: number): string[] | null {
  const out = Array.from({ length: SLOTS }, (_, i) => NAME_OF.get(u16(b, o + i * 2)));
  return out.every((x) => x !== undefined) ? (out as string[]) : null;
}

export function readTactic(b: Uint8Array, offset: number): SaveTactic | null {
  if (offset < 0 || offset + SECOND + SLOTS * 2 > b.length || MAGIC.some((m, k) => b[offset + k] !== m)) return null;
  const main = readPositions(b, offset + MAIN);
  if (!main) return null;
  const second = Array.from({ length: SLOTS }, (_, i) => u16(b, offset + SECOND + i * 2));
  const attack = ['GK', ...second.slice(1).map((v) => (v >> 12 === CODED >> 12 ? from6(v & 63) : undefined))];
  const defend = ['GK', ...second.slice(1).map((v) => (v >> 12 === CODED >> 12 ? from6((v >> 6) & 63) : undefined))];
  const coded = [...attack, ...defend].every((x) => x !== undefined);
  // daftar kedua tanpa kode: formasi tanpa bola dari aplikasi versi lama (libgame v6), atau sama dengan dasar
  const old = coded ? null : readPositions(b, offset + SECOND);
  let end = offset + NAME;
  while (end < offset + MAIN && b[end]) end++;
  return { offset, name: new TextDecoder().decode(b.subarray(offset + NAME, end)), main, attack: coded ? (attack as string[]) : main, defend: coded ? (defend as string[]) : (old ?? main) };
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

/** Menulis formasi menyerang dan bertahan: hanya 22 byte daftar kedua. Kalau keduanya sama dengan dasar, ditulis seperti asli. */
export function writePhases(s: SaveFms, offset: number, attack: readonly string[], defend: readonly string[]): void {
  const e = formationError(attack) ?? formationError(defend);
  if (e) throw new Error(e);
  const main = readTactic(s.bytes, offset)?.main;
  if (!main) throw new Error('Taktik tidak ditemukan di tempatnya.');
  const plain = main.every((p, i) => p === attack[i] && p === defend[i]);
  main.forEach((p, i) => {
    const v = plain || i === 0 ? CODE.get(p)! : CODED | code6(attack[i]!) | (code6(defend[i]!) << 6);
    s.bytes[offset + SECOND + i * 2] = v & 0xff;
    s.bytes[offset + SECOND + i * 2 + 1] = v >> 8;
  });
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
