#!/usr/bin/env python3
"""Tiga formasi: dasar, menyerang (dengan bola), bertahan (tanpa bola). Untuk libgame.so 27.1.0 versi Netflix (log 123, v7).

Pakai: patch_libgame_formasi_oop.py <libgame.so hasil patch_libgame_garis.py (v5)> <libgame.so keluar>

Taktik di game punya dua daftar 11 posisi: +8 (dasar, dipakai semua layar) dan +0x30 (kedua, asli selalu disamakan). Patch ini
memakai daftar kedua untuk menyimpan dua posisi sekaligus per slot:
  bit 15 = 1 | sisi bertahan (9-11) | garis bertahan (6-8) | sisi menyerang (3-5) | garis menyerang (0-2)
  garis 0-4 = D DM M AM ST, sisi 0-4 = L CL C CR R. Slot kiper tetap 1.
Tiga perubahan:
  1. 0x159ca30 (hitung ulang posisi dari titik lapangan, jalan setiap save dimuat) tidak lagi menghapus nilai berkode itu.
  2. 0x1598910 (geser pemain di game) hanya mengubah formasi dasar kalau slotnya berkode.
  3. 0xb6e600 (taktik -> mesin pertandingan): selama fungsi ini jalan, daftar dasar diisi posisi menyerang lalu dikembalikan.
     Slot yang posisi menyerangnya berbeda dari dasar memakai role bawaan game untuk posisi itu (0x18327e4; STL/STR role 22 supaya tetap melebar); posisi bertahan yang
     berbeda dari menyerang memakai role bawaan mesin (0x2f3fd8c). Kalau tidak semua 10 slot berkode sah: seperti asli.
Kode ditaruh di 0x243bb2c-0x243bef4 yang tidak pernah jalan (0x243bb28 selalu melompatinya karena 0xb4db0c selalu 1).
"""
import hashlib
import struct
import sys

from patch_libgame_garis import CALLS as LINE_CALLS, WRAP
from patch_libgame_unlockables import SIZE, bl

CAVE, LIMIT = 0x243BB2C, 0x243BEF4
CONVERT, ROLE_CALL, POS_CALL = 0xB6E600, 0xB6E690, 0xB6EADC
GET_ROLE, DEFAULT_ROLE, ENGINE_POS, TO_ENGINE_POS = 0x1832FF4, 0x18327E4, 0xB6EC88, 0x1A74320
KEEP = {0x159CA30: 0xD103C3FF, 0x1598910: 0xD102C3FF}  # fungsi -> instruksi pertamanya (sub sp, sp, #n)
CONVERT_FIRST = 0xD104C3FF
GUARD = {0xB4DB0C: 0x52800020, 0xB4DB10: 0xD65F03C0, 0x243BB24: bl(0x243BB24, 0xB4DB0C), 0x243BB28: 0x37001E60}
# register di 0xb6e600: x19 taktik, x22 slot, w23 tanda konteks, x28 data slot tanpa bola (role di +0x40), x29 = sp + 0xd0
CONTEXT = {0xB6E604: 0xA90D7BFD, 0xB6E61C: 0x910343FD, 0xB6E68C: 0x2A1603E1, 0xB6E698: 0x2A0003F9, 0xB6EAA8: 0xAA1303E0,
           0xB6EAAC: 0x2A1603E1, 0xB6EABC: 0x381D43B7, 0xB6EAE8: 0xB9005BE8, 0xB6EA9C: 0x910163E0}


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


def convert(at, is_valid, to_pos):
    """Pembungkus 0xb6e600. Bingkainya: +0x10 taktik, +0x18 tanda formasi berkode, +0x20 salinan 11 posisi dasar."""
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
        0x54000161,  # 12 b.ne 23
        0xF1000529,  # 13 subs x9, x9, #1
        0x54FFFF81,  # 14 b.ne 10
        0xD2800149,  # 15 mov x9, #10
        0x7869790A,  # 16 ldrh w10, [x8, x9, lsl #1]
        bl(at + 68, to_pos),
        0x782979AA,  # 18 strh w10, [x13, x9, lsl #1]
        0xF1000529,  # 19 subs x9, x9, #1
        0x54FFFF81,  # 20 b.ne 16
        0x5280002A,  # 21 mov w10, #1
        0xB9001BEA,  # 22 str w10, [sp, #0x18]
        bl(at + 92, at + 140),
        0xB9401BEA,  # 24 ldr w10, [sp, #0x18]
        0x340000EA,  # 25 cbz w10, 32
        0xF9400BE9,  # 26 ldr x9, [sp, #0x10]
        0xF9400529,  # 27 ldr x9, [x9, #8]
        0x3DC00BE0,  # 28 ldr q0, [sp, #0x20]
        0xF842E3EA,  # 29 ldur x10, [sp, #0x2e]
        0x3D800120,  # 30 str q0, [x9]
        0xF800E12A,  # 31 stur x10, [x9, #0xe]
        0xA8C47BFD,  # 32 ldp x29, x30, [sp], #0x40
        0xD65F03C0,  # 33 ret
        0xD503201F,  # 34 nop
        CONVERT_FIRST,  # 35 instruksi asli
        b(at + 144, CONVERT + 4),
    ]


