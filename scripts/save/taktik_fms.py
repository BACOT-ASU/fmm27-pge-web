#!/usr/bin/env python3
"""Taktik manajer pengguna di save .fms: formasi dasar, menyerang, bertahan (log 118, 123).

Pakai: taktik_fms.py <save.fms> [--json]
       taktik_fms.py <save.fms> <keluar.fms> klub|timnas "GK DR DL ..." "GK DR DL ..."   (menyerang, bertahan; urut slot)
Susunan: penanda 76 b9 f4 07, nama 32 byte, 11 x u16 posisi dasar (+36), 11 byte (+58), 11 x u16 posisi kedua (+69).
Posisi kedua berkode (libgame v7): 0x8000 | menyerang | bertahan << 6, masing-masing garis (0-4) | sisi (0-4) << 3.
"""
import json
import struct
import sys

MAGIC, GAP, MAIN, SECOND = bytes.fromhex('76b9f407'), 1265, 36, 69
LINES = {'D': 4, 'DM': 8, 'M': 0x10, 'AM': 0x20, 'ST': 0x40}
SIDES = {'L': 0x80, 'CL': 0x100, 'C': 0x200, 'CR': 0x400, 'R': 0x800}
CODE = {'GK': 1, **{a + b: x | y for a, x in LINES.items() for b, y in SIDES.items()}}
NAME = {v: k for k, v in CODE.items()}


L6, S6 = list(LINES), list(SIDES)
CODE6 = {a + b: i | j << 3 for i, a in enumerate(L6) for j, b in enumerate(S6)}
NAME6 = {v: k for k, v in CODE6.items()}


def read(d, o):
    if d[o:o + 4] != MAGIC or o + SECOND + 22 > len(d):
        return None
    main, raw = [NAME.get(v) for v in struct.unpack_from('<11H', d, o + MAIN)], struct.unpack_from('<11H', d, o + SECOND)
    if None in main:
        return None
    phases = [['GK'] + [NAME6.get(v >> s & 63) if v >> 12 == 8 else None for v in raw[1:]] for s in (0, 6)]
    if None in phases[0] + phases[1]:
        old = [NAME.get(v) for v in raw]
        phases = [main, main if None in old else old]
    return {'offset': o, 'main': main, 'attack': phases[0], 'defend': phases[1]}


def user_tactics(d):
    hits, q = [], -1
    while (q := d.find(MAGIC, q + 1)) >= 0:
        pair = [read(d, q), read(d, q + GAP)]
        if all(pair):
            hits.append(pair)
    if len(hits) != 1:
        raise SystemExit(f'taktik pengguna: {len(hits)} calon, batal')
    return hits[0]


def main(a):
    d = open(a[0], 'rb').read()
    t = user_tactics(d)
    if a[1:] == ['--json']:
        print(json.dumps(t))
    elif len(a) == 5:
        att, dfn = a[3].split(), a[4].split()
        for pos in (att, dfn):
            if len(pos) != 11 or len(set(pos)) != 11 or pos[0] != 'GK' or any(p not in CODE6 for p in pos[1:]):
                raise SystemExit('formasi harus 11 posisi berbeda, GK di depan')
        out = bytearray(d)
        struct.pack_into('<11H', out, t[('klub', 'timnas').index(a[2])]['offset'] + SECOND, 1, *[0x8000 | CODE6[x] | CODE6[y] << 6 for x, y in zip(att[1:], dfn[1:])])
        open(a[1], 'wb').write(out)
    else:
        for who, x in zip(('klub', 'timnas'), t):
            for k, label in (('main', 'dasar'), ('attack', 'menyerang'), ('defend', 'bertahan')):
                print(who, label, 'sama' if k != 'main' and x[k] == x['main'] else ' '.join(x[k]))


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
