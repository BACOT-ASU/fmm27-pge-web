"""Title manajer di save karier .fms (ditemukan 25 Des dari 4 save Bacad, log 98).

Struktur (VERIFIED dengan 4 save: A/D Master of the Dark Arts, B/C Bus Driver; cocok layar game):
  u16 n_terbuka + n_terbuka × u8 nomor title  +  u16 n_aktif + n_aktif × u8 nomor title (satu per jenis)
Nomor title = urutan di assets/data/game/manager_titles.fmf → manager_titles.json (0 Master of the Dark Arts … 15 Money Maker).
Letak: dekat ujung bagian tidak terkompresi (±70,8 MB di save Gresik); dicari lewat pola (unik).
Mengubah jumlah title terbuka MENGGESER isi file (+/− byte). Save FMM tampak berupa aliran data tanpa tabel offset
(ukuran save asli berubah-ubah tiap simpan) → HYPOTHESIS: game menerima; wajib diuji.

Pakai:
  python3 scripts/save/titles_fms.py <save.fms>                         → tampilkan
  python3 scripts/save/titles_fms.py <save.fms> <keluar.fms> buka-semua  → semua title positif terbuka
"""
import struct
import sys

TITLES = ['Master of the Dark Arts', 'Entertainer', 'Bus Driver', 'The Professor', 'Promotion Specialist',
          'Survival Specialist', 'Jinxed', 'Trophy Hoarder', 'Hair Dryer', 'Star Maker', 'Developer', 'Resolute',
          'Nurturer', 'Penny Pincher', 'Big Spender', 'Money Maker']
TYPE = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]
NEGATIVE = {6}


def find(d, start_frac=0.5):
    """Cari [u16 n][n byte < 16, unik][u16 m<=4][m byte termasuk di daftar terbuka, satu per jenis]. Harus unik."""
    hits = []
    for p in range(int(len(d) * start_frac), len(d) - 40):
        n = d[p] | (d[p + 1] << 8)
        if not 1 <= n <= 16:
            continue
        unl = d[p + 2:p + 2 + n]
        if len(set(unl)) != n or any(x > 15 for x in unl):
            continue
        q = p + 2 + n
        m = d[q] | (d[q + 1] << 8)
        if not 1 <= m <= 4:
            continue
        act = d[q + 2:q + 2 + m]
        if any(x not in unl for x in act) or len({TYPE[x] for x in act}) != m:
            continue
        if n < 3:          # terlalu pendek, rawan kebetulan
            continue
        if d[p - 7:p] != b'\xff\xff\xff\xff\xff\x00\x00':   # pola sebelum blok title manajer pengguna (4 save)
            continue
        hits.append(p)
    return hits


def read(d, p):
    n = d[p] | (d[p + 1] << 8)
    unl = list(d[p + 2:p + 2 + n]); q = p + 2 + n
    m = d[q] | (d[q + 1] << 8)
    return unl, list(d[q + 2:q + 2 + m])


def build(unl, act):
    return struct.pack('<H', len(unl)) + bytes(unl) + struct.pack('<H', len(act)) + bytes(act)


if __name__ == '__main__':
    d = bytearray(open(sys.argv[1], 'rb').read())
    hits = find(d)
    if len(hits) != 1:
        sys.exit('lokasi title tidak unik: %r' % hits)
    p = hits[0]; unl, act = read(d, p)
    print('offset', p)
    print('terbuka:', ', '.join(TITLES[x] for x in unl))
    print('aktif  :', ', '.join(TITLES[x] for x in act))
    if len(sys.argv) > 3 and sys.argv[3] == 'buka-semua':
        new_unl = unl + [x for x in range(16) if x not in unl and x not in NEGATIVE]
        old = build(unl, act); new = build(new_unl, act)
        assert bytes(d[p:p + len(old)]) == old
        d[p:p + len(old)] = new
        open(sys.argv[2], 'wb').write(d)
        print('ditulis', sys.argv[2], 'terbuka sekarang', len(new_unl), 'geser %+d byte' % (len(new) - len(old)))
