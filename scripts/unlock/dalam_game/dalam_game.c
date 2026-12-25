// Fitur tambahan di dalam game untuk libgame.so 27.1.0 versi Netflix (log 138). Dirakit oleh ../patch_libgame_dalam_game.py.
//  A. IGE pemain, tab Attributes: 19 baris tambahan (CA, PA, tinggi, berat, 7 atribut tersembunyi, 8 kepribadian); panah bintang CA/PA memberi nilai pasti.
//  B. Tactics: tab pertama bisa diketuk untuk berganti formasi dasar / In Possession / Out of Possession, dan pemain bisa digeser per fase.
typedef unsigned char u8; typedef signed char s8; typedef unsigned short u16; typedef short s16;
typedef unsigned int u32; typedef unsigned long u64; typedef void *str;  // string game = satu pointer

// fungsi dan data game (alamatnya diberikan ke linker)
extern void *g_new(u64); extern void g_text(str *, const char *, int); extern void g_text_free(str *);
extern void *g_font(void *, const char *, void *); extern void *g_label(void *, int, int, str *, void *);
extern void g_columns(void *, int, const u16 *); extern void *g_cell(void *, int, int); extern void g_set_text(void *, str *);
extern void g_adjuster(void *, void *, int, int, str *, u32, u32, int, u64, u64, u64, u64, u64, u64, u64, u64, u64);
extern int g_confirm(u8 *); extern int g_changed(u8 *);
extern void g_ige_page(void *, void *, int, u64, int, int);
extern void g_set_position(u8 *, int, int, int); extern void g_role_reset(void *, void *, void *, void *, int); extern int g_same_tactic(u8 *, u8 *);
extern u64 g_tactics_event(void *, u8 *, u64, u64), g_squad_event(void *, u8 *, u64, u64);
extern u8 g_squad_flag; extern int g_slot_of(u8 *, int), g_slot_of_cell(u8 *, int), g_line_has_centre(u8 *, int); extern u16 g_cell_position(int); extern void g_sort_slots(u8 *, int);
extern void g_button(void *, int, int, int, int, void *, str *, str *, void *, u64, u64, u64); extern void g_button_scale(void *);
extern void g_append(str *, const char *, int), g_rating_label(void *, str *), g_set_ca(u8 *, int), g_set_pa(u8 *, int);
extern void *g_styles_got, *g_no_sound_got; extern u32 *g_colour1_got, *g_colour2_got, *g_colour_selected_got; extern const char g_font_left[]; extern const u16 g_ige_widths[];

#define PTR(p, o) (*(u8 **)((u8 *)(p) + (o)))

// ---------- A. IGE ----------
enum { ROWS = 19, FIRST_ID = 0x18, FIRST_ROW = 11, CA = 0, PA = 1, HEIGHT = 2, WEIGHT = 3, FIRST_PERSON = 11 };
static const char LABEL[ROWS][18] = {"Current Ability", "Potential Ability", "Height (cm)", "Weight (kg)", "Injury Prone", "Consistency", "Big Matches", "Versatility",
                                     "Set Pieces", "Penalties", "Flair", "Adaptability", "Ambition", "Determination", "Loyalty", "Pressure", "Professional.",
                                     "Sportsmanship", "Temperament"};
static const u8 OFFSET[ROWS] = {0, 0, 0x1e, 0x20, 0x61, 0x63, 0x60, 0x62, 0x64, 0x65, 0x66, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78};
static struct { u8 *page, *person; u32 changed; s16 value[ROWS]; } ige;

static int low(int i) { return i == HEIGHT ? 140 : i == WEIGHT ? 45 : 1; }
static int high(int i) { return i <= PA ? 200 : i == HEIGHT ? 220 : i == WEIGHT ? 130 : 20; }
static u8 *slot(u8 *page, int i) { return (i < FIRST_PERSON ? PTR(page, 0x738) : PTR(page, 0x730)) + OFFSET[i]; }
static s16 *ability(u8 *page, int i) { return (s16 *)(page + 0x7aa) + i; }  // CA/PA yang sedang diedit; dipakai juga oleh tab Personal

