// Fitur tambahan di dalam game untuk libgame.so 27.1.0 versi Netflix (log 138, 142, 145). Dirakit oleh ../patch_libgame_dalam_game.py.
//  A. IGE pemain: 19 baris tambahan di tab Attributes (CA, PA, tinggi, berat, 7 atribut tersembunyi, 8 kepribadian); panah bintang CA/PA memberi nilai pasti.
//     Tab kelima Relationships: petak rekan seklub berwarna seperti garis di lapangan, nilai 0-20.
//  B. Tactics: tombol Base / In Poss. / Out of Poss. di samping lapangan, pemain bisa digeser per fase; halaman Attack: Overlap + Cross.
//  C. IGE staf: reputasi, CA/PA, atribut, kepribadian, formasi, dan petak trait yang bisa diajarkan.
//  E. Liga reserve Indonesia: tiga tingkat dengan promosi dan degradasi sendiri.
//  D. Match Settings di menu Options karier, dan pilihan Full Match (seluruh pertandingan, bukan hanya highlight).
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
extern void *g_styles_got, *g_no_sound_got; extern u32 *g_colour1_got, *g_colour2_got; extern const char g_font_left[]; extern const u16 g_ige_widths[];

extern void *g_choice(u8 *page, u8 *table, int col, int row, str *, u64 id, u64 value, int kind, u8 on, u16 width, u8, void *);
extern void g_recolour(void *, u32), g_add_child(void *, void *, int); extern u32 g_relation_colour(relation *); extern int to_units(int);
extern u64 g_ige_event(u8 *, void *, u64, u64); extern int g_trait_complex(u64);

#define PTR(p, o) (*(u8 **)((u8 *)(p) + (o)))

// ---------- bahasa ----------
extern int g_language(void);
enum { ENGLISH = 0, INDONESIAN = 15 };  // nomor bahasa game (tabel lompat 0x65e8df)
static int indonesian(void) { return (g_language() & 255) == INDONESIAN; }
static void say(str *out, const char *english, const char *local) { g_text(out, indonesian() ? local : english, -1); }

// ---------- tombol berwarna ----------
enum { BLUE = 0xff5e9fe8u, DARK = 0xff2a2a2au, WHITE = 0xffffffffu, INK = 0xff101010u };
static void refresh(u8 *b) { if (b[0x10] & 2) (*(void (**)(void *))(PTR(b, 0) + 0x10))(b); }
extern void g_image_dir(str *, void *, int), g_button_images(u8 *, str *, void *, void *);
static void paint(u8 *b, u32 fill, u32 text) {  // tombol bergaya tab_horizontal_recolour_selected
    u8 *style = g_font(g_styles_got, "tab_horizontal_recolour_selected", 0);
    if (style) {  // pewarnaan menumpuk pada gambar yang ada, jadi gambar aslinya dipasang lagi dulu (seperti di pembuat tombol 0xbb37e0)
        str dir; g_image_dir(&dir, style, 0); g_button_images(b, &dir, style + 0xe8, style); g_text_free(&dir);
    }
    g_recolour(b + 0x1d0, fill);
    if (*(u32 *)(b + 0xa8) != text) { refresh(b); *(u32 *)(b + 0xa8) = text; }
    refresh(b);
}
static u8 *tile(u8 *page, void *table, int col, int row, const char *text, str *name, u64 id, int value, int width, u32 fill, u32 ink) {
    str s = 0;
    if (!name) g_text(&s, text, -1);
    u8 *b = g_choice(page, table, col, row, name ? name : &s, id, value, 0, 1, width, 0, page);
    if (!name) g_text_free(&s);
    if (b) paint(b, fill, ink);
    return b;
}
static int columns_for(void *table, int size, int lo, int hi) {  // kolom sebanyak yang muat di lebar tabel
    int n = to_units(*(s16 *)((u8 *)table + 0xc)) / size;
    return n < lo ? lo : n > hi ? hi : n;
}

// ---------- A. IGE ----------
enum { ROWS = 19, FIRST_ID = 0x18, FIRST_ROW = 11, CA = 0, PA = 1, HEIGHT = 2, WEIGHT = 3, FIRST_PERSON = 11 };
static const char LABEL[2][ROWS][18] = {{"Current Ability", "Potential Ability", "Height (cm)", "Weight (kg)", "Injury Prone", "Consistency", "Big Matches", "Versatility",
                                     "Set Pieces", "Penalties", "Flair", "Adaptability", "Ambition", "Determination", "Loyalty", "Pressure", "Professional.",
                                     "Sportsmanship", "Temperament"},
    {"Kemampuan Kini", "Potensi", "Tinggi (cm)", "Berat (kg)", "Rawan Cedera", "Konsistensi", "Laga Besar", "Serbabisa", "Bola Mati", "Penalti", "Kreativitas",
     "Adaptasi", "Ambisi", "Tekad", "Loyalitas", "Tahan Tekanan", "Profesional", "Sportivitas", "Temperamen"}};
static const u8 OFFSET[ROWS] = {0, 0, 0x1e, 0x20, 0x61, 0x63, 0x60, 0x62, 0x64, 0x65, 0x66, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78};
static struct { u8 *page, *person; u32 changed; s16 value[ROWS]; } ige;

static int low(int i) { return i == HEIGHT ? 140 : i == WEIGHT ? 45 : 1; }
static int high(int i) { return i <= PA ? 200 : i == HEIGHT ? 220 : i == WEIGHT ? 130 : 20; }
static u8 *slot(u8 *page, int i) { return (i < FIRST_PERSON ? PTR(page, 0x738) : PTR(page, 0x730)) + OFFSET[i]; }
static s16 *ability(u8 *page, int i) { return (s16 *)(page + 0x7aa) + i; }  // CA/PA yang sedang diedit; dipakai juga oleh tab Personal

// relasi: satu petak per pemain lain
enum { MAX_RELATIONS = 60, REL_TAB = 5, REL_PICK = 0x6c01, REL_STEP = 0x6c02, REL_ALL = 0x6c03, TRAIT_PICK = 0x6c04 };
static struct { u32 other[MAX_RELATIONS]; s8 old[MAX_RELATIONS], now[MAX_RELATIONS]; int count, changed, pick; u8 *title, *cell[MAX_RELATIONS]; } rel;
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
    rel.count = rel.changed = rel.pick = 0;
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

