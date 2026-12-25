#!/usr/bin/env python3
"""Tiga formasi: dasar, menyerang (dengan bola), bertahan (tanpa bola). Untuk libgame.so 27.1.0 versi Netflix (log 123, 128, 135; v9).

Pakai: patch_libgame_formasi_oop.py <libgame.so hasil patch_libgame_garis.py (v5)> <libgame.so keluar>

Taktik di game punya dua daftar 11 posisi: +8 (dasar, dipakai semua layar) dan +0x30 (kedua, asli selalu disamakan). Patch ini
memakai daftar kedua untuk menyimpan dua posisi sekaligus per slot:
  bit 15 = 1 | sisi bertahan (9-11) | garis bertahan (6-8) | sisi menyerang (3-5) | garis menyerang (0-2)
  garis 0-4 = D DM M AM ST, sisi 0-4 = L CL C CR R. Slot kiper tetap 1.
Perubahan:
  1. 0x159ca30 (hitung ulang posisi dari titik lapangan, jalan setiap save dimuat) tidak lagi menghapus nilai berkode itu.
  2. 0x1598910 (geser pemain di game) hanya mengubah formasi dasar kalau slotnya berkode.
  3. 0xb6e600 (taktik -> mesin pertandingan): 11 slot dihitung dua putaran, dengan posisi bertahan lalu posisi menyerang; data
     tanpa bola diambil dari putaran pertama, data dengan bola dari putaran kedua. Daftar dasar dikembalikan sesudahnya.
     Peran pilihan pemain tetap dipakai kalau sah di posisi itu (0x1832c0c), kalau tidak peran bawaan game (0x18327e4).
     IF di STL/STR memakai peran 22 supaya tetap melebar. Kalau tidak semua 10 slot berkode sah: seperti asli.
  4. 0x198a948 (susun daftar pemain untuk layar Tactics saat pertandingan) mencari pemain tiap slot dengan mencocokkan posisi dasar ke
     posisi mesin; pemain yang fasenya beda dari dasar jadi hilang dari layar (v8). Untuk taktik berkode sekarang dicocokkan lewat posisi bertahan.
  5. 0xb71a14 (peran di layar yang sama): peran diambil dari pilihan pemain yang tersimpan, bukan dibaca balik dari mesin.
Kode ditaruh di 0x243bb2c-0x243bef4 yang tidak pernah jalan (0x243bb28 selalu melompatinya karena 0xb4db0c selalu 1).
"""
import hashlib
import struct
import sys

from patch_libgame_garis import CALLS as LINE_CALLS, WRAP
from patch_libgame_unlockables import SIZE, bl

CAVE, LIMIT = 0x243BB2C, 0x243BEF4
CONVERT, ROLE_CALL = 0xB6E600, 0xB6E690
LOOP, LOOP_END, DEFEND_CALL = 0xB6E67C, 0xB6EB90, 0xB6EB08  # awal satu slot, sesudah slot ke-11, simpan data tanpa bola
GET_ROLE, DEFAULT_ROLE, VALID_ROLE, SET_DEFEND = 0x1832FF4, 0x18327E4, 0x1832C0C, 0x2F4779C
MATCH_CALL, TO_ENGINE, TO_GRID = 0x198AC14, 0xB6EC88, 0x1A74320  # cocokkan slot layar dengan slot mesin; posisi taktik -> posisi mesin
DUTY_CALL, COPY_DUTY = 0xB71E70, 0x1834980
KEEP = {0x159CA30: 0xD103C3FF, 0x1598910: 0xD102C3FF}  # fungsi -> instruksi pertamanya (sub sp, sp, #n)
CONVERT_FIRST = 0xD104C3FF
GUARD = {0xB4DB0C: 0x52800020, 0xB4DB10: 0xD65F03C0, 0x243BB24: bl(0x243BB24, 0xB4DB0C), 0x243BB28: 0x37001E60}
# register di 0xb6e600: x19 taktik, x22 slot, w23 tanda konteks, x28 data slot tanpa bola (role di +0x40), x29 = sp + 0xd0
CONTEXT = {0xB6E604: 0xA90D7BFD, 0xB6E61C: 0x910343FD, 0xB6E628: 0xAA0103F3, 0xB6E670: 0x910006D6, 0xB6E674: 0xF1002EDF, 0xB6E67C: 0xD10083A8,
           0xB6E68C: 0x2A1603E1, 0xB6E698: 0x2A0003F9, 0xB6EAFC: 0x910163E2,
           # 0x198a948: x23 slot, x26 slot mesin dengan bola, x27 slot mesin tanpa bola; 0xb71a14: x20 + 0x350 = taktik
           0x198AB40: 0x2A1703E1, 0x198AC10: 0x910D4102, 0x198AC18: 0xB9400348, 0x198AC1C: 0x6B00011F, 0x198AC24: 0xD360FC08, 0x198AC28: 0xB9400369,
           0xB71E50: 0x910D4282, 0xB71E68: 0xAA0003E1}


