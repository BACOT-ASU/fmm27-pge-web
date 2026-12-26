#!/usr/bin/env python3
"""IGE lebih lengkap dan formasi In/Out Possession langsung di dalam game, plus overlap lalu crossing + Match Settings dan Full Match (log 138, 142–145). Untuk libgame.so 27.1.0 versi Netflix.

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
    'g_row_height': 0xBC7A94, 'g_image_dir': 0x226B518, 'g_button_images': 0xBB3AC0,
    'g_sort_reserves': 0x2830550, 'g_nation_uid': 0xDC4CBC, 'g_team_uid': 0xDC3F5C, 'g_club': 0xDC4BA0, 'g_club_team': 0xDC740C,
    'g_division': 0xDC47DC, 'g_comp': 0xDC3DFC, 'g_stage': 0x23BA56C,
    'g_new': 0x30C26B0, 'g_text': 0x22B96E8, 'g_text_free': 0x226AFD4, 'g_font': 0xBCC208, 'g_label': 0xBC7518, 'g_columns': 0xBC2A4C,
    'g_cell': 0xBC77E8, 'g_set_text': 0xBB3EDC, 'g_adjuster': 0xF45F10, 'g_confirm': 0x10A0D4C, 'g_changed': 0x109EFF0,
    'g_ige_page': 0x1099A98, 'g_minus': 0x10A0E3C, 'g_plus': 0x10A1044, 'g_ige_after': 0x109F824,
    'g_stars': 0x109FDC8, 'g_rating_label': 0xBD9204, 'g_append': 0x22B9E40, 'g_set_ca': 0x1B202C0, 'g_set_pa': 0x1B202E0,
    'g_set_position': 0x1598910, 'g_role_reset': 0x1833014, 'g_same_tactic': 0x15990E4, 'g_position_rest': 0x1599F10, 'g_ui_begin': 0xE00000,
    'g_tactics_draw': 0x1377260, 'g_tactics_event': 0x1378328, 'g_tactics_update': 0x1378FCC, 'g_squad_pitch': 0xFF319C, 'g_tactics_pitch': 0x1379E54,
    'g_squad_draw': 0xFE1D5C, 'g_squad_parts': 0xE83BDC, 'g_squad_event': 0xFE4DF4, 'g_squad_update': 0xFF5714, 'g_squad_drag': 0xFE739C,
    'g_squad_flag': 0x369A25C, 'g_slot_of': 0x159B9BC, 'g_slot_of_cell': 0x159B81C, 'g_cell_position': 0x159B994,
    'g_line_has_centre': 0x15A2ED4, 'g_sort_slots': 0x159BAA0,
    'g_button': 0xBB32E8, 'g_margin': 0x15A2798, 'g_style_font': 0xBDC50C, 'g_text_width': 0xB99124, 'g_checkbox': 0xBC6A60,
    'g_people': 0x3BDE1D0, 'g_person': 0x1A654F4, 'g_person_name': 0x1A8BB34, 'g_relation_add': 0x18389F8, 'g_relation_change': 0x183C484,
    'g_staff_page': 0x1092F90, 'g_staff_event': 0x1095C28, 'g_staff_confirm': 0x10983C4, 'g_direction': 0xBD2C84, 'g_staff_stars': 0x1097514,
    'g_staff_coach': 0x1094690, 'g_staff_scout': 0x1094A80, 'g_staff_physio': 0x1094E40, 'g_staff_manager': 0x1095200,
    'g_nonplayer': 0x1A8C130, 'g_coach': 0x1A8C160, 'g_dropdown': 0xF45BE8, 'g_formation': 0x15B3554, 'g_formation_name': 0x15B3004,
    'g_trait_name': 0x1AF2218, 'g_cross_level': 0x2F06994, 'g_option_value': 0x2E79918, 'g_choice': 0xF44A30,
    'g_recolour': 0xBAD088, 'g_add_child': 0xBD3248, 'g_relation_colour': 0x183C380, 'g_ige_event': 0x109F0E8, 'g_trait_complex': 0x188FBA8,
    'g_overlay': 0x1386B60, 'g_image_load': 0xB9E3A4, 'g_image_width': 0xB9B238, 'g_image_height': 0xB964F8, 'g_image_resize': 0xB9FAB0,
    'g_options_item': 0x13E3CE4, 'g_match_settings': 0x11D0DE0, 'g_close_page': 0xF2F188, 'g_match_page': 0xF46430, 'g_match_option': 0x11D2B24,
    'g_replay': 0xB615A4, 'g_in_highlight': 0xB65F24, 'g_frames_left': 0xB66700, 'g_match_mode': 0x1A7C6B4,
    'g_team_talk': 0x19A9410, 'g_talk_apply': 0x19B0B2C, 'g_talk_row': 0xF4F1B8, 'g_text_item': 0xBD7618,
    'g_editing': 0x140562C, 'g_instructions_draw': 0x137FDA4, 'g_instructions_event': 0x1385A48, 'g_instructions': 0xB6D638,
    'g_mentality': 0x15A3904, 'g_tactic_prepare': 0x2F4204C, 'g_take_phase': 0x2CE3A80, 'g_commands': 0x2C782AC, 'g_page_refresh': 0xF24B5C,
    'g_language': 0x19E46EC, 'g_load_names': 0x1A81E3C, 'g_drop_world': 0x144D12C, 'g_load_world': 0x144CE04, 'g_club_names': 0x19F376C, 'g_rules_mode': 0xB4DB14, 'g_match_info': 0x1406300, 'g_session': 0x140562C, 'g_settings_report': 0x1454914,
    # data: penunjuk di .got dan .rodata
    'g_styles_got': 0x31F9FB0, 'g_colour1_got': 0x31FA510, 'g_colour2_got': 0x31FA380, 'g_no_sound_got': 0x31FA9D0,
    'g_font_left': 0x5A4818, 'g_ige_widths': 0x64CC98,
    'g_relations_got': 0x31FBE58, 'g_formations_got': 0x31F9F48, 'g_traits_got': 0x31FA050, 'g_picked_formation': 0x3214D44,
    'g_scale': 0x3213D18, 'g_match_prefs': 0x3BDE6F0, 'g_viewer': 0x321C868, 'g_screens': 0x36907D0, 'g_screen_now': 0x3320F18,
}
CALLS = {  # alamat bl → (fungsi asli, fungsi baru)
    # ganti bahasa di tengah karier, gender nama klub tambahan, babak penentu juara di karier lama
    0x146B714: ('g_load_names', 'language_names'), 0x146B724: ('g_drop_world', 'language_drop'), 0x146B72C: ('g_load_world', 'language_reload'),
    0x1A09EA8: ('g_club_names', 'club_names'), 0x2379B34: ('g_rules_mode', 'hook_rules'),
    # Shape per fase: baris pilihan fase paling atas, isi tabel turun satu baris; mesin mengganti instruksi saat bola berpindah
    0x13809D0: ('g_columns', 'hook_shape_first'),
    **{at: ('g_choice', 'hook_shape_choice') for at in (
        0x1380AFC, 0x1380B34, 0x1380BF0, 0x1380C28, 0x1380D10, 0x1380D48, 0x1380E04, 0x1380E3C, 0x1380EF8, 0x1380F30, 0x1380FFC, 0x1381034,
        0x13810F0, 0x1381128, 0x1381294, 0x13812CC, 0x1381388, 0x13813C0, 0x138147C, 0x13814B4, 0x1381620, 0x1381658, 0x1381714, 0x138174C,
        0x1381808, 0x1381840, 0x13819AC, 0x13819E4, 0x1381AA0, 0x1381AD8, 0x1381B94, 0x1381BCC)},
    **{at: ('g_label', 'hook_shape_label') for at in (0x1380A34, 0x13811D8, 0x1381564, 0x13818F0)},
    0xB6EBCC: ('g_instructions', 'shape_convert'), **{at: ('g_take_phase', 'shape_take_phase') for at in (0x2EA55E4, 0x2EA562C, 0x2EB33F8)},
    **{at: ('g_commands', 'shape_commands') for at in (0x2EA7B48, 0x2EA99E8, 0x2EAB7EC, 0x2EABBD8, 0x2EAC04C)},
    0x11AF890: ('g_mentality', 'hook_quick_mentality'), 0x10C7C80: ('g_page_refresh', 'open_at_once'),
    # team talk: puji/marahi lebih dari satu pemain
    0x19A12A4: ('g_talk_apply', 'hook_talk_tone'), 0x1395FA8: ('g_talk_row', 'hook_talk_row'), 0x1108AC8: ('g_talk_row', 'hook_talk_card'),
    0x1394E58: ('g_text_item', 'hook_talk_hint'), 0x110886C: ('g_button', 'hook_talk_count'),
    0x143033C: ('g_row_height', 'hook_menu_rows'),
    0x2823CA0: ('g_sort_reserves', 'hook_reserve_order'),
    0xF27D7C: ('g_ige_page', 'ige_new_page'), 0x109E8D0: ('g_columns', 'hook_ige_columns'), 0x109F78C: ('g_minus', 'hook_minus'),
    0x109F318: ('g_plus', 'hook_plus'), 0x109F5D0: ('g_confirm', 'ige_confirm'), 0x109ACF8: ('g_changed', 'ige_changed'),
    **{at: ('g_stars', 'ige_stars') for at in (0x109F9F8, 0x109FA44, 0x109FAE4, 0x109FB0C)}, 0x10A0588: ('g_rating_label', 'hook_rating_label'),
    0x137EE0C: ('g_set_position', 'tactics_drag'), 0x137EE48: ('g_role_reset', 'tactics_role'), 0x198F95C: ('g_same_tactic', 'tactics_same'),
    0xFE797C: ('g_set_position', 'tactics_drag'), 0xFE79CC: ('g_role_reset', 'tactics_role'), 0xFE7998: ('g_sort_slots', 'squad_sort'),
    0xFE5AF0: ('g_squad_drag', 'hook_squad_drag'), 0xFE5BE0: ('g_squad_drag', 'hook_squad_drag'), 0xFE63F0: ('g_slot_of_cell', 'squad_slot_of_cell'),
    **{at: ('g_slot_of', 'squad_slot') for at in (0xFE76CC, 0xFE78E4, 0xFE7960, 0xFE79AC)}, 0x15A3434: ('g_line_has_centre', 'phase_line_has_centre'),
    0x109E94C: ('g_checkbox', 'hook_checkbox'), 0xFE8BE4: ('g_squad_pitch', 'hook_squad_pitch'), 0x13780F4: ('g_tactics_pitch', 'hook_tactics_pitch'),
    0x10939A4: ('g_staff_coach', 'staff_coach'), 0x1093990: ('g_staff_scout', 'staff_scout'), 0x109397C: ('g_staff_physio', 'staff_physio'),
    0x10939B8: ('g_staff_manager', 'staff_manager'), 0x1095EB0: ('g_staff_confirm', 'staff_confirm'), 0x1097CD4: ('g_rating_label', 'hook_staff_label'),
    **{at: ('g_staff_page', 'staff_new_page') for at in (0x10058DC, 0x1013628, 0x123D924)},
    **{at: ('g_staff_stars', 'staff_stars') for at in (0x1096CBC, 0x1096CE4, 0x1096D50, 0x1096D78)},
    0x1383F3C: ('g_choice', 'attack_early'), 0x1384018: ('g_choice', 'attack_overlap'), 0x138389C: ('g_overlay', 'hook_attack_symbol'),
    0x1386C2C: ('g_image_load', 'overlay_image'), 0x109A81C: ('g_add_child', 'hook_ige_content'),
    **{at: ('g_choice', 'ige_tab') for at in (0x109A358, 0x109A3DC, 0x109A478, 0x109A4FC, 0x109A598, 0x109A61C, 0x109A6B8, 0x109A73C)},
    0x2F4535C: ('g_cross_level', 'hook_crossing_level'), 0x2F4568C: ('g_cross_level', 'hook_crossing_place'),
    **{at: ('g_option_value', 'hook_option_value') for at in (0x2DB1E30, 0x2DB2914, 0x2DB4A8C)},
    # Match Settings dari menu Options karier, dan pilihan Full Match
    0x13E6BF8: ('g_options_item', 'options_item'), 0x11D1B40: ('g_label', 'settings_label'), 0x11D1C00: ('g_match_option', 'settings_option'),
    0x11D2BB0: ('g_checkbox', 'settings_checkbox'), 0x11D0F1C: ('g_match_mode', 'settings_mode'), 0x11D287C: ('g_match_page', 'settings_done'), 0x11D2880: ('g_settings_report', 'settings_report'),
    **{at: ('g_replay', 'settings_replay') for at in (0x11D19DC, 0x11D1CC0, 0x11D1F7C, 0x11D206C, 0x11D2334, 0x11D27E0)}, 0x110E048: ('g_frames_left', 'frames_left'),
    **{at: ('g_in_highlight', 'in_highlight') for at in (0xB64DB8, 0xEB16EC, 0xF46454, 0x10C8DE0, 0x10CDEE8, 0x110D870)},
}
WORDS = {  # halaman Attack: tiap tombol (0x100, 0x200, 0x300) mengganti pilihan lama; tombol yang sudah menyala dimatikan
    0x13860CC: (0xCA13010A, 0xAA13012A), 0x13860D0: (0xAA130129, 0xEB0A011F),
    0x13860D4: (0xEA13011F, 0x9A8A0133), 0x13860D8: (0x9A8A0133, 0xD503201F),
    0x143029C: (0x52805F0A, 0x5280598A),  # dasar daftar menu 760 -> 716, layar tingginya 720
    0x12EC248: (0x34000068, 0x14000003),  # Settings: Language tidak dikunci saat karier aktif
    0x109A2B4: (0x52800086, 0x528000A6),  # IGE pemain: lima tab
    0x1A7C6CC: (0x3829691F, 0xD503201F),  # pilihan highlight di luar 0/1 dibaca sebagai 0 tanpa ditimpa
    0x142D120: (0x9A881508, 0x91000508),  # tampilan Piala Dunia: menit timer tambahan waktu dari jam berjalan, bukan dari batas babak (45/90)
}
JUMPS = {0x1599F0C: (0x12001C28, 'hook_position'), 0x1395804: (0xAA0003F4, 'hook_talk_pick'), 0xB83710: (0x39401409, 'staff_level')}  # alamat → (instruksi asli, fungsi baru)
LINKS = {0x2825338: (0x39530408, 'hook_reserve_level')}  # seperti JUMPS, tetapi bl
TABLE = {  # entri relokasi vtable halaman Tactics, Squad, dan IGE staf: letak di file → (letak vtable, fungsi asli, fungsi baru)
    0x1B62A8: (0x3116E08, 'g_tactics_draw', 'hook_tactics_draw'), 0x1B6308: (0x3116E28, 'g_tactics_event', 'tactics_event'),
    0x1B6320: (0x3116E30, 'g_tactics_update', 'hook_tactics_update'),
    0x186AA0: (0x3105530, 'g_squad_draw', 'hook_squad_draw'), 0x186AB8: (0x3105538, 'g_squad_parts', 'hook_squad_parts'),
    0x186B00: (0x3105550, 'g_squad_event', 'squad_event'), 0x186B18: (0x3105558, 'g_squad_update', 'hook_squad_update'),
    0x1B65D8: (0x3116F30, 'g_instructions_draw', 'shape_draw'), 0x1B6638: (0x3116F50, 'g_instructions_event', 'shape_event'),
    0x18D3E8: (0x3107CA0, 'g_ige_event', 'ige_event'),
    0x18C9F8: (0x3107878, 'g_staff_event', 'staff_event'),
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
    for at, (first, name) in LINKS.items():
        assert word(at) == first, hex(at)
        struct.pack_into('<I', out, at, bl(at, new[name]))
    for at, (first, now) in WORDS.items():
        assert word(at) == first, hex(at)
        struct.pack_into('<I', out, at, now)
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