static void load(u8 *page) {
    if (ige.page == page && ige.person == PTR(page, 0x730)) return;
    ige.page = page; ige.person = PTR(page, 0x730); ige.changed = 0;
    for (int i = HEIGHT; i < ROWS; i++) ige.value[i] = i <= WEIGHT ? *(s16 *)slot(page, i) : *(s8 *)slot(page, i);
}
static int value(u8 *page, int i) { return i <= PA ? *ability(page, i) : ige.value[i]; }

static void set_ability(u8 *page, int i, int v) {  // CA tidak boleh di atas PA
    int other = *ability(page, !i);
    *ability(page, i) = v; ige.changed |= 1u << i;
    if (i == CA ? other < v : other > v) { *ability(page, !i) = v; ige.changed |= 1u << !i; }
}

static void digits(char *b, int v) {
    int n = 0;
    if (v < 0) { b[n++] = '-'; v = -v; }
    if (v >= 100) b[n++] = '0' + v / 100 % 10;
    if (v >= 10) b[n++] = '0' + v / 10 % 10;
    b[n++] = '0' + v % 10; b[n] = 0;
}
static void number(str *out, int v) { char b[8]; digits(b, v); g_text(out, b, -1); }
static void append_number(str *out, int v) { char b[8]; digits(b, v); g_append(out, b, -1); }
static void show(u8 *page, int i) {
    void *cell = g_cell(PTR(page, 0x470), i % 2 * 2 + 1, FIRST_ROW + i / 2);
    if (cell) { str s = 0; number(&s, value(page, i)); g_set_text(cell, &s); g_text_free(&s); }
}

void ige_new_page(void *page, void *a, int b, u64 c, int d, int e) { ige.page = 0; ige.changed = 0; g_ige_page(page, a, b, c, d, e); }

static void ige_rows(u8 *page) {
    void *table = PTR(page, 0x470), *font;
    if (!table || !PTR(page, 0x730) || !PTR(page, 0x738) || !(font = g_font(g_styles_got, g_font_left, 0))) return;
    load(page);
    g_columns(table, 5, g_ige_widths);
    for (int i = 0; i < ROWS; i++) {
        str s = 0; int row = FIRST_ROW + i / 2, col = i % 2 * 2;
        g_text(&s, LABEL[i], -1); g_label(table, col, row, &s, font);
        number(&s, value(page, i));
        g_adjuster(page, table, col + 1, row, &s, *g_colour1_got, *g_colour2_got, 2, 0x96, FIRST_ID + i, 1, 1, 0x55, 0x1e, 2, 0x1e, 2);
        g_text_free(&s);
    }
}

// dipanggil tepat sebelum baris centang Link Ability (yang dipindah ke bawah baris tambahan)
void ige_before_checkbox(void *table, int n, const u16 *widths, u8 *page) { ige_rows(page); g_columns(table, n, widths); }

// 1 = baris tambahan (sudah ditangani), 0 = atribut asli
int ige_step(u8 *page, int id, int step) {
    int i = (s8)id - FIRST_ID;
    if (i < 0 || i >= ROWS) return 0;
    if (!PTR(page, 0x730) || !PTR(page, 0x738)) return 1;
    load(page);
    int v = value(page, i) + step;
    if (step > 0 ? v > high(i) : v < low(i)) return 1;  // nilai di luar batas hanya bisa digeser ke arah batas
    if (i > PA) { ige.value[i] = v; ige.changed |= 1u << i; show(page, i); return 1; }
    set_ability(page, i, v);
    if (page[0x85a]) page[0x85b] = *ability(page, CA) != *(s16 *)(PTR(page, 0x738) + 0xa);  // Link Ability: sesuaikan atribut saat Confirm
    show(page, CA); show(page, PA);
    return 1;
}

// Panah bintang di tab Personal. Aslinya memilih angka acak di dalam rentang (5 bintang = 180-200).
void ige_stars(u8 *page, int level, int i) {
    level = (s8)level; i &= 1; load(page);
    int v = level >= 10 ? 200 : level <= 1 ? 1 : (level - 1) * 20, other = *ability(page, !i);
    *ability(page, i) = i == PA ? (v > other ? v : other) : (v < other ? v : other);
    ige.changed |= 1u << i;
}