def b(at, to):
    return 0x14000000 | ((to - at) >> 2 & 0x3FFFFFF)


def valid(at):
    """Z = 1 kalau w10 berkode sah: bit 12-15 = 8 dan keempat angkanya 0-4. Merusak w11, w12."""
    return [
        0x12140D4B,  # and w11, w10, #0xf000
        0x7140217F,  # cmp w11, #8, lsl #12
        0x540000C1,  # b.ne ret
        0x531F794B,  # lsl w11, w10, #1
        0x2A0A096B,  # orr w11, w11, w10, lsl #2
        0x0A0A016B,  # and w11, w11, w10
        0x5281248C,  # mov w12, #0x924
        0x6A0C017F,  # tst w11, w12
        0xD65F03C0,  # ret
    ]


def decode(at):
    """w10 = kode 6 bit (garis | sisi << 3) -> posisi taktik. Merusak w11, w12."""
    return [
        0x1200094B,  # and w11, w10, #7
        0x5280008C,  # mov w12, #4
        0x1ACB218B,  # lsl w11, w12, w11
        0x5303154A,  # ubfx w10, w10, #3, #3
        0x5280100C,  # mov w12, #0x80
        0x1ACA218A,  # lsl w10, w12, w10
        0x2A0B014A,  # orr w10, w10, w11
        0xD65F03C0,  # ret
    ]


def keep(at, func, first, is_valid):
    """Panggil fungsi asli, lalu kembalikan nilai berkode sah di daftar kedua slot w1."""
    return [
        0x12001C29,  # 0  and w9, w1, #0xff
        0x7100293F,  # 1  cmp w9, #10
        0x540001E8,  # 2  b.hi 17
        0xA9BE7BFD,  # 3  stp x29, x30, [sp, #-0x20]!
        0x910003FD,  # 4  mov x29, sp
        0xF9401808,  # 5  ldr x8, [x0, #0x30]
        0x8B090508,  # 6  add x8, x8, x9, lsl #1
        0x7940010A,  # 7  ldrh w10, [x8]
        0xA9012BE8,  # 8  stp x8, x10, [sp, #0x10]
        bl(at + 36, at + 68),
        0xA9412BE8,  # 10 ldp x8, x10, [sp, #0x10]
        bl(at + 44, is_valid),
        0x54000041,  # 12 b.ne 14
        0x7900010A,  # 13 strh w10, [x8]
        0xA8C27BFD,  # 14 ldp x29, x30, [sp], #0x20
        0xD65F03C0,  # 15 ret
        0xD503201F,  # 16 nop
        first,       # 17 instruksi asli
        b(at + 72, func + 4),
    ]


def apply(at, to_pos):
    """Isi daftar dasar x13 dengan posisi dari daftar kedua x8; w14 = 0 menyerang, 6 bertahan. Merusak x9-x12, x15."""
    return [
        0xAA1E03EF,  # 0 mov x15, x30
        0xD2800149,  # 1 mov x9, #10
        0x7869790A,  # 2 ldrh w10, [x8, x9, lsl #1]
        0x1ACE254A,  # 3 lsr w10, w10, w14
        bl(at + 16, to_pos),
        0x782979AA,  # 5 strh w10, [x13, x9, lsl #1]
        0xF1000529,  # 6 subs x9, x9, #1
        0x54FFFF61,  # 7 b.ne 2
        0xD65F01E0,  # 8 ret x15
    ]


