/**
 * Role pemain di taktik (log 129). Nomor role = byte pertama tiap slot di daftar peran (`findRoles`).
 * Posisi sah tiap nomor: hasil emulasi `0x1832c0c` libgame 27.1.0 (VERIFIED). Nama: 8 dari foto Tactics (VERIFIED); lainnya dari
 * atribut utama role di kode game (`0x1835754`) dicocokkan dengan daftar role FMM (LIKELY); `guess` = belum pasti.
 * Singkatan: SK WB BPD DLP RP AP IF AF dari foto, lainnya dari daftar role FMM atau huruf depan namanya (belum dicek di game).
 */
import type { SaveFms } from './saveFms';
import { SLOTS } from './tactics';

export interface TacticRole { id: number; short: string; name: string; guess?: true }
const guess = true as const;
const LIST: TacticRole[] = [
  { id: 0, short: 'GK', name: 'Goalkeeper' }, { id: 1, short: 'SK', name: 'Sweeper Keeper' },
  { id: 2, short: 'CD', name: 'Central Defender' }, { id: 5, short: 'LD', name: 'Limited Defender' }, { id: 6, short: 'BPD', name: 'Ball Playing Defender' },
  { id: 7, short: 'S', name: 'Sweeper', guess }, { id: 26, short: 'L', name: 'Libero' }, { id: 8, short: 'WCB', name: 'Wide Centre Back', guess },
  { id: 3, short: 'FB', name: 'Full Back' }, { id: 4, short: 'WB', name: 'Wing Back' }, { id: 28, short: 'CWB', name: 'Complete Wing Back' },
  { id: 29, short: 'IWB', name: 'Inverted Wing Back' }, { id: 30, short: 'NFB', name: 'No-Nonsense Full Back', guess },
  { id: 32, short: 'A', name: 'Anchor', guess }, { id: 31, short: 'DM', name: 'Defensive Midfielder', guess },
  { id: 14, short: 'CM', name: 'Central Midfielder' }, { id: 15, short: 'DLP', name: 'Deep Lying Playmaker' }, { id: 16, short: 'BWM', name: 'Ball Winning Midfielder' },
  { id: 17, short: 'BBM', name: 'Box To Box Midfielder' }, { id: 34, short: 'RP', name: 'Roaming Playmaker' }, { id: 18, short: 'AP', name: 'Advanced Playmaker' },
  { id: 9, short: 'WM', name: 'Wide Midfielder' }, { id: 10, short: 'W', name: 'Winger' }, { id: 11, short: 'IW', name: 'Inverted Winger', guess }, { id: 12, short: 'DW', name: 'Defensive Winger' },
  { id: 13, short: 'IF', name: 'Inside Forward' }, { id: 33, short: 'AM', name: 'Attacking Midfielder' }, { id: 27, short: 'SS', name: 'Shadow Striker' }, { id: 25, short: 'T', name: 'Trequartista' },
  { id: 19, short: 'P', name: 'Poacher' }, { id: 20, short: 'TM', name: 'Target Man' }, { id: 21, short: 'DLF', name: 'Deep Lying Forward' }, { id: 22, short: 'AF', name: 'Advanced Forward' },
  { id: 23, short: 'CF', name: 'Complete Forward' }, { id: 24, short: 'DF', name: 'Defensive Forward' },
];
const WIDE: Record<string, number[]> = { D: [3, 4, 28, 29, 30], DM: [4, 28], M: [9, 10, 11, 12], AM: [10, 11, 13, 18], ST: [13, 22, 24] };
const CENTRE: Record<string, number[]> = {
  D: [2, 5, 6, 7, 26], DM: [15, 16, 17, 31, 32, 34], M: [14, 15, 16, 17, 18, 31, 34], AM: [18, 25, 27, 33], ST: [19, 20, 21, 22, 23, 24, 25],
};

/** Nomor role yang sah di posisi `p`. */
export function validRoles(p: string): number[] {
  if (p === 'GK') return [0, 1];
  const m = /^(ST|AM|DM|M|D)(CL|CR|C|L|R)$/.exec(p)!;
  if (!m[2]!.startsWith('C')) return WIDE[m[1]!]!;
  return m[1] === 'D' && m[2] !== 'C' ? [...CENTRE.D!, 8] : CENTRE[m[1]!]!;
}
/** Pilihan role untuk posisi `p`, urut daftar nama. */
export const roleOptions = (p: string): TacticRole[] => LIST.filter((r) => validRoles(p).includes(r.id));

/** Sebelas nomor role mulai `at` (hasil `findRoles`), urut slot taktik. */
export const readRoles = (s: SaveFms, at: number): number[] => Array.from({ length: SLOTS }, (_, i) => s.bytes[at + i * 3]!);

/** Tulis role yang berubah; role harus sah di `main[i]`. Byte kedua (pilihan tambahan role lama) dikembalikan ke 0. */
export function writeRoles(s: SaveFms, at: number, main: readonly string[], roles: readonly number[]): void {
  const old = readRoles(s, at);
  if (roles.length !== SLOTS || main.length !== SLOTS) throw new Error('Role harus 11.');
  roles.forEach((r, i) => { if (r !== old[i] && !validRoles(main[i]!).includes(r)) throw new Error(`Role ${r} tidak ada di posisi ${main[i]}.`); });
  roles.forEach((r, i) => { if (r !== old[i]) s.bytes.set([r, 0], at + i * 3); });
}
