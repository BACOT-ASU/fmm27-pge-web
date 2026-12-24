"""Hubungan di lapangan (kekompakan pasangan) di save karier .fms. Padanan TS: findChemistry/readChemistry di saveFms.ts (log 101).
Tabel: u32 N + N x (u32 orang A, u32 orang B, u16 nilai 0-100). Keluaran JSON {offset, pairs}.
Pakai: python3 scripts/save/relasi_fms.py <save.fms>"""
import json
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import riset_save_fms as R  # noqa: E402


def at(d, people, o):
    n = struct.unpack_from('<I', d, o)[0]
    if not 3 <= n <= 20000 or o + 4 + n * 10 > len(d):
        return None
    out, seen = [], set()
    for k in range(n):
        a, b, v = struct.unpack_from('<IIH', d, o + 4 + k * 10)
        if a == b or v > 100 or max(a, b) >= len(people) or (min(a, b), max(a, b)) in seen:
            return None
        if people[a]['player_index'] < 0 or people[b]['player_index'] < 0:
            return None
        seen.add((min(a, b), max(a, b))); out.append([a, b, v])
    return out


def find_chemistry(d, people, start=0):
    club = next(r['club_index'] for r in people if r['uid'] == 0xFFFFFFFF)
    hits = []; o = d.find(b'\0\0', start)
    while o != -1:
        p = o - 2
        r = at(d, people, p) if p + 34 <= len(d) else None
        if r and any(people[a]['club_index'] == club == people[b]['club_index'] for a, b, _ in r):
            hits.append((p, r))
        o = d.find(b'\0\0', o + 1)
    assert len(hits) == 1, [h[0] for h in hits]
    return hits[0]


if __name__ == '__main__':
    d, _, people, players, _ = R.load(sys.argv[1]); d = bytes(d)
    offset, pairs = find_chemistry(d, people, players[-1] + 82)
    print(json.dumps({'offset': offset, 'pairs': pairs}))
