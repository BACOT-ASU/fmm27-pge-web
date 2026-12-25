import type { Arrow } from './arrows';
import { FormatError } from '../../binary/cursor';
import { dayYearToIso, isoToDayYear, PLAYER_LEN, readPlayer, writePlayer } from '../people/fixedRecords';
import { parsePerson, withPerson, type PersonRecord } from '../people/peopleDat';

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

// ---------------------------------------------------------------- hubungan di lapangan (kekompakan pasangan pemain)
/**
 * Tabel kekompakan: u32 N + N × (u32 orang A, u32 orang B, u16 nilai 0–100). Garis di layar Tactics: 36–39 kuning, ≥83 hijau
 * (VERIFIED 10/10 garis, log 101). Dicari dari belakang tabel nama; harus tepat satu calon yang memuat pemain klub manajer.
 */
/**
 * Tanggal di dalam karier (YYYY-MM-DD) dari kepala save: 3 teks nama klub, 8 byte, 3 teks nama negara, 8 byte, lalu
 * u16 hari ke- (0 = 1 Januari, 9 bit bawah) dan u16 tahun. null kalau susunannya lain.
 */
export function readGameDate(b: Uint8Array): string | null {
  let p = 0;
  for (let k = 0; k < 6; k++) {
    if (p + 4 > b.length) return null;
    const n = u32(b, p);
    if (n > 200) return null;
    p += 4 + n + (k % 3 === 2 ? 8 : 0);
  }
  if (p + 4 > b.length) return null;
  const day = (b[p]! | (b[p + 1]! << 8)) & 0x1ff;
  const year = b[p + 2]! | (b[p + 3]! << 8);
  return day < 366 && year >= 2020 && year < 2200 ? dayYearToIso(day, year) : null;
}

/** Umur (tahun penuh) pada tanggal `today`; keduanya YYYY-MM-DD. */
export const ageOn = (born: string, today: string): number => Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - (today.slice(5) < born.slice(5) ? 1 : 0);

/** Ganti tanggal lahir (YYYY-MM-DD) orang ke-i; hanya 4 byte record orang yang berubah. */
export function writeSaveBirthday(s: SaveFms, i: number, iso: string): void {
  const { day, year } = isoToDayYear(iso);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || year < 1900 || year > 2100 || dayYearToIso(day, year) !== iso) throw new Error('Tanggal lahir tidak valid.');
  writeSavePerson(s, i, withPerson(s.people[i]!, { dobDay: day, dobYear: year }));
}

export const CHEMISTRY_MAX = 99;
const CHEM_LEN = 10;
export interface ChemistryPair { a: number; b: number; value: number }

function chemistryAt(s: SaveFms, o: number): ChemistryPair[] | null {
  const b = s.bytes;
  const n = u32(b, o);
  if (n < 3 || n > 20000 || o + 4 + n * CHEM_LEN > b.length) return null;
  const out: ChemistryPair[] = [];
  const seen = new Set<number>();
  for (let k = 0; k < n; k++) {
    const p = o + 4 + k * CHEM_LEN;
    const x = u32(b, p);
    const y = u32(b, p + 4);
    const value = b[p + 8]! | (b[p + 9]! << 8);
    if (x === y || value > 100 || x >= s.people.length || y >= s.people.length) return null;
    if (s.people[x]!.playerIndex < 0 || s.people[y]!.playerIndex < 0) return null;
    const key = Math.min(x, y) * 0x200000 + Math.max(x, y);
    if (seen.has(key)) return null;
    seen.add(key);
    out.push({ a: x, b: y, value });
  }
  return out;
}

/** Offset tabel kekompakan, atau −1 kalau tidak ada / tidak unik. */
export function findChemistry(s: SaveFms): number {
  const club = s.userManager >= 0 ? s.people[s.userManager]!.clubIndex : -1;
  if (club < 0) return -1;
  const from = s.playerOffsets.length ? s.playerOffsets[s.playerOffsets.length - 1]! + PLAYER_LEN : 0;
  let found = -1;
  for (let o = from; o + 34 <= s.bytes.length; o++) {
    if (s.bytes[o + 3] !== 0 || s.bytes[o + 2] !== 0) continue;
    const pairs = chemistryAt(s, o);
    if (!pairs || !pairs.some((p) => s.people[p.a]!.clubIndex === club && s.people[p.b]!.clubIndex === club)) continue;
    if (found >= 0) return -1;
    found = o;
  }
  return found;
}

