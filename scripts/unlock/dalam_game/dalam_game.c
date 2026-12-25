// Fitur tambahan di dalam game untuk libgame.so 27.1.0 versi Netflix (log 138, 142). Dirakit oleh ../patch_libgame_dalam_game.py.
//  A. IGE pemain, tab Attributes: 19 baris tambahan (CA, PA, tinggi, berat, 7 atribut tersembunyi, 8 kepribadian); panah bintang CA/PA memberi nilai pasti.
//     Di bawahnya: relasi ke rekan seklub dan ke pemain lain yang sudah punya relasi.
//  B. Tactics: tombol Base / In Poss. / Out of Poss. di samping lapangan, dan pemain bisa digeser per fase.
//  C. IGE staf: reputasi, CA/PA, atribut, kepribadian, formasi, dan trait yang bisa diajarkan.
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
extern void g_button(void *, int, int, int, int, void *, str *, str *, void *, u64, u64, u64); extern int text_width(void *, str *), g_margin(int);
extern u8 g_people[], *g_person(void *, u32); extern void g_person_name(u8 *, str *, int); extern int g_relation_add(void *, u8 *, u8 *, int); extern void g_relation_change(void *, int);
extern u64 g_staff_page(void *, void *, int, int), g_staff_event(u8 *, void *, u64, u64); extern int g_staff_confirm(u8 *), g_direction(void *);
extern void g_staff_coach(u8 *), g_staff_scout(u8 *), g_staff_physio(u8 *), g_staff_manager(u8 *);
extern u8 *g_nonplayer(u8 *), *g_coach(u8 *); extern void g_dropdown(void *, void *, int, int, str *, u32, u32, int, u64, u64, u64, u64);
extern void *g_formation(void *, int); extern void formation_name(void *, str *); extern int g_trait_name(u64, str *, int);
extern s8 g_picked_formation[]; extern void **g_formations_got; extern struct { int count, pad; u64 *mask; } *g_traits_got;
typedef struct { u32 a, b; s16 value; } relation;
extern struct { relation **begin, **end, **cap; } *g_relations_got;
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

// relasi: satu baris per pemain lain
enum { MAX_RELATIONS = 60 };
static struct { u32 other[MAX_RELATIONS]; s8 old[MAX_RELATIONS], now[MAX_RELATIONS]; int count, changed; } rel;
u16 ige_checkbox_row;  // baris centang Link Ability; dibaca hook_checkbox
static const u16 WIDE[3] = {4, 8, 1};  // lebar kolom tab Personal

static u32 index_of(u8 *person) { return *(u32 *)(person + 8); }
static relation *find_relation(u32 a, u32 b) {
    for (relation **p = g_relations_got->begin; p != g_relations_got->end; p++)
        if (*p && (((*p)->a == a && (*p)->b == b) || ((*p)->a == b && (*p)->b == a))) return *p;
    return 0;
}
static void add_other(u32 other) {
    u8 *p = g_person(g_people, other);
    if (rel.count >= MAX_RELATIONS || !p || *(int *)(p + 0x40) < 0) return;  // hanya pemain
    for (int i = 0; i < rel.count; i++) if (rel.other[i] == other) return;
    relation *r = find_relation(index_of(ige.person), other);
    rel.other[rel.count] = other; rel.old[rel.count] = rel.now[rel.count] = r ? r->value : 0; rel.count++;
}
static void load_relations(void) {
    u32 me = index_of(ige.person); int club = *(int *)(ige.person + 0x24);
    rel.count = rel.changed = 0;
    for (u32 i = 0, n = *(u32 *)(g_people + 0xec); club >= 0 && i < n; i++) {
        u8 *p = g_person(g_people, i);
        if (p && i != me && *(int *)(p + 0x24) == club) add_other(i);
    }
    for (relation **p = g_relations_got->begin; p != g_relations_got->end; p++)
        if (*p && (*p)->a != (*p)->b) { if ((*p)->a == me) add_other((*p)->b); else if ((*p)->b == me) add_other((*p)->a); }
}
static void save_relations(void) {
    for (int i = 0; i < rel.count; i++) {
        if (rel.now[i] == rel.old[i]) continue;
        relation *r = find_relation(index_of(ige.person), rel.other[i]); u8 *p = g_person(g_people, rel.other[i]);
        if (r) g_relation_change(r, rel.now[i] - r->value); else if (p) g_relation_add(g_relations_got, ige.person, p, rel.now[i]);
        rel.old[i] = rel.now[i];
    }
    rel.changed = 0;
}

