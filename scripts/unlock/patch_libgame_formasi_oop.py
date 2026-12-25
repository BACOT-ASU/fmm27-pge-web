#!/usr/bin/env python3
"""Formasi tanpa bola (out of possession) terpisah di pertandingan (log 118). Untuk libgame.so 27.1.0 versi Netflix.

Pakai: patch_libgame_formasi_oop.py <libgame.so hasil patch_libgame_garis.py> <libgame.so keluar>

Taktik di game punya dua daftar 11 posisi: +8 (utama) dan +0x30 (kedua). Keduanya ikut tersimpan, tetapi game asli selalu
menyamakannya dan tidak pernah membaca yang kedua untuk pertandingan. Patch ini mengubah satu panggilan di 0xb6e600 (taktik ->
mesin pertandingan): kalau posisi kedua satu slot berbeda dari yang utama, posisi itu menjadi posisi tanpa bola, dan role tanpa
bolanya dikosongkan supaya mesin (0x2f3fd8c) mengisi role bawaan yang sah untuk posisi itu. Kalau sama, hasilnya seperti asli.
"""
import hashlib
import struct
import sys

from patch_libgame_garis import CALLS as LINE_CALLS, LIMIT, WRAP, wrapper as line_wrapper
from patch_libgame_unlockables import SIZE, bl

CALL, ORIGINAL, TO_ENGINE_POS = 0xB6EADC, 0xB6EC88, 0x1A74320
AT = WRAP + 4 * len(line_wrapper())
# register pemanggil yang dipakai: x19 taktik, x22 slot, w23 tanda konteks, x28 data tanpa bola (role di +0x40)
CONTEXT = {0xB6EAA8: 0xAA1303E0, 0xB6EAAC: 0x2A1603E1, 0xB6EABC: 0x381D43B7, 0xB6EAE8: 0xB9005BE8, 0xB6EA9C: 0x910163E0}


def hook():
    code = [
        0xA9BE7BFD,  # 0  stp x29, x30, [sp, #-0x20]!
        0x910003FD,  # 1  mov x29, sp
        bl(AT + 8, ORIGINAL),
        0xF9000BE0,  # 3  str x0, [sp, #0x10]        ; bawah = dengan bola, atas = tanpa bola
        0xF9401A68,  # 4  ldr x8, [x19, #0x30]
        0xF9400669,  # 5  ldr x9, [x19, #8]
        0x78767901,  # 6  ldrh w1, [x8, x22, lsl #1]
        0x78767929,  # 7  ldrh w9, [x9, x22, lsl #1]
        0x6B09003F,  # 8  cmp w1, w9
        0x54000240,  # 9  b.eq selesai (27)
        0x34000221,  # 10 cbz w1, selesai
        0xD280000A,  # 11 mov x10, #0
        0xEB16015F,  # 12 cmp x10, x22
        0x54000080,  # 13 b.eq lanjut (17)
        0x786A790B,  # 14 ldrh w11, [x8, x10, lsl #1]
        0x6B01017F,  # 15 cmp w11, w1
        0x54000160,  # 16 b.eq selesai               ; posisi dobel -> abaikan
        0x9100054A,  # 17 add x10, x10, #1
        0xF1002D5F,  # 18 cmp x10, #11
        0x54FFFF21,  # 19 b.ne 12
        0x910063E0,  # 20 add x0, sp, #0x18
        0x390073F7,  # 21 strb w23, [sp, #0x1c]
        bl(AT + 4 * 22, TO_ENGINE_POS),
        0xB9401BE8,  # 23 ldr w8, [sp, #0x18]
        0xB90017E8,  # 24 str w8, [sp, #0x14]
        0xF900239F,  # 25 str xzr, [x28, #0x40]
        0xD503201F,  # 26 nop
        0xF9400BE0,  # 27 ldr x0, [sp, #0x10]
        0xA8C27BFD,  # 28 ldp x29, x30, [sp], #0x20
        0xD65F03C0,  # 29 ret
    ]
    assert AT + 4 * len(code) <= LIMIT
    return code


def patch(data):
    if len(data) != SIZE:
        raise SystemExit(f'ukuran {len(data)} bukan libgame.so 27.1.0 ({SIZE})')
    need = {CALL: bl(CALL, ORIGINAL), **CONTEXT, **{at: bl(at, WRAP) for at in LINE_CALLS}}
    for at, word in need.items():
        w = struct.unpack_from('<I', data, at)[0]
        if w != word:
            raise SystemExit(f'{at:#x}: instruksi {w:#010x} bukan {word:#010x}; jalankan patch_libgame_garis.py dulu, atau sudah dipatch')
    out = bytearray(data)
    struct.pack_into('<I', out, CALL, bl(CALL, AT))
    struct.pack_into(f'<{len(hook())}I', out, AT, *hook())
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