export function readChemistry(s: SaveFms, offset: number): ChemistryPair[] {
  const r = chemistryAt(s, offset);
  if (!r) throw new FormatError('Tabel kekompakan tidak terbaca', offset);
  return r;
}

/** Peringkat tiap posisi untuk urutan pasangan (urutan PLAYER_POSITIONS); lihat orderPair. */
const PAIR_RANK = [3, 0, 3, 0, 3, 3, 2, 4, 2, 1, 5, 1, 6, 3, 3];
const PAIR_POSITION_MIN = 15;

function pairRank(s: SaveFms, i: number): number {
  const rec = savePlayerRecord(s, i);
  if (!rec) return 3;
  const { positions } = readPlayer(rec);
  const floor = Math.min(PAIR_POSITION_MIN, Math.max(...positions));
  const ranks = PAIR_RANK.filter((_, k) => positions[k]! >= floor);
  return ranks.reduce((a, r) => a + r, 0) / ranks.length;
}

/**
 * Urutan pasangan menentukan garis di layar Tactics (0x1839ab4, VERIFIED log 115): sayap→striker digambar, striker→sayap tidak;
 * begitu juga bek tengah→gelandang dan sayap→gelandang serang. Pemain yang lebih ke tengah-depan ditaruh kedua.
 */
export function orderPair(s: SaveFms, a: number, b: number): [number, number] {
  return pairRank(s, a) > pairRank(s, b) ? [b, a] : [a, b];
}

/** Ubah/tambah nilai pasangan; urutan a-b ditulis seperti masukan (lihat `orderPair`). Pasangan baru ditambah di ujung tabel (isi sesudahnya bergeser; `s.bytes` diganti). */
export function setChemistry(s: SaveFms, offset: number, changes: ChemistryPair[]): void {
  const pairs = readChemistry(s, offset);
  const oldEnd = offset + 4 + pairs.length * CHEM_LEN;
  const at = new Map(pairs.map((p) => [`${Math.min(p.a, p.b)}-${Math.max(p.a, p.b)}`, p]));
  for (const c of changes) {
    if (c.a === c.b || !(c.value >= 0 && c.value <= 100)) throw new Error('Nilai hubungan harus 0–100');
    if (s.people[c.a]!.playerIndex < 0 || s.people[c.b]!.playerIndex < 0) throw new Error('Hubungan hanya untuk pemain');
    const key = `${Math.min(c.a, c.b)}-${Math.max(c.a, c.b)}`;
    const old = at.get(key);
    if (old) Object.assign(old, c);
    else {
      const p = { ...c };
      at.set(key, p);
      pairs.push(p);
    }
  }
  const block = new Uint8Array(4 + pairs.length * CHEM_LEN);
  const dv = new DataView(block.buffer);
  dv.setUint32(0, pairs.length, true);
  pairs.forEach((p, k) => {
    dv.setUint32(4 + k * CHEM_LEN, p.a, true);
    dv.setUint32(8 + k * CHEM_LEN, p.b, true);
    dv.setUint16(12 + k * CHEM_LEN, p.value, true);
  });
  if (offset + block.length === oldEnd) {
    s.bytes.set(block, offset);
    return;
  }
  const out = new Uint8Array(s.bytes.length - (oldEnd - offset) + block.length);
  out.set(s.bytes.subarray(0, offset), 0);
  out.set(block, offset);
  out.set(s.bytes.subarray(oldEnd), offset + block.length);
  s.bytes = out;
}

// ---------------------------------------------------------------- "Influence on squad"
/**
 * Tepat setelah tabel kekompakan: u16 klub, u8 N, N × 24 byte (u32 orang, i16 skor, u16 ?, u32 tanda, u32 hierarki, u32 grup, u32 alasan).
 * Tanda menyala kalau atribut >= 16 (VERIFIED 60/60 pemain, log 101): bit 2 Professionalism, 3 Determination, 4 Work Rate, 13 Loyalty.
 * Isi tabel dihitung ulang game tiap halaman Player Relationships dibuka (log 107): mengubah tabelnya saja tidak cukup.
 */
