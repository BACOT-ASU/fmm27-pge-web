"""Golden: ringkasan save .fms dari pembaca Python (scripts/save/riset_save_fms.py) sebagai JSON untuk tes TS.
Pakai: save_json.py <file.fms> [kecil]  ('kecil' = ambang fixture sintetis)"""
import json
import os
import struct
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'save'))
import riset_save_fms as R  # noqa: E402

small = len(sys.argv) > 2 and sys.argv[2] == 'kecil'
d, names, people, players, tabs = R.load(sys.argv[1], **({'min_names': 10, 'mins': (5, 3, 1)} if small else {}))
step = max(1, len(people) // 200)
sample = []
for i in list(range(0, len(people), step)) + [len(people) - 1]:
    r = people[i]; s = {'i': i, 'uid': r['uid'], 'name': R.full_name(names, tabs, r), 'club': r['club_index'],
                        'player': r['player_index'], 'pers': list(r['personality'])}
    if r['player_index'] >= 0:
        o = players[r['player_index']]
        s.update(pace=d[o + 18], number=d[o + 72], ca=struct.unpack_from('<h', d, o + 59)[0], off=o)
    sample.append(s)
print(json.dumps({'names': len(names), 'people': len(people), 'players': len(players), 'tables': [len(t) for t in tabs],
                  'sample': sample}, ensure_ascii=False))
