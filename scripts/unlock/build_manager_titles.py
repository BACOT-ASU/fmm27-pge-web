"""manager_titles.fmf v5: semua title positif langsung terbuka, tidak bisa hilang, dan berefek positif ke semua pemain (log 100-106).

Aturan dibaca dari kode libgame.so 27.1.0 (SHA 0e6ec00a…446f), VERIFIED:
  0x1570e38 title terbuka = SEMUA unlock_milestones tercapai (byte +0x60). Daftar kosong → true.
  0x1570e6c title dicabut = SEMUA decay_milestones tercapai.               Daftar kosong → true (bug v1/v2: semua dicabut).
  Operator (0x1583a60, 0x1583df4): 0 =, 1 >, 2 >=, 3 <, 4 <=. occurrences dibaca i16.
Jadi: unlock_milestones title positif dikosongkan; decay_milestones TETAP, tetapi milestone value_type 0-nya dibuat mustahil
(jumlah kejadian >= 32767). Satu syarat yang tidak tercapai sudah cukup mencegah pencabutan.
value_type 1 (persentase) tidak memakai occurrences → dibiarkan. Jinxed (negatif) tidak diubah.
Daftar milestone, urutan, dan field tracking tidak diubah karena kemajuannya tersimpan di save.

Efek ke pemain (0x158c400, VERIFIED): terpengaruh = (kepribadian pemain & personality) != 0, tidak kena clashing_personalities,
umur masuk age_groups (1 <23, 2 23-29, 3 >=30), dan gaya bermain ada di styles (styles kosong = semua gaya).
v4: efek positif title positif → semua bit kepribadian, semua gaya & umur; efek negatifnya → personality 0 (tidak pernah cocok).
v5: halaman title hanya menampilkan pemain yang punya teks alasan (0x1b0fe88). Entertainer, Bus Driver, dan The Professor
baru membuat alasan positif kalau efek positifnya memuat nomor 9, padahal berkas ORI tidak memuatnya → 9 ditambahkan.

Pakai: python3 scripts/unlock/build_manager_titles.py <manager_titles.fmf ORI> <keluar.fmf>
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import fmfio  # noqa: E402

BOM = b'\xef\xbb\xbf'
T, D = 'manager_titles/manager_titles.json', 'manager_titles/decay_milestones.json'
I = 'manager_titles/player_impacts.json'
ALL_PERSONALITIES = 0x7FFFFFFF
NEEDS_EFFECT_9 = {'ENT_PositiveImpacts', 'BD_PositiveImpacts', 'TP_PositiveImpacts'}
OPS = {0: lambda a, b: a == b, 1: lambda a, b: a > b, 2: lambda a, b: a >= b, 3: lambda a, b: a < b, 4: lambda a, b: a <= b}


def load(row):
    return json.loads(fmfio.get(row).decode('utf-8-sig'))


def put(row, obj):
    bom = BOM if fmfio.get(row).startswith(BOM) else b''
    row[2] = bom + json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    row[5] = None


def build(src, dst):
    flag, root, _ = fmfio.read(open(src, 'rb').read())
    rows = dict(fmfio.walk(root))
    before = {p: fmfio.get(x) for p, x in rows.items()}
    titles, decay = load(rows[T]), load(rows[D])
    positive = [t for t in titles if not t['is_negative']]
    assert all(t['unlock_milestones'] and t['decay_milestones'] for t in titles), 'sumber harus manager_titles.fmf ORI'
    ids = {m for t in positive for m in t['decay_milestones']}
    for t in positive:
        t['unlock_milestones'] = []
    for m in decay:
        if m['id'] in ids and m['value_type'] == 0:
            m['occurrence_operator'], m['occurrences'] = 2, 32767
    impacts = load(rows[I])
    mine = {i for t in positive for i in t['player_impacts']}
    keep = {i for t in titles if t['is_negative'] for i in t['player_impacts']}
    assert not mine & keep
    for x in impacts:
        if x['id'] not in mine:
            continue
        good = 'Positive' in x['id']
        assert good or 'Negative' in x['id'], x['id']
        x['personalities'] = [{'personality': ALL_PERSONALITIES if good else 0, 'clashing_personalities': []}]
        if good:
            x['styles'], x['age_groups'] = [], [1, 2, 3]
        if x['id'] in NEEDS_EFFECT_9:
            assert 9 not in x['effects']
            x['effects'].append(9)
    assert NEEDS_EFFECT_9 <= mine
    put(rows[I], impacts)
    put(rows[T], titles)
    put(rows[D], decay)
    out, _ = fmfio.write(flag, root)
    open(dst, 'wb').write(out)

    # verifikasi: baca ulang lalu tiru keputusan game
    back = dict(fmfio.walk(fmfio.read(out)[1]))
    assert list(back) == list(rows)
    assert all(fmfio.get(back[p]) == before[p] for p in rows if p not in (T, D, I))
    assert load(back[I]) == impacts
    dm = {m['id']: m for m in load(back[D])}
    for t in load(back[T]):
        if t['is_negative']:
            assert t['unlock_milestones'] and t['decay_milestones']
            continue
        assert t['unlock_milestones'] == [], t['id']
        never = [m for m in t['decay_milestones'] if dm[m]['value_type'] == 0
                 and not any(OPS[dm[m]['occurrence_operator']](n, dm[m]['occurrences']) for n in (0, 1, 100, 10000))]
        assert never, 'title %s masih bisa dicabut' % t['id']
        print('%-26s terbuka; pencabutan ditahan: %s' % (t['id'], ', '.join(never)))


if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2])
