// Sambungan antara kode game dan dalam_game.c. Lihat daftar alamat di ../patch_libgame_dalam_game.py.
.text
.global hook_position
hook_position:                      // 0x1599f0c(taktik, slot, keadaan): instruksi pertama asli = and w8, w1, #0xff
    adrp x9, phase_live
    ldrb w9, [x9, :lo12:phase_live]
    cbnz w9, 1f
0:  and w8, w1, #0xff
    b g_position_rest
1:  adrp x9, g_ui_begin             // hanya untuk pemanggil di kode layar
    add x9, x9, :lo12:g_ui_begin
    sub x9, x30, x9
    lsr x9, x9, #19                 // 13 x 0x80000 = 0xe00000-0x1480000
    cmp x9, #13
    b.hs 0b
    stp x29, x30, [sp, #-0x30]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    str x2, [sp, #0x20]
    and w1, w1, #0xff
    bl phase_position
    mov w9, w0
    ldp x0, x1, [sp, #0x10]
    ldr x2, [sp, #0x20]
    ldp x29, x30, [sp], #0x30
    tbnz w9, #31, 0b
    mov w0, w9
    ret

.macro around name, target, begin, after          // fase hanya berlaku selama fungsi halaman ini berjalan
.global \name
\name:
    stp x29, x30, [sp, #-0x60]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    stp x2, x3, [sp, #0x20]
    stp x4, x5, [sp, #0x30]
    stp d0, d1, [sp, #0x40]
    adrp x9, phase_live             // bisa bersarang, jadi keadaan lama dikembalikan
    ldrb w9, [x9, :lo12:phase_live]
    str x9, [sp, #0x50]
    bl \begin
    ldp x0, x1, [sp, #0x10]
    ldp x2, x3, [sp, #0x20]
    ldp x4, x5, [sp, #0x30]
    ldp d0, d1, [sp, #0x40]
    bl \target
    adrp x9, phase_live
    ldr x10, [sp, #0x50]
    strb w10, [x9, :lo12:phase_live]
    .ifnb \after
    str x0, [sp, #0x10]
    bl \after
    ldr x0, [sp, #0x10]
    .endif
    ldp x29, x30, [sp], #0x60
    ret
.endm
around hook_tactics_draw, g_tactics_draw, tactics_begin, tactics_drawn
around hook_tactics_update, g_tactics_update, tactics_begin
around hook_squad_draw, g_squad_draw, squad_begin, tactics_drawn
around hook_squad_parts, g_squad_parts, squad_begin
around hook_squad_update, g_squad_update, squad_begin
around hook_squad_drag, g_squad_drag, drag_begin

.macro pitch name, target, full     // gambar lapangan penuh, lalu tombol fase; lebar penuh ada di register pemanggil
.global \name
\name:
    stp x29, x30, [sp, #-0x40]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    stp x2, x3, [sp, #0x20]
    str x4, [sp, #0x30]
    bl \target
    ldp x0, x1, [sp, #0x10]
    ldp x2, x3, [sp, #0x20]
    ldr x4, [sp, #0x30]
    mov w5, \full
    bl phase_buttons
    ldp x29, x30, [sp], #0x40
    ret
.endm
pitch hook_squad_pitch, g_squad_pitch, w25
pitch hook_tactics_pitch, g_tactics_pitch, w24

.global text_width                  // (gaya, &teks) -> lebar tulisan
text_width:
    stp x29, x30, [sp, #-0x20]!
    mov x29, sp
    str x1, [sp, #0x10]
    bl g_style_font
    ldr x1, [sp, #0x10]
    fmov s0, #1.0
    bl g_text_width
    ldp x29, x30, [sp], #0x20
    ret

.global formation_name              // (formasi, &teks): fungsi asli menaruh hasil lewat x8
formation_name:
    mov x8, x1
    b g_formation_name

.macro step name, delta, original   // tombol - / + di IGE: (halaman, id, &nilai)
.global \name
\name:
    stp x29, x30, [sp, #-0x30]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    str x2, [sp, #0x20]
    mov w2, #\delta
    bl ige_step
    mov w9, w0
    ldp x0, x1, [sp, #0x10]
    ldr x2, [sp, #0x20]
    ldp x29, x30, [sp], #0x30
    cbnz w9, 1f
    b \original
1:  b g_ige_after                   // lewati penyegaran atribut asli dan tanda hitung ulang CA
.endm
step hook_minus, -1, g_minus
step hook_plus, 1, g_plus

.global hook_ige_columns            // 0x109e8d0: g_columns(tabel, 1, 0) untuk baris centang; halaman di x19
hook_ige_columns:
    mov x3, x19
    b ige_before_checkbox

.global hook_rating_label           // 0x10a0588: g_rating_label(label, &teks); halaman di x19, w20 = 1 untuk PA
hook_rating_label:
    mov x2, x19
    mov w3, w20
    b ige_rating_label

.global hook_checkbox               // 0x109e94c: baris centang Link Ability selalu paling bawah
hook_checkbox:
    adrp x9, ige_checkbox_row
    ldrh w2, [x9, :lo12:ige_checkbox_row]
    b g_checkbox

.global hook_staff_label            // 0x1097cd4: g_rating_label(label, &teks); halaman di x19, w20 = 1 untuk PA
hook_staff_label:
    mov x2, x19
    mov w3, w20
    b staff_rating_label

// Overlap dulu baru crossing: tombol Overlap + Cross menyalakan instruksi Early Crosses (9) dan Look For Overlap (25) sekaligus
.macro both_crossing_options        // x9 = alamat instruksi tim; hasil: eq kalau keduanya menyala
    ldr x9, [x9]
    mov w10, #0x200
    movk w10, #0x200, lsl #16
    bics wzr, w10, w9
.endm

.macro wide_player_level name, level  // g_cross_level(&kata taktik, tingkat); objek taktik tim di x19, &posisi di [x29-0x28]
.global \name
\name:
    add x9, x19, #0xe0
    both_crossing_options
    b.ne 1f
    ldur x9, [x29, #-0x28]
    ldr w9, [x9]
    mov w10, #0x9b6c                // semua posisi sayap: DR/DL, WBR/WBL, MR/ML, AMR/AML, FR/FL
    movk w10, #1, lsl #16
    tst w9, w10
    mov w10, #\level
    csel x1, x10, x1, ne
1:  b g_cross_level
.endm
wide_player_level hook_crossing_level, 0x40000   // 0x2f4535c: lebih sering crossing
wide_player_level hook_crossing_place, 0x200000  // 0x2f4568c: crossing dari dekat garis gawang, bukan dari jauh

.global hook_attack_symbol          // 0x138389c: g_overlay(halaman, x, y, &nama) untuk gambar Early Crosses; w26 = jarak dari atas lapangan
hook_attack_symbol:
    mov w4, w26
    b attack_symbol

.global hook_ige_content            // 0x109a81c: g_add_child(layar, tabel isi, 1) di IGE pemain; halaman di x19
hook_ige_content:
    mov x3, x19
    b ige_content

.global to_units                    // piksel -> satuan lebar tombol yang dipakai g_choice
to_units:
    adrp x9, g_scale
    ldr s1, [x9, :lo12:g_scale]
    scvtf s0, w0
    fdiv s0, s0, s1
    fcvtzs w0, s0
    ret

.global hook_option_value           // s0 = g_option_value(pemain x0, …, pilihan aksi x4, …)
hook_option_value:
    stp x29, x30, [sp, #-0x20]!
    mov x29, sp
    stp x0, x4, [sp, #0x10]
    bl g_option_value
    ldp x0, x4, [sp, #0x10]
    ldp x29, x30, [sp], #0x20
    ldrb w9, [x4, #0xb4]            // jenis aksi; crossing = 6, 7, 8, 18
    cmp w9, #18
    b.hi 1f
    mov w10, #0x1c0
    movk w10, #4, lsl #16
    lsr w10, w10, w9
    tbz w10, #0, 1f
    ldr x9, [x0, #0x298]            // tim si pemain; +0x18e8 = instruksi tim
    add x9, x9, #0x1, lsl #12
    add x9, x9, #0x8e8
    both_crossing_options
    b.ne 1f
    ldr x9, [x0, #0x280]            // pertandingan → ukuran lapangan; +0x27c = setengah panjang
    mov w10, #0x53e8
    movk w10, #1, lsl #16
    ldr x9, [x9, x10]
    ldr s1, [x9, #0x27c]
    ldr s2, [x0, #0x144]            // letak memanjang; tim dengan +0x2cd = 1 menyerang ke arah plus
    ldrb w9, [x0, #0x2cd]
    cmp w9, #1
    fneg s3, s2
    fcsel s2, s2, s3, eq
    fsub s1, s1, s2                 // jarak ke garis gawang lawan
    fmov s2, #17.0                  // kira-kira sejajar kotak penalti
    fcmp s1, s2
    b.le 2f
    fmov s1, #0.25                  // masih jauh: tahan dulu
    fmul s0, s0, s1
    ret
2:  ldr s1, [x0, #0x140]            // letak menyamping dari tengah lapangan (meter)
    fabs s1, s1
    mov w9, #0x0a3d                 // 20,13 m: di luar lebar kotak penalti
    movk w9, #0x41a1, lsl #16
    fmov s2, w9
    fcmp s1, s2
    b.lt 1f
    fmov s1, #2.5
    fmul s0, s0, s1
1:  ret

.global hook_reserve_order          // 0x2823ca0 di setup_leagues: urutkan tim reserve; aturan negara di [sp+0x68], jenis tim di [sp+0x78]
hook_reserve_order:
    ldr x4, [sp, #0x68]
    ldr x5, [sp, #0x78]
    b reserve_order

.global hook_reserve_level          // 0x2825338: ldrb w8, [x0, #0x4c1] = tingkat liga tim utama; tim reserve di x19
hook_reserve_level:
    stp x29, x30, [sp, #-0x10]!
    mov x29, sp
    mov x1, x19
    bl reserve_level
    mov w8, w0
    ldp x29, x30, [sp], #0x10
    ret

.global hook_menu_rows              // 0x143033c: tinggi baris panel menu; panel di x19
hook_menu_rows:
    mov x2, x19
    b menu_row_height

.global hook_talk_tone              // 0x19a12a4: nada untuk satu pemain; objek team talk di x19
hook_talk_tone:
    stp x29, x30, [sp, #-0x20]!
    mov x29, sp
    stp x0, x2, [sp, #0x10]
    mov x3, x19
    bl talk_tone
    mov w1, w0
    ldp x0, x2, [sp, #0x10]
    ldp x29, x30, [sp], #0x20
    b g_talk_apply

.global hook_talk_pick              // 0x1395804, di dalam pengatur ketukan halaman pilih pemain: tetap di halaman dan gambar ulang
hook_talk_pick:
    mov w1, w3
    bl talk_pick
    mov w0, #5
    ldp x20, x19, [sp, #0x10]
    ldp x29, x30, [sp], #0x20
    ret

.global hook_talk_row               // 0x1395fa8: baris pemain; w6 = id yang disorot
hook_talk_row:
    stp x29, x30, [sp, #-0x50]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    stp x2, x3, [sp, #0x20]
    stp x4, x5, [sp, #0x30]
    str x7, [sp, #0x40]
    mov x1, x2
    bl talk_marked
    mov w6, w0
    ldp x0, x1, [sp, #0x10]
    ldp x2, x3, [sp, #0x20]
    ldp x4, x5, [sp, #0x30]
    ldr x7, [sp, #0x40]
    ldp x29, x30, [sp], #0x50
    b g_talk_row

.global hook_talk_card              // 0x1108ac8: kartu pemain terpilih; ketuk = buka daftar (0x3eb/0x3ec), bukan menghapus
hook_talk_card:
    sub x5, x5, #2
    b g_talk_row

.global hook_talk_hint              // 0x1394e58: subjudul halaman pilih pemain, x6 = teks
hook_talk_hint:
    stp x29, x30, [sp, #-0x50]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    stp x2, x3, [sp, #0x20]
    stp x4, x5, [sp, #0x30]
    str x6, [sp, #0x40]
    mov x0, x6
    bl talk_hint
    ldp x0, x1, [sp, #0x10]
    ldp x2, x3, [sp, #0x20]
    ldp x4, x5, [sp, #0x30]
    ldr x6, [sp, #0x40]
    ldp x29, x30, [sp], #0x50
    b g_text_item

.global hook_talk_count             // 0x110886c: tombol "pilih pemain" di halaman team talk; x6 = teks, id di [sp+8]
hook_talk_count:
    ldr x9, [sp, #8]
    stp x29, x30, [sp, #-0x50]!
    mov x29, sp
    stp x0, x1, [sp, #0x10]
    stp x2, x3, [sp, #0x20]
    stp x4, x5, [sp, #0x30]
    stp x6, x7, [sp, #0x40]
    mov x0, x6
    mov x1, x9
    bl talk_count
    ldp x0, x1, [sp, #0x10]
    ldp x2, x3, [sp, #0x20]
    ldp x4, x5, [sp, #0x30]
    ldp x6, x7, [sp, #0x40]
    ldp x29, x30, [sp], #0x50
    b g_button

.global hook_shape_first            // 0x13809d0: baris pertama tabel Shape; halaman di x19
hook_shape_first:
    mov x3, x19
    b shape_first

.global hook_shape_choice           // pilihan di tabel Shape: satu baris lebih ke bawah
hook_shape_choice:
    add w3, w3, #1
    b g_choice

.global hook_shape_label            // judul kelompok di tabel Shape: satu baris lebih ke bawah
hook_shape_label:
    add w2, w2, #1
    b g_label

.global hook_quick_mentality        // 0x11af890: salinan taktik mesin ada di sp + 0x1088
hook_quick_mentality:
    add x1, sp, #1, lsl #12
    add x1, x1, #0x88
    b quick_mentality

.global hook_rules                  // 0x2379b34: awal pembacaan aturan; kompetisi di x19
hook_rules:
    stp x29, x30, [sp, #-0x10]!
    mov x29, sp
    mov x0, x19
    bl fix_rules
    ldp x29, x30, [sp], #0x10
    b g_rules_mode
