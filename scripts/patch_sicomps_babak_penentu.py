#!/usr/bin/env python3
"""Perbaiki penunjuk babak penentu juara Championship dan Liga Nusantara langsung di sicomps.fmf v12 (log 162).

python3 scripts/patch_sicomps_babak_penentu.py <sicomps.fmf v12> <keluaran>
Hanya dua berkas aturan dan dua baris versi di comps.txt yang berubah; sisanya diperiksa identik.
"""
import hashlib
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dbc  # noqa: E402
import fmfio  # noqa: E402
from unify_idn_leagues_v2710 import get, setf, shift_deciding_stage, u8  # noqa: E402

V12 = 'e9ca6da8e94294706e6662ac9e6f94390a059a1d9b4cf6f77481636692a1c2d5'
FILES = {'comp_idn_league_two_1442.dbc': 'idn_league_two(1442)', 'comp_idn_league_three_1439.dbc': 'idn_league_three(1439)'}


def contents(blob):
    """{path: isi} semua berkas, termasuk yang ada di dalam comps.dbc."""
    out = {}
    for p, row in fmfio.walk(fmfio.read(blob)[1]):
        data = fmfio.get(row)
        if p.endswith('comps.dbc'):
            out.update({p + '/' + q: fmfio.get(r) for q, r in fmfio.walk(fmfio.read(data[8:])[1])})
        else:
            out[p] = data
    return out


def patch(blob):
    assert hashlib.sha256(blob).hexdigest() == V12, 'bukan sicomps v12'
    flag, root, _ = fmfio.read(blob)
    rows = dict(fmfio.walk(root))
    outer = next(r for p, r in rows.items() if p.endswith('comps.dbc'))
    text_row = next(r for p, r in rows.items() if p.endswith('comps.txt'))
    data, text = fmfio.get(outer), fmfio.get(text_row).decode('utf-8')
    inner_flag, inner, _ = fmfio.read(data[8:])
    for p, row in fmfio.walk(inner):
        name = p.split('/')[-1]
        if name not in FILES:
            continue
        d = dbc.parse(fmfio.get(row)); assert dbc.build(d) == fmfio.get(row), name
        shift_deciding_stage(d['fields'])
        old = get(d['fields'], 'XSvC')[1][0]
        setf(d['fields'], 'XSvC', u8(old + 1))
        text, n = re.subn(re.escape(FILES[name]) + r',%d(?=\s|$)' % old, '%s,%d' % (FILES[name], old + 1), text)
        assert n == 1, (name, old, n)
        row[2] = dbc.build(d); row[5] = None
    outer[2] = data[:8] + fmfio.write(inner_flag, inner)[0]; outer[5] = None
    text_row[2] = text.encode('utf-8'); text_row[5] = None
    return fmfio.write(flag, root)[0]


if __name__ == '__main__':
    source = open(sys.argv[1], 'rb').read()
    result = patch(source)
    before, after = contents(source), contents(result)
    assert list(before) == list(after)
    changed = [p for p in before if before[p] != after[p]]
    print('berubah:', changed); assert len(changed) == 3
    open(sys.argv[2], 'wb').write(result)
    print(len(result), hashlib.sha256(result).hexdigest())
