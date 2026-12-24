"""Pembaca awal save FMM27 (.fms) — riset 24 Des. Tabel: nama (u32 jumlah + string u32-len),
orang (FF*8 + u32 N + record format people.dat, field pertama = nomor urut), pemain (FF*8 + u32 N + 82 byte + n*19)."""
import struct, sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import people as P  # noqa: E402  parse_person menolak pre != -1 → di save pre = nomor urut; perlu versi longgar

def load(path):
    d = bytearray(open(path, 'rb').read())
    # nama
    p = 826; n = struct.unpack_from('<I', d, p)[0]; p += 4; names = []
    for _ in range(n):
        l = struct.unpack_from('<I', d, p)[0]; names.append(bytes(d[p+4:p+4+l]).decode('utf-8', 'replace')); p += 4 + l
    assert d[p:p+8] == b'\xff' * 8
    p += 8; n = struct.unpack_from('<I', d, p)[0]; p += 5; people = []   # +1 byte seperti header people.dat
    for i in range(n):
        r, q = P.parse_person(d, p); r['off'] = p; r['end'] = q; assert r['pre'] == i; people.append(r); p = q
    assert d[p:p+8] == b'\xff' * 8
    p += 8; n = struct.unpack_from('<I', d, p)[0]; p += 4; players = []
    for i in range(n):
        assert struct.unpack_from('<I', d, p)[0] == i
        k = struct.unpack_from('<I', d, p + 78)[0]
        players.append(p); p += 82 + 19 * k
    return d, names, people, players, p

def name(names, r):
    f = names[r['first']] if 0 <= r['first'] < len(names) else ''
    s = names[r['second']] if 0 <= r['second'] < len(names) else ''
    c = names[r['common']] if 0 <= r['common'] < len(names) else ''
    return c or (f + ' ' + s).strip()

def name_tables(d, start):
    """3 tabel indeks nama 16 byte berurutan: Surname, FirstName, CommonName (FF*8 + u32 N + N*16).
    Sumber pola: yoseptegar6-debug/fmm27-legend-editor FmsPatcher.java (dicek ulang di file ini)."""
    n = len(d); i = d.find(b'\xff' * 8, start)
    while i != -1 and i < n - 12:
        c1 = struct.unpack_from('<I', d, i + 8)[0]
        if 20000 < c1 < 120000:
            n1 = i + 12 + c1 * 16
            if d[n1:n1+8] == b'\xff' * 8:
                c2 = struct.unpack_from('<I', d, n1 + 8)[0]
                n2 = n1 + 12 + c2 * 16
                if 10000 < c2 < 90000 and d[n2:n2+8] == b'\xff' * 8:
                    c3 = struct.unpack_from('<I', d, n2 + 8)[0]
                    if 3000 < c3 < 50000:
                        rd = lambda s, c: [struct.unpack_from('<i', d, s + 16 * k)[0] for k in range(c)]
                        return rd(i + 12, c1), rd(n1 + 12, c2), rd(n2 + 12, c3), i
        i = d.find(b'\xff' * 8, i + 1)
    raise ValueError('tabel nama tidak ditemukan')

def full_name(names, tabs, r):
    sn, fn, cn = tabs
    g = lambda t, k: names[t[k]] if 0 <= k < len(t) and 0 <= t[k] < len(names) else ''
    c = g(cn, r['common']) if r['common'] >= 0 else ''
    return c or (g(fn, r['first']) + ' ' + g(sn, r['second'])).strip()