export const INFLUENCE_PERSONALITY = { professionalism: 5, determination: 2, loyalty: 3 } as const;
const INFLUENCE_MIN = 16;

/** Isi tabel pengaruh: orang → offset record. Berisi tim utama + tim reserve/youth klub manajer. */
export function clubMembers(s: SaveFms, chem: number): Map<number, number> {
  const out = new Map<number, number>();
  if (chem < 0) return out;
  const o = chem + 4 + u32(s.bytes, chem) * CHEM_LEN;
  if ((s.bytes[o]! | (s.bytes[o + 1]! << 8)) !== s.people[s.userManager]?.clubIndex) return out;
  for (let k = 0; k < s.bytes[o + 2]!; k++) {
    const p = o + 3 + k * 24;
    const i = u32(s.bytes, p);
    if ((s.people[i]?.playerIndex ?? -1) >= 0) out.set(i, p);
  }
  return out;
}

/** Offset record pengaruh orang i, atau −1. `chem` = hasil findChemistry. */
export function findInfluence(s: SaveFms, chem: number, i: number): number {
  return clubMembers(s, chem).get(i) ?? -1;
}

/** Semua pasangan di antara `members` diberi nilai CHEMISTRY_MAX. Mengembalikan jumlah pasangan. */
export function bondAll(s: SaveFms, chem: number, members: number[]): number {
  const pairs: ChemistryPair[] = [];
  members.forEach((a, k) => members.slice(k + 1).forEach((c) => {
    const [x, y] = orderPair(s, a, c);
    pairs.push({ a: x, b: y, value: CHEMISTRY_MAX });
  }));
  setChemistry(s, chem, pairs);
  return pairs.length;
}

/**
 * Samakan tanda pengaruh dengan atribut pemain, seperti hitungan game (0x192f204, log 107). False kalau pemain tidak ada di tabel.
 * Tanda yang bergantung data lain (11 lama di klub, 16 kapten, 8, 9) dibiarkan.
 */
export function syncInfluence(s: SaveFms, chem: number, i: number): boolean {
  const p = findInfluence(s, chem, i);
  const rec = savePlayerRecord(s, i);
  if (p < 0 || !rec) return false;
  const f = influenceFlags(u32(s.bytes, p + 8), s.people[i]!.personality, readPlayer(rec).attrs.work_rate!);
  new DataView(s.bytes.buffer, s.bytes.byteOffset).setUint32(p + 8, f, true);
  return true;
}

function influenceFlags(f: number, pers: ArrayLike<number>, wr: number): number {
  const [ambition, determination, loyalty, professionalism, temperament] = [pers[1]!, pers[2]!, pers[3]!, pers[5]!, pers[7]!];
  const hi = (v: number) => v >= INFLUENCE_MIN;
  const on: [number, boolean][] = [
    [1, professionalism <= 5], [2, hi(professionalism)], [3, hi(determination)], [4, hi(wr)],
    [10, hi(loyalty) && hi(professionalism) && hi(temperament)], [12, hi(ambition)], [13, hi(loyalty)],
    [14, professionalism >= 6 && professionalism <= 9], [15, hi(loyalty) && hi(professionalism) && hi(ambition)],
  ];
  if (!hi(ambition)) on.push([6, false]);
  if (!hi(temperament)) on.push([5, false]);
  if (hi(wr)) on.push([7, false]);
  for (const [bit, v] of on) f = v ? f | (1 << bit) : f & ~(1 << bit);
  return f >>> 0;
}

export const INFLUENCE_ROWS = ['Professionalism', 'Work Rate', 'Determination', 'Morale', 'Loyalty'] as const;

/** Isian editor yang belum disimpan; panahnya dihitung seolah sudah diterapkan. */
export interface InfluenceDraft { personality: number[]; workRate: number; leadership: number; positions: number[] }

/**
 * Nilai 5 panah "Influence on squad" menurut rumus game (0x193fa68), dari tanda + hierarki di tabel + atribut.
 * Berlaku untuk tim utama dan pemain yang tidak sedang bermasalah. Cocok dengan foto Yudo & Anam (log 107).
 */
