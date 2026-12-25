# Atribut bertanda → angka 1–20 di layar game

Status: VERIFIED (kode libgame 27.1.0, emulasi 12.000 kasus, 18 angka di 2 foto game). Kode: `src/core/formats/save/shownAttr.ts`, `scripts/save/nilai_layar.py`.

## Rumus umum (`0x1a939b8`)
- `angka = potong(nilai/10 + 5,5 + CA/20)`, lalu dibatasi 1–20.
- Nilai di atas 25 dikecilkan menurut umur: kelebihannya × 0,25 (≤ 18 atau ≥ 36), × 0,5 (19–20 atau 34–35), × 0,75 (21–23 atau 32–33).
- Umur itu digeser: index orang habis dibagi 4 → +1, habis dibagi 3 → −1; ST ≥ 19 → +1; bek (DL/DC/DR) atau kiper ≥ 15 → −1.
- Tanda per atribut: u16 di record pemain offset 70 (bit 0 crossing, 1 dribbling, 2 passing, 3 finishing, 4 tackling, 5 handling, 6 kicking, 7 aerial, 8 reflexes, 9 throwing, 10 creativity, 11 decisions, 12 movement, 13 positioning, 14 long shots). Menyala: +10 untuk nilai negatif atau PA ≤ 104, batas 25 menjadi 35, dan hasil dibulatkan ke atas bila CA dekat PA. Asal tanda ini UNKNOWN.

## Rumus kedua (`0x1a93fd8`)
- `s = (CA/10 + 2 × nilai)/20 + 10`; `angka = potong((s²/10 + s) × 0,333 + 0,5)`.
- Dipakai kiper (GK 20) untuk crossing dan finishing, dan bukan kiper untuk handling, reflexes, aerial. Dribbling dan movement kiper = rata-rata dua rumus.

## Angka gabungan di layar
- Shooting = bulat ke atas (0,75 × finishing + 0,25 × long shots). Aerial pemain lapangan = bulat ke atas (0,75 × jumping + 0,25 × heading).
- Communication kiper dihitung dari leadership (kode dekat `0x1aadf38`, LIKELY), bukan dari byte communication.

## Tidak dihitung di aplikasi
- Turunnya CA sementara, penalti pemain tanpa klub, dan tambahan untuk atribut bertanda di klub bereputasi tinggi (≥ 4.751). Pada kasus itu angka game bisa beda sedikit.