static void load(u8 *page) {
    if (ige.page == page && ige.person == PTR(page, 0x730)) return;
    ige.page = page; ige.person = PTR(page, 0x730); ige.changed = 0;
    for (int i = HEIGHT; i < ROWS; i++) ige.value[i] = i <= WEIGHT ? *(s16 *)slot(page, i) : *(s8 *)slot(page, i);
    load_relations();
}
static int value(u8 *page, int i) { return i <= PA ? *ability(page, i) : ige.value[i]; }

static void set_ability(u8 *page, int i, int v) {  // CA tidak boleh di atas PA
    int other = *ability(page, !i);
    *ability(page, i) = v; ige.changed |= 1u << i;
    if (i == CA ? other < v : other > v) { *ability(page, !i) = v; ige.changed |= 1u << !i; }
}

static void digits(char *b, int v) {  // -99999 sampai 99999
    int n = 0, size = 10000;
    if (v < 0) { b[n++] = '-'; v = -v; }
    while (size > 1 && v < size) size /= 10;
    for (; size; size /= 10) b[n++] = '0' + v / size % 10;
    b[n] = 0;
}
static void number(str *out, int v) { char b[8]; digits(b, v); g_text(out, b, -1); }
static void append_number(str *out, int v) { char b[8]; digits(b, v); g_append(out, b, -1); }
static void show_number(u8 *page, int col, int row, int v) {
    void *cell = g_cell(PTR(page, 0x470), col, row);
    if (cell) { str s = 0; number(&s, v); g_set_text(cell, &s); g_text_free(&s); }
}
static void show(u8 *page, int i) { show_number(page, i % 2 * 2 + 1, FIRST_ROW + i / 2, value(page, i)); }

void ige_new_page(void *page, void *a, int b, u64 c, int d, int e) { ige.page = 0; ige.changed = rel.changed = 0; g_ige_page(page, a, b, c, d, e); }

enum { TITLE_ROW = FIRST_ROW + (ROWS + 1) / 2 };
static void relation_rows(u8 *page, void *table, void *font) {
    str s = 0;
    ige_checkbox_row = TITLE_ROW;
    if (!rel.count) return;
    g_columns(table, 3, WIDE);
    g_text(&s, "Relationships", -1); g_label(table, 0, TITLE_ROW, &s, font); g_text_free(&s);
    for (int i = 0; i < rel.count; i++) {
        int row = TITLE_ROW + 1 + i; s = 0;
        g_person_name(g_person(g_people, rel.other[i]), &s, 5); g_label(table, 0, row, &s, font); g_text_free(&s);  // 5 = nama seperti di lapangan
        s = 0; number(&s, rel.now[i]);
        g_adjuster(page, table, 1, row, &s, *g_colour1_got, *g_colour2_got, 2, 0x96, FIRST_ID + ROWS + i, 1, 1, 0xaa, 0x1e, 2, 0x1e, 2);
        g_text_free(&s);
    }
    ige_checkbox_row = TITLE_ROW + 1 + rel.count;
}

static void ige_rows(u8 *page) {
    void *table = PTR(page, 0x470), *font;
    ige_checkbox_row = FIRST_ROW;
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
    relation_rows(page, table, font);
}

static int step_to(int v, int step, int size, int lo, int hi) {  // ke kelipatan size berikutnya, tidak keluar batas
    int q = v / size - (v < 0 && v % size != 0);  // pembulatan ke bawah
    v = step > 0 ? (q + 1) * size : (q * size == v ? q - 1 : q) * size;
    return v < lo ? lo : v > hi ? hi : v;
}