export function influenceValues(s: SaveFms, chem: number, i: number, draft?: InfluenceDraft): number[] | null {
  const at = findInfluence(s, chem, i);
  const rec = savePlayerRecord(s, i);
  if (at < 0 || !rec) return null;
  const saved = readPlayer(rec);
  const positions = draft?.positions ?? saved.positions;
  const lead = (draft?.leadership ?? saved.attrs.leadership!) >= 15;
  const f = draft ? influenceFlags(u32(s.bytes, at + 8), draft.personality, draft.workRate) : u32(s.bytes, at + 8);
  const h = u32(s.bytes, at + 12);
  const core = (u32(s.bytes, at + 16) & 16) !== 0;
  const [P, N] = h & 2 ? [4, -8] : h & 4 ? [2, -4] : [0.5, -0.75];
  const b = (k: number) => ((f >>> k) & 1) === 1;
  const t = Math.trunc;
  let prof = b(2) ? t(3 * P) : b(1) ? t(5 * N) : 0;
  let wr = b(4) ? t((b(8) ? 2 : b(10) ? 3 : 5) * P) : 0;
  if (b(7)) wr += t(3 * N);
  const det = b(3) ? t(3 * P) : 0;
  let mor = b(5) ? t(5 * P) : lead ? t(P) : 0;
  if (core && (b(5) || lead)) mor += t(P);
  mor += h & 2 ? t(P) : h & 4 ? t(P / 2) : 0;
  if (b(6)) mor += t(3 * N);
  if (b(9)) { mor += t(5 * N); prof += t(3 * N); }
  if (b(8)) mor += t(N);
  if (b(10)) mor += t(3 * N);
  if (b(11)) mor += t(P);
  if (b(15)) wr += t(P);
  else if (b(11) && b(7)) wr += t(N);
  const long = b(11) || b(15);
  let loy = 0;
  if (b(12)) {
    if (b(13)) loy = t((long ? P : N) * 0.5);
    else if (b(6)) loy = t(5 * N);
    else if (long) loy = b(8) ? t(N * 0.5) : 0;
    else loy = t(h === 8 ? N : 2 * N);
  } else if (b(13)) {
    if (h & 2) mor += t((long ? 5 : 3) * P);
    else if (h & 4) mor += t((long ? 3 : 2) * P);
    loy = t((long ? 2 : 1) * P) + (core ? t(P) : 0);
  } else if (b(11)) loy = t(core ? P : P * 0.5);
  let v = [prof, wr, det, mor, loy];
  if (b(16)) v = v.map((x) => t(x * 1.25)); // kapten / tokoh klub
  if (positions[0]! >= 15 || positions[3]! >= 15) v[1] = t(v[1]! * 0.35 + 1e-6); // GK & DC
  for (const k of [3, 4]) if (v[k]! >= 1) v[k] = t(v[k]! / 2);
  const cap = h & 2 ? 20 : h & 4 ? 15 : 10;
  return v.map((x) => (x === 1 ? 0 : Math.max(-cap, Math.min(cap, x)) + 0));
}

/** Panah di layar untuk satu nilai. Pergeseran −2 = liga Gresik (VERIFIED 2 pemain); liga lain bisa beda 1–3. */
export function influenceArrow(v: number): Arrow {
  if (v < -5) return 'merah';
  if (v < 0) return 'merah miring';
  if (v < 2) return 'oranye';
  return v < 4 ? 'kuning-hijau' : v < 8 ? 'hijau miring' : 'hijau penuh';
}

// Status kontrak semua orang: N × 83 byte urut nomor orang (u16 klub, u32 orang, …); byte 46 = Squad Status (log 107).
const STATUS_LEN = 83;

/** Awal tabel status, atau −1. */
export function findStatus(s: SaveFms): number {
  const b = s.bytes;
  const n = s.people.length;
  for (let o = 0; o + n * STATUS_LEN <= b.length; o++) {
    if (b[o + 2] !== 0 || b[o + 2 + STATUS_LEN] !== 1 || u32(b, o + 2) !== 0) continue;
    let k = 1;
    while (k < n && u32(b, o + 2 + k * STATUS_LEN) === k) k++;
    if (k === n) return o;
  }
  return -1;
}

const REL_LEN = 8;
const LIKE_MIN = 25; // mulai dari sini rasa suka dihitung untuk hierarki
const MILD_LIKE = LIKE_MIN - 1;
const isLike = (b: Uint8Array, p: number, who: number) =>
  b[p] === 1 && b[p + 1] === 3 && u32(b, p + 2) === who && (b[p + 7]! << 24) >> 24 >= LIKE_MIN;
