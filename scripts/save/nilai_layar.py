"""Atribut bertanda (-128..127 di save) -> angka 1-20 di layar game. Terjemahan kode libgame 27.1.0:
0x1a939b8 (umum) dan 0x1a93fd8 (atribut pemain lapangan untuk kiper, dan sebaliknya). Lihat research/format_specs/atribut_layar.md.

Tidak dihitung: penalti pemain tanpa klub dan turunnya CA sementara (kondisi), karena keduanya hanya sesaat."""
import json
import math
import struct
import sys

f32 = lambda x: struct.unpack('<f', struct.pack('<f', x))[0]
# atribut -> bit di u16 record offset 70 (nilai bit menyala = +10, 0x65f06c)
BIT = {'crossing': 0, 'dribbling': 1, 'passing': 2, 'finishing': 3, 'tackling': 4, 'handling': 5, 'kicking': 6, 'aerial_ability': 7,
       'reflexes': 8, 'throwing': 9, 'creativity': 10, 'decisions': 11, 'movement': 12, 'positioning': 13, 'long_shots': 14}
OUTFIELD_ALT = {'crossing', 'finishing'}          # kiper memakai rumus kedua
OUTFIELD_MIX = {'dribbling', 'movement'}          # kiper: rata-rata dua rumus
KEEPER = {'handling', 'reflexes', 'aerial_ability'}  # bukan kiper memakai rumus kedua


def age_years(today, born):
    """Umur versi game: (tahun, hari ke-n). Hari ulang tahun belum dihitung."""
    return today[0] - born[0] - (0 if born[1] < today[1] else 1)


def clamp20(v):
    return max(1, min(20, v))


def main_formula(value, ca, pa, age, index, positions, flag):
    v = value
    if flag and v < 0:
        v += 10
    elif flag and v <= 0x6d and min(pa, 200) <= 0x68:
        v += 10
    knee = 0x23 if flag else 0x19
    over = v - knee
    if over > 0:
        a = age + (1 if index % 4 == 0 else -1 if index % 3 == 0 else 0)
        if positions[12] >= 19:
            a += 1
        elif max(positions[2:5]) >= 15 or positions[0] >= 15:
            a -= 1
        if a >= 36 or a <= 18:
            v = knee + int(over / 4)
        elif a >= 34 or a <= 20:
            v = knee + int(over / 2)
        elif a >= 32 or a <= 23:
            v = knee + int(over * 0.75)
    s = f32(f32(f32(v * 0.1) + 5.5) + f32(ca * 0.05))
    if flag:
        limit = min(pa, 200)
        up = ca > int(limit * 0.95) if limit >= 0x6a else v <= 0x1d or ca > limit - 10
        if up:
            s = math.ceil(s)
    return int(s)


def second_formula(value, ca):
    s = (ca * 0.1 + 2 * value) * 0.05 + 10
    return int(max(1, min(20, (s * s * 0.1 + s) * f32(0.333) + 0.5)))


def shown(name, value, ca, pa, age, index, positions, flags):
    gk = positions[0]
    flag = bool(flags >> BIT[name] & 1) if name in BIT else False
    if gk == 20 and name in OUTFIELD_ALT:
        return clamp20(second_formula(value, ca))
    if name in KEEPER and (gk != 20 if name == 'aerial_ability' else gk < 15):
        return clamp20(second_formula(value, ca))
    n = main_formula(value, ca, pa, age, index, positions, flag)
    if gk == 20 and name in OUTFIELD_MIX:
        n = int((n + second_formula(value, ca)) / 2)
    return clamp20(n)


if __name__ == '__main__':  # golden: baca daftar kasus JSON dari stdin, tulis angka layar
    print(json.dumps([shown(*c) for c in json.load(sys.stdin)]))
