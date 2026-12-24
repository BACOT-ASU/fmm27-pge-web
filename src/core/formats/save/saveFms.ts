import { FormatError } from '../../binary/cursor';
import { PLAYER_LEN } from '../people/fixedRecords';
import { parsePerson, type PersonRecord } from '../people/peopleDat';

/**
 * File save karier FMM27 (`.fms`). Spesifikasi: research/format_specs/save_fms.md, acuan Python: scripts/save/riset_save_fms.py.
 * VERIFIED pada save asli (Bacad 24 Des 2026): tidak terenkripsi, tanpa checksum (uji Pace 8 → 20 tampil di game).
 * Bagian yang dibaca:
 *   - daftar nama: u32 jumlah + string (u32 panjang + UTF-8), sesudah header teks (posisinya dicari: findNameList);
 *   - orang: FF×8 + u32 N + 1 byte + N record format people.dat (field pertama = nomor urut);
 *   - pemain: FF×8 + u32 N + N × (82 byte players.dat; u32 di offset 78 = k, lalu k × 19 byte);
 *   - indeks nama: 3 tabel FF×8 + u32 N + N × 16 byte (Surname, FirstName, CommonName); u32 pertama = index daftar nama.
 * Semua bagian lain = opaque. Edit hanya menimpa byte di tempat (ukuran file tidak berubah).
 */
/** Posisi jumlah nama di save Gresik (Bacad). Bergantung panjang teks header (nama klub dll.) → dicari, ini hanya contoh. */
export const NAMES_COUNT_OFFSET_SAMPLE = 826;
export const PLAYER_EXT_LEN = 19;
const FF8 = (b: Uint8Array, p: number) => {
  for (let k = 0; k < 8; k++) if (b[p + k] !== 0xff) return false;
  return true;
};
const td = new TextDecoder('utf-8', { fatal: false });

export interface SavePerson extends PersonRecord {
  /** Offset record di file. */
  offset: number;
}

export interface SaveFms {
  bytes: Uint8Array;
  names: string[];
  people: SavePerson[];
  /** Offset record pemain ke-i di file (82 byte pertama = format players.dat). */
  playerOffsets: number[];
  surname: Int32Array;
  firstName: Int32Array;
  commonName: Int32Array;
  /** Index orang manajer pengguna (UID 0xFFFFFFFF) atau −1. */
  userManager: number;
}

function u32(b: Uint8Array, p: number): number {
  return (b[p]! | (b[p + 1]! << 8) | (b[p + 2]! << 16) | (b[p + 3]! << 24)) >>> 0;
}

export interface SaveParseOptions {
  /** Jumlah nama minimum (default 1000). Untuk fixture sintetis kecil. */
  minNames?: number;
  /** Jumlah minimum tabel Surname/FirstName/CommonName (default 20000/10000/3000, pola editor FMM27 lain). */
  minNameTables?: [number, number, number];
}

function findNameTables(b: Uint8Array, from: number, mins: [number, number, number]): [number, number, number, number, number, number] {
  const n = b.length;
  for (let i = from; i < n - 12; i++) {
    if (b[i] !== 0xff || !FF8(b, i)) continue;
    const c1 = u32(b, i + 8);
    if (c1 <= mins[0] || c1 >= 120000) continue;
    const n1 = i + 12 + c1 * 16;
    if (n1 + 12 > n || !FF8(b, n1)) continue;
    const c2 = u32(b, n1 + 8);
    if (c2 <= mins[1] || c2 >= 90000) continue;
    const n2 = n1 + 12 + c2 * 16;
    if (n2 + 12 > n || !FF8(b, n2)) continue;
    const c3 = u32(b, n2 + 8);
    if (c3 <= mins[2] || c3 >= 50000 || n2 + 12 + c3 * 16 > n) continue;
    return [i + 12, c1, n1 + 12, c2, n2 + 12, c3];
  }
  throw new FormatError('Tabel indeks nama (Surname/FirstName/CommonName) tidak ditemukan', from);
}

function readIndexTable(b: Uint8Array, start: number, count: number): Int32Array {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const out = new Int32Array(count);
  for (let k = 0; k < count; k++) out[k] = dv.getInt32(start + 16 * k, true);
  return out;
}

/**
 * Cari awal daftar nama: posisi u32 jumlah N sehingga N string (u32 panjang ≤ 200 + teks) berakhir tepat di FF×8
 * (penanda tabel orang). Header berisi teks bervariasi (nama klub, negara, versi), jadi posisinya tidak tetap
 * (editor lain memakai 810; save Gresik 826).
 */
export function findNameList(b: Uint8Array, maxStart = 8192, minNames = 1000): number {
  for (let s = 16; s < Math.min(maxStart, b.length - 8); s++) {
    const n = u32(b, s);
    if (n < minNames || n > 2_000_000) continue;
    let p = s + 4;
    let ok = true;
    for (let k = 0; k < n; k++) {
      if (p + 4 > b.length) { ok = false; break; }
      const len = u32(b, p);
      if (len > 200) { ok = false; break; }
      p += 4 + len;
    }
    if (ok && p + 12 <= b.length && FF8(b, p)) return s;
  }
  throw new FormatError('Daftar nama tidak ditemukan — bukan save FMM27?', 0);
}