/** Offset relasi pertama di record orang (relasi = bagian terakhir record: u16 jumlah + n × 8 byte). */
function relStart(raw: Uint8Array): number {
  // Jumlah relasi dibaca dari belakang: satu-satunya n dengan u16 di depan n × 8 byte terakhir, dicocokkan dengan parsePerson.
  return raw.length - REL_LEN * relCount(raw);
}
function relCount(raw: Uint8Array): number {
  const q = 28 + 2 * (raw[26]! | (raw[27]! << 8));
  let p = q + 34;
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const staff = [4, 8, 12, 16].some((k) => dv.getInt32(p + k, true) >= 0);
  p += 20 + (staff ? 2 : 0) + 4;
  p += raw[p + 2] ? 6 : 3;
  p += 1 + 3 * raw[p]!;
  const n = dv.getUint16(p, true);
  if (p + 2 + REL_LEN * n !== raw.length) throw new FormatError('Relasi orang tidak terbaca', p);
  return n;
}

export function likes(s: SaveFms, from: number, to: number): boolean {
  const { raw } = s.people[from]!;
  for (let p = relStart(raw); p < raw.length; p += REL_LEN) if (isLike(raw, p, to)) return true;
  return false;
}

/**
 * Tambah relasi pribadi "menyukai" (jenis 1, sasaran orang, alasan 114 "fantastic mentor", nilai 50 = contoh asli di save).
 * Record orang memanjang → isi file bergeser. Mengembalikan jumlah byte geseran untuk semua offset sesudah tabel orang.
 */
export function addLikes(s: SaveFms, pairs: [from: number, to: number][]): number {
  const add = new Map<number, number[]>();
  for (const [a, t] of pairs) {
    if (a === t || likes(s, a, t) || add.get(a)?.includes(t)) continue;
    add.set(a, [...(add.get(a) ?? []), t]);
  }
  const total = [...add.values()].reduce((n, x) => n + x.length * REL_LEN, 0);
  if (!total) return 0;
  const old = s.bytes;
  const out = new Uint8Array(old.length + total);
  const dv = new DataView(out.buffer);
  let from = 0;
  let shift = 0;
  s.people = s.people.map((r, i) => {
    const offset = r.offset + shift;
    const targets = add.get(i);
    if (!targets) return { ...r, offset, raw: out.subarray(offset, offset + r.raw.length) };
    const n = relCount(r.raw);
    const end = r.offset + r.raw.length;
    out.set(old.subarray(from, end), from + shift);
    dv.setUint16(offset + relStart(r.raw) - 2, n + targets.length, true);
    targets.forEach((t, k) => {
      const p = offset + r.raw.length + k * REL_LEN;
      out.set([1, 3], p);
      dv.setUint32(p + 2, t, true);
      out.set([114, 50], p + 6);
    });
    from = end;
    shift += targets.length * REL_LEN;
    return { ...r, offset, raw: out.subarray(offset, offset + r.raw.length + targets.length * REL_LEN) };
  });
  out.set(old.subarray(from), from + shift);
  s.bytes = out;
  s.playerOffsets = s.playerOffsets.map((o) => o + shift);
  return shift;
}

// Keluhan & kepuasan di tabel status (pembaca 0xcf7c0c, log 107).
const STATUS_CONCERNS = 22; // u64: 1 bit = 1 keluhan. Tidak 0 → morale yang dipakai game paling tinggi 12 (0x1abc5b0)
const STATUS_PLAYING = 42; // i8 −100..100 (LIKELY: puas dengan waktu bermain)
const STATUS_LEVEL = 43; // u8; di atas 2 → morale dibatasi 15 (0x1b44b14)
const STATUS_HAPPY = 45; // i8 −100..100 (LIKELY: puas di klub)

export interface Mood { concerns: number; playing: number; level: number; happy: number; dislikes: number }

const eachRel = (raw: Uint8Array, f: (p: number) => void) => {
  for (let p = relStart(raw); p < raw.length; p += REL_LEN) f(p);
};
const isDislike = (b: Uint8Array, p: number) => b[p] === 2 && b[p + 1] === 3;

