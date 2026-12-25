#!/usr/bin/env python3
"""IGE lebih lengkap dan formasi In/Out Possession langsung di dalam game (log 138). Untuk libgame.so 27.1.0 versi Netflix.

Pakai: patch_libgame_dalam_game.py <libgame.so hasil patch_libgame_formasi_oop.py (v9)> <libgame.so keluar>
Butuh clang, ld.lld, llvm-objcopy, llvm-nm (kodenya di dalam_game/dalam_game.c dan dalam_game/sambungan.S).

Kode baru tidak muat di sela kode lama, jadi ditaruh di ujung file sebagai segmen baru: catatan PT_NOTE (tidak dipakai saat berjalan)
diubah menjadi PT_LOAD baca + jalan di alamat CODE. Data tulisnya di ujung .bss (memsz segmen data ditambah).
"""
import hashlib
import os
import struct
import subprocess
import sys
import tempfile

from patch_libgame_unlockables import SIZE, bl

CODE, DATA, DATA_END = 0x3C48000, 0x3C44EE0, 0x3C48000
BSS_START, BSS_MEMSZ = 0x32131A8, 0xA31D30
INPUT_SHA = '7fad7f95'  # libgame v9

GAME = {  # nama di kode C / sambungan → alamat
    'g_new': 0x30C26B0, 'g_text': 0x22B96E8, 'g_text_free': 0x226AFD4, 'g_font': 0xBCC208, 'g_label': 0xBC7518, 'g_columns': 0xBC2A4C,
    'g_cell': 0xBC77E8, 'g_set_text': 0xBB3EDC, 'g_adjuster': 0xF45F10, 'g_check_text': 0x10A2A04, 'g_confirm': 0x10A0D4C, 'g_changed': 0x109EFF0,
    'g_ige_page': 0x1099A98, 'g_minus': 0x10A0E3C, 'g_plus': 0x10A1044, 'g_ige_after': 0x109F824,
    'g_set_position': 0x1598910, 'g_role_reset': 0x1833014, 'g_same_tactic': 0x15990E4, 'g_position_rest': 0x1599F10, 'g_ui_begin': 0xE00000,
    'g_tactics_draw': 0x1377260, 'g_tactics_event': 0x1378328, 'g_tactics_update': 0x1378FCC, 'g_tab_add': 0x1369D34, 'g_tab_original': 0x1369CF0,
    'g_button': 0xBB32E8, 'g_button_scale': 0x136A8E4,
    # data: penunjuk di .got dan .rodata
    'g_styles_got': 0x31F9FB0, 'g_colour1_got': 0x31FA510, 'g_colour2_got': 0x31FA380, 'g_colour_selected_got': 0x31FA110, 'g_no_sound_got': 0x31FA9D0,
    'g_font_left': 0x5A4818, 'g_ige_widths': 0x64CC98,
}
CALLS = {  # alamat bl → (fungsi asli, fungsi baru)
    0xF27D7C: ('g_ige_page', 'ige_new_page'), 0x109E98C: ('g_check_text', 'hook_ige_rows'), 0x109F78C: ('g_minus', 'hook_minus'),
    0x109F318: ('g_plus', 'hook_plus'), 0x109F5D0: ('g_confirm', 'ige_confirm'), 0x109ACF8: ('g_changed', 'ige_changed'),
    0x137EE0C: ('g_set_position', 'tactics_drag'), 0x137EE48: ('g_role_reset', 'tactics_role'), 0x198F95C: ('g_same_tactic', 'tactics_same'),
}
JUMPS = {0x1599F0C: (0x12001C28, 'hook_position'), 0x1369CEC: (0x52802E00, 'hook_tab')}  # alamat → (instruksi asli, fungsi baru)
TABLE = {  # entri relokasi vtable halaman Tactics: letak di file → (letak vtable, fungsi asli, fungsi baru)
    0x1B62A8: (0x3116E08, 'g_tactics_draw', 'hook_tactics_draw'), 0x1B6308: (0x3116E28, 'g_tactics_event', 'tactics_event'),
    0x1B6320: (0x3116E30, 'g_tactics_update', 'hook_tactics_update'),
}


