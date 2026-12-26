# Taktik: garis relasi dan formasi in/out possession (libgame.so 27.1.0)

Sumber: pembacaan kode dan emulasi (log 115, 117). Belum ada bagian yang diuji di game.

## Garis relasi
- Cek posisi `0x1839ab4(_, taktik, posisi A, posisi B)`, aslinya tidak simetris. Penggambar: `0xf4d4c4`, `0xf4e0c0`. Pembentuk hubungan: `0x18393c0`.
- Pasangan yang aslinya satu arah: DCL/DCR–MCL/MC/MCR, DML/DMR–AML/AMR, DMCL–DCR, DMCR–DCR, ML/MR–MC, AML/AMR–AMC, AML/AMR–STC, AMCL–AMCR.

## Formasi per keadaan di mesin pertandingan (dari kode)
- Taktik mesin: slot in possession `+0x120` (0x48 per slot), out of possession `+0x440`, peta antar keduanya `+0x7b4`. Pengisi: `0x2f476ec`, `0x2f4779c`, `0x2f476c8`.
- `0xb6e600` mengubah taktik mobile menjadi taktik mesin. Posisi per slot dari `0xb6ec88` (dipanggil di `0xb6eadc`): 32 bit bawah = in possession, 32 bit atas = out of possession. Sekarang keduanya diturunkan dari posisi dan role yang sama.
- Taktik mobile hanya punya satu formasi: `0x1599f0c` selalu dipanggil dengan keadaan 0. Daftar posisi kedua di `+0x30` ada dan ikut tersimpan, tetapi game asli selalu menyamakannya (log 118).
- Layar editor in/out possession: tidak ditemukan kelas halaman maupun teksnya.

## Susunan taktik di save / file .tac (VERIFIED, penulis `0x159f2c4`)
- `+0` penanda `76 b9 f4 07`, `+4` nama 32 byte, `+36` 11 × u16 posisi utama, `+58` 11 byte tanda, `+69` 11 × u16 posisi kedua, `+91` 11 × 24 titik (x, y) u16 yang tetap per posisi, `+1147` dan `+1155` instruksi tim (u64 A dan B), `+1163` 11 × u64 dan `+1251` 11 byte per slot (arti belum diketahui).
- Posisi u16 = garis (GK 1, D 4, DM 8, M 0x10, AM 0x20, ST 0x40) | sisi (L 0x80, CL 0x100, C 0x200, CR 0x400, R 0x800).
- Taktik manajer pengguna: dua taktik berjarak 1.265 byte, klub lalu timnas (LIKELY urutannya, dari `[0x31f9f48]` + jenis tim × 0x1798).
- Slot taktik tersimpan: `fm_tactic1.tac` sampai `fm_tactic4.tac` (`0x19eaa98`).
- `0x1598910` (geser pemain) menulis kedua daftar untuk slot itu; `0x159baa0` (urut ulang slot) memindahkan keduanya bersama.

## Pemuat save menghitung ulang posisi (emulasi, VERIFIED)
- Pemuat `0x159dc2c` diakhiri `0x159baa0` → 11 × `0x159ca30`: posisi dasar DAN posisi kedua dihitung ulang dari titik grid, lalu slot diurutkan (GK, D, DM, M, AM, ST; dalam satu garis R, L, CR, C, CL).
- Akibatnya posisi kedua dari patch v6 terhapus setiap save dimuat (v6 tidak berguna), dan mengubah formasi dasar lewat aplikasi bisa menggeser slot sehingga pemain salah tempat (susunan 11 pemain disimpan terpisah).

## Mengubah formasi dasar di save (log 124)
- Data per slot yang harus pindah bersama, urut slot game: taktik (posisi +36, kedua +69, grid +91, 11 × u64 +1163, 11 byte +1251), 11 × u32 susunan pemain, dan 11 × 3 byte peran.
- Tabel susunan: u16 jumlah klub, lalu per klub 1 byte nomor formasi bawaan + 20 × u32 pemain + 6 × u32. Tepat sebelumnya ada 21 taktik bawaan (3-4-3 … 5-4-1).
- Daftar peran (`0x182fc4c`): u8 jumlah + n × (11 × [peran, 2 byte lain] + nama 26 byte) untuk klub, lalu daftar yang sama untuk timnas. Peran sah per posisi: `0x1832c0c`.
- Kode: `writeBase`, `findRoles` di `src/core/formats/save/tactics.ts`; `set_base` di `scripts/save/taktik_fms.py`.