/** Hal di luar nilai morale yang menahan morale satu orang. `status` = hasil findStatus. `dislikes` = orang yang tidak disukainya. */
export function readMood(s: SaveFms, status: number, i: number): Mood {
  const p = status + i * STATUS_LEN;
  let concerns = 0;
  for (let k = 0; k < 8; k++) for (let v = s.bytes[p + STATUS_CONCERNS + k]!; v; v &= v - 1) concerns++;
  let dislikes = 0;
  const { raw } = s.people[i]!;
  eachRel(raw, (q) => { if (isDislike(raw, q)) dislikes++; });
  const i8 = (o: number) => (s.bytes[p + o]! << 24) >> 24;
  return { concerns, playing: i8(STATUS_PLAYING), level: s.bytes[p + STATUS_LEVEL]!, happy: i8(STATUS_HAPPY), dislikes };
}

/**
 * Hilangkan penahan morale: semua keluhan, kepuasan jadi 100, rasa tidak suka ke orang lain (termasuk pelatih) jadi suka,
 * dan tahan tekanan: Pressure, big_matches, consistency 20. Panjang save tidak berubah.
 */
export function calmPlayers(s: SaveFms, status: number, targets: number[]): void {
  if (status < 0) throw new FormatError('Tabel status pemain tidak ditemukan', 0);
  for (const i of targets) {
    const p = status + i * STATUS_LEN;
    s.bytes.fill(0, p + STATUS_CONCERNS, p + STATUS_CONCERNS + 8);
    s.bytes[p + STATUS_PLAYING] = 100;
    s.bytes[p + STATUS_LEVEL] = 0;
    s.bytes[p + STATUS_HAPPY] = 100;
    const personality = [...s.people[i]!.personality];
    personality[4] = 20;
    writeSavePerson(s, i, withPerson(s.people[i]!, { personality }));
    const { raw, offset } = s.people[i]!;
    eachRel(raw, (q) => {
      if (!isDislike(raw, q)) return;
      for (const b of [[raw, q], [s.bytes, offset + q]] as [Uint8Array, number][]) {
        b[0][b[1]] = 1;
        b[0].set([114, MILD_LIKE], b[1] + 6);
      }
    });
    const rec = savePlayerRecord(s, i);
    if (rec) writeSavePlayerRecord(s, i, writePlayer(rec, { attrs: { big_matches: 20, consistency: 20 } }));
  }
}

/**
 * Panah pengaruh setinggi mungkin TANPA mengubah hierarki (permintaan Bacad, log 108). Game menghitung hierarki dari Leadership,
 * Squad Status, dan jumlah rekan yang menyukai (0x192cfa4), jadi ketiganya dibiarkan; Leadership hanya dinaikkan untuk yang sudah
 * Team Leader. Professionalism, Determination, Loyalty, work_rate 20; Ambition & Temperament paling tinggi 15.
 */
export function maxInfluence(s: SaveFms, chem: number, targets: number[]): void {
  for (const i of targets) {
    const rec = savePlayerRecord(s, i);
    if (!rec) throw new Error('Orang ini bukan pemain');
    const personality = [...s.people[i]!.personality];
    for (const k of Object.values(INFLUENCE_PERSONALITY)) personality[k] = 20;
    for (const k of [1, 7]) personality[k] = Math.min(personality[k]!, INFLUENCE_MIN - 1);
    writeSavePerson(s, i, withPerson(s.people[i]!, { personality }));
    const at = findInfluence(s, chem, i);
    const leader = at >= 0 && u32(s.bytes, at + 12) === HIERARCHY['Team Leader'];
    writeSavePlayerRecord(s, i, writePlayer(rec, { attrs: leader ? { work_rate: 20, leadership: 20 } : { work_rate: 20 } }));
    syncInfluence(s, chem, i);
  }
}

/*
 * Morale semua pemain (semua klub). VERIFIED log 106: pembaca save di libgame + 11 pemain cocok dengan layar Squad.
 * Tabel: u32 N (= jumlah pemain) + N record urut playerIndex, panjang tak tetap. Padanan Python: scripts/save/morale_fms.py.
 */
export const MORALE_MAX = 20;
const ACT_HEAD = 36;
const ACT_TAIL = 83;
const ACT_MORALE = 20;
const ACT_MAX_LISTS = 6000;
const ACT_DATES = [19, 24, 55, 64, 73, 77];