def role(at):
    """Pengganti pengambilan role: posisi menyerang yang berbeda dari dasar memakai role bawaan posisi itu."""
    return [
        0xA9BF7BFD,  # 0  stp x29, x30, [sp, #-0x10]!
        0x910003FD,  # 1  mov x29, sp
        bl(at + 8, GET_ROLE),
        0xF94003A9,  # 3  ldr x9, [x29]              ; bingkai 0xb6e600
        0xF9400129,  # 4  ldr x9, [x9]               ; bingkai convert()
        0xB940192A,  # 5  ldr w10, [x9, #0x18]
        0x3400020A,  # 6  cbz w10, 22
        0x8B160529,  # 7  add x9, x9, x22, lsl #1
        0x79404129,  # 8  ldrh w9, [x9, #0x20]
        0xF9400668,  # 9  ldr x8, [x19, #8]
        0x78767901,  # 10 ldrh w1, [x8, x22, lsl #1]
        0x6B09003F,  # 11 cmp w1, w9
        0x54000140,  # 12 b.eq 22
        0xAA1F03E2,  # 13 mov x2, xzr
        0xAA1303E3,  # 14 mov x3, x19
        bl(at + 60, DEFAULT_ROLE),
        0x7100341F,  # 16 cmp w0, #13
        0x540000A1,  # 17 b.ne 22
        0xF9400668,  # 18 ldr x8, [x19, #8]
        0x78767908,  # 19 ldrh w8, [x8, x22, lsl #1]
        0x36300048,  # 20 tbz w8, #6, 22
        0x528002C0,  # 21 mov w0, #22                ; di STL/STR role 13 ditarik ke STCL/STCR; 22 = perintah sama, tetap melebar
        0xA8C17BFD,  # 22 ldp x29, x30, [sp], #0x10
        0xD65F03C0,  # 23 ret
    ]


def out_of_possession(at, to_pos):
    return [
        0xA9BD7BFD,  # 0  stp x29, x30, [sp, #-0x30]!
        0x910003FD,  # 1  mov x29, sp
        bl(at + 8, ENGINE_POS),
        0xF9000BE0,  # 3  str x0, [sp, #0x10]        ; bawah = dengan bola, atas = tanpa bola
        0xF94003A9,  # 4  ldr x9, [x29]
        0xF9400129,  # 5  ldr x9, [x9]
        0xB940192A,  # 6  ldr w10, [x9, #0x18]
        0x3400026A,  # 7  cbz w10, 26
        0x34000256,  # 8  cbz w22, 26                ; kiper
        0xF9401A68,  # 9  ldr x8, [x19, #0x30]
        0x7876790A,  # 10 ldrh w10, [x8, x22, lsl #1]
        0x53067D4A,  # 11 lsr w10, w10, #6
        bl(at + 48, to_pos),
        0xF9400668,  # 13 ldr x8, [x19, #8]
        0x78767909,  # 14 ldrh w9, [x8, x22, lsl #1]
        0x6B09015F,  # 15 cmp w10, w9
        0x54000140,  # 16 b.eq 26                    ; sama dengan posisi menyerang
        0xF900239F,  # 17 str xzr, [x28, #0x40]
        0x910063E0,  # 18 add x0, sp, #0x18
        0x390073F7,  # 19 strb w23, [sp, #0x1c]
        0x2A0A03E1,  # 20 mov w1, w10
        bl(at + 84, TO_ENGINE_POS),
        0xB9401BE8,  # 22 ldr w8, [sp, #0x18]
        0xB90017E8,  # 23 str w8, [sp, #0x14]
        0xD503201F,  # 24 nop
        0xD503201F,  # 25 nop
        0xF9400BE0,  # 26 ldr x0, [sp, #0x10]
        0xA8C37BFD,  # 27 ldp x29, x30, [sp], #0x30
        0xD65F03C0,  # 28 ret
    ]


def patch(data):
    if len(data) != SIZE:
        raise SystemExit(f'ukuran {len(data)} bukan libgame.so 27.1.0 ({SIZE})')
    need = {ROLE_CALL: bl(ROLE_CALL, GET_ROLE), POS_CALL: bl(POS_CALL, ENGINE_POS), CONVERT: CONVERT_FIRST, **CONTEXT, **GUARD, **KEEP,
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
    for func, first in KEEP.items():
        struct.pack_into('<I', out, func, b(func, put(keep(at, func, first, is_valid))))
    struct.pack_into('<I', out, CONVERT, b(CONVERT, put(convert(at, is_valid, to_pos))))
    struct.pack_into('<I', out, ROLE_CALL, bl(ROLE_CALL, put(role(at))))
    struct.pack_into('<I', out, POS_CALL, bl(POS_CALL, put(out_of_possession(at, to_pos))))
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