## Patch v9: formasi dasar, menyerang, bertahan (log 123, 128, 135)
- Skrip: `scripts/unlock/patch_libgame_formasi_oop.py` (masukan libgame v5). Emulasi lolos. Di game: fase berjalan menurut Bacad (v8); v9 oke (log 136).
- Posisi kedua (+69) menyimpan dua formasi: bit 15 = 1 | sisi bertahan (9–11) | garis bertahan (6–8) | sisi menyerang (3–5) | garis menyerang (0–2). Garis 0–4 = D DM M AM ST; sisi 0–4 = L CL C CR R; kiper tetap 1. Kesepuluh slot harus sah, kalau tidak game berperilaku seperti asli.
- `0x159ca30` dan `0x1598910` dibungkus supaya nilai berkode tidak ditimpa. `0xb6e600` (taktik → mesin) dibungkus: menyerang = data dengan bola, bertahan = data tanpa bola; formasi dasar dikembalikan sesudahnya, jadi layar game tetap menampilkan dasar.
- Peran (v8, log 128): `0xb6e600` menghitung 11 slot dua putaran, posisi bertahan lalu menyerang. Di kedua fase peran pilihan pemain tetap dipakai kalau sah di posisi itu (`0x1832c0c`); kalau tidak, peran bawaan game (`0x18327e4`). Pengecualian: IF di STL/STR memakai peran 22 karena mesin menarik peran 13 ke tengah (`0xb6ec88`); perintah menyerangnya sama. (v7 selalu memakai peran bawaan kalau posisinya berbeda.)
- Nama 35 nomor peran dan posisi sahnya: `src/core/formats/save/tacticRoles.ts` (log 129). Posisi sah VERIFIED (emulasi); nama di luar foto LIKELY, dari atribut utama di `0x1835754` + daftar role FMM (https://fmmvibe.com/forums/topic/38629-player-roles/ dan panduan FMM18 levelwinner.com). Nama 7, 8, 11, 30, 31, 32 = HYPOTHESIS. Nomor teks nama peran: `0x18300f8`.
- Nomor peran (cocok dengan foto Tactics klub, VERIFIED): 1 SK, 4 WB, 6 BPD, 13 IF, 15 DLP, 18 AP, 22 AF, 34 RP. DLP sah di DM tengah dan M tengah; IF sah di AML/AMR dan STL/STR.

## Layar Tactics saat bertanding (log 135)
- `0x198953c` menyusun data layar: taktik tersimpan (`0x15b3388`), pemain per slot (`0x198a948`), peran (`0xb71a14`).
- `0x198a948`: slot mesin bernomor pemain, bukan nomor slot taktik, jadi pemain dicari dengan membandingkan posisi (`0xb6ec88` dipanggil di `0x198ac14`) dengan slot mesin `+0x120` dan `+0x440`. Di v8 pemain yang fasenya beda dari dasar hilang dari layar; v9 mencocokkan lewat posisi bertahan.
- `0xb71a14` membaca balik peran dari mesin (`0xb703cc`), bisa salah kalau kedua fase beda; v9 menyalin peran tersimpan (`0x1831928`, byte +8) untuk taktik berfase.
- Jalur lain yang belum terlihat dipakai: kalau tanda di `+0x2ff8 + 0xe0` kosong, `0xb6fdb8` menulis posisi menyerang ke formasi dasar layar (UNKNOWN kapan terjadi).

## Instruksi tim: bit taktik → nomor instruksi mesin (emulasi `0xb6d638`, VERIFIED; namanya UNKNOWN)
- A: 1→3, 2→2, 3→1, 5→73, 6→72, 7→63+67, 8→62, 9→61+66, 10→77, 11→76, 19→21, 20→23, 21→22, 22→24.
- B: 0→20, 2→19, 3→58, 5→57, 7→78, 8→9, 9→25, 10→17, 11→15, 12→13, 13→5, 14→48, 16→47, 17→52, 19→51.
- Pilihan tunggal (dari `0x159d914` dan `0x1385a48`): A 0–3, A 4–6, A 7–9, A 10–11, A 12–18, A 19–23, B 0–2, B 3–5, B 10–11, B 12–13, B 14–16, B 17–19.
- Nama kelompok dari foto (log 125): A 12–18 = Team Mentality, urut Contain … Overload (LIKELY: 7 pilihan, bit 16 = Control sama dengan foto); A 0–3 = Passing Style, A 19–23 = Passing Focus (LIKELY: jumlah pilihan 4 dan 5; bit 0 dan 23 = Mixed). Kelompok lain: UNKNOWN.
- Taktik klub Bacad di save contoh: A 0, 5, 9, 11, 16, 23; B 1, 4, 6, 9, 10, 16, 17.
- Nama dari teks di `0x13834bc` (VERIFIED): B 8 = Early Crosses (mesin 9), B 9 = Look For Overlap (mesin 25), B 10 = Work Into Box (mesin 17).
- Tabel konflik mesin `0x7d8a10` (pasangan u32, 98 pasang): 9 hanya bentrok dengan 17; 25 dengan 26, 27, 28. Jadi 9 dan 25 boleh bersamaan.

## Crossing di mesin pertandingan (log 143)
- Objek taktik tim = tim+0x1808 (instruksi tim di +0xe0, posisi pemain di +0x120 langkah 0x48). `0x2f43bb8` menghitung kata taktik tiap pemain (+16×slot), lalu `0x2ce3a80` menyalinnya ke pemain+0x16d8. VERIFIED (kode).
- Bit 16/17/18 kata itu = crossing jarang/biasa/sering (LIKELY: naik oleh Early Crosses, naik untuk bek sayap oleh Look For Overlap, turun oleh Work Into Box). Bit 19–21 = kelompok crossing kedua, 22–26 = sasaran crossing (LIKELY).
- Pilihan aksi: jenis di +0xb4, nilai di +0x9c; nilai tertinggi menang (`0x2db1d8c`). Pengali nilai: `0x2e79918(pemain, …, pilihan x4)`. Jenis 6, 7, 8, 18 = crossing (LIKELY), 10–14 = tembakan (LIKELY).
- Pemain+0x140 = letak menyamping, +0x144 = letak memanjang, dalam meter dari tengah lapangan (LIKELY).
- Bit 20 = crossing dari jauh (dipakai Early Crosses), bit 21 = dari dekat garis gawang (LIKELY: `0x2da6f38` menilai jarak ke garis gawang < 6 m naik, > 12 m turun; `0x2e06170` menggiring ke garis gawang). Pemain+0x2cd = 1: tim menyerang ke arah plus. Setengah panjang lapangan: [[pemain+0x280]+0x153e8]+0x27c.
- Tombol halaman Attack: `0xf44a30` (halaman, tabel, kolom, baris, teks, id 0x3f7, nilai, gaya ujung 0/1/2, menyala, lebar); ketukan diolah di `0x13860a8`.
- Patch v15 (belum diuji di game): tombol ketiga bernilai 0x300 (B 8 + B 9). Kalau 9 dan 25 menyala: `0x2f4535c` memaksa bit 18 dan `0x2f4568c` memaksa bit 21 untuk pemain sayap; tiga pemanggil `0x2e79918` mengalikan nilai crossing 2,5 (≤ 17 m dari garis gawang dan |menyamping| ≥ 20,13 m) atau 0,25 (> 17 m).

## Patch v12: fase di halaman Tactics (log 138–140; tab v10/v11 tidak muncul, v12 oke di game)
Sejak v13 (log 142, belum diuji di game) fase dipilih lewat tiga tombol di jalur kiri lapangan (id 0x134, nilai 0x6b00–0x6b02), bukan lewat tab Formation.

- Skrip: `scripts/unlock/patch_libgame_dalam_game.py` + `scripts/unlock/dalam_game/`. Tab pertama (`0x1369cec`) menjadi tombol bernilai `0x1059`; ditangkap di pembungkus `0x1378328`, kode balik 5 = gambar ulang penuh.
- Fase hanya berlaku selama `0x1377260` (gambar) dan `0x1378fcc` (perbarui) berjalan, dan hanya untuk pemanggil `0x1599f0c` di kode layar (`0xe00000`–`0x1480000`).
- Geser: `0x137eb28` → `0x1598910` dan `0x1833014` dibungkus; di fase hanya daftar kedua yang berubah.
- Di karier layar ini adalah halaman Squad (vtable `0x31054d0`): gambar `0xfe1d5c` dan `0xe83bdc`, sentuh `0xfe4df4`, perbarui `0xff5714`, tab `0xfe4490`, geser `0xfe739c`. Tanda mode Tactics: `0x369a25c`. Posisi → slot (`0x159b9bc`) dan jarak satu garis (`0x15a2ed4`) memakai posisi fase.

## Tampilan pertandingan: highlight dan Full Match (log 145)
Dari kode (VERIFIED), belum diuji di game:
- Setelan di 0x3bde6f0: +0x3030 pilihan highlight (1 = key, 0 = lebih banyak; asli menolak ≥ 2; v16: 2 = Full Match), +0x302a Highlight Speed (5–300 ms per frame), +0x302e jeda di luar highlight.
- `0xb65f24(penampil)` = "sekarang sedang highlight?". v16 menjawab "ya" untuk pertandingan langsung bila pilihannya Full Match; pemanggil 0xb6702c (memangkas frame pertandingan tersimpan) dibiarkan asli.
- `0xb66700` = sisa frame highlight, dipakai untuk meredupkan lapangan; Full Match selalu 0.
- Penampil = *0x321c868; kosong di luar pertandingan. Halaman setelan `0x11d0de0` membutuhkannya di 0xb615a4 dan 0xf46430, jadi v16 menjaganya saat dibuka dari menu karier.
- Penampil +0x1760 = pemakai pindah dari lapangan saat highlight; Full Match tidak menghapus tanda ini supaya halaman lain tetap bisa dibuka.
- Simbol di halaman Attack: `0x1386b60(halaman, x, y, &nama gambar)`, gambar di `/gui_images/icons/formation/overlays/`.

## Shape per fase dan perintah taktik (log 155–159; emulasi, belum diuji di game)
- Taktik mobile: A (+0x468) bit 12–18 mentality; B (+0x470) bit 17–19 width, 14–16 tempo, 0–2 creative freedom. Bit A 40–48 (In) dan 49–57 (Out) dipakai v17: mentality 3 bit, width 2, tempo 2, freedom 2; 0 = ikut Base.
- Taktik mesin (tim +0x1808): instruksi +0xe0 (84 bit), mentality +0x105; `0x2f4204c` menghitung turunannya. Titipan v17 di u64 +0xe8: bit 52–63 nomor catatan, bit 20–23 mentality dari tombol cepat.
- Perintah saat bertanding: daftar di match +0x147f0, dijalankan `0x2c782ac` pada langkah yang nomornya sama, di semua keadaan bola. Nama kelas: `TEAM_TACTIC_CREATOR_CHANGE`, `PLAYER_TACTICS_CREATOR_POSITION_CHANGE`, `SUBSTITUTION`, dan lainnya.
- Menu tertunda di viewer: +0x1739 status (4 jalan, 6 menunggu), +0x173a jenis (0 taktik, 1 pergantian, 2 mentality), +0x1716 siap dibuka, +0x1762 tanda menunggu.

## Belum dibuat
- Instruksi tim per fase dan instruksi selengkap PC: apakah mesin menerima semuanya dari versi mobile = UNKNOWN (pengubah instruksi `0xb6d638`).
