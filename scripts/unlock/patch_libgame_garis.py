#!/usr/bin/env python3
"""Garis relasi di Tactics muncul dari dua arah untuk semua posisi (log 117). Untuk libgame.so 27.1.0 versi Netflix.

Pakai: patch_libgame_garis.py <libgame.so masuk> <libgame.so keluar>   (masuk = asli atau hasil patch_libgame_unlockables.py)

Cek posisi 0x1839ab4(_, taktik, posisi A, posisi B) tidak simetris (mis. sayap→striker ya, striker→sayap tidak).
Dua pemanggil yang menggambar garis diarahkan ke pembungkus: cek(A,B) atau cek(B,A).
Pemanggil ketiga (0x18397a4, pembentuk hubungan selama pertandingan) TIDAK diubah: ia sudah mencoba kedua arah.
"""
import hashlib
import struct
import sys

from patch_libgame_unlockables import CAVE, CAVE_GUARD, SIZE, bl, cave

CHECK, CALLS = 0x1839AB4, (0xF4D7B4, 0xF4E2F8)
# sesudah pembungkus title, masih di blok kode yang tidak pernah jalan (0x11f6b00–0x11f6c1c)
WRAP, LIMIT = CAVE + 4 * len(cave()), 0x11F6C1C


def wrapper():
    code = [
        0xA9BD7BFD,  # stp x29, x30, [sp, #-0x30]!
        0xA90153F3,  # stp x19, x20, [sp, #0x10]
        0xF90013F5,  # str x21, [sp, #0x20]
        0x910003FD,  # mov x29, sp
        0xAA0103F3,  # mov x19, x1
        0xAA0203F4,  # mov x20, x2
        0xAA0303F5,  # mov x21, x3
        bl(WRAP + 28, CHECK),
        0x370000A0,  # tbnz w0, #0, +20
        0xAA1303E1,  # mov x1, x19
        0xAA1503E2,  # mov x2, x21
        0xAA1403E3,  # mov x3, x20
        bl(WRAP + 48, CHECK),
        0xF94013F5,  # ldr x21, [sp, #0x20]
        0xA94153F3,  # ldp x19, x20, [sp, #0x10]
        0xA8C37BFD,  # ldp x29, x30, [sp], #0x30
        0xD65F03C0,  # ret
    ]
    assert WRAP + 4 * len(code) <= LIMIT
    return code


def patch(data):
    if len(data) != SIZE:
        raise SystemExit(f'ukuran {len(data)} bukan libgame.so 27.1.0 ({SIZE})')
    out = bytearray(data)
    for at in (0xB4DB0C, 0xB4DB10, 0x11F6AFC):  # blok kode itu memang selalu dilompati
        if struct.unpack_from('<I', data, at)[0] != CAVE_GUARD[at]:
            raise SystemExit(f'{at:#x}: instruksi tidak dikenal, batal')
    for at in CALLS:
        if struct.unpack_from('<I', data, at)[0] != bl(at, CHECK):
            raise SystemExit(f'{at:#x}: bukan panggilan cek posisi (sudah dipatch?), batal')
        struct.pack_into('<I', out, at, bl(at, WRAP))
    struct.pack_into(f'<{len(wrapper())}I', out, WRAP, *wrapper())
    return bytes(out)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src = open(sys.argv[1], 'rb').read()
    dst = patch(src)
    open(sys.argv[2], 'wb').write(dst)
    print('masuk ', hashlib.sha256(src).hexdigest())
    changed = sum(src[i:i + 4] != dst[i:i + 4] for i in range(0, len(src), 4))
    print('keluar', hashlib.sha256(dst).hexdigest(), changed, 'instruksi berubah')
