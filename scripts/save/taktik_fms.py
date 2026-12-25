#!/usr/bin/env python3
"""Taktik manajer pengguna di save .fms: formasi utama dan formasi kedua / tanpa bola (log 118).

Pakai: taktik_fms.py <save.fms> [--json] | taktik_fms.py <save.fms> <keluar.fms> klub|timnas "GK DR DL ..."  (11 posisi, urut slot)
Susunan: penanda 76 b9 f4 07, nama 32 byte, 11 x u16 posisi (+36), 11 byte (+58), 11 x u16 posisi kedua (+69).
"""
import json
import struct
import sys

MAGIC, GAP, MAIN, SECOND = bytes.fromhex('76b9f407'), 1265, 36, 69
LINES = {'D': 4, 'DM': 8, 'M': 0x10, 'AM': 0x20, 'ST': 0x40}
SIDES = {'L': 0x80, 'CL': 0x100, 'C': 0x200, 'CR': 0x400, 'R': 0x800}
CODE = {'GK': 1, **{a + b: x | y for a, x in LINES.items() for b, y in SIDES.items()}}
NAME = {v: k for k, v in CODE.items()}


def read(d, o):
    if d[o:o + 4] != MAGIC or o + SECOND + 22 > len(d):
        return None
    pos = [[NAME.get(v) for v in struct.unpack_from('<11H', d, o + at)] for at in (MAIN, SECOND)]
    return None if None in pos[0] + pos[1] else {'offset': o, 'main': pos[0], 'second': pos[1]}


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
    elif len(a) == 4:
        pos = a[3].split()
        if len(pos) != 11 or len(set(pos)) != 11 or pos[0] != 'GK' or any(p not in CODE for p in pos):
            raise SystemExit('formasi harus 11 posisi berbeda, GK di depan')
        out = bytearray(d)
        struct.pack_into('<11H', out, t[('klub', 'timnas').index(a[2])]['offset'] + SECOND, *[CODE[p] for p in pos])
        open(a[1], 'wb').write(out)
    else:
        for who, x in zip(('klub', 'timnas'), t):
            print(who, 'utama', ' '.join(x['main']), '| tanpa bola', 'sama' if x['main'] == x['second'] else ' '.join(x['second']))


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
