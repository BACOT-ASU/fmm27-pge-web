#!/usr/bin/env python3
"""Membuka Unlockables (Additional Options) di libgame.so 27.1.0 versi Netflix (log 110).

Pakai: patch_libgame_unlockables.py <libgame.so masuk> <libgame.so keluar>

Tanda "terbuka" ada di objek profil 0x369e530: +0x35 Rich Benefactor, +0x36 Abolish Transfer Windows, +0x37 Become Unsackable,
+0x38 Remove Loan Restrictions, +0x3a Abolish Work Permits (+0x3b In-Game Editor selalu terbuka di versi Netflix, 0x146ab60).
Halaman Manager Profile saat mulai karier baru (log 111): +0x55 lisensi pelatih (3 = Gold; 0 mengunci Badge dan Coaching Style),
+0x56 pilihan reputasi (2 = semua), dan daftar title yang pernah diraih (manager_title_cache.dat; kosong = Manager Titles terkunci).
Hanya titik pemeriksaan milik Unlockables yang diubah. Fungsi 0xb92d04 / 0xb92d0c TIDAK diubah: dipakai bersama kelas lain.
Pencatatan achievement (0x19d2cb8) dan isi profil juga tidak diubah.
"""
import hashlib
import struct
import sys

SIZE = 52_515_648
# alamat: (register, offset tanda) → `ldrb wR, [xN, #offset]` menjadi `mov wR, #1`
READS = {
    # halaman Additional Options saat mulai karier baru (0x12028c4)
    0x1202C38: (8, 0x36), 0x1202D18: (8, 0x38), 0x1202DFC: (8, 0x3A),
    0x1203664: (8, 0x36), 0x120404C: (8, 0x3A), 0x120414C: (8, 0x38),
    # halaman pengaturan di dalam karier (0x12edbf8 dan pembaca saklarnya)
    0x12EDE48: (8, 0x36), 0x12EDE50: (8, 0x38), 0x12EDEB4: (8, 0x36), 0x12EDFC0: (8, 0x38), 0x12EE2C4: (8, 0x3A),
    0x12EB384: (20, 0x36), 0x12EB3E0: (20, 0x38), 0x12EB4A0: (20, 0x3A),
    # penyimpanan pilihan (0x146abc8, 0x146ad94, 0x146add8, 0x146ae3c, 0x146ae80, 0x146b120)
    0x146AC04: (8, 0x35), 0x146ADB8: (8, 0x38), 0x146AE04: (8, 0x36), 0x146AE60: (8, 0x37), 0x146AEAC: (8, 0x3A),
    0x146B920: (8, 0x36), 0x146B96C: (8, 0x38), 0x146B9B8: (8, 0x37), 0x146BA04: (8, 0x3A),
    # efek izin kerja (0x1aa040c)
    0x1AA0430: (9, 0x3A),
}
# bagian 0x146b120 yang membaca tanda lewat alamat penuh 0x369e000 + 0x530 + tanda
READS_ABS = {0x146B950: (8, 0x566), 0x146B99C: (8, 0x568), 0x146B9E8: (8, 0x567), 0x146BA34: (8, 0x56A)}
# alamat pemanggilan → fungsi yang dipanggil; `bl f` menjadi `mov w0, #1`
RICH, UNSACK = 0xB92D04, 0xB92D0C
CALLS = {
    0x1202FB0: RICH, 0x1203024: RICH, 0x1204514: RICH, 0x12EB31C: RICH, 0x12EDC84: RICH,
    0x12030F0: UNSACK, 0x1203180: UNSACK, 0x12044F4: UNSACK, 0x12EB440: UNSACK, 0x12EE0D8: UNSACK,
}
# lisensi pelatih dan pilihan reputasi: alamat → (register, offset, nilai); ldrb/ldrsb menjadi `mov wR, #nilai`
VALUES = {
    0x11F4338: (9, 0x55, 3), 0x11F68A4: (24, 0x55, 3), 0x11F69CC: (25, 0x55, 3), 0x11F9F00: (8, 0x55, 3),
    0x168A76C: (8, 0x55, 3),  # penerapan lisensi saat karier dibuat
    # halaman staf/manajer di dalam karier
    0x10041C8: (21, 0x55, 3), 0x1006104: (21, 0x55, 3), 0x1012270: (21, 0x55, 3), 0x1013F18: (21, 0x55, 3),
    0x1189258: (9, 0x55, 3), 0x118D190: (2, 0x55, 3),
    0x11F64D8: (21, 0x56, 2), 0x11FA090: (8, 0x56, 2),
}
# Title: pemuat daftar title (0x158aa88) dibungkus fungsi kecil yang lalu menambahkan 15 title (id 0-15, tanpa 6 = Jinxed)
# lewat fungsi tambah milik game (0x158aedc; title yang sudah ada dilewati). Tempatnya: sisa kode ikon toko di 0x11f6b00-0x11f6c1c
# yang tidak pernah jalan, karena 0x11f6afc selalu melompatinya (0xb4db0c selalu 1).
LOAD_TITLES, ADD_TITLE, INIT_CALL, CAVE = 0x158AA88, 0x158AEDC, 0xC7F448, 0x11F6B00
CAVE_GUARD = {0xB4DB0C: 0x52800020, 0xB4DB10: 0xD65F03C0, 0x11F6AFC: 0x37000920, 0x11F6B00: 0xD10283A0}


