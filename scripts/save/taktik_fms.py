#!/usr/bin/env python3
"""Taktik manajer pengguna di save .fms: formasi dasar, menyerang, bertahan (log 118, 123).

Pakai: taktik_fms.py <save.fms> [--json]
       taktik_fms.py <save.fms> <keluar.fms> klub|timnas "GK DR DL ..." "GK DR DL ..."   (menyerang, bertahan; urut slot)
       taktik_fms.py <save.fms> <keluar.fms> klub|timnas dasar "GK DR DL ..." <letak susunan 11 pemain>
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


ROLE_LEN = 11 * 3 + 26


def role_list_end(d, o):
    n, end = d[o], o + 1 + d[o] * ROLE_LEN
    if n > 30 or end > len(d):
        return -1
    for p in range(o + 1, end, ROLE_LEN):
        name = d[p + 33:p + ROLE_LEN]
        text = name.rstrip(b'\0')
        if not text or min(text) < 0x20 or max(d[p:p + 33:3]) > 34:
            return -1
    return end


def find_roles(d, name, side):
    """Letak 11 x 3 byte peran untuk taktik `name` (side 0 klub, 1 timnas); game membandingkan 10 huruf pertama."""
    key = (name + b'\0' * 10)[:10] if len(name) < 10 else name[:10]
    hits, o = set(), d.find(key)
    while o >= 0:
        for k in range(30):  # mundur ke awal daftar
            start = o - 33 - k * ROLE_LEN - 1
            if start < 0:
                break
            if d[start] > k and role_list_end(d, start) >= 0:
                first = next((p for p in range(start + 1, start + 1 + d[start] * ROLE_LEN, ROLE_LEN) if d[p + 33:p + 43] == key), -1)
                nxt = role_list_end(d, start)
                if side == 0 and role_list_end(d, nxt) >= 0:
                    hits.add(first)
                if side == 1 and any(d[q] and role_list_end(d, q) == start for q in range(start - 1 - 30 * ROLE_LEN, start, 1) if q >= 0 and (start - q - 1) % ROLE_LEN == 0):
                    hits.add(first)
        o = d.find(key, o + 1)
    return hits.pop() if len(hits) == 1 else -1


def set_roles(d, name, side, roles):
    """Ganti role: `roles` = {slot: nomor}. Byte kedua role yang diganti dikembalikan ke 0."""
    out, at = bytearray(d), find_roles(d, name, side)
    if at < 0:
        raise SystemExit('role untuk taktik ini tidak ditemukan')
    for slot, role in roles.items():
        if out[at + slot * 3] != role:
            out[at + slot * 3:at + slot * 3 + 2] = bytes([role, 0])
    return bytes(out)


ORDER = ['D', 'DM', 'M', 'AM', 'ST']


def rank(p):
    side = next((s for s in ('CR', 'CL', 'C', 'R', 'L') if p.endswith(s)), '')
    return (-1, 0) if p == 'GK' else (ORDER.index(p[:-len(side)]), ('R', 'L', 'CR', 'C', 'CL').index(side))


def set_base(d, t, side, pos, lineup):
    """Formasi dasar baru; semua data per slot diurutkan seperti pemuat game (0x159baa0). Titik grid diambil dari taktik lain di save."""
    o, out = t['offset'], bytearray(d)
    grid, q = {}, d.find(MAGIC)
    while q >= 0:
        x = read(d, q)
        if x:
            for i, p in enumerate(x['main']):
                grid.setdefault(p, d[q + 91 + i * 96:q + 91 + (i + 1) * 96])
        q = d.find(MAGIC, q + 1)
    for i, p in enumerate(pos):
        if p != t['main'][i]:
            if p not in grid:
                raise SystemExit(f'titik grid {p} tidak ada di save ini; pakai aplikasi web')
            struct.pack_into('<H', out, o + MAIN + i * 2, CODE[p])
            out[o + 91 + i * 96:o + 91 + (i + 1) * 96] = grid[p]
    order = sorted(range(11), key=lambda i: rank(pos[i]))
    name = d[o + 4:o + 36].split(b'\0')[0]
    roles = find_roles(d, name, side)
    for a, n in ((o + MAIN, 2), (o + SECOND, 2), (o + 91, 96), (o + 1163, 8), (o + 1251, 1), (lineup, 4), (roles, 3)):
        if a >= 0:
            old = bytes(out[a:a + 11 * n])
            out[a:a + 11 * n] = b''.join(old[i * n:(i + 1) * n] for i in order)
    if t['attack'] == t['defend'] == t['main']:  # fase yang belum dibedakan ikut dasar
        out[o + SECOND:o + SECOND + 22] = out[o + MAIN:o + MAIN + 22]
    return bytes(out)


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
    elif len(a) == 6 and a[3] == 'dasar':
        side, pos = ('klub', 'timnas').index(a[2]), a[4].split()
        if len(pos) != 11 or len(set(pos)) != 11 or pos[0] != 'GK' or any(p not in CODE for p in pos):
            raise SystemExit('formasi harus 11 posisi berbeda, GK di depan')
        open(a[1], 'wb').write(set_base(d, t[side], side, pos, int(a[5])))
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