void ige_rating_label(void *label, str *text, u8 *page, int i) {  // "World Class (187)"
    g_append(text, " (", -1); append_number(text, *ability(page, i & 1)); g_append(text, ")", -1);
    g_rating_label(label, text);
}

int ige_confirm(u8 *page) {
    int abilities[2] = {*ability(page, CA), *ability(page, PA)}, ok = g_confirm(page);
    if ((ok & 1) && ige.changed && ige.page == page && ige.person == PTR(page, 0x730) && PTR(page, 0x738)) {
        // jalur asli bisa menghitung ulang CA/PA; tulis persis angka yang dipilih
        u8 *player = PTR(page, 0x738);
        if (ige.changed >> PA & 1) g_set_pa(player, abilities[PA]);
        if (ige.changed >> CA & 1) g_set_ca(player, abilities[CA]);
        if (*(s16 *)(player + 0xa) > *(s16 *)(player + 0xc)) g_set_pa(player, *(s16 *)(player + 0xa));
        for (int i = HEIGHT; i < ROWS; i++)
            if (ige.changed >> i & 1) { if (i <= WEIGHT) *(s16 *)slot(page, i) = ige.value[i]; else *slot(page, i) = ige.value[i]; }
        ige.changed = 0;
    }
    return ok;
}

int ige_changed(u8 *page) { return g_changed(page) | (ige.page == page && ige.changed != 0); }

// ---------- B. Tactics ----------
enum { TAB = 0x1059, BASE = 0, ATTACK = 1, DEFEND = 2 };
static u8 phase;
u8 phase_live;           // = phase selama layar Tactics digambar/diperbarui; dibaca tombol di 0x1599f0c
static u8 keep_phase;    // 1 = layar digambar ulang karena tab diketuk, jangan kembali ke formasi dasar
static void *phase_page;

static int code(int pos) {  // posisi -> garis | sisi << 3, -1 kalau bukan pemain lapangan
    int l = 0, s = 0;
    while (l < 5 && !(pos & 4 << l)) l++;
    while (s < 5 && !(pos & 0x80 << s)) s++;
    return l < 5 && s < 5 && pos == (4 << l | 0x80 << s) ? l | s << 3 : -1;
}
static int valid(int c) { return (c & 0xf000) == 0x8000 && (c & 7) < 5 && (c >> 3 & 7) < 5 && (c >> 6 & 7) < 5 && (c >> 9 & 7) < 5; }
static int has_phases(u8 *tactic) {
    u16 *p = (u16 *)PTR(tactic, 0x30);
    for (int i = 1; i < 11; i++) if (!valid(p[i])) return 0;
    return 1;
}

int phase_position(u8 *tactic, int i) {  // -1 = pakai daftar dasar
    if (i < 1 || i > 10 || !has_phases(tactic)) return -1;
    int c = ((u16 *)PTR(tactic, 0x30))[i];
    if (phase_live == DEFEND) c >>= 6;
    return 4 << (c & 7) | 0x80 << (c >> 3 & 7);
}

void tactics_begin(void *page) { if (page != phase_page) { phase_page = page; if (!keep_phase) phase = BASE; } phase_live = phase; }
void tactics_drawn(void) { keep_phase = 0; }
// Halaman Squad (0x31054d0) menampung Tactics - Formation di karier; tandanya g_squad_flag. Di daftar Squad biasa fase tidak berlaku.
void squad_begin(void *page) { tactics_begin(page); if (!g_squad_flag) { phase_live = 0; if (!keep_phase) phase = BASE; } }
void drag_begin(void) { phase_live = g_squad_flag ? phase : BASE; }

static int tab_tapped(u8 *event, u64 id) {  // kode balik 5 = gambar ulang penuh, sama seperti tombol Relationships di kedua halaman
    if (id != 0x134 || *(s16 *)(event + 0x70) != TAB) return 0;
    phase = phase == DEFEND ? BASE : phase + 1; keep_phase = 1;
    return 1;
}