def convert(at, is_valid, fill):
    """Pembungkus 0xb6e600. Bingkainya: +0x10 taktik, +0x18 putaran (0 asli, 1 bertahan, 2 menyerang), +0x20 salinan 11 posisi dasar."""
    return [
        0xA9BC7BFD,  # 0  stp x29, x30, [sp, #-0x40]!
        0x910003FD,  # 1  mov x29, sp
        0xA9017FE1,  # 2  stp x1, xzr, [sp, #0x10]
        0xF940042D,  # 3  ldr x13, [x1, #8]
        0x3DC001A0,  # 4  ldr q0, [x13]
        0xF840E1AA,  # 5  ldur x10, [x13, #0xe]
        0x3D800BE0,  # 6  str q0, [sp, #0x20]
        0xF802E3EA,  # 7  stur x10, [sp, #0x2e]
        0xF9401828,  # 8  ldr x8, [x1, #0x30]
        0xD2800149,  # 9  mov x9, #10
        0x7869790A,  # 10 ldrh w10, [x8, x9, lsl #1]
        bl(at + 44, is_valid),
        0x540000E1,  # 12 b.ne 19
        0xF1000529,  # 13 subs x9, x9, #1
        0x54FFFF81,  # 14 b.ne 10
        0x528000CE,  # 15 mov w14, #6
        bl(at + 64, fill),
        0x5280002A,  # 17 mov w10, #1
        0xB9001BEA,  # 18 str w10, [sp, #0x18]
        bl(at + 76, at + 124),
        0xB9401BEA,  # 20 ldr w10, [sp, #0x18]
        0x340000EA,  # 21 cbz w10, 28
        0xF9400BE9,  # 22 ldr x9, [sp, #0x10]
        0xF9400529,  # 23 ldr x9, [x9, #8]
        0x3DC00BE0,  # 24 ldr q0, [sp, #0x20]
        0xF842E3EA,  # 25 ldur x10, [sp, #0x2e]
        0x3D800120,  # 26 str q0, [x9]
        0xF800E12A,  # 27 stur x10, [x9, #0xe]
        0xA8C47BFD,  # 28 ldp x29, x30, [sp], #0x40
        0xD65F03C0,  # 29 ret
        0xD503201F,  # 30 nop
        CONVERT_FIRST,  # 31 instruksi asli
        b(at + 128, CONVERT + 4),
    ]


def second_round(at, fill):
    """Di akhir putaran 11 slot: sesudah putaran bertahan, ulangi sekali lagi dengan posisi menyerang."""
    return [
        0xF94003A9,  # 0  ldr x9, [x29]              ; bingkai convert()
        0xB940192A,  # 1  ldr w10, [x9, #0x18]
        0x7100055F,  # 2  cmp w10, #1
        0x54000121,  # 3  b.ne 12
        0x5280004A,  # 4  mov w10, #2
        0xB900192A,  # 5  str w10, [x9, #0x18]
        0xF940066D,  # 6  ldr x13, [x19, #8]
        0xF9401A68,  # 7  ldr x8, [x19, #0x30]
        0x2A1F03EE,  # 8  mov w14, wzr
        bl(at + 36, fill),
        0xAA1F03F6,  # 10 mov x22, xzr
        b(at + 44, LOOP),
        0xAA1303E0,  # 12 mov x0, x19                ; instruksi asli
        b(at + 52, LOOP_END + 4),
    ]


def set_defend(at):
    """Data tanpa bola hanya ditulis di putaran bertahan (atau di putaran asli)."""
    return [
        0xF94003A9,  # 0  ldr x9, [x29]
        0xB940192A,  # 1  ldr w10, [x9, #0x18]
        0x7100095F,  # 2  cmp w10, #2
        0x54000040,  # 3  b.eq 5
        b(at + 16, SET_DEFEND),
        0xD65F03C0,  # 5  ret
    ]


