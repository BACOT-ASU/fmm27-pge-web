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

.global hook_squad_tab              // 0xfe4490: label tab terpilih di halaman Squad diganti tombol; x26 = label yang baru dialokasikan
hook_squad_tab:
    mov x0, x26
    bl g_delete
    ldp w8, w10, [sp, #0x28]        // lebar, tinggi
    mov x0, x19
    mov w1, w20
    mov w2, w23
    add w3, w8, w20
    add w4, w10, w23
    mov x5, x24                     // gaya tab biasa
    add x6, sp, #0x30
    fadd s0, s8, s8
    fcvtzs w7, s0
    bl tactics_tab
    mov x26, x0
    b g_squad_tab_add

.global hook_tab                    // 0x1369cec: tab yang sedang terbuka; w20 = id tab
hook_tab:
    mov w8, #0x1059
    cmp w20, w8
    b.ne 2f
    ldr w8, [sp, #0x44]
    mov x0, x19
    mov w1, w26
    mov w2, w24
    add w3, w21, w26
    add w4, w8, w24
    mov x5, x28                     // gaya tab biasa: gaya tab terpilih (x27) kemungkinan tidak bisa disentuh
    ldr w7, [sp, #0x34]
    add x6, sp, #0x58
    bl tactics_tab
    mov x23, x0
    b g_tab_add
2:  mov w0, #0x170
    b g_tab_original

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
