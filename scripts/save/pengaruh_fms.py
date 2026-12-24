"""Hitung ulang "Influence on squad" dari save karier, meniru rumus libgame 27.1.0 (0x193fa68, 0x192cfa4; log 107).

Pakai: python3 scripts/save/pengaruh_fms.py <save.fms>  → JSON {status_base, members: {orang: {...}}}
"""
import json
import struct
import sys

import riset_save_fms as R
from relasi_fms import find_chemistry

STATUS_LEN, SQUAD_STATUS = 83, 46


def find_status(d, n):
    """Awal tabel status: N x 83 byte, u32 di +2 = nomor urut orang."""
    pat = struct.pack('<I', 1)
    p = d.find(pat)
    while p != -1:
        s = p - 2 - STATUS_LEN
        if s >= 0 and s + n * STATUS_LEN <= len(d) and all(struct.unpack_from('<I', d, s + STATUS_LEN * i + 2)[0] == i for i in range(n)):
            return s
        p = d.find(pat, p + 1)
    return -1


def flags(pers, wr, old):
    loy, det, prof, amb, temp = pers[3], pers[2], pers[5], pers[1], pers[7]
    on = {1: prof <= 5, 2: prof >= 16, 3: det >= 16, 4: wr >= 16, 10: loy >= 16 and prof >= 16 and temp >= 16,
          12: amb >= 16, 13: loy >= 16, 14: 6 <= prof <= 9, 15: loy >= 16 and prof >= 16 and amb >= 16}
    if amb < 16: on[6] = False
    if temp < 16: on[5] = False
    if wr >= 16: on[7] = False
    for b, v in on.items():
        old = old | 1 << b if v else old & ~(1 << b)
    return old


def values(fl, h, core, lead, gk_dc):
    """Nilai Professionalism, Work Rate, Determination, Morale, Loyalty (pemain klub utama yang tidak sedang bermasalah)."""
    p, n = {2: (4, -8), 4: (2, -4)}.get(h, (.5, -.75))
    b = lambda k: fl >> k & 1  # noqa: E731
    prof = int(3 * p) if b(2) else int(5 * n) if b(1) else 0
    wr = 0
    if b(4): wr += int((2 if b(8) else 3 if b(10) else 5) * p)
    if b(7): wr += int(3 * n)
    det = int(3 * p) if b(3) else 0
    mor = (int(5 * p) if b(5) else int(p) if lead >= 15 else 0)
    if core and (b(5) or lead >= 15): mor += int(p)
    mor += int(p) if h & 2 else int(p / 2) if h & 4 else 0
    if b(6): mor += int(3 * n)
    if b(9): mor += int(5 * n); prof += int(3 * n)
    if b(8): mor += int(n)
    if b(10): mor += int(3 * n)
    if b(11): mor += int(p)
    if b(15): wr += int(p)
    elif b(11) and b(7): wr += int(n)
    long = b(11) or b(15)
    loy = 0
    if b(12):
        if b(13): loy += int(p * .5) if long else int(n * .5)
        elif b(6): loy += int(5 * n)
        elif long and not (b(11) and not b(8)): loy += int(n * .5)
        elif not long: loy += int(n if h == 8 else 2 * n)
    elif b(13):
        if h & 2: mor += int((5 if long else 3) * p)
        elif h & 4: mor += int((3 if long else 2) * p)
        loy += int((2 if long else 1) * p) + (int(p) if core else 0)
    elif b(11):
        loy += int(p) if core else int(p * .5)
    v = [prof, wr, det, mor, loy]
    if b(16): v = [int(x * 1.25) for x in v]
    if gk_dc: v[1] = int(v[1] * .35 + 1e-6)
    for k in (3, 4):
        if v[k] >= 1: v[k] = int(v[k] / 2)
    cap = 20 if h & 2 else 15 if h & 4 else 10
    return [max(-cap, min(cap, 0 if x == 1 else x)) for x in v]


def main(path):
    d, _, people, players, _ = R.load(path)
    d = bytes(d)
    base = find_status(d, len(people))
    c = find_chemistry(d, people, players[-1] + 82)[0]
    o = c + 4 + 10 * struct.unpack_from('<I', d, c)[0]
    out = {}
    for k in range(d[o + 2]):
        i, _, s6, fl, h, g, _ = struct.unpack_from('<IhHIIII', d, o + 3 + 24 * k)
        r = people[i]
        rec = d[players[r['player_index']]:players[r['player_index']] + 82] if r['player_index'] >= 0 else None
        if rec is None: continue
        likes = sum(1 for m in people if m['club_index'] == r['club_index'] for q in m['relations']
                    if q[0] == 1 and q[1] == 3 and struct.unpack_from('<I', q, 2)[0] == i and struct.unpack_from('b', q, 7)[0] > 24)
        fl2 = flags(list(r['personality']), rec[33], fl)
        out[i] = {'status': d[base + STATUS_LEN * i + SQUAD_STATUS], 'likes': likes, 'flags': fl, 'computed': fl2, 'hierarchy': h, 'score': s6,
                  'values': values(fl2, h, bool(g & 16), rec[26], rec[42] >= 15 or rec[45] >= 15)}
    mood = []
    for i, r in enumerate(people):
        q = d[base + STATUS_LEN * i:base + STATUS_LEN * (i + 1)]
        if r['player_index'] >= 0 and any(q[22:30]):
            mood.append([i, bin(int.from_bytes(q[22:30], 'little')).count('1'), *struct.unpack_from('b', q, 42), q[43], *struct.unpack_from('b', q, 45),
                         sum(1 for x in r['relations'] if x[0] == 2 and x[1] == 3)])
    return {'status_base': base, 'members': out, 'mood': mood}


if __name__ == '__main__':
    print(json.dumps(main(sys.argv[1])))
