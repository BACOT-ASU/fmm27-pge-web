"""Morale semua pemain di save karier .fms. Padanan TS: findMorale di src/core/formats/save/saveFms.ts (log 106).
Tabel: u32 N (= jumlah pemain) + N record sesuai player_index, panjang tak tetap: kepala 34 byte (morale u8 1-20 di +20),
u8 jumlah daftar A, u8 jumlah daftar B, isi daftar (dilangkahi), ekor 83 byte berisi 6 tanggal.
Pakai: python3 scripts/save/morale_fms.py <save.fms>   -> JSON {offset, end, morale[]}"""
import json
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import riset_save_fms as R  # noqa: E402

HEAD, TAIL, MORALE, MAX_LISTS = 36, 83, 20, 6000
TAIL_DATES = (19, 24, 55, 64, 73, 77)


def head_ok(d, o):
    return o + HEAD + TAIL <= len(d) and max(d[o + 2], d[o + 3], d[o + 4]) <= 1 and 1 <= d[o + MORALE] <= 20 and d[o + 34] <= 60


def tail_ok(d, t):
    if t + TAIL > len(d):
        return False
    for k in TAIL_DATES:
        day, year = struct.unpack_from('<HH', d, t + k)
        if day & 511 > 366 or not 1899 <= year <= 2100:
            return False
    return True


def walk(d, o, n):
    out = []
    for k in range(n):
        if not head_ok(d, o):
            return None
        t, last = o + HEAD, o + HEAD + (MAX_LISTS if d[o + 34] or d[o + 35] else 0)
        while not (tail_ok(d, t) and (k == n - 1 or head_ok(d, t + TAIL))):
            t += 1
            if t > last:
                return None
        out.append(o + MORALE); o = t + TAIL
    return out, o


if __name__ == '__main__':
    d, _, _, players, _ = R.load(sys.argv[1]); d = bytes(d)
    pat = struct.pack('<I', len(players)); hits = []; o = d.find(pat, players[-1] + 82)
    while o != -1:
        r = walk(d, o + 4, len(players))
        if r:
            hits.append((o, r))
        o = d.find(pat, o + 1)
    assert len(hits) == 1, [h[0] for h in hits]
    off, (pos, end) = hits[0]
    print(json.dumps({'offset': off, 'end': end, 'morale': [d[p] for p in pos]}))
