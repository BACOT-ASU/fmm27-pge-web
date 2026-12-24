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