// tab Relationships
static int level_of(int v) { return (v + 105) / 10; }   // -100..100 -> 0..20, dibulatkan; 10 = netral
static void relation_text(int i, str *s, int with_value) {
    *s = 0; g_person_name(g_person(g_people, rel.other[i]), s, 5);  // 5 = nama seperti di lapangan
    if (with_value) { g_append(s, " ", -1); append_number(s, level_of(rel.now[i])); }
}
static u32 relation_fill(int i) {
    relation r = {0, 0, rel.now[i]};
    return rel.now[i] > 25 || rel.now[i] < -25 ? g_relation_colour(&r) : DARK;
}
static void relation_paint(int i) {  // petak terpilih biru; lainnya sewarna garis di lapangan
    u32 fill = i == rel.pick ? BLUE : relation_fill(i);
    if (rel.cell[i]) paint(rel.cell[i], fill, fill == DARK || fill == BLUE ? WHITE : INK);
}
static void relation_show(u8 *page, int i) {
    str s; relation_text(i, &s, 1);
    if (rel.cell[i]) g_set_text(rel.cell[i], &s);
    g_text_free(&s); relation_paint(i);
    if (i != rel.pick) return;
    relation_text(i, &s, 0); if (rel.title) g_set_text(rel.title, &s);
    g_text_free(&s); show_number(page, 1, 0, level_of(rel.now[i]));
}
static void relation_grid(u8 *page) {
    static const u16 TOP[3] = {5, 6, 3};
    void *table = PTR(page, 0x470); str s;
    if (!table || !PTR(page, 0x730) || !PTR(page, 0x738)) return;
    load(page); rel.title = 0;
    if (!rel.count) return;
    int width = to_units(*(s16 *)((u8 *)table + 0xc)), n = columns_for(table, 112, 4, 8);
    g_columns(table, 3, TOP);
    relation_text(rel.pick, &s, 0); rel.title = tile(page, table, 0, 0, 0, &s, REL_PICK, -1, width * 5 / 14 - 4, BLUE, WHITE); g_text_free(&s);
    s = 0; number(&s, level_of(rel.now[rel.pick]));
    g_adjuster(page, table, 1, 0, &s, *g_colour1_got, *g_colour2_got, 2, REL_STEP, 0, 1, 1, 0xaa, 0x1e, 2, 0x1e, 2); g_text_free(&s);
    tile(page, table, 2, 0, indonesian() ? "Semua 20" : "All 20", 0, REL_ALL, 0, width * 3 / 14 - 4, DARK, WHITE);
    g_columns(table, n, 0);
    for (int i = 0; i < rel.count; i++) {
        relation_text(i, &s, 1);
        rel.cell[i] = tile(page, table, i % n, 1 + i / n, 0, &s, REL_PICK, i, width / n - 3, DARK, WHITE);
        g_text_free(&s); relation_paint(i);
    }
}
u64 ige_event(u8 *page, void *widget, u64 id, u64 value) {
    if (id < REL_PICK || id > REL_ALL) return g_ige_event(page, widget, id, value);
    if (page[0x6f4] != REL_TAB || ige.page != page || ige.person != PTR(page, 0x730) || !rel.count) return 0;
    int i = (s16)value, old = rel.pick;
    if (id == REL_PICK) {
        if (i < 0 || i >= rel.count || i == old) return 0;
        rel.pick = i; relation_paint(old); relation_show(page, i);
    } else if (id == REL_STEP) {
        int v = level_of(rel.now[old]) + ((g_direction(widget) & 0xff) == 1 ? 1 : -1);
        if (v < 0 || v > 20) return 0;
        rel.now[old] = v * 10 - 100; rel.changed = 1; relation_show(page, old);
    } else for (i = 0; i < rel.count; i++) if (level_of(rel.now[i]) != 20) { rel.now[i] = 100; rel.changed = 1; relation_show(page, i); }
    return 0;
}
// tab IGE: empat tab asli dibuat 4/5 lebarnya, lalu tab kelima
void *ige_tab(u8 *page, u8 *table, int col, int row, str *text, u64 id, u64 value, int kind, u8 on, u16 width, u8 a, void *b) {
    width = width * 4 / 5;
    void *tab = g_choice(page, table, col, row, text, id, value, col == 3 ? 1 : kind, on, width, a, b);
    if (col != 3) return tab;
    str s = 0; int open = page[0x6f4] == REL_TAB; say(&s, "Relationships", "Hubungan");
    u8 *own = g_choice(page, table, 4, row, &s, open ? 0 : 0x1006, open ? 0 : REL_TAB, 2, open, width, a, b);
    g_text_free(&s);
    if (open && own) { refresh(own); *(u32 *)(own + 0xa8) = WHITE; }
    return tab;
}
void ige_content(void *parent, void *table, int flag, u8 *page) { g_add_child(parent, table, flag); if (page[0x6f4] == REL_TAB) relation_grid(page); }

