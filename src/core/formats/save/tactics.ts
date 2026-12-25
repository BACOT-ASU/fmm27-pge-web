import { PLAYER_POSITIONS, readPlayer } from '../people/fixedRecords';
import { savePlayerRecord, type SaveFms } from './saveFms';
import { POSITION_GRID } from './tacticGrid';

/**
 * Taktik di save .fms (log 118, 123). Tiap taktik: penanda 0x07f4b976, nama 32 byte, 11 × u16 posisi dasar (+36),
 * 11 byte tanda (+58), 11 × u16 posisi kedua (+69), lalu data lain (opaque). Ditulis oleh 0x159f2c4 di libgame.
 * Game asli selalu menyamakan posisi kedua dengan yang dasar. Dengan `patch_libgame_formasi_oop.py` (libgame v8),
 * posisi kedua menyimpan posisi menyerang dan bertahan sekaligus:
 * bit 15 = 1 | sisi bertahan (9–11) | garis bertahan (6–8) | sisi menyerang (3–5) | garis menyerang (0–2). Kiper tetap 1.
 */
const MAGIC = [0x76, 0xb9, 0xf4, 0x07];
const NAME = 4;
const MAIN = 36;
const SECOND = 69;
const GRID = 91; // 11 × 24 titik (x, y) u16, tetap per posisi
const GRID_LEN = 96;
const SLOT_U64 = 1163; // 11 × u64 dan 11 byte per slot, arti tidak dikenal; ikut pindah seperti di 0x159baa0
const SLOT_BYTE = 1251;
const USER_PAIR_GAP = 1265; // taktik klub lalu taktik timnas milik manajer pengguna
export const SLOTS = 11;

const LINES: Record<string, number> = { D: 4, DM: 8, M: 0x10, AM: 0x20, ST: 0x40 };
const SIDES: Record<string, number> = { L: 0x80, CL: 0x100, C: 0x200, CR: 0x400, R: 0x800 };
export const LINE_ORDER = ['ST', 'AM', 'M', 'DM', 'D'] as const;
export const SIDE_ORDER = ['L', 'CL', 'C', 'CR', 'R'] as const;
const CODE = new Map<string, number>([['GK', 1]]);
for (const l of LINE_ORDER) for (const s of SIDE_ORDER) CODE.set(l + s, LINES[l]! | SIDES[s]!);
/** Label posisi seperti di Tactics game: DCL/DC/DCR semuanya DC, penyerang tengah ST (log 126). */
export const positionLabel = (p: string) => p.replace(/C[LR]$/, 'C').replace(/^STC$/, 'ST');
/** Label ditambah sisinya, untuk membedakan dua posisi berlabel sama. */
export const positionSpot = (p: string) => positionLabel(p) + (p.endsWith('CR') ? ' kanan' : p.endsWith('CL') ? ' kiri' : '');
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

/** Peran per formasi (0x182fc4c): u8 jumlah, lalu n × (11 × 3 byte peran per slot + nama taktik 26 byte); daftar klub, lalu daftar timnas. */
const ROLE_SLOT = 3;
const ROLE_NAME = SLOTS * ROLE_SLOT;
const ROLE_LEN = ROLE_NAME + 26;
const ROLE_SETS_MAX = 30;
const ROLE_MAX = 34;
const NAME_COMPARED = 10; // game hanya membandingkan 10 huruf pertama (0x1831928)

/** Akhir daftar peran yang mulai di `o` (letak jumlahnya), atau -1 kalau bukan daftar peran. */
function roleListEnd(b: Uint8Array, o: number): number {
  const n = b[o]!;
  const end = o + 1 + n * ROLE_LEN;
  if (n > ROLE_SETS_MAX || end > b.length) return -1;
  for (let p = o + 1; p < end; p += ROLE_LEN) {
    if (b[p + ROLE_NAME]! < 0x20) return -1;
    for (let k = 0; k < SLOTS; k++) if (b[p + k * ROLE_SLOT]! > ROLE_MAX) return -1;
    let k = ROLE_NAME;
    while (k < ROLE_LEN && b[p + k]! >= 0x20) k++;
    while (k < ROLE_LEN && b[p + k] === 0) k++;
    if (k < ROLE_LEN) return -1;
  }
  return end;
}