function activeHeadOk(b: Uint8Array, o: number): boolean {
  const m = b[o + ACT_MORALE]!;
  return o + ACT_HEAD + ACT_TAIL <= b.length && b[o + 2]! <= 1 && b[o + 3]! <= 1 && b[o + 4]! <= 1 && m >= 1 && m <= MORALE_MAX && b[o + 34]! <= 60;
}

function activeTailOk(b: Uint8Array, t: number): boolean {
  if (t + ACT_TAIL > b.length) return false;
  return ACT_DATES.every((k) => {
    const day = (b[t + k]! | (b[t + k + 1]! << 8)) & 511;
    const year = b[t + k + 2]! | (b[t + k + 3]! << 8);
    return day <= 366 && year >= 1899 && year <= 2100;
  });
}

/** Offset byte morale tiap pemain (indeks = playerIndex), atau null bila tabel tidak ditemukan / tidak pas. */
export function findMorale(s: SaveFms): number[] | null {
  const b = s.bytes;
  const n = s.playerOffsets.length;
  if (!n) return null;
  let found: number[] | null = null;
  for (let at = s.playerOffsets[n - 1]! + PLAYER_LEN; at + 4 < b.length; at++) {
    if (b[at] !== (n & 255) || u32(b, at) !== n) continue;
    const out: number[] = [];
    let o = at + 4;
    while (out.length < n && activeHeadOk(b, o)) {
      let t = o + ACT_HEAD;
      const last = t + (b[o + 34] || b[o + 35] ? ACT_MAX_LISTS : 0);
      while (t <= last && !(activeTailOk(b, t) && (out.length === n - 1 || activeHeadOk(b, t + ACT_TAIL)))) t++;
      if (t > last) break;
      out.push(o + ACT_MORALE);
      o = t + ACT_TAIL;
    }
    if (out.length < n) continue;
    if (found) return null;
    found = out;
  }
  return found;
}

/** Morale orang i (1–20) atau null. */
export function readMorale(s: SaveFms, table: number[] | null, i: number): number | null {
  const at = table?.[s.people[i]!.playerIndex];
  return at === undefined ? null : s.bytes[at]!;
}

export function writeMorale(s: SaveFms, table: number[] | null, i: number, value: number): void {
  const at = table?.[s.people[i]!.playerIndex];
  if (at === undefined) throw new Error('Morale pemain ini tidak ditemukan di save');
  if (!Number.isInteger(value) || value < 1 || value > MORALE_MAX) throw new Error(`Morale harus 1–${MORALE_MAX}`);
  s.bytes[at] = value;
}

/** Hierarki di tabel pengaruh (record +12): 2 Team Leader, 4 Influential, 8 Other. */
export const HIERARCHY = { 'Team Leader': 2, Influential: 4, Other: 8 } as const;

export function setHierarchy(s: SaveFms, chem: number, i: number, value: number): boolean {
  const p = findInfluence(s, chem, i);
  if (p < 0) return false;
  s.bytes.set([value, 0, 0, 0], p + 12);
  return true;
}

/**
 * Skuad timnas negara `nation`: daftar `u16 40` + 40 x u32 indeks orang (0xFFFFFFFF = kosong), semua pemain bernegara itu
 * dan dari minimal 3 klub. Urut offset: senior dulu, lalu kelompok umur (log 106).
 */
export function findNationalSquads(s: SaveFms, nation: number): number[][] {
  const b = s.bytes;
  const out: number[][] = [];
  const from = s.playerOffsets.length ? s.playerOffsets[s.playerOffsets.length - 1]! + PLAYER_LEN : 0;
  for (let o = from; o + 162 <= b.length; o++) {
    if (b[o] !== 40 || b[o + 1] !== 0) continue;
    const ids: number[] = [];
    let ok = true;
    for (let k = 0; k < 40 && ok; k++) {
      const i = u32(b, o + 2 + k * 4);
      if (i === 0xffffffff) continue;
      const r = s.people[i];
      ok = r !== undefined && r.playerIndex >= 0 && r.nation === nation;
      ids.push(i);
    }
    if (!ok || ids.length < 11 || new Set(ids).size !== ids.length) continue;
    if (new Set(ids.map((i) => s.people[i]!.clubIndex)).size < 3) continue;
    out.push(ids);
  }
  return out;
}