static void ige_rows(u8 *page) {
    void *table = PTR(page, 0x470), *font;
    ige_checkbox_row = FIRST_ROW;
    if (!table || !PTR(page, 0x730) || !PTR(page, 0x738) || !(font = g_font(g_styles_got, g_font_left, 0))) return;
    load(page);
    g_columns(table, 5, g_ige_widths);
    for (int i = 0; i < ROWS; i++) {
        str s = 0; int row = FIRST_ROW + i / 2, col = i % 2 * 2;
        g_text(&s, LABEL[indonesian()][i], -1); g_label(table, col, row, &s, font);
        number(&s, value(page, i));
        g_adjuster(page, table, col + 1, row, &s, *g_colour1_got, *g_colour2_got, 2, 0x96, FIRST_ID + i, 1, 1, 0x55, 0x1e, 2, 0x1e, 2);
        g_text_free(&s);
    }
    ige_checkbox_row = FIRST_ROW + (ROWS + 1) / 2;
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
    static const char NAME[2][3][16] = {{"Base", "In Poss.", "Out of Poss."}, {"Dasar", "Pegang Bola", "Tanpa Bola"}};
    static const u8 TOP[3] = {10, 20, 30};
    int margin = (s16)g_margin(full), wide = margin;
    if (margin * 20 >= full) x -= margin; else wide = full / 9;  // layar tanpa jalur: di tepi kiri lapangan
    int pad = wide / 24 + 1, height = h * 8 / 100;
    void *style = g_font(g_styles_got, "tab_horizontal_recolour_selected", 0);
    for (int i = BASE; style && i <= DEFEND; i++) {
        u8 *b = g_new(0x338); str label = 0, none = 0; int top = y + h * TOP[i] / 100, room = wide - 4 * pad;
        int local = indonesian(); g_text(&label, NAME[local][local ? ATTACK : DEFEND], -1); int width = (s16)text_width(style, &label); g_text_free(&label); label = 0;  // yang terpanjang, supaya ketiganya seukuran
        g_text(&none, "", -1); g_text(&label, NAME[local][i], -1);
        g_button(b, x + pad, top, x + wide - pad, top + height, style, &label, &none, g_no_sound_got, 0x134, BUTTON + i, 2);
        if (width > room) for (int k = 0; k < 2; k++) { s16 *size = (s16 *)(b + 0xf8) + k; *size = *size * room / width; }  // tulisan dikecilkan supaya muat
        g_text_free(&none); g_text_free(&label);
        *(u32 *)(b + 0xb8) = *(u32 *)(page + 0x2c);  // seperti tombol Relationships
        (*(void (**)(void *, void *, int))(PTR(page, 0) + 0x10))(page, b, 1);
        paint(b, i == phase ? BLUE : DARK, WHITE);  // dasar gelap, yang aktif biru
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
enum { S_CA, S_PA, S_REP, S_ATTR, S_PERSON = S_ATTR + 7, S_TRAIT = S_PERSON + 8, S_ID = 0x96 };
static const char STAFF_LABEL[2][S_TRAIT][18] = {{"Current Ability", "Potential Ability", "Reputation", "Financial Control", "Discipline", "Judging Ability", "Judging Potential",
    "People Management", "Motivating", "Tactical Knowl.", "Adaptability", "Ambition", "Determination", "Loyalty", "Pressure", "Professional.", "Sportsmanship",
    "Temperament"},
    {"Kemampuan Kini", "Potensi", "Reputasi", "Kendali Keuangan", "Disiplin", "Nilai Kemampuan", "Nilai Potensi", "Kelola Pemain", "Motivasi", "Paham Taktik",
     "Adaptasi", "Ambisi", "Tekad", "Loyalitas", "Tahan Tekanan", "Profesional", "Sportivitas", "Temperamen"}};
static const char FORMATION_LABEL[2][3][20] = {{"Preferred Formation", "Attacking Formation", "Defensive Formation"}, {"Formasi Utama", "Formasi Menyerang", "Formasi Bertahan"}};
static const u8 STAFF_OFFSET[S_TRAIT] = {4, 6, 8, 0x15, 0x19, 0x1b, 0x1c, 0x1d, 0x1f, 0x23, 0x71, 0x72, 0x73, 0x74, 0x75, 0x76, 0x77, 0x78};
static const u8 TRAITS[] = {3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 30, 31, 32, 33, 34, 35, 36, 37, 38, 41, 42, 43, 44, 45, 46, 47};
static struct { u8 *page, *person, *record; u64 *traits, mask; u32 changed; s16 value[S_TRAIT]; s8 row[S_TRAIT], col[S_TRAIT]; } staff;  // mask = trait yang sedang dipilih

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
    staff.mask = staff.traits ? *staff.traits : 0;
}

static void staff_cell(u8 *page, void *table, void *font, int row, int col, int i) {
    str s = 0;
    staff.row[i] = row; staff.col[i] = col * 2 + 1;
    g_text(&s, STAFF_LABEL[indonesian()][i], -1); g_label(table, col * 2, row, &s, font); g_text_free(&s); s = 0;
    number(&s, staff.value[i]);
    g_adjuster(page, table, col * 2 + 1, row, &s, *g_colour1_got, *g_colour2_got, 2, S_ID, i, 1, 1, 0x55, 0x1e, 2, 0x1e, 2);
    g_text_free(&s);
}
static int staff_block(u8 *page, void *table, void *font, int row, int from, int to) {  // dua atribut per baris
    g_columns(table, 5, g_ige_widths);
    for (int i = from; i < to; i++) staff_cell(page, table, font, row + (i - from) / 2, (i - from) % 2, i);
    return row + (to - from + 1) / 2;
}
static void trait_paint(u8 *b, int k) { paint(b, staff.mask >> TRAITS[k] & 1 ? BLUE : DARK, WHITE); }
static int staff_traits(u8 *page, void *table, void *font, int row) {  // petak pilihan: biru = diajarkan; Basic dulu, lalu Advanced
    static const char TITLE[2][2][48] = {{"Player Traits - Basic (blue = can teach)", "Player Traits - Advanced (blue = can teach)"},
                                         {"Trait Pemain - Dasar (biru = bisa diajarkan)", "Trait Pemain - Lanjut (biru = bisa diajarkan)"}};
    int n = columns_for(table, 150, 3, 5), width = to_units(*(s16 *)((u8 *)table + 0xc)) / n - 3;
    for (int hard = 0; hard < 2; hard++) {
        str s = 0; int col = 0;
        g_columns(table, 1, 0); g_text(&s, TITLE[indonesian()][hard], -1); g_label(table, 0, row++, &s, font); g_text_free(&s);
        g_columns(table, n, 0);
        for (int k = 0; k < (int)sizeof TRAITS; k++) {
            u64 bit = 1ull << TRAITS[k]; s = 0;
            if ((g_trait_complex(bit) & 1) != hard || !(g_trait_name(bit, &s, 0) & 1)) continue;
            u8 *b = tile(page, table, col, row, 0, &s, TRAIT_PICK, k, width, DARK, WHITE);
            g_text_free(&s); if (b) trait_paint(b, k);
            if (++col == n) { col = 0; row++; }
        }
        if (col) row++;
    }
    return row;
}
static int staff_rows(u8 *page, int row) {
    void *table = PTR(page, 0x470), *font; int manager = page[0x644] == 3;
    if (!table || !PTR(page, 0x678) || !(font = g_font(g_styles_got, g_font_left, 0))) return row;
    staff_load(page);
    if (staff.record) {
        if (!manager) row = staff_block(page, table, font, row, S_CA, S_ATTR);  // manajer sudah punya baris aslinya
        if (!manager) g_columns(table, 3, WIDE);
        if (!manager) for (int i = 0; i < 3; i++) {
            str s = 0; int f = g_picked_formation[i * 4];  // hasil pilihan terakhir, -1 = belum memilih
            if (f >= 0) page[0x64a + i] = f;
            f = (s8)page[0x64a + i];
            g_text(&s, FORMATION_LABEL[indonesian()][i], -1); g_label(table, 0, row, &s, font); g_text_free(&s); s = 0;
            if (f >= 0 && f < 0x15) formation_name(g_formation(*g_formations_got, f), &s); else g_text(&s, "-", -1);
            g_dropdown(page, table, 1, row++, &s, *g_colour1_got, *g_colour2_got, 0x69, i, 1, 0xaa, 3);
            g_text_free(&s);
        }
    }
    row = staff_block(page, table, font, row, staff.record ? S_ATTR : S_PERSON, S_TRAIT);
    return staff.traits ? staff_traits(page, table, font, row) : row;
}
void staff_coach(u8 *page) { g_staff_coach(page); staff_rows(page, 6); }
void staff_scout(u8 *page) { g_staff_scout(page); staff_rows(page, 6); }
void staff_physio(u8 *page) { g_staff_physio(page); staff_rows(page, 6); }
void staff_manager(u8 *page) { g_staff_manager(page); staff_rows(page, 10); }
u64 staff_new_page(void *page, void *a, int person, int mode) { staff.page = 0; staff.changed = 0; return g_staff_page(page, a, person, mode); }

static void staff_show(u8 *page, int i) { show_number(page, staff.col[i], staff.row[i], staff.value[i]); }
u64 staff_event(u8 *page, void *widget, u64 id, u64 value) {
    int i = (s16)value;
    if (id != S_ID && id != TRAIT_PICK) return g_staff_event(page, widget, id, value);
    if (!PTR(page, 0x678) || i < 0 || i >= (id == S_ID ? S_TRAIT : (int)sizeof TRAITS)) return 0;
    staff_load(page);
    if (id == TRAIT_PICK) {
        if (staff.traits) { staff.mask ^= 1ull << TRAITS[i]; trait_paint(widget, i); }
        return 0;
    }
    if (i < S_PERSON && !staff.record) return 0;
    int step = (g_direction(widget) & 0xff) == 1 ? 1 : -1, v = staff.value[i], next;
    next = i <= S_PA ? step_to(v, step, 5, 1, 200) : i == S_REP ? step_to(v, step, 250, 1, 10000) : step_to(v, step, 1, 1, 20);
    staff.value[i] = next;
    if (i <= S_PA && (i == S_CA ? staff.value[S_PA] < next : staff.value[S_CA] > next)) { staff.value[!i] = next; staff.changed |= 1u << !i; staff_show(page, !i); }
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
    if (staff.traits) *staff.traits = staff.mask;  // hanya bit yang diketuk yang berubah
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
    say(&label, "Overlap + Cross", "Overlap + Umpan Silang");
    g_choice(page, table, 2, row, &label, id, OVERLAP_CROSS, 2, attack_choice(page) == OVERLAP_CROSS, width * 2 / 3, a, b);
    g_text_free(&label);
    if (attack_columns >= 1 && attack_columns <= 4) g_columns(table, attack_columns, attack_widths);  // baris berikutnya kembali seperti asli
    return button;
}
// Simbol di lapangan halaman Attack = gambar bernama. Dua pilihan sekaligus: gambar overlap, lalu gambar crossing dipendekkan di dekat garis gawang.
extern void g_overlay(u8 *page, int x, int y, str *name); extern int g_image_load(void *, str *, int, int), g_image_width(void *), g_image_height(void *); extern void g_image_resize(void *, int, int, int);
static u8 short_image;
void attack_symbol(u8 *page, int x, int y, str *name, int offset) {
    if (attack_choice(page) != OVERLAP_CROSS) { g_overlay(page, x, y, name); return; }
    str s = 0; g_text(&s, "look for overlap", -1); g_overlay(page, x, y, &s); g_text_free(&s);
    short_image = 1; g_overlay(page, x, y - offset, name); short_image = 0;
}
int overlay_image(void *image, str *path, int a, int b) {
    int ok = g_image_load(image, path, a, b);
    if (short_image && (ok & 1)) g_image_resize(image, (s16)g_image_width(image), (s16)g_image_height(image) * 45 / 100, 1);
    return ok;
}

// ---------- D. Match Settings di menu Options karier, dan Full Match ----------
enum { MODE = 0x3030, FULL_MATCH = 2, LEFT_PITCH = 0x1760 };  // MODE di g_match_prefs: 1 key moments, 0 lebih banyak, 2 pilihan baru
extern u8 g_match_prefs[], *g_viewer; extern void *g_screens[], *g_screen_now; extern void *g_options_item(void *, u16 *, void *, str *, void *, u64, u64);
extern void g_match_settings(void *, void *), g_close_page(void *), g_match_page(void *, int), g_match_option(void *, void *, int, int, void *, int, u64, u64);
extern int g_replay(void), g_in_highlight(u8 *); extern u64 g_frames_left(u8 *);

static int full_match(u8 *viewer) {  // tidak berlaku untuk pertandingan tersimpan, yang hanya menyimpan cuplikan
    return g_match_prefs[MODE] == FULL_MATCH && viewer && PTR(viewer, 0x16c0) && !(PTR(viewer, 0x16c0)[0x28] & 0x20);
}
int in_highlight(u8 *viewer) {
    if (!full_match(viewer)) return g_in_highlight(viewer);
    u8 left = viewer[LEFT_PITCH]; int r = g_in_highlight(viewer);
    viewer[LEFT_PITCH] = left;  // fungsi asli menghapus tanda "pemakai pindah dari lapangan" di luar highlight
    return r | 1;
}
u64 frames_left(u8 *viewer) { return full_match(viewer) ? 0 : g_frames_left(viewer); }  // 0 = gambar lapangan tidak diredupkan

int settings_mode(void) { int m = g_match_prefs[MODE]; return m <= FULL_MATCH ? m : 0; }
int settings_replay(void) { return g_viewer ? g_replay() : 0; }  // dari menu karier tidak ada pertandingan
void settings_done(void *page, int flag) { if (g_viewer) g_match_page(page, flag); else g_close_page(g_screen_now); }
extern u64 **g_match_info(void *); extern void *g_session(void), g_settings_report(void);
void settings_report(void) {  // Confirm mencatat id pertandingan; di karier penunjuknya kosong dan game crash (log 169)
    if (!g_viewer) return;
    u64 **info = g_match_info(g_session());
    if (info && info[0]) g_settings_report();
}
void *settings_label(void *table, int col, int row, str *s, void *font) {  // baris Highlights: empat kolom supaya muat tiga pilihan
    static const u16 FOUR[4] = {50, 40, 40, 40};
    g_columns(table, 4, FOUR); return g_label(table, col, row, s, font);
}
void settings_option(void *ctx, void *table, int col, int row, void *text, int on, u64 id, u64 value) {
    g_match_option(ctx, table, col, row, text, on, id, value);
    u8 *page = PTR(ctx, 8);
    g_match_option(ctx, table, 3, row, text, page[0x657] == FULL_MATCH, id, FULL_MATCH);
}
void *settings_checkbox(void *table, int col, int row, str *text, void *style, void *sound, u64 id, u64 value, u8 kind) {
    extern void *g_checkbox(void *, int, int, str *, void *, void *, u64, u64, u8);
    if (id != 0x67 || value != FULL_MATCH) return g_checkbox(table, col, row, text, style, sound, id, value, kind);
    str s = 0; say(&s, "Full Match", "Pertandingan Penuh");
    void *b = g_checkbox(table, col, row, &s, style, sound, id, value, kind);
    g_text_free(&s);
    return b;
}
void menu_row_height(void *table, int height, u8 *menu) {  // menu setelan punya sepuluh baris: dirapatkan supaya muat tanpa terpotong
    extern void g_row_height(void *, int);
    g_row_height(table, menu[0xcc] == 7 && height == 70 ? 62 : height);
}
static u64 open_settings(void) { void *page = g_new(0x678); g_match_settings(page, g_screens[0x460 / 8]); return 0xa; }
void *options_item(void *table, u16 *row, void *handler, str *text, void *image, u64 index, u64 x) {
    void *item = g_options_item(table, row, handler, text, image, index, x);
    if (index == 3) {  // sesudah Preferences
        str s = 0; say(&s, "Match Settings", "Setelan Pertandingan");
        g_options_item(table, row, open_settings, &s, image, index, x); g_text_free(&s);
    }
    return item;
}

// ---------- E. liga reserve Indonesia ----------
// Aturan menulis jenis U21 (2), tetapi di mobile 0x28209f0 mengubah semuanya menjadi Reserves (0).
// setup_leagues (0x28229c0) membuat ulang liga reserve tiap musim menurut kasta tim utama. Di sini kasta itu diganti tingkat reserve sendiri,
// dihitung dari klasemen musim lalu yang masih ada saat daftar tim diurutkan.
enum { INDONESIA = 113, RESERVES = 0, U21 = 2, SWAP = 3, MAX_RESERVES = 200, MAX_LEAGUES = 8 };
static const u8 RESERVE_SIZE[2] = {18, 20};  // sisanya di tingkat 3
extern void g_sort_reserves(u8 **, u8 **, u64, u64); extern int g_nation_uid(u8 *), g_team_uid(u8 *);
extern void *g_club(u8 *), *g_club_team(void *, int, int, int, int), *g_division(void *); extern u8 *g_comp(void *), *g_stage(u8 *, void *);
typedef struct { u8 *team; int key; u8 tier; } reserve;
static reserve reserves[MAX_RESERVES]; static int reserve_count;

static int senior_level(u8 *team) {
    void *club = g_club(team), *main = club ? g_club_team(club, 0, 0, 1, 0) : 0, *div = main ? g_division(main) : 0;
    u8 *comp = div ? g_comp(div) : 0;
    return comp ? comp[0x4c1] : 0xff;
}
static u8 *table_row(u8 *stage, int uid) { return (*(u8 *(**)(u8 *, int))(PTR(stage, 0) + 0x3c8))(stage, uid); }

void reserve_order(u8 **begin, u8 **end, u64 a, u64 b, u8 *rules, u64 type) {
    g_sort_reserves(begin, end, a, b);
    reserve_count = 0;
    u8 *nation = PTR(PTR(rules, 0x1f8), 0x18);
    if (((u8)type != RESERVES && (u8)type != U21) || !nation || g_nation_uid(nation) != INDONESIA) return;
    u8 *parent = PTR(PTR(PTR(rules, 0x1f0), 0x40), (u8)type * 8);
    if (!parent) return;
    u8 **leagues = (u8 **)PTR(parent, 0xd8); long n = (u8 **)PTR(parent, 0xe0) - leagues;
    if (n < 2 || n > MAX_LEAGUES || end - begin > MAX_RESERVES) return;  // karier baru: ikut kasta tim utama
    u8 *stage[MAX_LEAGUES]; int size[3] = {0, 0, 0}, swap = 1, found = 0;
    for (int i = 0; i < n; i++) {
        u8 *c = leagues[i];
        stage[i] = g_stage(c, 0);
        if (!stage[i] || !((*(int (**)(u8 *))(PTR(stage[i], 0) + 0x2c8))(stage[i]) & 1)) return;
        if (!((*(int (**)(u8 *, int, int, int, int, int, int, void *))(PTR(c, 0) + 0x170))(c, 1, 0, 0xff, 1, 1, 0, 0) & 1)) swap = 0;
    }
    int m = 0;
    for (u8 **t = begin; t < end; t++) {  // peringkat musim lalu
        int uid = g_team_uid(*t), tier = 3, pos = m;
        for (int i = 0; i < n; i++) {
            u8 *row = table_row(stage[i], uid);
            if (!row) continue;
            u8 *rule = PTR(leagues[i], 0x830); tier = rule ? rule[0xe5] : i; pos = row[0xf7];
            if (tier > 2) tier = 2;
            size[tier]++; found++;
            break;
        }
        reserves[m].team = *t; reserves[m].tier = tier; reserves[m++].key = pos;
    }
    if (!found) return;
    for (int i = 0; i < m; i++) {  // urutan seluruh tim: bertahan, promosi dari bawah, degradasi, lalu tingkat berikutnya
        int tier = reserves[i].tier, rank = 0, key;
        if (tier < 3) for (int j = 0; j < m; j++) rank += reserves[j].tier == tier && ((reserves[j].key & 0xffff) < (reserves[i].key & 0xffff) || ((reserves[j].key & 0xffff) == (reserves[i].key & 0xffff) && j < i));
        else rank = i;
        key = tier * 1000 + rank;
        if (swap && tier < 3 && size[tier] >= 2 * SWAP) {
            if (tier > 0 && rank < SWAP) key = (tier - 1) * 1000 + 500 + rank;
            else if (tier < 2 && rank >= size[tier] - SWAP) key = tier * 1000 + 600 + rank;
        }
        reserves[i].key |= key << 16;
    }
    int placed = 0;
    for (int i = 0; i < m; i++) if (senior_level(reserves[i].team) > 2) reserves[i].tier = 0xff; else reserves[i].tier = 0xfe;
    for (;;) {
        int best = -1;
        for (int i = 0; i < m; i++) if (reserves[i].tier == 0xfe && (best < 0 || reserves[i].key < reserves[best].key)) best = i;
        if (best < 0) break;
        reserves[best].tier = placed < RESERVE_SIZE[0] ? 0 : placed < RESERVE_SIZE[0] + RESERVE_SIZE[1] ? 1 : 2; placed++;
    }
    reserve_count = m;
}
int reserve_level(u8 *senior_comp, u8 *team) {
    for (int i = 0; i < reserve_count; i++) if (reserves[i].team == team && reserves[i].tier != 0xff) return reserves[i].tier;
    return senior_comp[0x4c1];
}

// ---------- F. Team talk: puji/marahi lebih dari satu pemain ----------
// Objek team talk hanya menyimpan satu pemain per jenis (+0x18 dipuji, +0x1c dimarahi; -1 = tidak ada).
// Daftar kita mengikuti isian itu: -1 = daftar kosong; isian yang tidak ada di daftar = daftar mulai baru.
enum { MAX_TALK = 40 };
static struct { int count; int who[MAX_TALK]; } talks[2];  // 0 = dipuji, 1 = dimarahi
extern u8 *g_team_talk(void);
static int *talk_slot(u8 *talk, int kind) { return (int *)(talk + 0x18) + kind; }
static int talk_find(int kind, int who) { for (int i = 0; i < talks[kind].count; i++) if (talks[kind].who[i] == who) return i; return -1; }
static void talk_sync(u8 *talk, int kind) {
    int now = *talk_slot(talk, kind);
    if (now == -1) talks[kind].count = 0;
    else if (talk_find(kind, now) < 0) { talks[kind].count = 1; talks[kind].who[0] = now; }
}
static void talk_remove(u8 *talk, int kind, int at) {
    for (talks[kind].count--; at < talks[kind].count; at++) talks[kind].who[at] = talks[kind].who[at + 1];
    *talk_slot(talk, kind) = talks[kind].count ? talks[kind].who[talks[kind].count - 1] : -1;
}
int talk_tone(int *entry, int tone, int unused, u8 *talk) {  // dipanggil untuk tiap pemain saat team talk dijalankan: 0 puji, 2 marah, selain itu nada tim
    for (int kind = 0; kind < 2; kind++)
        if (*talk_slot(talk, kind) != -1 && talk_find(kind, *talk_slot(talk, kind)) >= 0 && talk_find(kind, *entry) >= 0) return kind * 2;
    return tone;
}
void talk_pick(u8 *page, int who) {  // ketuk nama di halaman pilih pemain: tandai atau batalkan; satu pemain hanya di satu daftar
    u8 *talk = g_team_talk(); int kind = page[0x648] == 1, at;
    talk_sync(talk, 0); talk_sync(talk, 1);
    if ((at = talk_find(kind, who)) >= 0) { talk_remove(talk, kind, at); return; }
    if ((at = talk_find(!kind, who)) >= 0) talk_remove(talk, !kind, at);
    if (talks[kind].count == MAX_TALK) return;
    talks[kind].who[talks[kind].count++] = who; *talk_slot(talk, kind) = who;
}
u64 talk_marked(u8 *page, int *entry) {  // id yang disorot game pada baris ini
    int kind = page[0x648] == 1; talk_sync(g_team_talk(), kind);
    return talk_find(kind, *entry) >= 0 ? (u32)*entry : 0xffffffffu;
}
void talk_hint(str *text) { say(text, "Tap players to select or deselect, then go back", "Ketuk pemain untuk memilih atau membatalkan, lalu kembali"); }
void talk_count(str *text, u64 id) {  // tombol di halaman team talk; id 0x3ed/0x3ee = sudah ada pemain
    int kind = id == 0x3ee; talk_sync(g_team_talk(), kind);
    if ((id == 0x3ed || kind) && talks[kind].count > 1) { g_append(text, " (", -1); append_number(text, talks[kind].count); g_append(text, ")", -1); }
}

// ---------- G. Shape per fase: In Possession dan Out of Possession ----------
// Instruksi tim taktik mobile: u64 A di +0x468 dan B di +0x470. Halaman Shape memakai empat kelompok pilihan tunggal.
// Pilihan per fase disimpan di bit A yang tidak dipakai game: 40–48 = In, 49–57 = Out; tiap kelompok 0 = ikut dasar, selain itu nomor pilihan + 1.
// Sejak v19 halaman hanya punya dua fase: pilihan In ditulis ke instruksi dasar (kode In dikosongkan), pilihan Out ke bit Out.
enum { SHAPE_BUTTON = 0x6b10, SHAPE_TAB = 0x1050, SHAPE_BITS = 9, SHAPE_AT = 40 };
static const struct { u8 word, bit, count, bits; u16 id; } SHAPE[4] = {{0, 12, 7, 3, 0x3e9}, {1, 17, 3, 2, 0x3f5}, {1, 14, 3, 2, 0x3f4}, {1, 0, 3, 2, 0x3f6}};
static u8 shape_phase, shape_keep; static void *shape_page;
extern u8 *g_editing(void); extern u64 g_instructions_draw(u8 *, void *, u64, u64), g_instructions_event(u8 *, u8 *, u64, u64);
extern void g_row_height(void *, int);
extern void g_instructions(u64 *, u8 *), g_tactic_prepare(u8 *), g_take_phase(u8 *); extern int g_mentality(u8 *);

static u32 shape_code(u64 a, int p) { return p ? a >> (SHAPE_AT + SHAPE_BITS * (p - 1)) & ((1 << SHAPE_BITS) - 1) : 0; }
static void shape_with(const u64 *base, int p, u64 *out) {  // instruksi A dan B seperti yang berlaku di fase p
    u32 code = shape_code(base[0], p);
    out[0] = base[0]; out[1] = base[1];
    for (int i = 0; i < 4; code >>= SHAPE[i++].bits) {
        int pick = code & ((1 << SHAPE[i].bits) - 1);
        if (pick && pick <= SHAPE[i].count) out[SHAPE[i].word] = (out[SHAPE[i].word] & ~(((1ull << SHAPE[i].count) - 1) << SHAPE[i].bit)) | 1ull << (SHAPE[i].bit + pick - 1);
    }
}
static u64 shape_store(const u64 *base, int p, const u64 *now) {  // A dasar dengan pilihan fase p diisi dari now; sama dengan Base = ikut Base
    u64 code = 0; int at = 0;
    for (int i = 0; i < 4; at += SHAPE[i++].bits) {
        u64 mask = ((1ull << SHAPE[i].count) - 1) << SHAPE[i].bit, pick = now[SHAPE[i].word] & mask;
        if (pick == (base[SHAPE[i].word] & mask)) continue;
        for (int k = 0; k < SHAPE[i].count; k++) if (pick == 1ull << (SHAPE[i].bit + k)) code |= (u64)(k + 1) << at;
    }
    int shift = SHAPE_AT + SHAPE_BITS * (p - 1);
    return (base[0] & ~(((1ull << SHAPE_BITS) - 1) << shift)) | code << shift;
}
static u64 *shape_words(void) { u8 *t = PTR(g_editing(), 0x50); return t ? (u64 *)(t + 0x7b8) : 0; }

u64 shape_draw(u8 *page, void *a, u64 b, u64 c) {
    if (page != shape_page || *(u32 *)(page + 8) != SHAPE_TAB) { shape_page = page; if (!shape_keep) shape_phase = ATTACK; }
    shape_keep = 0;
    u64 *words = shape_words(), base[2], now[2];
    if (!words || *(u32 *)(page + 8) != SHAPE_TAB) return g_instructions_draw(page, a, b, c);
    base[0] = words[0]; base[1] = words[1]; shape_with(base, shape_phase, now); words[0] = now[0]; words[1] = now[1];
    u64 result = g_instructions_draw(page, a, b, c);
    words[0] = base[0]; words[1] = base[1];
    return result;
}
u64 shape_event(u8 *page, u8 *event, u64 id, u64 value) {
    u64 which = *(u64 *)(event + 0x70) - SHAPE_BUTTON, base[2], in[2], out[2];
    if (id == 0x134 && (which == ATTACK || which == DEFEND)) { shape_phase = which; shape_keep = 1; return 5; }
    u64 *words = shape_words(); int mine = 0;
    for (int i = 0; i < 4; i++) mine |= id == SHAPE[i].id;
    if (!mine || !words || *(u32 *)(page + 8) != SHAPE_TAB) return g_instructions_event(page, event, id, value);
    if (shape_phase != DEFEND) shape_phase = ATTACK;
    base[0] = words[0]; base[1] = words[1]; shape_with(base, ATTACK, in); shape_with(base, DEFEND, out);
    u64 *edit = shape_phase == DEFEND ? out : in; words[0] = edit[0]; words[1] = edit[1];
    u64 result = g_instructions_event(page, event, id, value);
    edit[0] = words[0]; edit[1] = words[1];  // fase yang lain tetap seperti sebelumnya
    in[0] &= (1ull << SHAPE_AT) - 1; words[0] = shape_store(in, DEFEND, out); words[1] = in[1];
    shape_keep = 1;
    return result;
}
void shape_first(u8 *table, int count, void *widths, u8 *page) {  // baris paling atas tabel Shape: dua pilihan fase, lalu judul Team Mentality seperti asli
    static const char NAME[2][2][18] = {{"In Possession", "Out of Possession"}, {"Menguasai Bola", "Tanpa Bola"}}; static const u16 even[2] = {1, 1};
    int width = to_units(*(s16 *)(table + 0xc)) / 2;
    g_row_height(table, *(u16 *)(page + 0x680)); g_columns(table, 2, (void *)even);
    for (int i = 0; i < 2; i++) {
        str label = 0; g_text(&label, NAME[indonesian()][i], -1); int on = i + ATTACK == shape_phase;
        g_choice(page, table, i, 0, &label, on ? 0 : 0x134, on ? 0 : SHAPE_BUTTON + ATTACK + i, i * 2, on, width, 0, PTR(page, 0x648));
        g_text_free(&label);
    }
    g_row_height(table, *(u16 *)(page + 0x682)); g_columns(table, count, widths);
}

// Mesin pertandingan: taktik tim menyimpan instruksi (+0xe0, 84 bit terpakai) dan mentality (+0x105).
// Saat konversi, ketiga hasil dicatat dan nomor catatannya dititipkan di bit 116–127 yang kosong; penyalinan taktik membawanya.
enum { SHAPE_RECORDS = 15, SHAPE_MARK = 0xa5 };
typedef struct { u64 v[3][2]; u8 mental[3]; } shape_record;
static shape_record shapes[SHAPE_RECORDS]; static int shape_next;
void shape_convert(u64 *out, u8 *tactic) {
    u64 *live = (u64 *)(tactic + 0x468), base[2] = {live[0], live[1]}, before[2] = {out[0], out[1] & 0xfffff}; shape_record r;
    if (!shape_code(base[0], 1) && !shape_code(base[0], 2)) { g_instructions(out, tactic); return; }
    for (int p = 2; p >= 0; p--) {  // Base terakhir, jadi out berisi hasil Base
        // Fungsi asli juga membaca posisi dan peran kiper (0x159d7f8), jadi taktik aslinya dipinjam. v17 memakai salinan kosong dan crash di sini (log 164).
        shape_with(base, p, live); out[0] = before[0]; out[1] = before[1];
        g_instructions(out, tactic); r.v[p][0] = out[0]; r.v[p][1] = out[1]; r.mental[p] = g_mentality(tactic);
    }
    live[0] = base[0]; live[1] = base[1];
    int at = 0;
    for (; at < SHAPE_RECORDS; at++) {
        int same = 1;
        for (int p = 0; p < 3; p++) same &= shapes[at].v[p][0] == r.v[p][0] && shapes[at].v[p][1] == r.v[p][1] && shapes[at].mental[p] == r.mental[p];
        if (same) break;
    }
    if (at == SHAPE_RECORDS) { at = shape_next; shape_next = (at + 1) % SHAPE_RECORDS; shapes[at] = r; }
    out[1] |= (u64)(SHAPE_MARK << 4 | (at + 1)) << 52;
}
static int shape_apply(u8 *team) {  // hasil: 1 kalau taktik sudah disiapkan ulang
    u8 *tactic = team + 0x1808; u64 *now = (u64 *)(tactic + 0xe0); u32 mark = now[1] >> 52;
    if (mark >> 4 != SHAPE_MARK || !(mark & 15)) return 0;
    shape_record *r = shapes + (mark & 15) - 1; int p = *(u32 *)(PTR(team, 0x288) + 0x728) ? DEFEND : ATTACK, changed = 0;
    if (!r->mental[0]) return 0;  // catatan hilang (tidak terjadi dalam satu sesi)
    int mental = now[1] >> 20 & 15; if (!mental) mental = r->mental[p];  // tombol mentality cepat berlaku untuk semua fase
    for (int i = 0; i < 2; i++) {
        u64 mask = (r->v[0][i] ^ r->v[1][i]) | (r->v[0][i] ^ r->v[2][i]), want = (now[i] & ~mask) | (r->v[p][i] & mask);
        changed |= want != now[i]; now[i] = want;
    }
    if (tactic[0x105] != mental) { tactic[0x105] = mental; changed = 1; }
    if (changed) g_tactic_prepare(tactic);
    return changed;
}
void shape_take_phase(u8 *team) { shape_apply(team); g_take_phase(team); }  // dipanggil mesin tiap kali tim mendapat atau kehilangan bola
extern void g_commands(u8 *, void *, void *, void *, void *, int);
void shape_commands(u8 *match, void *a, void *b, void *c, void *d, int e) {  // perintah taktik menyalin ulang nilai Base: kembalikan ke fase sekarang
    u8 *teams[2]; u64 before[2][3];
    for (int i = 0; i < 2; i++) {
        u8 *side = PTR(match, 0x15370 + 8 * i), *team = teams[i] = side ? PTR(side, 0x640) : 0;
        if (team) before[i][0] = *(u64 *)(team + 0x18e8), before[i][1] = *(u64 *)(team + 0x18f0), before[i][2] = team[0x190d];
    }
    g_commands(match, a, b, c, d, e);
    for (int i = 0; i < 2; i++) {
        u8 *team = teams[i]; if (!team || *(u64 *)(team + 0x18f0) >> 56 != SHAPE_MARK) continue;  // tanpa Shape per fase: persis seperti aslinya
        int fresh = before[i][0] != *(u64 *)(team + 0x18e8) || before[i][1] != *(u64 *)(team + 0x18f0) || before[i][2] != team[0x190d];
        if (PTR(team, 0x288)) fresh &= !shape_apply(team);
        if (fresh) g_tactic_prepare(team + 0x1808);  // supaya perintah langsung berlaku
    }
}
int quick_mentality(u8 *mobile, u8 *snapshot) {  // halaman tombol cepat (Contain … Overload): snapshot = salinan taktik mesin yang akan dikirim
    int m = g_mentality(mobile); u64 *two = (u64 *)(snapshot + 0xe8);
    if (*two >> 56 == SHAPE_MARK) *two = (*two & ~0xf00000ull) | (u64)m << 20;
    return m;
}

// ---------- H. Menu taktik saat pertandingan terbuka seketika ----------
// Aslinya permintaan (taktik, tombol mentality, pergantian) disimpan dan baru dibuka saat bola mati (viewer +0x1716 = siap dibuka).
extern void g_page_refresh(void *);
void open_at_once(void *page) {
    u8 *v = g_viewer, *match = v ? PTR(v, 0x16c0) : 0;
    if (match && v[0x1739] == 6 && !(match[0x28] & 0x20) && !(match[0x154f0] & 4)) {
        int phase = match[0x1555a];  // 1, 3, 9 = jeda atau selesai: biarkan jalur asli
        if (phase != 1 && phase != 3 && phase != 9) v[0x1716] = 1;
    }
    g_page_refresh(page);
}

// ---------- I. Ganti bahasa di tengah karier, nama klub tambahan ----------
// Aslinya (0x146b6d8) game membuang seluruh dunia permainan lalu memuat ulang database: aman di menu utama, crash di karier aktif.
// Saat memuat save (0x19dda40) game hanya memuat nama dalam bahasa itu; cara yang sama dipakai di sini.
extern int g_load_names(int, int, int); extern void g_drop_world(void *, int), g_load_world(void *), g_club_names(u8 *);
static int in_career(void) { return g_people[0x2e6]; }
int language_names(int language, int a, int b) { return in_career() ? g_load_names(language, 1, 1) : g_load_names(language, a, b); }
static int kept;  // 1 = dunia karier dipertahankan pada penggantian yang sedang berjalan
void language_drop(void *app, int a) { kept = in_career(); if (!kept) g_drop_world(app, a); }
void language_reload(void *app) { if (!kept) g_load_world(app); kept = 0; }
void club_names(u8 *club) {  // 22 klub tambahan memakai penanda gender 255 di 15 bahasa; klub bawaan 0. Bahasa Inggris memang 255.
    if ((g_language() & 255) != ENGLISH) { if (club[0xe8] == 255) club[0xe8] = 0; if (club[0xe9] == 255) club[0xe9] = 0; }
    g_club_names(club);
}

// ---------- J. Bintang reputasi staf ----------
// Asli 0xb83710: (lencana 1/6/10 + reputasi/1000 + CA/20 + 2) x 0,35 setengah bintang. Tambahan: reputasi 10000 (batas editor) = 5 bintang.
int staff_level(u8 *coach, u8 *record) {
    int badge = coach[5] == 3 ? 10 : coach[5] == 2 ? 6 : 1;
    if (!record) return badge;
    int reputation = *(s16 *)(record + 0xa), ability = *(s16 *)(record + 4);
    if (reputation >= 10000) return 10;
    int level = (badge + ability / 20 + reputation / 1000 + 2) * 35 / 100;
    return level < 1 ? 1 : level > 10 ? 10 : level;
}

// ---------- K. Babak penentu juara di karier lama (log 162) ----------
// Aturan liga ikut tersimpan di save, jadi perbaikan sicomps v13 hanya sampai ke karier baru. Kedua penunjuk dibetulkan setiap kali aturan dibaca (0x2379af4).
// Nilai aturan di memori: penunjuk jenis (jenisnya di +8: 1/2 = angka 32 bit, 0xa = kumpulan field, 0xb = daftar), lalu isinya.
typedef struct { u8 *kind; union { u32 number; void *items; }; } rule;
typedef struct { u32 key, pad; rule *value; } rule_pair;
typedef struct { rule_pair *begin, *end; } rule_map; typedef struct { rule **begin, **end; } rule_list;
static rule *rule_find(rule_map *m, u32 key) { if (m) for (rule_pair *p = m->begin; p != m->end; p++) if (p->key == key) return p->value; return 0; }
static int rule_kind(rule *v) { return v && v->kind ? v->kind[8] : 0; }
static int rule_number(rule_map *m, u32 key) { rule *v = rule_find(m, key); int k = rule_kind(v); return k == 1 || k == 2 ? (int)v->number : -1; }
static rule_list *rule_items(rule_map *m, u32 key) { rule *v = rule_find(m, key); return rule_kind(v) == 0xb ? v->items : 0; }
static rule_map *rule_fields(rule *v) { return rule_kind(v) == 0xa ? v->items : 0; }
static void rule_raise(rule_map *m, u32 key, int from) {
    if (rule_number(m, key) == from) rule_find(m, key)->number = from + 1;
}
void fix_rules(u8 *comp) {
    rule_map *m = (rule_map *)(comp + 0x50); int id = rule_number(m, 'B' << 24 | 'r' << 16 | 'a' << 8 | 'n');
    if (id != 1442 && id != 1439) return;  // Championship, Liga Nusantara
    int from = id == 1442 ? 0 : 1; rule_list *stages = rule_items(m, 's' << 24 | 't' << 16 | 'g' << 8 | 's');
    rule_list *champion = rule_items(m, 's' << 24 | 'f' << 16 | 'a' << 8 | 'l'), *promotion = rule_items(m, 'T' << 24 | 'p' << 16 | '3' << 8 | 't');
    if (!stages || stages->end - stages->begin != 3) return;  // hanya bentuk aturan sejak v16
    if (champion) for (rule **p = champion->begin; p != champion->end; p++) {
        rule_map *f = rule_fields(*p);
        if (rule_number(f, 's' << 24 | 'f' << 16 | 'a' << 8 | 'r') == 2) rule_raise(f, 'i' << 24 | 'n' << 16 | 'd' << 8 | 'x', from);
    }
    if (promotion) for (rule **p = promotion->begin; p != promotion->end; p++) rule_raise(rule_fields(*p), 's' << 24 | 't' << 16 | 'a' << 8 | 'g', from);
}
