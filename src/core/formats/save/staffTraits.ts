import type { SaveFms } from './saveFms';

/**
 * Trait yang bisa diajarkan staf ("Trainable Player Traits", log 117).
 * Tabel di save: `u32 N` + N × u64, urut nomor pelatih (coachIndex); tiap bit = satu trait (0x1882f78 di libgame).
 */
export type TraitType = 'Dribbling' | 'Movement' | 'Passing' | 'Finishing' | 'Defending' | 'Mental' | 'Playing Style';
export interface StaffTrait { bit: number; name: string; type: TraitType; advanced: boolean }

/**
 * Bit yang pernah diberikan game ke staf (2.575 pelatih di save contoh). Bit lain tidak disentuh.
 * Nama: VERIFIED hanya bit 19 (layar game, Nova Arianto). Sisanya LIKELY: urutan trait FM yang umum, cocok dengan
 * nomor jenis dari 0x188f3f4 dan tanda sulit dari 0x188fba8, tetapi teks game (eng.lng) belum dibaca.
 */
const T = (bit: number, type: TraitType, name: string, advanced = false): StaffTrait => ({ bit, name, type, advanced });
/** Bit yang namanya sudah dicocokkan dengan layar game. */
export const VERIFIED_TRAIT_BITS: readonly number[] = [19];
export const STAFF_TRAITS: readonly StaffTrait[] = [
  T(3, 'Movement', 'Gets Into Opposition Area'),
  T(4, 'Movement', 'Moves Into Channels', true),
  T(5, 'Movement', 'Gets Forward Whenever Possible'),
  T(6, 'Passing', 'Plays Short Simple Passes'),
  T(7, 'Passing', 'Tries Killer Balls Often'),
  T(8, 'Finishing', 'Shoots From Distance'),
  T(9, 'Finishing', 'Shoots With Power'),
  T(10, 'Finishing', 'Places Shots'),
  T(11, 'Finishing', 'Curls Ball', true),
  T(12, 'Finishing', 'Likes To Round Keeper'),
  T(13, 'Movement', 'Likes To Try To Break Offside Trap', true),
  T(14, 'Finishing', 'Uses Outside Of Foot', true),
  T(15, 'Defending', 'Marks Opponent Tightly'),
  T(16, 'Mental', 'Winds Up Opponents'),
  T(17, 'Mental', 'Argues With Officials'),
  T(19, 'Playing Style', 'Comes Deep To Get Ball'),
  T(20, 'Passing', 'Plays One-Twos', true),
  T(21, 'Finishing', 'Likes To Lob Keeper', true),
  T(22, 'Playing Style', 'Dictates Tempo'),
  T(23, 'Finishing', 'Attempts Overhead Kicks', true),
  T(24, 'Playing Style', 'Looks For Pass Rather Than Attempting To Score'),
  T(25, 'Passing', 'Plays No Through Balls'),
  T(26, 'Playing Style', 'Stops Play'),
  T(30, 'Playing Style', 'Dwells On Ball'),
  T(31, 'Movement', "Arrives Late In Opponent's Area", true),
  T(32, 'Playing Style', 'Tries To Play Way Out Of Trouble', true),
  T(33, 'Movement', 'Stays Back At All Times'),
  T(34, 'Playing Style', 'Avoids Using Weaker Foot'),
  T(35, 'Playing Style', 'Tries Tricks'),
  T(36, 'Finishing', 'Tries Long Range Free Kicks', true),
  T(37, 'Defending', 'Dives Into Tackles'),
  T(38, 'Defending', 'Does Not Dive Into Tackles'),
  T(41, 'Mental', 'Gets Crowd Going'),
  T(42, 'Finishing', 'Tries First Time Shots', true),
  T(43, 'Passing', 'Tries Long Range Passes'),
  T(44, 'Playing Style', 'Likes Ball Played Into Feet', true),
  T(45, 'Finishing', 'Hits Free Kicks With Power', true),
  T(46, 'Dribbling', 'Likes To Beat Opponent Repeatedly'),
  T(47, 'Passing', 'Likes To Switch Ball To Other Flank', true),
];
/** Dipakai game untuk staf, tetapi namanya belum diketahui: tetap disimpan apa adanya. */
export const UNNAMED_TRAIT_BITS: readonly number[] = [51, 52, 55, 56, 59, 60, 63];

const KNOWN = [...STAFF_TRAITS.map((t) => t.bit), ...UNNAMED_TRAIT_BITS].reduce((m, b) => m | (1n << BigInt(b)), 0n);
const ALLOWED_LO = Number(KNOWN & 0xffffffffn);
const ALLOWED_HI = Number(KNOWN >> 32n);
const u32 = (b: Uint8Array, o: number) => (b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16) | (b[o + 3]! << 24)) >>> 0;
const SPARE = 60;

/** Offset `u32 N`, atau −1 kalau tidak ketemu tepat satu. */
export function findStaffTraits(s: SaveFms): number {
  const b = s.bytes;
  const least = s.people.reduce((m, r) => Math.max(m, r.coachIndex), -1) + 1;
  if (least < 1) return -1;
  let found = -1;
  for (let o = 0; o + 4 + least * 8 <= b.length; o++) {
    if (b[o + 2] !== 0 || b[o + 3] !== 0) continue;
    const n = u32(b, o);
    if (n < least || n > least + SPARE || o + 4 + n * 8 > b.length) continue;
    let k = 0;
    let filled = 0;
    for (; k < n; k++) {
      const lo = u32(b, o + 4 + k * 8);
      const hi = u32(b, o + 8 + k * 8);
      if ((lo & ~ALLOWED_LO) !== 0 || (hi & ~ALLOWED_HI) !== 0) break;
      if (lo || hi) filled++;
    }
    if (k < n || filled < n * 0.8) continue;
    if (found >= 0) return -1;
    found = o;
  }
  return found;
}

function at(s: SaveFms, table: number, person: number): number {
  const c = s.people[person]?.coachIndex ?? -1;
  if (table < 0 || c < 0 || c >= u32(s.bytes, table)) throw new Error('Orang ini tidak punya daftar trait staf.');
  return table + 4 + c * 8;
}

export function readStaffTraits(s: SaveFms, table: number, person: number): number[] {
  const o = at(s, table, person);
  return Array.from({ length: 64 }, (_, bit) => bit).filter((bit) => (s.bytes[o + (bit >> 3)]! >> (bit & 7)) & 1);
}

/** Menulis trait di STAFF_TRAITS; bit lain milik staf itu tidak berubah. */
export function writeStaffTraits(s: SaveFms, table: number, person: number, bits: Iterable<number>): void {
  const o = at(s, table, person);
  const want = new Set(bits);
  for (const bit of want) if (!STAFF_TRAITS.some((t) => t.bit === bit) && !UNNAMED_TRAIT_BITS.includes(bit)) throw new Error(`Trait ${bit} tidak dikenal`);
  for (const { bit } of STAFF_TRAITS) {
    const i = o + (bit >> 3);
    const m = 1 << (bit & 7);
    s.bytes[i] = want.has(bit) ? s.bytes[i]! | m : s.bytes[i]! & ~m;
  }
}