def role(at):
    """Posisi yang berbeda dari dasar tetap memakai peran pilihan pemain kalau sah di sana; kalau tidak, peran bawaan game."""
    return [
        0xA9BE7BFD,  # 0  stp x29, x30, [sp, #-0x20]!
        0x910003FD,  # 1  mov x29, sp
        bl(at + 8, GET_ROLE),
        0xB90013E0,  # 3  str w0, [sp, #0x10]
        0xF94003A9,  # 4  ldr x9, [x29]              ; bingkai 0xb6e600
        0xF9400129,  # 5  ldr x9, [x9]               ; bingkai convert()
        0xB940192A,  # 6  ldr w10, [x9, #0x18]
        0x3400032A,  # 7  cbz w10, 32
        0x8B160529,  # 8  add x9, x9, x22, lsl #1
        0x79404129,  # 9  ldrh w9, [x9, #0x20]
        0xF9400668,  # 10 ldr x8, [x19, #8]
        0x78767901,  # 11 ldrh w1, [x8, x22, lsl #1]
        0x6B09003F,  # 12 cmp w1, w9
        0x54000260,  # 13 b.eq 32
        0xAA1303E0,  # 14 mov x0, x19
        0xB94013E2,  # 15 ldr w2, [sp, #0x10]
        bl(at + 64, VALID_ROLE),
        0x37000100,  # 17 tbnz w0, #0, 25
        0xF9400668,  # 18 ldr x8, [x19, #8]
        0x78767901,  # 19 ldrh w1, [x8, x22, lsl #1]
        0xAA1F03E2,  # 20 mov x2, xzr
        0xAA1303E3,  # 21 mov x3, x19
        bl(at + 88, DEFAULT_ROLE),
        b(at + 92, at + 104),
        0xD503201F,  # 24 nop
        0xB94013E0,  # 25 ldr w0, [sp, #0x10]
        0x7100341F,  # 26 cmp w0, #13
        0x540000A1,  # 27 b.ne 32
        0xF9400668,  # 28 ldr x8, [x19, #8]
        0x78767908,  # 29 ldrh w8, [x8, x22, lsl #1]
        0x36300048,  # 30 tbz w8, #6, 32
        0x528002C0,  # 31 mov w0, #22                ; IF di STL/STR ditarik mesin ke tengah; 22 = perintah menyerang sama, tetap melebar
        0xA8C27BFD,  # 32 ldp x29, x30, [sp], #0x20
        0xD65F03C0,  # 33 ret
    ]


def coded(at, is_valid):
    """Z = 1 kalau ke-10 slot di daftar kedua x8 berkode sah. Merusak x9-x12, x15."""
    return [
        0xAA1E03EF,  # 0 mov x15, x30
        0xD2800149,  # 1 mov x9, #10
        0x7869790A,  # 2 ldrh w10, [x8, x9, lsl #1]
        bl(at + 12, is_valid),
        0x54000061,  # 4 b.ne 7
        0xF1000529,  # 5 subs x9, x9, #1
        0x54FFFF81,  # 6 b.ne 2
        0xD65F01E0,  # 7 ret x15
    ]


def match(at, is_coded, to_pos):
    """Pengganti 0xb6ec88 di pencocokan slot. Posisi bertahan unik dan tidak digeser peran, jadi cukup itu yang dibandingkan pemanggil;
    bagian dengan bola dikembalikan sama dengan isi mesin."""
    return [
        0xA9BD7BFD,  # 0  stp x29, x30, [sp, #-0x30]!
        0x910003FD,  # 1  mov x29, sp
        0xA90107E0,  # 2  stp x0, x1, [sp, #0x10]
        0xA9020FE2,  # 3  stp x2, x3, [sp, #0x20]
        0x340001F7,  # 4  cbz w23, 19                ; kiper
        0xF9401848,  # 5  ldr x8, [x2, #0x30]
        bl(at + 24, is_coded),
        0x54000181,  # 7  b.ne 19
        0x7877790A,  # 8  ldrh w10, [x8, x23, lsl #1]
        0x53067D4A,  # 9  lsr w10, w10, #6
        bl(at + 40, to_pos),
        0x2A0A03E1,  # 11 mov w1, w10
        0x910043E0,  # 12 add x0, sp, #0x10
        bl(at + 52, TO_GRID),
        0xB94013E8,  # 14 ldr w8, [sp, #0x10]
        0xB9400349,  # 15 ldr w9, [x26]
        0xAA088120,  # 16 orr x0, x9, x8, lsl #32
        0xA8C37BFD,  # 17 ldp x29, x30, [sp], #0x30
        0xD65F03C0,  # 18 ret
        0xA94107E0,  # 19 ldp x0, x1, [sp, #0x10]
        0xA9420FE2,  # 20 ldp x2, x3, [sp, #0x20]
        0xA8C37BFD,  # 21 ldp x29, x30, [sp], #0x30
        b(at + 88, TO_ENGINE),
    ]