/** Letak peran untuk taktik `name` (`side` 0 = klub, 1 = timnas); -1 kalau tidak ada atau tidak ketemu tepat satu. */
export function findRoles(s: SaveFms, name: string, side: 0 | 1): number {
  const b = s.bytes;
  const key = [...new TextEncoder().encode(name)].slice(0, NAME_COMPARED);
  if (key.length < NAME_COMPARED) key.push(0);
  const found: number[] = [];
  for (let o = 0; o + ROLE_LEN < b.length; o++) {
    if (b[o] === 0 || b[o]! > ROLE_SETS_MAX || b[o + 1]! > ROLE_MAX || b[o + 1 + ROLE_NAME]! < 0x20) continue;
    const second = roleListEnd(b, o);
    if (second < 0 || roleListEnd(b, second) < 0) continue;
    const start = side ? second : o;
    let hit = -1;
    for (let k = 0; k < b[start]! && hit < 0; k++) {
      const p = start + 1 + k * ROLE_LEN;
      if (key.every((c, i) => b[p + ROLE_NAME + i] === c)) hit = p;
    }
    if (hit >= 0) found.push(hit);
  }
  return found.length === 1 ? found[0]! : -1;
}

const LINE_RANK = ['GK', 'D', 'DM', 'M', 'AM', 'ST'];
const SIDE_RANK = ['', 'R', 'L', 'CR', 'C', 'CL'];
const rank = (p: string) => {
  if (p === 'GK') return 0;
  const m = /^(ST|AM|DM|M|D)(CL|CR|C|L|R)$/.exec(p)!;
  return LINE_RANK.indexOf(m[1]!) * 10 + SIDE_RANK.indexOf(m[2]!);
};
/** Urutan slot yang dipakai game (0x159baa0): slot lama untuk tiap slot baru. */
export const slotOrder = (main: readonly string[]) => main.map((_, i) => i).sort((a, b) => rank(main[a]!) - rank(main[b]!));

/**
 * Menulis formasi dasar baru; `main[i]` = posisi baru pemain di slot i. Pemuat save mengurutkan slot menurut posisi, jadi semua
 * data per slot (taktik, susunan 11 pemain di `lineup`, peran di `roles`) dipindah dengan urutan yang sama. Peran yang tidak sah
 * untuk posisi barunya diganti game dengan peran bawaan (0x1831eac). `roles` -1 = tidak ada. Hasil: slot lama untuk tiap slot baru.
 */
export function writeBase(s: SaveFms, offset: number, main: readonly string[], lineup: number, roles: number): number[] {
  const e = formationError(main);
  if (e) throw new Error(e);
  const old = readTactic(s.bytes, offset)?.main;
  if (!old) throw new Error('Taktik tidak ditemukan di tempatnya.');
  const b = s.bytes;
  main.forEach((p, i) => {
    if (p === old[i]) return;
    const v = CODE.get(p)!;
    b[offset + MAIN + i * 2] = v & 0xff;
    b[offset + MAIN + i * 2 + 1] = v >> 8;
    [...POSITION_GRID[p]!].forEach((c, k) => { b[offset + GRID + i * GRID_LEN + k * 2] = parseInt(c, 36); b[offset + GRID + i * GRID_LEN + k * 2 + 1] = 0; });
  });
  const order = slotOrder(main);
  const move = (o: number, len: number) => {
    const from = b.slice(o, o + len * SLOTS);
    order.forEach((i, k) => b.set(from.subarray(i * len, (i + 1) * len), o + k * len));
  };
  move(offset + MAIN, 2);
  move(offset + SECOND, 2);
  move(offset + GRID, GRID_LEN);
  move(offset + SLOT_U64, 8);
  move(offset + SLOT_BYTE, 1);
  move(lineup, 4);
  if (roles >= 0) move(roles, ROLE_SLOT);
  return order;
}

/** Menyimpan ketiga formasi sekaligus; urutannya = slot sebelum disimpan. Dasar yang tidak berubah tidak ditulis. */
export function writeFormations(s: SaveFms, offset: number, f: { base: readonly string[]; attack: readonly string[]; defend: readonly string[] }, lineup: number, roles: number): void {
  const e = formationError(f.base) ?? formationError(f.attack) ?? formationError(f.defend);
  if (e) throw new Error(e);
  const same = readTactic(s.bytes, offset)?.main.join() === f.base.join();
  if (!same && lineup < 0) throw new Error('Susunan 11 pemain tidak ditemukan, jadi formasi dasar tidak bisa diubah.');
  const order = same ? f.base.map((_, i) => i) : writeBase(s, offset, f.base, lineup, roles);
  writePhases(s, offset, order.map((i) => f.attack[i]!), order.map((i) => f.defend[i]!));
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
 * kiper, dan paling cocok dengan posisi `main`. null kalau tidak ada atau seri. `offset` = letaknya, -1 kalau ada beberapa salinan.
 */
export function findLineup(s: SaveFms, squad: readonly number[], main: readonly string[]): { offset: number; players: number[] } | null {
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
  let offset = -1;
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
    if (score > top) { top = score; best = run; tie = false; offset = o; }
    else if (score === top && best?.join() === run.join()) offset = -1;
    else if (score === top) tie = true;
  }
  return tie || !best ? null : { offset, players: best };
}