/** Baca save. `bytes` dipakai langsung (tidak disalin); edit menimpa isinya. */
export function parseSaveFms(bytes: Uint8Array, opts: SaveParseOptions = {}): SaveFms {
  const b = bytes;
  let p = findNameList(b, 8192, opts.minNames ?? 1000);
  const nNames = u32(b, p);
  p += 4;
  const names: string[] = new Array<string>(nNames);
  for (let k = 0; k < nNames; k++) {
    const len = u32(b, p);
    if (len > 1000 || p + 4 + len > b.length) throw new FormatError(`Nama ke-${k} rusak`, p);
    names[k] = td.decode(b.subarray(p + 4, p + 4 + len));
    p += 4 + len;
  }
  if (!FF8(b, p)) throw new FormatError('Penanda tabel orang (FF×8) tidak ada sesudah daftar nama', p);
  const nPeople = u32(b, p + 8);
  p += 13; // FF×8 + u32 + 1 byte
  const people: SavePerson[] = [];
  let userManager = -1;
  for (let k = 0; k < nPeople; k++) {
    const r = parsePerson(b, p, k);
    people.push({ ...r, offset: p });
    if (r.uid === 0xffffffff) userManager = k;
    p += r.raw.length;
  }
  if (!FF8(b, p)) throw new FormatError('Penanda tabel pemain (FF×8) tidak ada sesudah tabel orang', p);
  const nPlayers = u32(b, p + 8);
  p += 12;
  const playerOffsets: number[] = [];
  for (let k = 0; k < nPlayers; k++) {
    if (u32(b, p) !== k) throw new FormatError(`Nomor urut pemain ${u32(b, p)}, harusnya ${k}`, p);
    const ext = u32(b, p + 78);
    if (ext > 50) throw new FormatError(`Tambahan record pemain ${ext} tidak wajar`, p + 78);
    playerOffsets.push(p);
    p += PLAYER_LEN + PLAYER_EXT_LEN * ext;
  }
  const [s0, c1, s1, c2, s2, c3] = findNameTables(b, p, opts.minNameTables ?? [20000, 10000, 3000]);
  return {
    bytes: b, names, people, playerOffsets,
    surname: readIndexTable(b, s0, c1), firstName: readIndexTable(b, s1, c2), commonName: readIndexTable(b, s2, c3),
    userManager,
  };
}

function nameVia(s: SaveFms, table: Int32Array, idx: number): string {
  if (idx < 0 || idx >= table.length) return '';
  const k = table[idx]!;
  return k >= 0 && k < s.names.length ? s.names[k]! : '';
}

/** Nama tampilan: nama umum kalau ada, kalau tidak nama depan + belakang. */
export function savePersonName(s: SaveFms, i: number): string {
  const r = s.people[i]!;
  const common = r.common >= 0 ? nameVia(s, s.commonName, r.common) : '';
  if (common) return common;
  const first = r.first !== 0xffffffff ? nameVia(s, s.firstName, r.first) : '';
  return `${first} ${nameVia(s, s.surname, r.second)}`.trim();
}

/** 82 byte record pemain (salinan, format players.dat) untuk orang ke-i, atau null kalau bukan pemain. */
export function savePlayerRecord(s: SaveFms, i: number): Uint8Array | null {
  const pi = s.people[i]!.playerIndex;
  if (pi < 0 || pi >= s.playerOffsets.length) return null;
  const o = s.playerOffsets[pi]!;
  return s.bytes.slice(o, o + PLAYER_LEN);
}

/** Timpa 82 byte record pemain orang ke-i. Byte 0–7 dan 78–81 (nomor urut, ID, jumlah tambahan) dijaga. */
export function writeSavePlayerRecord(s: SaveFms, i: number, rec: Uint8Array): void {
  if (rec.length !== PLAYER_LEN) throw new Error(`Record pemain harus ${PLAYER_LEN} byte`);
  const pi = s.people[i]!.playerIndex;
  if (pi < 0) throw new Error('Orang ini bukan pemain');
  const o = s.playerOffsets[pi]!;
  s.bytes.set(rec.subarray(8, 78), o + 8);
}

/** Timpa record orang ke-i dengan versi tambalan (panjang wajib sama). */
export function writeSavePerson(s: SaveFms, i: number, r: PersonRecord): void {
  const old = s.people[i]!;
  if (r.raw.length !== old.raw.length) throw new Error('Panjang record orang berubah');
  if (r.uid !== old.uid) throw new Error('UID orang tidak boleh diubah');
  s.bytes.set(r.raw, old.offset);
  s.people[i] = { ...r, raw: s.bytes.subarray(old.offset, old.offset + r.raw.length), offset: old.offset };
}
