"""Pembaca save karier FMM27 (.fms). Spesifikasi: research/format_specs/save_fms.md. Padanan TS: src/core/formats/save/saveFms.ts.

Pakai: python3 scripts/save/riset_save_fms.py <fmm_save_1.fms> [club_index]  → ringkasan + pemain klub (default: klub manajer pengguna)
"""
import os
import struct
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import people as P  # noqa: E402

FF8 = b'\xff' * 8


def find_name_list(d, max_start=8192, min_names=1000):
    """Posisi u32 jumlah nama: N string (u32 panjang <= 200 + teks) berakhir tepat di FF*8."""
    for s in range(16, min(max_start, len(d) - 8)):
        n = struct.unpack_from('<I', d, s)[0]
        if not min_names <= n <= 2_000_000:
            continue
        p = s + 4; ok = True
        for _ in range(n):
            if p + 4 > len(d):
                ok = False; break
            ln = struct.unpack_from('<I', d, p)[0]
            if ln > 200:
                ok = False; break
            p += 4 + ln
        if ok and d[p:p + 8] == FF8:
            return s
    raise ValueError('daftar nama tidak ditemukan')


MIN_TABLES = (20000, 10000, 3000)   # jumlah minimum Surname/FirstName/CommonName (pola editor FMM27 lain)


def name_tables(d, start, mins=MIN_TABLES):
    """3 tabel indeks nama 16 byte berurutan: Surname, FirstName, CommonName (FF*8 + u32 N + N*16)."""
    i = d.find(FF8, start)
    while i != -1 and i < len(d) - 12:
        c1 = struct.unpack_from('<I', d, i + 8)[0]
        if mins[0] < c1 < 120000:
            n1 = i + 12 + c1 * 16
            if d[n1:n1 + 8] == FF8:
                c2 = struct.unpack_from('<I', d, n1 + 8)[0]
                n2 = n1 + 12 + c2 * 16
                if mins[1] < c2 < 90000 and d[n2:n2 + 8] == FF8:
                    c3 = struct.unpack_from('<I', d, n2 + 8)[0]
                    if mins[2] < c3 < 50000:
                        rd = lambda s, c: [struct.unpack_from('<i', d, s + 16 * k)[0] for k in range(c)]  # noqa: E731
                        return rd(i + 12, c1), rd(n1 + 12, c2), rd(n2 + 12, c3), i
        i = d.find(FF8, i + 1)
    raise ValueError('tabel nama tidak ditemukan')


def load(path_or_bytes, min_names=1000, mins=MIN_TABLES):
    d = bytearray(open(path_or_bytes, 'rb').read() if isinstance(path_or_bytes, str) else path_or_bytes)
    p = find_name_list(d, min_names=min_names); n = struct.unpack_from('<I', d, p)[0]; p += 4; names = []
    for _ in range(n):
        ln = struct.unpack_from('<I', d, p)[0]; names.append(bytes(d[p + 4:p + 4 + ln]).decode('utf-8', 'replace')); p += 4 + ln
    assert d[p:p + 8] == FF8
    n = struct.unpack_from('<I', d, p + 8)[0]; p += 13; people = []
    for i in range(n):
        r, q = P.parse_person(d, p, seq=i); r['off'] = p; people.append(r); p = q
    assert d[p:p + 8] == FF8
    n = struct.unpack_from('<I', d, p + 8)[0]; p += 12; players = []
    for i in range(n):
        assert struct.unpack_from('<I', d, p)[0] == i
        k = struct.unpack_from('<I', d, p + 78)[0]
        players.append(p); p += 82 + 19 * k
    tabs = name_tables(d, p, mins)[:3]
    return d, names, people, players, tabs


def full_name(names, tabs, r):
    sn, fn, cn = tabs
    g = lambda t, k: names[t[k]] if 0 <= k < len(t) and 0 <= t[k] < len(names) else ''  # noqa: E731
    c = g(cn, r['common']) if r['common'] >= 0 else ''
    return c or (g(fn, r['first']) + ' ' + g(sn, r['second'])).strip()


if __name__ == '__main__':
    d, names, people, players, tabs = load(sys.argv[1])
    mgr = next((r for r in people if r['uid'] == 0xFFFFFFFF), None)
    club = int(sys.argv[2]) if len(sys.argv) > 2 else (mgr['club_index'] if mgr else -1)
    print('nama %d, orang %d, pemain %d, manajer pengguna: %s (klub %d)' % (
        len(names), len(people), len(players), full_name(names, tabs, mgr) if mgr else '-', club))
    for r in people:
        if r['club_index'] == club and r['player_index'] >= 0:
            o = players[r['player_index']]
            print('%3d %-28s pace %2d CA/PA %s' % (d[o + 72], full_name(names, tabs, r), d[o + 18], struct.unpack_from('<hh', d, o + 59)))