def mov1(reg):
    return 0x52800020 | reg


def bl(at, target):
    return 0x94000000 | ((target - at) // 4 & 0x3FFFFFF)


def cave():
    return [
        0xA9BE7BFD,  # stp x29, x30, [sp, #-0x20]!
        0xA90153F3,  # stp x19, x20, [sp, #0x10]
        0x910003FD,  # mov x29, sp
        0xAA0003F3,  # mov x19, x0
        bl(CAVE + 16, LOAD_TITLES),
        0x52800014,  # mov w20, #0
        0x71001A9F,  # cmp w20, #6
        0x54000080,  # b.eq +16
        0xAA1303E0,  # mov x0, x19
        0x2A1403E1,  # mov w1, w20
        bl(CAVE + 40, ADD_TITLE),
        0x11000694,  # add w20, w20, #1
        0x7100429F,  # cmp w20, #16
        0x54FFFF21,  # b.ne -28
        0xA94153F3,  # ldp x19, x20, [sp, #0x10]
        0xA8C27BFD,  # ldp x29, x30, [sp], #0x20
        0xD65F03C0,  # ret
    ]


def patch(data):
    if len(data) != SIZE:
        raise SystemExit(f'ukuran {len(data)} bukan libgame.so 27.1.0 ({SIZE})')
    out = bytearray(data)
    for table in (READS, READS_ABS):
        for at, (reg, off) in table.items():
            w = struct.unpack_from('<I', data, at)[0]
            if w & 0xFFC00000 != 0x39400000 or (w >> 10) & 0xFFF != off or w & 31 != reg:
                raise SystemExit(f'{at:#x}: instruksi {w:#010x} tidak dikenal, batal')
            struct.pack_into('<I', out, at, mov1(reg))
    for at, target in CALLS.items():
        w = struct.unpack_from('<I', data, at)[0]
        if w != bl(at, target):
            raise SystemExit(f'{at:#x}: instruksi {w:#010x} tidak dikenal, batal')
        struct.pack_into('<I', out, at, mov1(0))
    for at, (reg, off, value) in VALUES.items():
        w = struct.unpack_from('<I', data, at)[0]
        if w & 0xFFC00000 not in (0x39400000, 0x39C00000) or (w >> 10) & 0xFFF != off or w & 31 != reg:
            raise SystemExit(f'{at:#x}: instruksi {w:#010x} tidak dikenal, batal')
        struct.pack_into('<I', out, at, 0x52800000 | value << 5 | reg)
    for at, word in {**CAVE_GUARD, INIT_CALL: bl(INIT_CALL, LOAD_TITLES)}.items():
        w = struct.unpack_from('<I', data, at)[0]
        if w != word:
            raise SystemExit(f'{at:#x}: instruksi {w:#010x} tidak dikenal, batal')
    struct.pack_into(f'<{len(cave())}I', out, CAVE, *cave())
    struct.pack_into('<I', out, INIT_CALL, bl(INIT_CALL, CAVE))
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
