"""manager_titles.fmf tanpa peluruhan title (permintaan Bacad 24 Des, log 93).

Title manajer FMM27 diatur data JSON di assets/data/game/manager_titles.fmf (VERIFIED isi):
  manager_titles.json: 16 title {id, type, unlock_milestones[], decay_milestones[], player_impacts[], manager_impacts[]}
  unlock_milestones.json (40) / decay_milestones.json (39): ambang per milestone.
Di sini daftar `decay_milestones` setiap title POSITIF dikosongkan (title negatif seperti Jinxed tetap bisa hilang) → title yang sudah terbuka tidak terkunci lagi.
Syarat buka title positif dibuat paling ringan (log 94). HYPOTHESIS: game menerima daftar kosong (belum ada contoh di data ori) — cek di game.

Pakai: python3 scripts/unlock/build_manager_titles_no_decay.py <manager_titles.fmf ori> <keluar.fmf>
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import fmfio  # noqa: E402


def build(src, dst):
    flag, root, _ = fmfio.read(open(src, 'rb').read())
    rows = dict(fmfio.walk(root))
    row = rows['manager_titles/manager_titles.json']
    raw = fmfio.get(row)
    bom = raw.startswith(b'\xef\xbb\xbf')
    titles = json.loads(raw.decode('utf-8-sig'))
    changed = []
    for t in titles:
        if t['decay_milestones'] and not t['is_negative']:   # title negatif (Jinxed) tetap bisa hilang
            changed.append((t['id'], t['decay_milestones']))
            t['decay_milestones'] = []
    new = json.dumps(titles, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    row[2] = (b'\xef\xbb\xbf' if bom else b'') + new
    row[5] = None
    # Log 94 (Bacad: "semua title terbuka"): syarat BUKA title positif dibuat paling ringan — tanpa syarat nilai
    # (actions_operator 0, actions 0; pola BUS_Unlock_ImperiousDefence), cukup terjadi 1 kali (occurrence_operator 2 = ≥,
    # occurrences 1), boleh terbuka di tengah musim. Arti operator LIKELY: 0 tanpa syarat, 2 ≥, 3 ≤, 4 <.
    urow = rows['manager_titles/unlock_milestones.json']
    uraw = fmfio.get(urow); ubom = uraw.startswith(b'\xef\xbb\xbf')
    ums = json.loads(uraw.decode('utf-8-sig'))
    positive = {m for t in titles if not t['is_negative'] for m in t['unlock_milestones']}
    for m in ums:
        if m['id'] in positive:
            m.update(actions_operator=0, actions=0.0, occurrence_operator=2, occurrences=1, unlocks_during_season=True)
    urow[2] = (b'\xef\xbb\xbf' if ubom else b'') + json.dumps(ums, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    urow[5] = None
    out, _ = fmfio.write(flag, root)
    open(dst, 'wb').write(out)
    # verifikasi baca ulang
    f2, r2, _ = fmfio.read(out)
    back = dict(fmfio.walk(r2))
    assert set(back) == set(rows)
    assert json.loads(fmfio.get(back['manager_titles/manager_titles.json']).decode('utf-8-sig')) == titles
    assert json.loads(fmfio.get(back['manager_titles/unlock_milestones.json']).decode('utf-8-sig')) == ums
    for p in rows:
        if p not in ('manager_titles/manager_titles.json', 'manager_titles/unlock_milestones.json'):
            assert fmfio.get(back[p]) == fmfio.get(rows[p]), p
    return changed


if __name__ == '__main__':
    for tid, dm in build(sys.argv[1], sys.argv[2]):
        print('%-26s peluruhan dibuang: %s' % (tid, ', '.join(dm)))