def saved_roles(at, is_coded):
    """Taktik berkode: salin juga 11 peran (+8) dari catatan peran tersimpan x1 ke layar x0, lalu lanjut seperti asli."""
    return [
        0xAA1E03F0,  # 0  mov x16, x30
        0xF941C288,  # 1  ldr x8, [x20, #0x380]
        bl(at + 8, is_coded),
        0xAA1003FE,  # 3  mov x30, x16
        0x540000A1,  # 4  b.ne 9
        0xF9400428,  # 5  ldr x8, [x1, #8]
        0xF9000408,  # 6  str x8, [x0, #8]
        0xB840F029,  # 7  ldur w9, [x1, #0xf]
        0xB800F009,  # 8  stur w9, [x0, #0xf]
        b(at + 36, COPY_DUTY),
    ]


def patch(data):
    if len(data) != SIZE:
        raise SystemExit(f'ukuran {len(data)} bukan libgame.so 27.1.0 ({SIZE})')
    need = {ROLE_CALL: bl(ROLE_CALL, GET_ROLE), DEFEND_CALL: bl(DEFEND_CALL, SET_DEFEND), LOOP_END: 0xAA1303E0, MATCH_CALL: bl(MATCH_CALL, TO_ENGINE), DUTY_CALL: bl(DUTY_CALL, COPY_DUTY),
            CONVERT: CONVERT_FIRST, **CONTEXT, **GUARD, **KEEP,
            **{at: bl(at, WRAP) for at in LINE_CALLS}}
    for at, word in need.items():
        w = struct.unpack_from('<I', data, at)[0]
        if w != word:
            raise SystemExit(f'{at:#x}: instruksi {w:#010x} bukan {word:#010x}; masukannya harus libgame v5 (hasil patch_libgame_garis.py)')
    out, at = bytearray(data), CAVE

    def put(code):
        nonlocal at
        start = at
        struct.pack_into(f'<{len(code)}I', out, at, *code)
        at += 4 * len(code)
        assert at <= LIMIT
        return start

    is_valid, to_pos = put(valid(at)), put(decode(at))
    fill = put(apply(at, to_pos))
    for func, first in KEEP.items():
        struct.pack_into('<I', out, func, b(func, put(keep(at, func, first, is_valid))))
    struct.pack_into('<I', out, CONVERT, b(CONVERT, put(convert(at, is_valid, fill))))
    struct.pack_into('<I', out, ROLE_CALL, bl(ROLE_CALL, put(role(at))))
    struct.pack_into('<I', out, LOOP_END, b(LOOP_END, put(second_round(at, fill))))
    struct.pack_into('<I', out, DEFEND_CALL, bl(DEFEND_CALL, put(set_defend(at))))
    is_coded = put(coded(at, is_valid))
    struct.pack_into('<I', out, MATCH_CALL, bl(MATCH_CALL, put(match(at, is_coded, to_pos))))
    struct.pack_into('<I', out, DUTY_CALL, bl(DUTY_CALL, put(saved_roles(at, is_coded))))
    return bytes(out)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src = open(sys.argv[1], 'rb').read()
    dst = patch(src)
    open(sys.argv[2], 'wb').write(dst)
    changed = sum(src[i:i + 4] != dst[i:i + 4] for i in range(0, len(src), 4))
    print('masuk ', hashlib.sha256(src).hexdigest())
    print('keluar', hashlib.sha256(dst).hexdigest(), changed, 'instruksi berubah')
