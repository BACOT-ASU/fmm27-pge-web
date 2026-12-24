"""Fixture SINTETIS save .fms kecil (tests/fixtures/save/mini.fms) — bukan file game. Struktur sesuai save_fms.md:
header teks + daftar nama + FF*8 + orang (nomor urut) + FF*8 + pemain (82 byte, satu dengan tambahan 19 byte) + isi lain
+ 3 tabel indeks nama 16 byte + ekor. Dibaca dengan min_names=10, mins=(5, 3, 1)."""
import os
import struct
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import people as P  # noqa: E402

FF8 = b'\xff' * 8
names = ['Jordan', 'Zamorano', 'Bayu', 'Hardian', 'Lionel', 'Messi', 'Leo', 'Rafi', 'Herlian', 'Kubia', 'Syahrian', 'Gatot']


def person(seq, uid, first, second, common, club, player, nonplayer):
    r = {'pre': seq, 'uid': uid, 'first': first, 'second': second, 'common': common, 'dob_day': 37, 'dob_year': 2001,
         'nation': 58, 'other_nations': [], 'intl_a': 0, 'intl_b': -1, 'intl_c': 1, 'intl_date': (0, 1900), 'caps': 0,
         'intl_goals': 0, 'intl_x': b'\x00\x00', 'club_index': club, 'joined': (1, 2026), 'pad0': b'\x00\x00',
         'personality': bytes([10, 11, 12, 13, 14, 15, 16, 17]), 'player_index': player, 'non_player_index': nonplayer,
         'idx2': -1, 'idx3': -1, 'idx4': -1, 'staff_extra': b'\x00\x00' if nonplayer >= 0 else None, 'official_index': -1,
         'flags3': b'\x00\x00\x01', 'main_language': (1, 10), 'languages': [], 'relations': []}
    return P.build_person(r)


def player(i, pace, number, ext=0):
    rec = bytearray(82)
    struct.pack_into('<II', rec, 0, i, 1234 + i)
    for k in range(34):
        rec[8 + k] = 10
    rec[18] = pace
    for k in range(15):
        rec[42 + k] = 1
    rec[42 + 5] = 20
    rec[57], rec[58] = 8, 20
    struct.pack_into('<hhhhh', rec, 59, 150, 160, 3000, 3000, 900)
    rec[72] = number
    struct.pack_into('<hh', rec, 74, 176, 70)
    struct.pack_into('<I', rec, 78, ext)
    return bytes(rec) + bytes(range(19)) * ext


out = bytearray(b'\x10\x00\x00\x00Gresik United FC\x06\x00\x00\x00GRESIK' + b'\x00' * 40)
out += struct.pack('<I', len(names))
for n in names:
    b = n.encode(); out += struct.pack('<I', len(b)) + b
out += FF8 + struct.pack('<I', 3) + b'\x01'
# indeks nama: surname[k] / first[k] / common[k] -> index daftar nama
surname = [1, 3, 5, 9, 8, 11]          # Zamorano, Hardian, Messi, Kubia, Herlian, Gatot
first = [0, 2, 4, 10]                   # Jordan, Bayu, Lionel, Syahrian
common = [6, 7]                         # Leo, Rafi
out += person(0, 2100001164, 0, 0, -1, 7053, 0, -1)          # Jordan Zamorano
out += person(1, 7458500, 2, 2, 0, 371, 1, -1)               # common Leo
out += person(2, 0xFFFFFFFF, 1, 1, -1, 7053, -1, 5)          # Bayu Hardian (manajer pengguna)
out += FF8 + struct.pack('<I', 2)
out += player(0, 8, 5) + player(1, 15, 10, ext=1)
out += FF8 + b'\x00' * 32 + FF8 + struct.pack('<I', 0) + b'\x00' * 16
for t in (surname, first, common):
    out += FF8 + struct.pack('<I', len(t)) + b''.join(struct.pack('<i', x) + b'\x00' * 12 for x in t)
out += FF8 + b'\x00' * 64
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'tests', 'fixtures', 'save', 'mini.fms')
os.makedirs(os.path.dirname(dst), exist_ok=True)
open(dst, 'wb').write(out)
print(dst, len(out))
