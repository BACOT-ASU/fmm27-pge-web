#!/usr/bin/env python3
"""Baca/ubah trait yang bisa diajarkan staf di save .fms (log 117).

Pakai: trait_staf_fms.py <save.fms> [--json] | trait_staf_fms.py <save.fms> <keluar.fms> "<nama staf>" <bit,bit,...>
Tabel: u32 N + N x u64, urut nomor pelatih (idx2 di record orang); tiap bit = satu trait. Bit 19 = Comes Deep To Get Ball (cocok dengan game);
nama bit lain masih LIKELY, daftarnya di src/core/formats/save/staffTraits.ts.
"""
import json
import struct
import sys

from riset_save_fms import full_name, load

GIVEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 30, 31, 32, 33, 34, 35, 36, 37, 38,
         41, 42, 43, 44, 45, 46, 47, 51, 52, 55, 56, 59, 60, 63]
ALLOWED = sum(1 << b for b in GIVEN)


def find_table(d, people):
    least = max(r['idx2'] for r in people) + 1
    hits = []
    for n in range(least, least + 61):
        key, q = struct.pack('<I', n), -1
        while (q := d.find(key, q + 1)) >= 0:
            if q + 4 + n * 8 > len(d):
                break
            v = struct.unpack_from(f'<{n}Q', d, q + 4)
            if not any(x & ~ALLOWED for x in v) and sum(x != 0 for x in v) >= n * 0.8:
                hits.append(q)
    if len(hits) != 1:
        raise SystemExit(f'tabel trait staf: {len(hits)} calon, batal')
    return hits[0]


def main(a):
    d, names, people, _, tabs = load(a[0])
    d = bytes(d)
    o = find_table(d, people)
    n = struct.unpack_from('<I', d, o)[0]
    v = struct.unpack_from(f'<{n}Q', d, o + 4)
    if a[1:] == ['--json']:
        print(json.dumps({'offset': o, 'masks': [str(x) for x in v]}))
        return
    if len(a) == 4:
        who = [r for r in people if r['idx2'] >= 0 and full_name(names, tabs, r) == a[2]]
        if len(who) != 1:
            raise SystemExit(f'"{a[2]}": {len(who)} staf cocok')
        bits = [int(x) for x in a[3].split(',') if x]
        if any(b not in GIVEN for b in bits):
            raise SystemExit('ada bit yang tidak pernah dipakai game untuk staf')
        out = bytearray(d)
        struct.pack_into('<Q', out, o + 4 + who[0]['idx2'] * 8, sum(1 << b for b in set(bits)))
        open(a[1], 'wb').write(out)
        return
    club = next(r['club_index'] for r in people if r['uid'] & 0xFFFFFFFF == 0xFFFFFFFF)
    for r in people:
        if r['idx2'] >= 0 and r['club_index'] == club:
            print(full_name(names, tabs, r), [b for b in range(64) if v[r['idx2']] >> b & 1])


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