def compile_code():
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dalam_game')
    with tempfile.TemporaryDirectory() as tmp:
        path = lambda name: os.path.join(tmp, name)
        run = lambda *cmd: subprocess.run(cmd, check=True, capture_output=True, text=True).stdout
        flags = ['--target=aarch64-linux-gnu', '-O2', '-ffreestanding', '-fno-jump-tables', '-fno-stack-protector', '-fno-pic', '-fno-builtin',
                 '-fno-asynchronous-unwind-tables', '-fno-unwind-tables', '-mno-outline-atomics', '-mgeneral-regs-only', '-ffixed-x18', '-Wall', '-Werror']
        run('clang', *flags, '-c', os.path.join(here, 'dalam_game.c'), '-o', path('c.o'))
        run('clang', '--target=aarch64-linux-gnu', '-c', os.path.join(here, 'sambungan.S'), '-o', path('s.o'))
        with open(path('x.ld'), 'w') as f:
            f.write(f'SECTIONS {{ . = {CODE:#x}; .text : {{ *(.text*) *(.rodata*) }} .bss {DATA:#x} : {{ *(.bss*) *(COMMON) }} '
                    '.sisa : { *(.data*) *(.got*) } ASSERT(SIZEOF(.sisa) == 0, "ada data awal") /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame*) } }')
        run('ld.lld', '-static', '-T', path('x.ld'), *(f'--defsym={k}={v:#x}' for k, v in GAME.items()), path('c.o'), path('s.o'), '-o', path('x.elf'))
        run('llvm-objcopy', '-O', 'binary', '--only-section=.text', path('x.elf'), path('x.bin'))
        symbols = {p[2]: int(p[0], 16) for p in (line.split() for line in run('llvm-nm', path('x.elf')).splitlines()) if len(p) == 3}
        ends = [int(p[0], 16) + int(p[1], 16) for p in (line.split() for line in run('llvm-nm', '-S', path('x.elf')).splitlines()) if len(p) == 4 and p[2] in 'bB']
        assert max(ends) <= DATA_END
        return open(path('x.bin'), 'rb').read(), symbols


def patch(data):
    if len(data) != SIZE or not hashlib.sha256(data).hexdigest().startswith(INPUT_SHA):
        raise SystemExit('masukannya harus libgame v9 (hasil patch_libgame_formasi_oop.py)')
    code, new = compile_code()
    out = bytearray(data)
    word = lambda at: struct.unpack_from('<I', data, at)[0]
    for at, (old, name) in CALLS.items():
        assert word(at) == bl(at, GAME[old]), hex(at)
        struct.pack_into('<I', out, at, bl(at, new[name]))
    for at, (first, name) in JUMPS.items():
        assert word(at) == first, hex(at)
        struct.pack_into('<I', out, at, bl(at, new[name]) & ~0x80000000)
    for at, (where, old, name) in TABLE.items():
        assert struct.unpack_from('<QQq', data, at) == (where, 1027, GAME[old]), hex(at)
        struct.pack_into('<q', out, at + 16, new[name])
    heads, count = struct.unpack_from('<Q', data, 32)[0], struct.unpack_from('<H', data, 56)[0]
    offset = (len(data) + 0x3FFF) & ~0x3FFF
    done = 0
    for i in range(count):
        at = heads + 56 * i
        kind, _, _, vaddr, _, _, memsz, _ = struct.unpack_from('<IIQQQQQQ', data, at)
        if kind == 1 and vaddr == BSS_START:
            assert memsz == BSS_MEMSZ
            struct.pack_into('<Q', out, at + 40, DATA_END - vaddr)
            done += 1
        if kind == 4:
            assert i == count - 1  # segmen PT_LOAD harus urut naik
            struct.pack_into('<IIQQQQQQ', out, at, 1, 5, offset, CODE, CODE, len(code), len(code), 0x4000)
            done += 1
    assert done == 2
    return bytes(out) + bytes(offset - len(data)) + code


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    src = open(sys.argv[1], 'rb').read()
    dst = patch(src)
    open(sys.argv[2], 'wb').write(dst)
    print('masuk ', hashlib.sha256(src).hexdigest(), len(src))
    print('keluar', hashlib.sha256(dst).hexdigest(), len(dst))