u64 tactics_event(void *page, u8 *event, u64 id, u64 value) {
    return tab_tapped(event, id) ? 5 : g_tactics_event(page, event, id, value);
}
u64 squad_event(void *page, u8 *event, u64 id, u64 value) {
    return tab_tapped(event, id) ? 5 : g_squad_event(page, event, id, value);
}

// posisi -> slot, memakai posisi fase yang sedang tampil
int squad_slot(u8 *tactic, int pos) {
    if (!phase_live || !has_phases(tactic)) return g_slot_of(tactic, pos);
    if (*(u16 *)PTR(tactic, 8) == (u16)pos) return 0;
    for (int i = 1; i < 11; i++) if (phase_position(tactic, i) == (u16)pos) return i;
    return 0xff;
}
int squad_slot_of_cell(u8 *tactic, int cell) {
    if (!g_squad_flag || !phase || !has_phases(tactic)) return g_slot_of_cell(tactic, cell);
    drag_begin(); int slot = squad_slot(tactic, g_cell_position(cell)); phase_live = 0;
    return slot;
}
void squad_sort(u8 *tactic, int club) { if (phase == BASE) g_sort_slots(tactic, club); }

int phase_line_has_centre(u8 *tactic, int cell) {  // jarak antar pemain satu garis (0x15a33ec)
    if (!phase_live || !has_phases(tactic)) return g_line_has_centre(tactic, cell);
    u16 list[11]; void *fake[2] = {0, list};  // fungsi asli hanya membaca daftar posisi di +8
    list[0] = *(u16 *)PTR(tactic, 8);
    for (int i = 1; i < 11; i++) list[i] = phase_position(tactic, i);
    return g_line_has_centre((u8 *)fake, cell);
}

void tactics_drag(u8 *tactic, int i, int pos, int flag) {
    if (phase == BASE) { g_set_position(tactic, i, pos, flag); return; }
    int c = code(pos & 0xffff), first[11]; i &= 0xff;
    u16 *base = (u16 *)PTR(tactic, 8), *second = (u16 *)PTR(tactic, 0x30);
    if (c < 0 || i < 1 || i > 10) return;
    if (!has_phases(tactic)) {  // pertama kali: kedua fase = formasi dasar
        for (int k = 1; k < 11; k++) if ((first[k] = code(base[k])) < 0) return;
        for (int k = 1; k < 11; k++) second[k] = 0x8000 | first[k] | first[k] << 6;
        second[0] = 1;
    }
    second[i] = phase == ATTACK ? (second[i] & ~0x3f) | c : (second[i] & ~0xfc0) | c << 6;
}

void tactics_role(void *a, void *b, void *c, void *d, int e) { if (phase == BASE) g_role_reset(a, b, c, d, e); }

int tactics_same(u8 *a, u8 *b) {  // tombol Confirm/tanya simpan juga harus melihat perubahan fase
    if (!(g_same_tactic(a, b) & 1)) return 0;
    if (!has_phases(a) && !has_phases(b)) return 1;
    for (int i = 0; i < 11; i++) if (((u16 *)PTR(a, 0x30))[i] != ((u16 *)PTR(b, 0x30))[i]) return 0;
    return 1;
}

void *tactics_tab(void *page, int x1, int y1, int x2, int y2, void *font, str *label, int border) {
    u8 *b = g_new(0x338); str own = 0, none = 0;
    g_text(&none, "", -1);
    if (phase) g_text(&own, phase == ATTACK ? "In Poss." : "Out of Poss.", -1);
    g_button(b, x1, y1, x2, y2, font, phase ? &own : label, &none, g_no_sound_got, 0x134, TAB, 2);
    g_text_free(&none); if (phase) g_text_free(&own);
    *(u32 *)(b + 0xa8) = *g_colour_selected_got;  // warna tulisan tab terpilih, seperti tab IGE
    *(u32 *)(b + 0xb8) = *(u32 *)((u8 *)page + 0x2c);
    *(u32 *)(b + 0x12c) = 0; *(u16 *)(b + 0x128) = *(u16 *)(b + 0x12a) = border;
    g_button_scale(b);
    return b;
}