// dipanggil tepat sebelum baris centang Link Ability (yang dipindah ke bawah baris tambahan)
void ige_before_checkbox(void *table, int n, const u16 *widths, u8 *page) { ige_rows(page); g_columns(table, n, widths); }

// 1 = baris tambahan (sudah ditangani), 0 = atribut asli
int ige_step(u8 *page, int id, int step) {
    int i = (s8)id - FIRST_ID;
    if (i < 0 || i >= ROWS + MAX_RELATIONS) return 0;
    if (!PTR(page, 0x730) || !PTR(page, 0x738)) return 1;
    load(page);
    if (i >= ROWS) {
        i -= ROWS;
        if (i < rel.count) { rel.now[i] = step_to(rel.now[i], step, 10, -100, 100); rel.changed = 1; show_number(page, 1, TITLE_ROW + 1 + i, rel.now[i]); }
        return 1;
    }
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
    if ((ok & 1) && rel.changed && ige.page == page && ige.person == PTR(page, 0x730)) save_relations();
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

int ige_changed(u8 *page) { return g_changed(page) | (ige.page == page && (ige.changed || rel.changed)); }

// ---------- B. Tactics ----------
enum { BUTTON = 0x6b00, BASE = 0, ATTACK = 1, DEFEND = 2 };
static u8 phase;
u8 phase_live;           // = phase selama layar Tactics digambar/diperbarui; dibaca tombol di 0x1599f0c
static u8 keep_phase;    // 1 = layar digambar ulang karena tombol fase diketuk, jangan kembali ke formasi dasar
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

static int phase_tapped(u8 *event, u64 id) {  // kode balik 5 = gambar ulang penuh, sama seperti tombol Relationships di kedua halaman
    int which = *(s16 *)(event + 0x70) - BUTTON;
    if (id != 0x134 || which < BASE || which > DEFEND) return 0;
    phase = which; keep_phase = 1;
    return 1;
}

// Dipanggil sesudah lapangan digambar penuh: tiga tombol di jalur hijau kiri. x, w = lapangan tanpa jalur; full = lebar dengan jalur.
void phase_buttons(u8 *page, int x, int y, int w, int h, int full) {
    static const char STYLE[2][31] = {"middle_tab_horizontal", "middle_tab_horizontal_selected"}, NAME[3][13] = {"Base", "In Poss.", "Out of Poss."};
    static const u8 TOP[3] = {10, 26, 44};
    int margin = (s16)g_margin(full), wide = margin;
    if (margin * 20 >= full) x -= margin; else wide = full / 9;  // layar tanpa jalur: di tepi kiri lapangan
    int pad = wide / 24 + 1, height = h * 8 / 100;
    for (int i = BASE; i <= DEFEND; i++) {
        void *style = g_font(g_styles_got, STYLE[i == phase], 0);
        if (!style) continue;
        u8 *b = g_new(0x338); str label = 0, none = 0; int top = y + h * TOP[i] / 100, room = wide - 4 * pad;
        g_text(&label, NAME[DEFEND], -1); int width = (s16)text_width(style, &label); g_text_free(&label); label = 0;  // yang terpanjang, supaya ketiganya seukuran
        g_text(&none, "", -1); g_text(&label, NAME[i], -1);
        g_button(b, x + pad, top, x + wide - pad, top + height, style, &label, &none, g_no_sound_got, 0x134, BUTTON + i, 2);
        if (width > room) for (int k = 0; k < 2; k++) { s16 *size = (s16 *)(b + 0xf8) + k; *size = *size * room / width; }  // tulisan dikecilkan supaya muat
        g_text_free(&none); g_text_free(&label);
        *(u32 *)(b + 0xb8) = *(u32 *)(page + 0x2c);  // seperti tombol Relationships
        (*(void (**)(void *, void *, int))(PTR(page, 0) + 0x10))(page, b, 1);
    }
}

u64 tactics_event(void *page, u8 *event, u64 id, u64 value) {
    return phase_tapped(event, id) ? 5 : g_tactics_event(page, event, id, value);
}
u64 squad_event(void *page, u8 *event, u64 id, u64 value) {
    return phase_tapped(event, id) ? 5 : g_squad_event(page, event, id, value);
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

// ---------- C. IGE staf ----------
enum { S_CA, S_PA, S_REP, S_ATTR, S_PERSON = S_ATTR + 7, S_TRAIT = S_PERSON + 8, S_ROWS = S_TRAIT + 3, S_ID = 0x96 };
static const char STAFF_LABEL[S_ROWS][18] = {"Current Ability", "Potential Ability", "Reputation", "Financial Control", "Discipline", "Judging Ability", "Judging Potential",
    "People Management", "Motivating", "Tactical Knowl.", "Adaptability", "Ambition", "Determination", "Loyalty", "Pressure", "Professional.", "Sportsmanship",
    "Temperament", "Player Trait 1", "Player Trait 2", "Player Trait 3"};
static const char FORMATION_LABEL[3][20] = {"Preferred Formation", "Attacking Formation", "Defensive Formation"};
static const u8 STAFF_OFFSET[S_TRAIT] = {4, 6, 8, 0x15, 0x19, 0x1b, 0x1c, 0x1d, 0x1f, 0x23, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78};
static const u8 TRAITS[] = {3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 30, 31, 32, 33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47};
static struct { u8 *page, *person, *record; u64 *traits; u32 changed; s16 value[S_ROWS]; s8 row[S_ROWS]; } staff;  // nilai trait = urutan di TRAITS, -1 kosong

static int staff_size(int i) { return i <= S_PA ? 2 : i == S_REP ? 2 : 1; }
static u8 *staff_slot(int i) { return (i < S_PERSON ? staff.record : staff.person) + STAFF_OFFSET[i]; }

static void staff_load(u8 *page) {
    if (staff.page == page && staff.person == PTR(page, 0x678)) return;
    staff.page = page; staff.person = PTR(page, 0x678); staff.changed = 0; staff.traits = 0;
    staff.record = g_nonplayer(staff.person);
    for (int i = 0; i < S_TRAIT; i++)
        if (i >= S_PERSON || staff.record) staff.value[i] = staff_size(i) == 2 ? *(s16 *)staff_slot(i) : *(s8 *)staff_slot(i);
    if (staff.record && page[0x644] != 3) for (int i = 0; i < 3; i++) page[0x64a + i] = staff.record[0x25 + i];  // halaman asli hanya mengisinya untuk manajer
    u8 *coach = g_coach(staff.person);
    if (coach && g_traits_got->mask && *(u32 *)coach < (u32)g_traits_got->count) staff.traits = g_traits_got->mask + *(u32 *)coach;
    for (int i = S_TRAIT; i < S_ROWS; i++) staff.value[i] = -1;
    if (staff.traits) for (int k = 0, i = S_TRAIT; k < (int)sizeof TRAITS && i < S_ROWS; k++) if (*staff.traits >> TRAITS[k] & 1) staff.value[i++] = k;
}

static void staff_text(int i, str *s) {
    int v = staff.value[i]; *s = 0;
    if (i < S_TRAIT) number(s, v);
    else if (v < 0 || !(g_trait_name(1ull << TRAITS[v], s, 0) & 1)) g_text(s, "None", -1);
}
static void staff_row(u8 *page, void *table, void *font, int row, int i) {
    str s = 0;
    staff.row[i] = row;
    g_text(&s, STAFF_LABEL[i], -1); g_label(table, 0, row, &s, font); g_text_free(&s);
    staff_text(i, &s);
    g_adjuster(page, table, 1, row, &s, *g_colour1_got, *g_colour2_got, 2, S_ID, i, 1, 1, 0xaa, 0x1e, 2, 0x1e, 2);
    g_text_free(&s);
}
static int staff_rows(u8 *page, int row) {
    void *table = PTR(page, 0x470), *font; int manager = page[0x644] == 3;
    if (!table || !PTR(page, 0x678) || !(font = g_font(g_styles_got, g_font_left, 0))) return row;
    staff_load(page);
    if (staff.record) {
        if (!manager) for (int i = S_CA; i <= S_REP; i++) staff_row(page, table, font, row++, i);  // manajer sudah punya baris aslinya
        if (!manager) for (int i = 0; i < 3; i++) {
            str s = 0; int f = g_picked_formation[i * 4];  // hasil pilihan terakhir, -1 = belum memilih
            if (f >= 0) page[0x64a + i] = f;
            f = (s8)page[0x64a + i];
            g_text(&s, FORMATION_LABEL[i], -1); g_label(table, 0, row, &s, font); g_text_free(&s); s = 0;
            if (f >= 0 && f < 0x15) formation_name(g_formation(*g_formations_got, f), &s); else g_text(&s, "-", -1);
            g_dropdown(page, table, 1, row++, &s, *g_colour1_got, *g_colour2_got, 0x69, i, 1, 0xaa, 3);
            g_text_free(&s);
        }
        for (int i = S_ATTR; i < S_PERSON; i++) staff_row(page, table, font, row++, i);
    }
    for (int i = S_PERSON; i < S_TRAIT; i++) staff_row(page, table, font, row++, i);
    if (staff.traits) for (int i = S_TRAIT; i < S_ROWS; i++) staff_row(page, table, font, row++, i);
    return row;
}
void staff_coach(u8 *page) { g_staff_coach(page); staff_rows(page, 6); }
void staff_scout(u8 *page) { g_staff_scout(page); staff_rows(page, 6); }
void staff_physio(u8 *page) { g_staff_physio(page); staff_rows(page, 6); }
void staff_manager(u8 *page) { g_staff_manager(page); staff_rows(page, 10); }
u64 staff_new_page(void *page, void *a, int person, int mode) { staff.page = 0; staff.changed = 0; return g_staff_page(page, a, person, mode); }

static void staff_show(u8 *page, int i) {
    void *cell = g_cell(PTR(page, 0x470), 1, staff.row[i]); str s;
    if (cell) { staff_text(i, &s); g_set_text(cell, &s); g_text_free(&s); }
}
static void next_trait(int i, int step) {
    int v = staff.value[i], n = sizeof TRAITS;
    for (int tries = 0; tries <= n; tries++) {
        v += step; if (v >= n) v = -1; else if (v < -1) v = n - 1;
        int used = 0; str s = 0;
        if (v < 0) break;
        for (int k = S_TRAIT; k < S_ROWS; k++) used |= k != i && staff.value[k] == v;
        if (used || !(g_trait_name(1ull << TRAITS[v], &s, 0) & 1)) continue;
        g_text_free(&s); break;
    }
    staff.value[i] = v;
}
u64 staff_event(u8 *page, void *widget, u64 id, u64 value) {
    int i = (s16)value;
    if (id != S_ID) return g_staff_event(page, widget, id, value);
    if (!PTR(page, 0x678) || i < 0 || i >= S_ROWS) return 0;
    staff_load(page);
    if (i < S_PERSON ? !staff.record : i >= S_TRAIT && !staff.traits) return 0;
    int step = (g_direction(widget) & 0xff) == 1 ? 1 : -1, v = staff.value[i], next;
    if (i >= S_TRAIT) next_trait(i, step);
    else {
        next = i <= S_PA ? step_to(v, step, 5, 1, 200) : i == S_REP ? step_to(v, step, 250, 1, 10000) : step_to(v, step, 1, 1, 20);
        staff.value[i] = next;
        if (i <= S_PA && (i == S_CA ? staff.value[S_PA] < next : staff.value[S_CA] > next)) { staff.value[!i] = next; staff.changed |= 1u << !i; staff_show(page, !i); }
    }
    staff.changed |= 1u << i;
    staff_show(page, i);
    return 0;
}

int staff_confirm(u8 *page) {
    int ok = g_staff_confirm(page);
    if (staff.page != page || staff.person != PTR(page, 0x678)) return ok;
    for (int i = 0; i < S_TRAIT; i++) {
        if (!(staff.changed >> i & 1)) continue;
        if (staff_size(i) == 1) *staff_slot(i) = staff.value[i];
        else for (int k = 0; k < (i == S_REP ? 3 : 1); k++) ((s16 *)staff_slot(i))[k] = staff.value[i];  // tiga angka reputasi, sama seperti layar asli
    }
    if (staff.record && page[0x644] != 3) for (int i = 0; i < 3; i++) if ((s8)page[0x64a + i] >= 0) staff.record[0x25 + i] = page[0x64a + i];
    if (staff.traits && staff.changed >> S_TRAIT) {  // bit lain (trait keempat dan seterusnya, bit tanpa nama) dibiarkan
        u64 mask = *staff.traits;
        for (int k = 0, n = 0; k < (int)sizeof TRAITS && n < 3; k++) if (mask >> TRAITS[k] & 1) { mask &= ~(1ull << TRAITS[k]); n++; }
        for (int i = S_TRAIT; i < S_ROWS; i++) if (staff.value[i] >= 0) mask |= 1ull << TRAITS[staff.value[i]];
        *staff.traits = mask;
    }
    staff.changed = 0;
    return ok;
}

// Panah bintang CA/PA manajer: nilai pasti, bukan acak
void staff_stars(u8 *page, int level, int is_pa) {
    level = (s8)level;
    *(s16 *)(page + (is_pa & 1 ? 0x704 : 0x702)) = level >= 10 ? 200 : level <= 1 ? 1 : (level - 1) * 20;
}
void staff_rating_label(void *label, str *text, u8 *page, int is_pa) {
    g_append(text, " (", -1); append_number(text, *(s16 *)(page + (is_pa & 1 ? 0x704 : 0x702))); g_append(text, ")", -1);
    g_rating_label(label, text);
}

// ---- halaman Tactics → Attack: tombol ketiga di baris Early Crosses / Look For Overlap ----
enum { EARLY = 0x100, OVERLAP = 0x200, OVERLAP_CROSS = EARLY | OVERLAP };  // tombol baru = dua bit sekaligus, di game asli tidak pernah terjadi
extern void *g_choice(u8 *page, u8 *table, int col, int row, str *, u64 id, u64 value, int kind, u8 on, u16 width, u8, void *);
static u32 attack_choice(u8 *page) { return *(u32 *)(page + 0x670) & OVERLAP_CROSS; }
static u16 attack_widths[4]; static int attack_columns;

void *attack_early(u8 *page, u8 *table, int col, int row, str *text, u64 id, u64 value, int kind, u8 on, u16 width, u8 a, void *b) {
    attack_columns = *(u16 *)(table + 0x6d8);
    for (int i = 0; i < 4 && i < attack_columns; i++) attack_widths[i] = ((u16 *)PTR(table, 0x6d0))[i];
    g_columns(table, 3, 0);
    return g_choice(page, table, 0, row, text, id, EARLY, 0, attack_choice(page) == EARLY, width * 2 / 3, a, b);
}
void *attack_overlap(u8 *page, u8 *table, int col, int row, str *text, u64 id, u64 value, int kind, u8 on, u16 width, u8 a, void *b) {
    str label = 0;
    void *button = g_choice(page, table, 1, row, text, id, OVERLAP, 1, attack_choice(page) == OVERLAP, width * 2 / 3, a, b);
    g_text(&label, "Overlap + Cross", -1);
    g_choice(page, table, 2, row, &label, id, OVERLAP_CROSS, 2, attack_choice(page) == OVERLAP_CROSS, width * 2 / 3, a, b);
    g_text_free(&label);
    if (attack_columns >= 1 && attack_columns <= 4) g_columns(table, attack_columns, attack_widths);  // baris berikutnya kembali seperti asli
    return button;
}
void attack_summary(str *out, const char *text, int n, u8 *page) { g_text(out, attack_choice(page) == OVERLAP_CROSS ? "overlap + cross" : text, n); }
