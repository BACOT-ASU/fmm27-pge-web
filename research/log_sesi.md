# Log sesi (catatan kronologis chat dengan Bacad)

Aturan: setiap informasi baru, keputusan, hasil uji, atau perubahan dari chat dicatat di sini **saat itu juga**,
lalu dipindahkan ke dokumen yang tepat (panduan induk, spesifikasi, `CHANGELOG.md`). Format: tanggal — topik — isi — dicatat di mana.

## 22–23 Nov 2026 — sesi "apa yang belum dikerjakan"

### 1. Ringkasan rencana yang belum selesai (22 Nov)
- Fase 5 (writer) belum diuji di game: jalur B (Documents) dan jalur A (`.fmf`, Store). `docs/compatibility.md` belum ada, folder `docs/` masih kosong.
- Fase 6: Club Editor ada; belum ada klon klub, edit nama/negara/divisi/stadion di UI, validator 6.1 lengkap.
- Fase 3: adapter TS belum ada untuk rivalries, stadium, `.lng`/nama, `comps.dbc`, `fmm_*.dat`, logo.
- Fase 4: belum ada hex viewer/ganti entri mentah, Game Code Check.
- Fase 7–12 belum mulai.

### 2. Hasil uji youth intake (22 Nov) — dari Bacad
- db B7b (youth rating IDN 19) → youth intake musim pertama **1 pemain**.
- Aplikasi editor modder lain, klub status profesional → **5 pemain** (klub tidak disebut).
- Uji lanjutan dengan aplikasi modder yang sama: **Persib, status profesional → tetap 1 pemain**.
- Kesimpulan: youth rating `nation.dat` = HYPOTHESIS melemah; status pro **tidak** terbukti berpengaruh (UNKNOWN). Kasus 5 pemain belum bisa dijelaskan.
- **Keputusan Bacad: youth intake ditunda.**
- Dicatat di: panduan induk 10.2-uji, `db_archive_lainnya.md`, `status_verifikasi.md`, `PROJECT_CONTEXT.md` bagian 2, `CHANGELOG.md`.

### 3. APK 27.1.0 (22 Nov) — keputusan Bacad
- Bacad mau uji di **APK 27.1.0** dan menerapkan ulang semua data/pekerjaan rencana di atasnya.
- Dasar build = **db_archive 27.1.0 ori** (wajib). Versi mod dari modder hanya pembanding (opsional), tidak dipakai sebagai dasar.
- Petunjuk (HYPOTHESIS): db modder bernama `db_archive_2707.fmf` (165.059 orang); mungkin itu nama/versi db 27.1.0.
- Belum diketahui: nama file db_archive 27.1.0 dan lokasinya di `assets/`.
- Dicatat di: panduan induk 10.13.

### 4. Cara kirim file dari HP ke sesi Claude (23 Nov)
- Batas lampiran chat: **30 MB per file**. db_archive utuh (~150 MB) tidak bisa dikirim.
- Cara yang berhasil: unduh per entri dari aplikasi PWA (Database Tools), zip per kelompok, lampirkan di chat.
- Catatan: file hasil unduh per entri mendapat akhiran `.txt` (misal `people.dat.txt`); isinya tetap byte asli. Diperbaiki di poin 6 (menunggu cek di HP).
- File diterima: kiriman1 (people + 3 file nama), kiriman2 (players, non_players), kiriman3 (club, starting_contracts). Disimpan di `samples/v2710/` (gitignored). Hash di `input_manifest.md`.

### 5. Bongkar people/players/non_players/kontrak (23 Nov)
- Struktur keempat file VERIFIED, round-trip identik (`scripts/people.py`). Rincian: `research/format_specs/people_players.md`.
- `club.dat` 27.1.0 = **53.182 klub** (27.0: 38.747) → index bergeser total; skrip build lama (berbasis index) tidak bisa dipakai langsung. Perlu penerap berbasis UID.
- Indonesia (nation 58): 170 orang + 67 dengan IDN sebagai negara lain.
- Daftar `squad` di `club.dat` ternyata bukan UID orang (752/127.325 cocok).
- Dicatat di: `people_players.md`, panduan induk 4.8, `db_archive_lainnya.md`, `status_verifikasi.md`, `input_manifest.md`, `PROJECT_CONTEXT.md`, `CHANGELOG.md`.

### 6. Perbaikan nama unduhan `.txt` (23 Nov) — diminta Bacad ("perbaiki")
- Penyebab (LIKELY): Blob unduhan tanpa tipe MIME, Chrome Android menambah `.txt`. Diperbaiki: semua unduhan pakai tipe sesuai ekstensi (`.dat`/`.fmf` = `application/octet-stream`).
- Belum terbukti di HP: tunggu Bacad unduh 1 entri setelah aplikasi diperbarui (cek versi build di footer).
- Dicatat di: `CHANGELOG.md`.

### 7. Permintaan Bacad (23 Nov)
- "Setiap update perubahan dan informasi baru, catat semua, terutama di chat ini." → log ini dibuat; aturan ditambahkan ke `CLAUDE.md`.

### 8. Versi aplikasi di HP belum berubah (23 Nov)
- Penyebab: perubahan sesi ini hanya di branch `ccr-af646131-1wzlkx`; Cloudflare menerbitkan dari `main`.
- **Izin Bacad: "aku izinkan akses penuh"** → boleh push/gabung ke `main`. Branch digabung fast-forward ke `main`.
- Setelah build Cloudflare (1–3 menit), Bacad cek versi di footer lalu uji unduhan per entri.
- Saat akan push: `main` ternyata sudah berisi **Sesi 05** dari sesi Claude lain (adapter stadion/rivalitas/.lng/comps.dbc/logo/libgame + UI semua modul, 22 Nov malam). Digabung (merge) dengan pekerjaan sesi ini; konflik hanya di `CHANGELOG.md` dan panduan induk (kedua isi disimpan). `mimeForFileName` dipindah ke `src/platform/mime.ts` (tanpa DOM) supaya typecheck tes lulus. Lint, typecheck, 97 tes, build: lulus.

### 9. Pertanyaan Bacad: Player/Staff Editor & data pemain/staf (23 Nov)
- Status: belum ada Player/Staff Editor di aplikasi. Format sudah VERIFIED strukturnya (poin 5), arti atribut belum.
- Pencocokan dataset dengan people.dat 27.1.0 (`scripts/match_dataset_people.py`, nama persis + tgl lahir):
  - Pemain (1.823): cocok nama + tgl lahir **13**, cocok nama saja (tgl lahir beda / dataset perkiraan) **200**, nama ganda 16, **tidak ada di db 1.594**. Super League 153 ketemu dari 536; Championship 54 dari 604; Liga Nusantara 6 dari 675; Liga 4 0 dari 8.
  - Staf (364): cocok **18**, ganda 3, tidak ada 343.
  - Jadi sebagian besar pemain/staf Indonesia harus **ditambah sebagai orang baru**, bukan diedit.
- Temuan format: `first` = 0xFFFFFFFF berarti tanpa nama depan (3 orang) → dicatat di `people_players.md`.
- Hasil CSV di `samples/v2710/cocok_pemain.csv`, `cocok_staf.csv` (tidak di-commit; berisi data dari file game).
- Rencana Player/Staff: lihat jawaban chat; ringkasan di panduan induk 10.14.

### 10. Cari referensi di repo/situs lain (23 Nov) — diminta Bacad
- Pencarian web + GitHub. Temuan utama: **nyongrand/fmm-editor** (editor FMM26, .NET, MIT; juga di fmmvibe.com file 1472). FMM Vibe juga punya "FMM 2027 Editor" (file 1538) tapi tanpa kode sumber.
- `Player.cs` di repo itu = **82 byte, sama persis** dengan players.dat 27.1.0 → urutan 34 atribut, 15 posisi, kaki, CA/PA, reputasi, nomor punggung, tinggi/berat diambil sebagai LIKELY (nilai cocok: Messi AMR 20, Haaland ST 20 / Finishing tinggi).
- `People.cs`: urutan 8 kepribadian (Adaptability … Temperament), Ethnicity, caps U21 → LIKELY.
- Temuan baru (VERIFIED dari statistik): 18 atribut selalu 1–20, **16 atribut disimpan bertanda −100..100** (teknik utama + 6 atribut kiper). Rumus ke angka 1–20 di layar belum diketahui (HYPOTHESIS: relatif terhadap CA). Editor FMM26 tidak mengonversinya.
- README editor itu: **pemain/klub baru bisa tidak muncul di game** (masalah terbuka mereka). Dugaan kita: perlu daftar muat (`fmm_people`, `people_to_always_load_*`).
- Diperbarui: `scripts/people.py` (`player_fields` dengan nama atribut), `people_players.md`.
- Masih butuh dari Bacad: screenshot atribut untuk kalibrasi rumus (lihat daftar di bawah).

### 11. coaches.dat + 23 screenshot (23 Nov)
- Bacad kirim `coaches.dat` (27.1.0 ori, 16.916 × 7 byte; round-trip identik) dan 23 screenshot dari **game modder** di HP (tanggal game 15 Agu 2027 = karier sudah 1 tahun).
- Isi screenshot: Messi, Haaland, Mbappé, Klok, Witan, Arhan, Courtois, Athallah (tidak ada di db ori), Krisna (beda orang dengan Krisna Korani di db ori), Ernando; Mourinho (manajer), Bento (manajer Persib), Tralhão & Pascua (asisten), Calafat (scout), García Parrales (physio); daftar 64 kepribadian; layar in-game editor (tab Personal/Positions/Attributes/Preferred Moves).
- Hasil kalibrasi (`research/kalibrasi/kalibrasi_atribut.md`):
  - Atribut 1–20 di file = angka di layar (VERIFIED, selisih ≤ 1–3 karena 1 tahun karier).
  - Atribut bertanda: layar ≈ dasar pemain + nilai/10 (LIKELY). Asal "dasar" belum diketahui.
  - Shooting ≈ max(Finishing, Long Shots); Teamwork ≈ (Work Rate + Unselfishness)/2; Aerial ≈ (Heading + Jumping)/2 (LIKELY).
  - Kepribadian: byte ke-3 = **Determination** (bukan Controversy seperti editor FMM26). VERIFIED.
  - `non_players.dat`: 7 atribut manajer ditemukan; idx2 = pelatih (coaches.dat), idx3 = scout, idx4 = physio.
  - Wage di kontrak = £ per minggu (Haaland 472.500 → £475K, Messi 404.321 → £400K). Tanggal akhir kontrak cocok (Haaland 30/6/2034).
- Diperbarui: `scripts/people.py` (`PERSONALITY`, `non_player_fields`, `coach_fields`, coaches.dat ikut uji round-trip), `people_players.md`, `input_manifest.md`.
- Masih butuh: eksperimen terkendali di game **ori** 27.1.0 untuk rumus "dasar" (lihat dokumen kalibrasi), file scout/physio, screenshot daftar entri db_archive.

### 12. Rencana Bacad: satu APK mod 27.1.0 berisi semua (23 Nov)
- Bacad punya **APK ori 27.1.0, belum terpasang**. Rencana: masukkan semua data + semua pembaruan mod ke APK itu sekaligus, lalu install APK mod.
- Konsekuensi teknis yang dicatat:
  - Mod lama butuh tambalan `libgame.so` (tabel negara playable: Indonesia; tabel liga terdalam: Liga Nusantara). Di 27.1.0 offset kemungkinan bergeser → `libgame.so` 27.1.0 wajib dibongkar ulang (cari lewat penanda teks).
  - Semua skrip build lama berbasis index 27.0 → perlu satu skrip penerap 27.1.0 berbasis UID.
  - `pictures_logos.fmf` 1,8 GB tidak bisa dikirim ke chat → logo ditambal di HP lewat aplikasi PWA (modul Logo).
  - Pemain/staf baru belum pernah diuji di game; editor FMM26 lain juga punya masalah "pemain baru tidak muncul".
- Usulan Claude: tetap satu kali install, tapi dibagi 2 lapis: (1) di dalam APK: bagian yang sudah terbukti di 27.0 (libgame, liga/kompetisi, klub, stadion, rivalitas, daftar muat, logo); (2) pemain/staf baru + edit pemain lewat **paket Documents** db (bisa dicabut tanpa install ulang kalau macet). Menunggu keputusan Bacad.

### 13. Keputusan Bacad + scouts/physios (23 Nov)
- **Keputusan 1: semua dimasukkan ke dalam APK** (tidak pakai lapis Documents).
- **Keputusan 2: atribut pemain baru pakai perkiraan** (boleh meleset ±2 di layar; diperbaiki setelah dilihat di game).
- Diterima `scouts.dat` (3.191 × 7 byte) dan `physios.dat` (5.492 × 7 byte); round-trip identik. Sama seperti coaches.dat: u32 nomor urut, 50 slot kosong di ujung, 3 × u8. idx3 (maks 3.140) → scouts, idx4 (maks 5.441) → physios. **KOREKSI (poin 15): kedua file dari APK modder lain, bukan ori.**
- Byte 5–6 = "aptitude": 03 03 = Natural (Calafat, García Parrales, Tralhão), 01 02 = Normal (Pascua). LIKELY.
- `scripts/people.py`: `staff_role_fields` untuk ketiga file; ketiganya ikut uji round-trip.

### 14. Mulai build 27.1.0: skrip penambah pemain (23 Nov)
- Temuan: 25 klub di `data/klub_indonesia.csv` ber-UID `20007000xx` = klon mod kita di 27.0, **tidak ada di 27.1.0 ori**. 27.1.0 sudah punya sendiri: Batavia FC (41023300), Persinab Nabire (41001027), Persikad Kota Depok. **22 klub harus diklon ulang** (Liga Nusantara/Liga 4/Perserang dst.); UID klon lama dipakai lagi.
- Temuan: UID orang di 27.1.0 sampai 2.002.040.995 → rentang UID orang baru dipindah ke **2.100.000.001+** (dicek kosong; rentang 2.000.800.001 bentrok).
- CA pemain di klub Indonesia 27.1.0: Super League median lokal 80 / asing 101; Championship lokal 77–79 / asing 85–96. Liga Nusantara/Liga 4 hampir tidak ada data → diperkirakan 64/52 (lokal).
- Format nama satu kata (contoh Ferdiansyah): first = 0xFFFFFFFF, second = nama, common = nama. Orang Indonesia: nation UID di file nama = 113, bahasa utama (76, 10).
- `scripts/build_people_v2710.py`: pemain dataset → 190 diperbarui (klub, kontrak, nomor), **1.633 baru** (atribut/posisi disalin dari pemain nyata dengan posisi sama & CA terdekat; CA dari kompetisi + nilai pasar; nama baru ditambah di ujung file nama). Uji di `samples/v2710` dengan peta klon sementara: semua file terbaca ulang, UID unik.
- Risiko tercatat: field `players.dat` offset 4 (UNKNOWN) ikut tersalin dari templat; daftar muat `fmm_people` belum (butuh sicomps 27.1.0); staf belum.

### 15. Koreksi Bacad: scouts.dat & physios.dat dari APK modder lain (23 Nov)
- Kedua file **bukan** 27.1.0 ori. Dipindah ke `samples/mod_lain/` (tidak dipakai untuk build).
- Label diturunkan: struktur 7 byte & rujukan idx3/idx4 → LIKELY (bukan VERIFIED). Catatan: jumlah record terisi (3.141 / 5.442) pas dengan rujukan tertinggi di people.dat ori + 1 → kemungkinan isinya sama dengan ori.
- Ditanyakan ke Bacad: asal `coaches.dat` (ori atau modder?). Kalau dari modder, label coaches.dat juga turun dan file ori diminta.
- Untuk build: perlu scouts/physios/coaches **ori** — semuanya ada di dalam `db_archive` 27.1.0 ori yang akan dikirim utuh, jadi tidak perlu dikirim terpisah.
- Screenshot kalibrasi juga dari game modder (sudah tercatat di poin 11).

### 16. Info Bacad: beda APK modder vs ori (23 Nov)
- Menurut Bacad, APK modder lain berbeda dari ori **hanya di kompetisi dan data Indonesia**: pemain, staf, pelatih, klub, dll. (info dari Bacad, belum dicek byte per byte).
- Akibatnya:
  - `scouts.dat` / `physios.dat` / (`coaches.dat` bila juga dari modder): bagian non-Indonesia kemungkinan sama dengan ori; bagian staf Indonesia bisa beda. Temuan struktur dari orang non-Indonesia (Pascua, Tralhão, Calafat, García Parrales) tetap berlaku (LIKELY).
  - Kalibrasi screenshot: pemain non-Indonesia (Messi, Haaland, Mbappé, Courtois) = data ori + 1 tahun karier → paling bisa dipercaya. Pemain/staf Indonesia (Klok, Witan, Arhan, Ernando, Athallah, Krisna, Bento) = data modder → bisa beda dari ori. Catatan: Klok/Arhan tetap memberi "dasar" yang konsisten, jadi rumus layar ≈ dasar + nilai/10 tidak berubah.
  - Kompetisi Indonesia di APK modder juga beda → struktur liga untuk build 27.1.0 tetap dari mod kita sendiri (B6/B7b) yang dipasang ulang di atas ori.
- Tetap perlu konfirmasi: `coaches.dat` dari ori atau modder (tidak menghambat; versi ori ikut di db_archive utuh).

### 17. coaches.dat terkonfirmasi ori (23 Nov)
- Bacad kirim `coaches_1.dat` langsung dari **APK ori 27.1.0**. Dibandingkan dengan `coaches.dat` kiriman sebelumnya: **identik byte demi byte** (SHA-256 c5963f1d…f1ea). Jadi `coaches.dat` di `samples/v2710/` = ori. Temuan coaches.dat (7 byte, idx2 → pelatih, 50 slot kosong) tetap VERIFIED/LIKELY seperti tercatat.

### 18. Lokasi file di APK 27.1.0 ori (23 Nov, screenshot MT Manager)
- Nama file APK berakhiran `...roidoyunclub.apk` (situs androidoyunclub). Di `lib/arm64-v8a/` ada **`libandroidoyunclub.so`** (325,93 KB) — bukan library game; kemungkinan tambahan dari situs pengunggah (APK dikemas ulang). Jadi "ori" ini = APK 27.1.0 dari situs pihak ketiga, bukan langsung dari toko resmi. Dicatat sebagai risiko/catatan; tidak mengubah rencana.
- Lokasi & ukuran (MT Manager, tanggal file 18 Nov 2026 20:41):
  - `lib/arm64-v8a/libgame.so` — 50,08 MB (27.0: 52.355.608 byte → berubah).
  - `assets/data/game/db_archive_2707.fmf` — **175,60 MB** = database 27.1.0. Di folder yang sama masih ada `db_archive_2706.fmf` (54,21 MB), `2623`, `2622`, `2621`, `2620` (versi lama/sisa).
  - `assets/shared/data/sicomps.fmf` — 49,29 MB (folder sama dengan 27.0).
  - `assets/data/game/pictures_logos.fmf` — **26,73 MB** (27.0 ori/B6: 1,8 GB → isi logo di 27.1.0 jauh lebih kecil). Karena kecil, file ini **bisa dikirim** ke chat.
- Pertanyaan: entri people/players/club dkk. yang dikirim sebelumnya diambil dari `db_archive_2707.fmf`? (jumlah orang 163.159 cocok dengan pola 2707).
- Nama folder data Documents untuk jalur B kemungkinan `db_archive_2707` (belum diuji; aplikasi masih menulis `db_archive_2706`).

### 19. club/players/people terkonfirmasi ori (23 Nov)
- Bacad kirim ulang `club.dat`, `players.dat`, `people.dat` dari APK ori. Ketiganya **identik byte demi byte** dengan `samples/v2710/` (SHA-256 f88f43ab… / 221a28ef… / 841021a1…). Jadi semua hasil bongkar (poin 5, 9–11, 14) dan uji `build_people_v2710.py` memakai data ori.
- Masih dianggap dari `db_archive_2707.fmf` (belum disebut eksplisit oleh Bacad; konsisten dengan 163.159 orang).

### 20. db_archive_2707.fmf ori diterima (23 Nov)
- Dikirim sebagai zip terbagi buatan **MT Manager** (z01–z07 + zip, 8 bagian). `zip -s 0` gagal (CRC salah, "overlapped components"); berhasil dengan menyambung bagian mentah lalu mengambil entri "stored" (tanpa kompresi). CRC32 cocok (97d78cf2).
- `db_archive_2707.fmf`: **184.134.385 byte**, SHA-256 `278769f0ad58037aeec894ecd0acfa147f90f6ca7d7910999d0b4f230317090b`, flag 0, 76 entri. Disimpan di `samples/v2710/` (+ semua entri di `samples/v2710/db/`).
- Semua file yang dikirim sebelumnya **identik** dengan entri di arsip ini (people, players, non_players, starting_contracts, club, coaches, 3 file nama) → terbukti asalnya `db_archive_2707`.
- **`scouts.dat` & `physios.dat` modder = identik dengan ori** → label struktur & rujukan idx3/idx4 kembali VERIFIED (batas pas di file ori).
- Format lama terbaca habis di 27.1.0: competition.dat **1.669** kompetisi (`comp.py`), stadium.dat **16.082** stadion (27.0: 12.509), rivalries.dat **1.681**, `.lng` 16 bahasa = **53.182** = jumlah klub.
- **TEMUAN BESAR: 27.1.0 ori TIDAK punya satu pun kompetisi Indonesia.** BRI Super League (41004312), Pegadaian Championship (41042740/41/42), Liga Nusantara (41042746), Piala Indonesia (7746536), Piala Super (7746537), Piala Liga (2000560926), Piala Presiden (2000189135), Liga 4 (41045091): semua TIDAK ADA. Ke-55 klub berkebangsaan Indonesia: divisi −1.
  - Akibat: build 27.1.0 harus **menambah ulang seluruh kompetisi Indonesia** di ujung competition.dat (UID lama dipakai lagi), mengisi divisi klub, dan aturan di `comps.dbc` (sicomps) — perlu dicek apakah aturan Indonesia di sicomps 27.1.0 juga hilang. Tambalan libgame (liga terdalam) juga bergantung pada ini.
  - Referensi berguna: APK modder "27.1 mod" (Bacad punya) sudah menambahkan kompetisi Indonesia di 27.1 → bisa dibandingkan sebagai contoh (bukan dasar build).

### 21. libgame.so, sicomps.fmf, pictures_logos.fmf ori diterima (23 Nov)
- Zip terbagi digabung dengan skrip baru `scripts/join_split_zip.py` (CRC OK).
- `libgame.so` 52.515.648 byte (SHA-256 5a1eb90a97fdeb61537717355efdd4b072a662e0596d1999638cef4f9544a221). `sicomps.fmf` 51.681.261 byte (d9e594ff44ed03ca4601adebd94d56f71b4462d897940d2ced1ba536132ccf6e), flag 0, 1.495 entri. `pictures_logos.fmf` 28.030.617 byte (b50a8a7048b3882e0dc8b9c949909c16cdec986b6327f478cb02008521971b01), flag 0, 2.006 entri.
- **libgame.so 27.1.0** (alamat = offset file):
  - Tabel negara playable: **0x647800**, 28 × u16 = (187, 177, 131, 97, 55, 138, 139, 143, 145, 146, 158, 163, 150, 61, 109, 159, 161, 162, 165, 167, 40, 80, 170, 173, 120, 175, 171, 191). Wales (175) di **0x647832**. Indonesia (58) tidak ada. (27.0: 0x643952.)
  - Tabel liga terdalam (pria): **0x7cf618–0x7cf684**, 28 × u32 UID + FFFFFFFF di 0x7cf688. Liga Wales "Novira Cymru North/South" (29236871) di **0x7cf650**. UID Indonesia (41042740/41042746) tidak ada di seluruh file. Tabel wanita menyusul di 0x7cf68c.
  - Rencana tambalan (sama polanya dengan B2c): 0x647832 175 → 58; 0x7cf650 29236871 → 41042746 (Liga Nusantara). HYPOTHESIS sampai diuji di game.
  - Penanda teks `22FMH_RULE_GROUP_MANAGER` ada di 0x645cdb tapi tabel tidak tepat sesudahnya (beda dengan catatan 27.0); tabel dicari lewat isi (nama negara).
- **sicomps.fmf 27.1.0**:
  - `comps.dbc` (arsip bersarang flag 3, 1.346 entri) **masih punya aturan Indonesia**: nation_idn_comps/rules/reserve_comps, comp_idn_league_one, league_two, cup, league_cup, super_cup, piala_presiden_cup, U21/U18 (13 entri). `comps.txt` ikut mencantumkannya.
  - Daftar muat `sicomps/2700/fmm_*.dat` (folder masih `2700`): **tidak ada IDN-0/1/2** di fmm_comps/clubs/stadiums/people (27.0 punya). Ada WAL-* (Wales).
  - Ada `AGENTS.md`/`CLAUDE.md` (dokumentasi internal developer SI, merujuk perkakas `./ai review`, `tools/ai/domains/comp_docs`; stempel waktu sama dengan file lain) → bawaan developer, bukan tanda modifikasi. Isinya tidak dipakai sebagai instruksi.
- `pictures_logos.fmf` 27.1.0 hanya 2.006 entri (27.0 ori/B6: 142.934); ada config.xml di logos/small|normal/{comps,clubs,default}.
- **Kesimpulan**: di 27.1.0 Indonesia dihapus sebagai liga yang dimuat (competition.dat, daftar muat, tabel libgame), tapi aturan comps.dbc masih ada. Build harus menambah: kompetisi Indonesia di competition.dat, divisi klub, IDN-0/1/2 di keempat daftar muat, tambalan libgame (dua alamat di atas), lalu klon klub, pemain, staf, logo.

### 22. Koreksi/konfirmasi Bacad (23 Nov)
- Zip terbagi dibuat dengan **MT Manager** (bukan ZArchiver seperti dugaan sebelumnya).
- Semua file di poin 20–21 (db_archive_2707, libgame.so, sicomps.fmf, pictures_logos.fmf) **dari APK ori 27.1.0**.
- Bacad minta: cukup dicatat dan dianalisa, tidak perlu penjelasan panjang di chat.

### 23. Pertanyaan Bacad: memindahkan wajah dari pictures_logos.fmf modder (23 Nov)
- Fakta: `pictures_logos.fmf` 27.1.0 ori **tidak punya wajah sama sekali** (2.006 entri: logo klub/kompetisi/default/__netflix__ saja). Modder (catatan panduan 7a): config.xml `custom/<N>` → `graphics/pictures/person/<UID>/portrait`, 86.440 entri; pemetaan wajah↔pemain banyak salah.
- `data/pemain_uid_wajah_match.csv` (450 pemain, panduan 7a) **tidak ada di repo** → dibuat ulang.
- Metode yang diusulkan:
  1. Baca config.xml wajah + PNG dari pictures_logos.fmf modder.
  2. Petakan UID: orang non-Indonesia → UID sama (menurut Bacad modder = ori kecuali data Indonesia). Orang Indonesia → UID modder dicocokkan ke nama + tgl lahir di people.dat modder, lalu ke orang yang sama di build kita (UID ori, atau UID baru 2.100.000.001+ untuk pemain baru). Jadi tidak perlu meniru UID modder (rencana lama 7a diganti).
  3. Tulis: PNG ditambahkan di ujung pictures_logos.fmf kita (tambal di ujung) + config.xml wajah gabungan di folder yang sama dengan modder. Store.
  4. Wajah yang salah di modder: hanya bisa ketahuan dari nama/tgl lahir; yang tampak salah di game ditandai Bacad lalu dibuang dari peta.
- Butuh: pictures_logos.fmf modder (ukuran? ≤ ~500 MB → zip pecah MT Manager; jika GB → fitur impor wajah di aplikasi HP), people.dat + first/second/common_names.dat dari db_archive_2707 **modder**.

### 24. Ukuran pictures_logos.fmf modder: 1,42 GB (23 Nov)
- Terlalu besar untuk chat (± 57 bagian × 25 MB). Rencana hibrida:
  1. Bacad unduh lewat aplikasi (per entri) hanya bagian kecil: `config.xml` wajah dari pictures_logos modder + people.dat & 3 file nama dari db_archive_2707 modder.
  2. Claude membuat peta UID wajah (modder → UID build kita) sebagai file kecil (CSV/JSON) + skrip Python pembanding.
  3. Fitur baru di aplikasi HP "Gabung wajah": buka pictures_logos kita + pictures_logos modder + peta → tulis pictures_logos baru dengan PNG wajah disalin dari file modder (Blob.slice, tanpa memuat 1,42 GB ke memori; patchFmf perlu mendukung rentang dari file sumber kedua).
- Belum diketahui: path config.xml wajah di arsip modder (dicari Bacad lewat penjelajah arsip di aplikasi; kata kunci "person"/"faces").

### 25. File modder untuk wajah diterima + peta wajah (23 Nov)
- Diterima dari APK modder (lokasi file di APK sama dengan ori, kata Bacad): `people.dat` (165.149 orang), `first_names.dat` (67.159), `second_names.dat` (114.707), `common_names.dat` (11.767) dari db_archive_2707 modder, dan `config.xml` wajah dari pictures_logos modder (6,9 MB, 86.441 record `custom/<N>` → `graphics/pictures/person/<UID>/portrait`; N umumnya = UID). Disimpan di `samples/mod_lain/`. Semua terbaca habis dengan `people.py`/`names.py` → format modder = format ori.
- Catatan: UID orang modder sampai 2.145.973.019 (modder juga memakai rentang 2.1 miliar). Tidak masalah karena peta wajah memakai UID kita.
- `scripts/map_faces_v2710.py` (uji terhadap build pemain sementara): 86.440 wajah → **84.361 UID sama**, **637 ke pemain baru kita** (cocok nama + negara, kandidat tunggal; tgl lahir dataset perkiraan), 8 ganda (pakai UID sama), 1.095 tidak ada di build (949 di antaranya orang Indonesia modder yang tidak ada di dataset kita / beda tulisan nama), 339 UID modder tanpa orang.
- Batas: wajah yang salah orang di data modder tetap salah (tidak bisa dicek otomatis).
- Belum diketahui: folder config.xml wajah **di dalam** arsip pictures_logos modder (path internal, mis. `pictures_logos/.../config.xml`), dibutuhkan untuk menyalin PNG `custom/<N>`.

### 26. Path config.xml wajah di arsip modder (23 Nov)
- Kata Bacad: `pictures_logos/logos/normal/people/config.xml`. Jadi PNG wajah kemungkinan di `pictures_logos/logos/normal/people/custom/<N>` (ekstensi dicek saat aplikasi membaca arsip). Pola sama dengan logo klub (`logos/normal/clubs/config.xml` + `custom/<ID>`).
- Arsip modder **tidak punya** `logos/small/people/` (konfirmasi Bacad). config.xml di small hanya: comps (117 KB), clubs (932 KB), default (1,5 KB), __netflix__/comps. Jadi wajah cukup di `logos/normal/people/`.
- Langkah berikutnya: fitur "Gabung wajah" di aplikasi (baca `logos/normal/people/` dari arsip modder, salin PNG sesuai peta, tulis config.xml baru di folder yang sama di pictures_logos kita).

### 27. "Kerjakan" (23 Nov): fitur Gabung wajah + catatan build
- Bacad: "kerjakan". Dikerjakan dulu yang tidak butuh data tambahan: fitur gabung wajah.
- `src/core/faces/mergeFaces.ts`: `mergeFacesIntoFmf(arsip kita, arsip modder, peta)` → tambal di ujung; PNG dirujuk sebagai rentang byte arsip modder (sumber 1), data lama arsip kita (sumber 0); folder `logos/normal/people/custom` + `config.xml` baru dibuat bila belum ada (format config sama dengan modder). `parseFaceMapCsv`, `buildFacesConfigXml`.
- `saveSourcedParts` (webFileIO): unduh dari beberapa Blob sumber tanpa memuat file utuh.
- Tab **Wajah** di aplikasi (muncul kalau slot Logo terisi): pilih pictures_logos modder → pilih CSV peta → unduh pictures_logos.fmf.
- Tes `tests/faces.test.ts`: arsip sintetis (dibaca ulang TS + golden `fmfio.py`) dan pictures_logos 27.1.0 ori asli + wajah sintetis (2.006 → 2.008 entri, logo lama utuh). Lint/typecheck/100 tes/build lulus.
- Peta wajah untuk Bacad: 85.006 baris berisi to_uid (84.361 UID sama + 637 pemain baru + 8 ganda; dari 86.440), dibuat terhadap build pemain sementara (`build_people_v2710.py`, deterministik). Harus dibuat ulang kalau daftar pemain baru berubah.
- Untuk build kompetisi/klub: 27.1.0 tidak punya kompetisi Indonesia; sumber paling tepat = **mod B7b kita sendiri** (db_archive_2706.fmf + sicomps.fmf B7b yang sudah jalan) → diminta ke Bacad.
- Catatan perbaikan aplikasi: tab Kode masih memakai alamat 27.0 (0x643920 / 0x7cb440) → perlu ikut alamat 27.1.0 (0x647800 / 0x7cf618). Tab Simpan masih menulis nama `db_archive_2706.fmf`.

### 28. File B7b diterima + build database 27.1.0 (23 Nov)
- Diterima (zip pecah MT Manager): `db_archive_2706.fmf` B7b (149.842.446 byte, SHA-256 eb1d7164… = hash B7b yang tercatat) dan `sicomps.fmf` B7b (49.620.118 byte, SHA-256 296242b5e90b9dacd45a468a4559d2213bac82cce898ba43b385d4804ab10322, ukuran sama dengan catatan B7b). Disimpan di `samples/b7b/`.
- Analisa B7b vs 27.1.0:
  - competition.dat B7b: 13 kompetisi Indonesia ada di **ujung** (index 1670–1682) → di 27.0 pun kompetisi ini tambahan mod. Semua tidak ada di 27.1.0.
  - Klub IDN B7b: 77; 52 ada di 27.1.0 (UID sama); 3 klon B7b punya padanan asli di 27.1.0 (Batavia FC 41023300, Persinab Nabire 41001027, Persikad Kota Depok 2000465973); 22 klon harus ditambah.
  - 13 stadion B7a (2000700201–213) tidak ada di 27.1.0; `city.dat` berubah (7.747 → 9.956 kota; header 8 + **u16** jumlah, record 20 byte diawali UID kota). UID kota stadion baru tidak ada di 27.1.0 → kota dipinjam dari stadion saudara (hasilnya sama dengan sumber B7a: Wergu Wetan, 17 Mei, GBK, dst.).
  - Rivalitas IDN: UID sama di 27.1.0; intensitas beda: Persija–Persib 182 → 200, Arema–Persebaya 17 → 190 (nilai B7b).
  - comps.dbc: mod hanya mengubah entri Indonesia. 9 entri IDN identik B7b = 27.1.0; B7b mengubah idn_cup, league_two, nation_idn_comps/rules/reserve_comps dan menambah league_three (+group_a, groups_bc), league_two_groups.
  - Daftar muat B7b IDN-0/1/2 ada di 6 file fmm_*; sebagian UID (orang: 3.758) tidak ada lagi di 27.1.0 → akan disaring.
- `scripts/build_v2710_db.py` (ori 27.1.0 + B7b → db_archive_2707.fmf): +13 kompetisi (index 1669–1681, induk dipetakan), +13 stadion, 55 klub diperbarui (field B7b: status/fasilitas/penonton/divisi/stadion/reputasi), 22 klon + 16 .lng, rivalitas 2, youth IDN 1 → 19, Noah Adnan 120 → 58, pemain dataset (1.633 baru, 190 diperbarui). Hasil 184.586.800 byte; semua entri dibaca ulang dan cocok. Struktur liga = B7b (SL 18, CH 10+10, LN 7+8+8, L4 3); semua klub liga punya stadion valid.

### 29. Build sicomps 27.1.0 + koreksi city.dat (23 Nov)
- **Koreksi format city.dat**: header 8 + u16 jumlah; record 20 byte = **u16 nomor urut**, u32 UID kota, u16 negara, f32, f32, 4 byte. (Catatan poin 28 "record diawali UID" salah; skrip sudah diperbaiki.) Dengan UID yang benar, ke-13 stadion baru langsung dapat kota lewat UID (tidak perlu pinjam).
- `scripts/build_v2710_sicomps.py`: comps.dbc 5 entri IDN diganti versi B7b (idn_cup, league_two, nation_idn_comps/rules/reserve_comps) + 4 ditambah (league_three, league_three_group_a, league_three_groups_bc, league_two_groups); blok `idn_*` di comps.txt = B7b; IDN-0/1/2 di 6 daftar muat (dari B7b, disaring ke UID yang ada + ditambah klub/kompetisi/stadion/kota/orang Indonesia + pemain baru).
  - IDN-0: kompetisi 1.173, klub 2.134 (6 dibuang), cadangan 18, kota 3.237 (326 dibuang), stadion 4.903, orang 12.585 (3.758 orang B7b sudah tidak ada di 27.1.0).
  - Hasil sicomps.fmf 51.836.876 byte; dibaca ulang (entri baru ada, 3 daftar IDN per file).

### 30. Build lengkap 27.1.0 selesai (23 Nov) — "jika sudah analisa, langsung kerjakan"
- **Bug diperbaiki** di `build_people_v2710.py`: templat kontrak pertama kebetulan kontrak manajer → 1.633 pemain baru tercatat jabatan 16 (manajer). Sekarang templat = kontrak pemain di klub IDN, byte 24 dipaksa 1.
- **Temuan format kontrak** (`starting_contracts.dat` byte 24, u16) = jabatan: 1 pemain, 2 pelatih, 12 physio, 14 scout, 16 manajer, 20 asisten manajer (gabungan: 3, 17, 21, 35 = pemain-pelatih dst.). Dicek dari staf Real Madrid (Mourinho 16, Tralhão 20, Calafat 14, García Parrales 12). Pola file per jabatan (data asli): 16 → non_players; 20 & 2 → non_players + coaches; 12 → physios; 14 → scouts. Slot staf 12 × i32 di club.dat selalu −1 (juga di Persib) → peran staf hanya lewat kontrak.
- `scripts/build_staff_v2710.py`: staf dataset → 312 baru, 9 diperbarui, 43 dilewati (Analyst/Doctor/Technical director dll. tidak ada padanan), 1 manajer lama dilepas (klub −1, kontrak dihapus). Record coaches/physios/scouts baru disisipkan sebelum 50 slot kosong. Hasil di klub liga IDN: 61 manajer, 58 asisten, 178 pelatih, 19 physio, 2 scout; tidak ada klub dengan 2 manajer; 3 klub tanpa manajer (dataset tidak punya Head coach).
- Validasi db akhir: 7 file orang round-trip identik; tidak ada rujukan index rusak; kontrak = club_index.
- `scripts/build_v2710_logos.py`: 23 logo `data/logo_klub` → pictures_logos (normal 180×180, small 25×18, config.xml); klon Batavia/Persinab/Persikad → UID klub asli (tidak ada logo resmi di 27.1.0, jadi logo Bacad dipakai).
- `scripts/patch_libgame_v2710.py`: 0x647832 175 → 58, 0x7cf650 29236871 → 41042746 (tepat 5 byte berubah; hash ori dicek).
- sicomps dibangun ulang (staf ikut daftar muat): fmm_people IDN 12.897.
- Peta wajah dibuat ulang terhadap db akhir: 85.004 baris (84.361 UID sama + 635 pemain baru + 8 ganda). 2 berkurang karena nama kembar dengan staf baru (sengaja tidak dipetakan).
- `tests/build_v2710.test.ts`: pembaca TS aplikasi membuka db/sicomps/logo hasil build (13 kompetisi IDN, Grup B 8 klub).
- **Keluaran** (`samples/out_v2710/`, dikirim ke Bacad sebagai zip pecah 24 MB, deflate):
  | File | Ukuran | SHA-256 | Tempat di APK |
  |---|---|---|---|
  | db_archive_2707.fmf | 184.655.484 | 5c60cfbd…cf98 | assets/data/game/ |
  | sicomps.fmf | 51.837.583 | 9f647431…14ce | assets/shared/data/ |
  | pictures_logos.fmf | 29.002.900 | e04a0cb4…2918 | assets/data/game/ (sesudah digabung wajah di aplikasi) |
  | libgame.so | 52.515.648 | 53dde79e…a813 | lib/arm64-v8a/ |
- Belum: uji game. Wajah digabung Bacad di aplikasi (tab Wajah) memakai pictures_logos hasil build + CSV peta baru.

### 31. Tab Wajah: progres + tombol Proses/Unduh terpisah (23 Nov)
- Bacad (screenshot tab Wajah, versi 738962b): modder 86.440 wajah + CSV 85.004 baris siap; tanya apakah lama, minta keterangan proses & persentase; lalu minta tombol Proses dan Unduh dibedakan, Proses tidak bisa diklik kalau sudah diproses.
- Jawaban: pencocokan cepat (detik); yang lama menulis file ±1,4 GB (beberapa menit).
- Perubahan: `mergeFacesIntoFmf` jadi async dengan progres (lapor tiap 2.000 baris, memberi jeda ke UI); `saveSourcedPartsWithProgress` (webFileIO): tulis bertahap 8 MB lewat showSaveFilePicker dengan progres byte, kalau tidak didukung → unduhan Blob biasa (progres di notifikasi Chrome, aplikasi memberi tahu). `setTimeout` ditambahkan ke global universal core.
- UI: tombol **3. Proses** (nonaktif saat berjalan dan sesudah selesai; aktif lagi kalau file modder/CSV diganti) dan **4. Unduh** (aktif hanya sesudah proses), bilah progres + teks langkah 1/2 dan 2/2 dengan persen dan MB.
- Lint/typecheck/104 tes/build lulus. Belum dicoba di HP.

### 32. Pertanyaan Bacad: logo klub/kompetisi luar negeri, nama klub, bendera, nama pemain luar negeri (23 Nov)
- pictures_logos build kita: wajah (lewat tab Wajah) + 23 logo klub IDN + logo bawaan ori (± 900 klub, 64 kompetisi). Logo tambahan modder (klub/kompetisi) BELUM disalin; nama klub dari .lng modder BELUM; bendera ada di `assets/data/game/flags.fmf` (belum disentuh). Diminta: config.xml clubs/comps (normal+small) dari pictures_logos modder, eng.lng (atau bahasa lain yang dipakai) dari db modder, flags.fmf modder & ori.
- **Nama pemain**: people.dat + file nama modder vs ori 27.1.0: semua 163.159 UID ori ada di modder; nama berbeda hanya **226** orang (112 berkebangsaan Indonesia; sisanya kebanyakan pemain asing di liga Indonesia — modder memakai nama lengkap + nama umum, mis. "Zé Valente" → "Jose Pedro Magalhaes Valente"/"Ze Valente"). Modder menambah 1.990 orang (pemain Indonesia). Jadi nama pemain luar negeri di build kita = nama ori, praktis sama dengan modder.

### 33. Nama pemain asing versi modder (23 Nov)
- Bacad: "iya termasuk pemain luar yang bermain di indonesia dan pemain luar yang bermain di luar negeri".
- `scripts/apply_modder_names_v2710.py` (dipanggil build_v2710_db.py dengan argumen ke-4 = folder db modder): orang non-Indonesia dengan nama beda → first/second/common versi modder (nama baru ditambah di ujung file nama). **114 orang** diubah; orang Indonesia tidak.
- Build ulang: db_archive_2707.fmf 184.661.269 byte, SHA-256 797dfb4c…6961. sicomps/pictures_logos/libgame **tidak berubah** (hash sama dengan poin 30).
- Peta wajah dibuat ulang: 85.069 baris (+66 wajah cocok karena nama sekarang sama dengan modder, −1). Dikirim sebagai `peta_wajah_27.1.0_v2.csv`.
- Dikirim: db_archive_2707_27.1.0_mod_v2 (zip pecah, CRC dicek identik), peta v2, SHA256_v2.

### 34. Wajah pemain asing di luar negeri (23 Nov)
- Bacad minta wajah pemain luar yang bermain di luar negeri ikut dimasukkan. Dicek: **sudah termasuk** di peta v2 (85.069): asing di klub luar negeri 72.573, asing tanpa klub 11.652, asing di klub Indonesia 176, orang Indonesia 668. Yang tidak terpetakan: 1.032 orang modder yang tidak ada di build kita (kebanyakan tambahan Indonesia modder) + 339 UID modder tanpa orang.

### 35. Klarifikasi: "logo negara" = logo tim nasional, bukan bendera (23 Nov)
- Tim nasional disimpan sebagai klub di club.dat (mis. klub "Indonesia", nat 58), jadi logonya ada di `pictures_logos/logos/{normal,small}/clubs/config.xml` (`graphics/pictures/club/<UID>/logo|icon`) — ikut tercakup permintaan config clubs. flags.fmf tidak diperlukan.
- Daftar file yang diminta dari APK modder: config.xml clubs & comps (normal + small) dari pictures_logos; club.dat, competition.dat, eng.lng (+ id.lng bila dipakai) dari db_archive_2707.

### 36. File modder: config logo, club.dat, competition.dat, eng/id.lng → nama & logo asli (23 Nov)
- Diterima dari APK modder: config.xml normal/small clubs (953.894 byte) & comps (119.350 byte) dari pictures_logos; club.dat, competition.dat, eng.lng, id.lng dari db_archive_2707. Disimpan `samples/mod_lain/`.
- Logo modder: klub 12.713 (ori 901), kompetisi 1.559 (ori 73), semua `custom/<UID>`; 886 logo klub ori + 64 kompetisi ori dialihkan modder ke versi custom.
- Nama: modder memakai **nama asli** untuk klub/kompetisi tanpa lisensi (Casciavit Milano → AC Milan, Blu-neri Milano → FC Internazionale Milano, A. Madrid → Atlético de Madrid, Italian Serie A → Serie A Enilive). club.dat: 144 klub non-IDN beda; eng.lng 2.553, id.lng 2.552; competition.dat 1.179 kompetisi non-IDN beda.
- Keputusan (sesuai permintaan Bacad): nama & logo versi modder dipakai untuk semua klub/kompetisi **non-Indonesia**; data Indonesia tetap milik kita; 23 logo Bacad dipertahankan.
- `scripts/apply_modder_club_names_v2710.py` (segmen nama club.dat/competition.dat + record .lng eng/id diganti versi modder; dipanggil build_v2710_db.py) → db v3: 184.682.293 byte, SHA-256 64fc047b…49fc.
- `scripts/map_logos_v2710.py` → `peta_aset_27.1.0.csv` (jenis,ukuran,from,to_uid): logo klub 11.906 × 2 (804 UID modder tidak ada di db kita; 3 logo Bacad dipertahankan), kompetisi 1.546 × 2 (13 tidak ada), wajah 85.069; total 111.973 baris.
- Aplikasi: `mergeFacesIntoFmf` diperluas jadi gabung aset (person/club/comp × normal/small); config klub/kompetisi diedit sekali jalan (baris lama UID dibuang, baris custom/<UID> ditambah, BOM dipertahankan); indeks file modder (sebelumnya cari linear per baris → sangat lambat). Tab "Wajah & logo". Tes skala penuh: 111.973 baris digabung < 1 detik di server; hasil dibaca pembaca TS (fmfio.py hanya baca TOC satu frame; TOC rangkaian frame raw = format B6/B7b yang VERIFIED diterima game).
- Dikirim: db v3 (zip pecah, CRC identik), peta_aset_27.1.0.csv, SHA256_v3. sicomps/pictures_logos/libgame tidak berubah.

### 37. Pertanyaan Bacad: award & best 11 weekly untuk kompetisi Indonesia (23 Nov)
- **Belum termasuk** di build. Dicek ulang: `awards.dat` 27.1.0 (199.218 byte, 1.123 record) dan B7b (199.619 byte, 1.123 record) sama-sama tanpa entri Indonesia/BRI. "Best 11 weekly" di FMM = "Team of the Week" (ada untuk liga lain).
- Temuan 22 Nov (liga_kompetisi_award_afc.md §3, panduan 4c): awards.dat tidak menyimpan UID kompetisi → penautan award↔kompetisi belum diketahui; dugaan HYPOTHESIS: tabel di libgame.so (seperti tabel negara playable/liga terdalam) atau tag di comps.dbc. Perlu riset sebelum bisa ditambah.

### 38. Award & best 11 mingguan Indonesia (23 Nov) — "sekalian bongkar dan masukkan update"
- Bacad membatalkan dulu proses di aplikasi web (tab Wajah & logo).
- **Koreksi temuan 22 Nov**: awards.dat MENYIMPAN rujukan kompetisi, sebagai **index competition.dat** di ekor record (offset 4, i16), bukan UID. 1.055 dari 1.123 award menautkan liga; negara (offset 2) selalu = negara kompetisi. Contoh Premier League = index 5. Spesifikasi baru `research/format_specs/awards_dat.md`.
- `scripts/add_awards_v2710.py` (dipanggil build_v2710_db.py): 44 award Indonesia di ujung awards.dat, disalin dari set Asia: BRI Super League ← K League 1 (8, termasuk **Best 11 of the Round**) + CSL Manager of the Month; Championship Grup Barat/Timur ← J2 (6 tiap grup, termasuk **Team of the Week**, Monthly MVP); Liga Nusantara Grup A/B/C ← J3 (6 tiap grup); Piala Indonesia ← Korea Cup (3); Piala Liga ← Japanese League Cup (2). award_id 2.100.600.001–044, negara 58, riwayat dikosongkan.
- db v4: 184.689.968 byte (CRC zip dicek identik). sicomps/pictures_logos/libgame & peta aset tidak berubah.
- HYPOTHESIS: belum diketahui apakah game membatasi award_id lewat kode; award untuk grup (bukan induk) dipilih karena klub & jadwal ada di kompetisi grup.

### 39. Slot ACL: juara Piala Indonesia tidak dapat jatah (23 Nov)
- Bacad: sebelumnya juara Piala Indonesia dapat slot Asian Champions League (Two), seharusnya tidak.
- Analisa: ACL Two (UID 2000347776) bertipe `cup_winners_cup` → mengambil juara **piala utama** negara. Piala Indonesia (`idn_cup`, type main_cup) punya XML `qualification = runner_up_can_qualify`. Tag biner di comps.dbc = **`qurl`** (u8). Pemetaan dari 36 piala utama 27.1.0 (XML ↔ dbc): **0 winner_qualifies_only (27 piala), 1 no_team_qualifies (Piala FA Wanita Inggris), 2 runner_up_can_qualify (8 piala, termasuk idn_cup)**; 41 piala tanpa tag. Piala Liga/Presiden/Super Indonesia tidak punya `qurl`.
- `build_v2710_sicomps.py`: comp_idn_cup_1438 `qurl` 2 → **1** (no_team_qualifies), XSvC 38 → 39, comps.txt `idn_cup(1438),39`. sicomps v2 (ukuran sama 51.837.583 byte, isi berubah).
- HYPOTHESIS: jatah Indonesia di ACL lalu diisi dari posisi liga (mekanisme `get_qualified_teams_for_comp` per koefisien negara) — perlu dilihat di game siapa yang dapat slot setelah musim pertama.

### 40. Slot AFC sesuai koefisien + analisa jadwal lompat (23 Nov)
- Bacad: juara liga → ACL2, runner-up → Challenge League; slot bertambah sesuai poin/koefisien liga; pelajari liga Asia lain; tanya apakah jadwal lompat sudah diperbaiki.
- **Tabel jatah AFC** (`asi.xml`, list teams; per peringkat koefisien negara dalam wilayah; Indonesia = wilayah timur, 22 negara): ACL Elite: tim liga peringkat 1–6/1–3/1–2/1 + juara piala 1–4 & 5, tim liga 7. **ACL Two**: tim liga peringkat 1–5, juara piala 6–7, tim liga 8–10, juara piala 8–10 (unggulan 5), tim liga 11–12. **Challenge League**: juara piala 11–12, tim liga 13–22. Jadi slot naik otomatis bila koefisien Indonesia naik (sama untuk semua negara Asia). GUFC dulu masuk ACL2 lewat "juara piala" (cocok dengan peringkat 6–10).
- Urutan penerima jatah per negara = `cont_cup_qual_rules` (dbc **`CcQR`**). Ada di liga India, Jepang, Australia; BRI Super League tidak punya. India: {type 1 league_stage, stag 0, RkIn 1 league_position, comp liga}. Jepang: aturan terakhir {type 1, stag 0, RkIn 1} tanpa comp.
- `build_v2710_sicomps.py`: comp_idn_league_one ditambah CcQR = [{type 1, HdRl false, stag 0, RkIn 1, ind1 0}] (XSvC 90 → 91, comps.txt idn_league_one(1439),91). Bersama qurl Piala Indonesia = 1: slot "juara piala" diharapkan jatuh ke tim liga berikutnya (runner-up). HYPOTHESIS — perilaku pengalihan slot belum diuji. Di peringkat 11–12: juara → ACL2, runner-up → Challenge League; peringkat 8–10: juara + runner-up → ACL2.
- sicomps v3: 51.837.577 byte.
- **Jadwal lompat setahun**: belum diperbaiki. `_first_year` ternyata khusus kompetisi AFC (field `vlys` = aturan pemilihan format: "First Year", jumlah tim mntm/mxtm, versi fmm) → dugaan lama (Championship kurang _first_year) melemah. Tanggal laga Championship wajar (mulai Sep). Dugaan baru (HYPOTHESIS): format grup Championship hanya berlaku untuk **tepat 10 tim** (vlys mntm=mxtm=10), grup Liga Nusantara tepat 7/8/8; SL degradasi 3, grup Championship degradasi 1 per grup, Liga Nusantara promosi via final → kalau jumlah per grup bergeser (9/11), tidak ada format valid → liga tidak jalan semusim. Butuh bukti dari game sebelum diubah.

### 41. Pertanyaan Bacad: bisakah dapat slot ACLE & tambah slot ACL2/ACGL? ("jangan eksekusi") (23 Nov)
- Hanya analisa, tidak ada perubahan build.
- Dari tabel asi.xml (wilayah timur), jumlah slot per peringkat koefisien: peringkat 1: ACLE 4 tim liga + juara piala, ACL2 1; 2: ACLE 3 liga + piala, ACL2 1; 3: ACLE 2 liga + piala, ACL2 1; 4: ACLE 1 liga + piala, ACL2 1; 5: ACLE 1 liga + piala, ACL2 1; 6: ACLE 1 liga, ACL2 juara piala; 7: ACLE 1 liga, ACL2 juara piala; 8–10: ACL2 liga + juara piala; 11–12: ACL2 liga, ACGL juara piala; 13–22: ACGL 1 liga.
- Koefisien = hasil klub negara itu di kompetisi AFC, 8 musim berbobot (1,0 → 0,3), bukan poin/kualitas liga domestik. Dengan perubahan v2/v3, slot "juara piala" diharapkan jatuh ke tim liga berikutnya (HYPOTHESIS). Nilai koefisien awal Indonesia di game belum diketahui (tempat penyimpanannya belum dibongkar).

### 42. Pertanyaan: bisakah tim cadangan promosi/degradasi? ("jangan dieksekusi, jawab singkat") (23 Nov)
- Build sekarang: tidak. nation_idn_reserve_comps (rsvl) hanya berisi jadwal cadangan otomatis per tingkat (type 1: level 0 SL, 1 Championship, 2 Grup Barat; ntms 18) + rujukan liga U21/U18 (41053475/76, 41058630/31) yang tidak ada di competition.dat. Tidak ada liga cadangan bertabel dengan promosi/degradasi.
- Bisa dibuat (pola negara lain, mis. liga cadangan Inggris, tim B Spanyol di piramida), tapi perlu riset + kompetisi baru. Tidak dieksekusi.

### 43. Rencana berikutnya (catatan Bacad, 23 Nov): liga cadangan
- Untuk tahap berikutnya (belum dikerjakan): kompetisi tim cadangan mengikuti kasta tim utamanya (cadangan klub Super League di liga cadangan tingkat 1, Championship di tingkat 2, dst.), dengan promosi/degradasi mengikuti tim utama.

### 44. Keputusan Bacad: urutan kerja (23 Nov)
- Koreksi poin 43: liga cadangan **sudah** mengikuti kasta tim utama. Build berikutnya: liga cadangan bisa **promosi/degradasi sendiri, tidak mengikuti kasta tim utama** (seperti Inggris).
- Liga U21/U18 dibahas bersama build kompetisi cadangan itu.
- Semua pekerjaan lain dari daftar "belum dikerjakan" **menunggu perintah "eksekusi"**.
- Dibuat `docs/LANGKAH_BUILD_27.1.0.md` (langkah menjalankan build terbaru: db v4, sicomps v3, pictures_logos + gabung wajah & logo, libgame).

### 45. Laporan Bacad: Unduh gagal saat browser di latar belakang (23 Nov)
- Bukan karena internet: semua proses lokal di HP. Penyebab (LIKELY): penulisan lewat showSaveFilePicker berjalan di halaman (JavaScript); Android/Chrome menghentikan/membekukan tab di latar belakang → penulisan putus.
- Saran sementara: biarkan Chrome & layar tetap menyala sampai 100 %, ruang kosong ≥ 3 GB.
- Usulan perbaikan (menunggu "eksekusi"): (a) Wake Lock layar selama menulis + peringatan bila tab disembunyikan; (b) pilihan "Unduh lewat Chrome" (Blob → pengelola unduhan Chrome, lebih tahan di latar belakang).

### 46. "Eksekusi" (23 Nov) — bagian 1: aplikasi
- Bacad: "eksekusi" (semua yang menunggu, kecuali liga cadangan & U21/U18).
- Tab Wajah & logo: tombol **4a Simpan langsung** (persen; layar dijaga menyala lewat Screen Wake Lock, `src/platform/web/wakeLock.ts`; pesan khusus bila Chrome sempat ditinggal) dan **4b Unduh lewat Chrome** (Blob ke pengelola unduhan Chrome, boleh ditinggal).
- Tab Kode: `libgameTables.ts` mengenali build dari ukuran: 27.0 (0x643920 / 0x7cb440) dan **27.1.0 (0x647800 / 0x7cf618..0x7cf688)**; tes `tests/libgame_v2710.test.ts` (ori: Wales ada, Indonesia tidak; hasil tambal: 58 & 41042746 ada).
- Tab Simpan: nama arsip db mengikuti file yang dibuka (`db_archive_2707` / `2706`), juga folder Documents & config.xml (`buildDbDocumentsZip(..., folder)`).
- Lint/typecheck/108 tes/build lulus.

### 47. "Eksekusi" bagian 2: staf, B7c langkah 1, riset koefisien & keuangan (23 Nov)
- Staf: Doctor → physio (12), Analyst & Video analyst → scout (14) (padanan terdekat). Hasil: 350 baru, 9 diperbarui, 5 dilewati (Technical director ×3, Sporting director, Technical advisor). 3 klub Liga 4 klon (Persid Jember, PS Mojokerto Putra, Persikoba Batu) tanpa manajer: dataset tidak punya staf mereka → tidak dikarang.
- **B7c langkah 1**: 22 klub Liga Nusantara → profesional (1); Liga 4 tetap semi-pro (2). SL & Championship sudah pro sejak B7b.
- **Koefisien AFC awal** ditemukan di `nation.dat`: sesudah blok peringkat (08 00 + 8 × u16) ada byte 09 + **9 × f32** koefisien per musim (LIKELY). Indonesia [4,1; 5,05; 0; 0; 3,96; 3,56; 7,2; 11,03; 0], Jepang [13,85 … 30,38]. Dengan bobot asi.xml (1,0 … 0,3) Indonesia **peringkat 10 dari 22 negara timur** (skor ±19–22; di atas: Jepang, Korea, Thailand, China, Vietnam, Australia, Malaysia, Singapura; di bawah: Hong Kong ±18,7–20,8). Peringkat 8–10 = ACL2 untuk 1 tim liga + 1 "juara piala" → cocok dengan GUFC dulu. Dengan build sekarang: juara & runner-up → ACL2 (HYPOTHESIS pengalihan slot). Untuk "runner-up → Challenge League" Indonesia harus di peringkat 11–12 (koefisien awal diturunkan) — TIDAK dikerjakan, menunggu keputusan.
- **Keuangan / reputasi (B7c langkah 2–3)**: angka acuan 27.1.0: Man City 9.150 (Worldwide), Man United 8.150 (Continental), Everton 6.900 (Top Division), Kashima 6.400, Buriram 5.500, JDT 5.000; klub IDN 700–4.600; hanya 2/64 klub IDN punya blok keuangan. Batas angka antar pita belum terbukti → tidak dikerjakan; butuh bukti dari game.
- db v5 (184.697.096 byte), sicomps v4 (fmm_people IDN 12.935). Peta aset tidak berubah. Tes 108 lulus.

### 48. Keputusan koefisien + screenshot reputasi/anggaran → db v6 (23 Nov)
- Keputusan Bacad: **koefisien diturunkan** (juara → ACL Two, runner-up → Challenge League sejak musim 1).
- Screenshot Bacad (editor game 27.1.0, Club Details; reputasi mentah dari db kita):
  | Klub | Reputasi db | Pita | Transfer | Gaji/minggu |
  |---|---|---|---|---|
  | Kashima Antlers | 6400 | Top Division | £662K | £314K |
  | Buriram United | 5500 | National | £106K | £67,5K |
  | Johor Darul Ta'zim | 5000 | National | £96K | £123K |
  | Persib Bandung | 4300 (ori) / 4600 (B7b) | Regional | £282K | £26,5K |
  | Java United FC (SL) | 2900 | Local | £190K | £22K |
  | Persibo Bojonegoro (LN Grup A) | 2800 | Local | £0 | £6,75K |
  Ditambah acuan lama: Everton 6900 Top Division, Man Utd 8150 Continental, Man City 9150 Worldwide.
- Rentang pita TERBUKTI: Local 2800–2900, Regional 4300–4600, National 5000–5500, Top Division 6400–6900, Continental 8150, Worldwide 9150. Batas tepat antarpita UNKNOWN (mis. batas Regional ada di 2901–4300).
- Anggaran tidak hanya dari reputasi (Persib £282K > JDT £96K; Java United £190K vs Persibo £0 di pita sama) → LIKELY ikut liga/negara/penonton. Persibo: transfer £0 tapi gaji £6,75K (bukan 0) → Local cukup untuk menghindari freeze (HYPOTHESIS; freeze 10.1d terjadi saat gaji $0).
- **B7c langkah 2** (`apply_reputation_bands` di `build_v2710_db.py`): SL 6 kuat (Persib, Persija, Persebaya, Borneo, Bali + Dewa United) Continental 8150; 6 menengah Top Division 6900→6400; 6 lemah National 5500→5000. Championship 7/7/6 = Top Division/National/Regional. Liga Nusantara 22 klub Regional (4600→4300; urutan kuat/lemah tidak ada di data, semua 1200 → diperlakukan menengah); Gresik United Top Division 6900 (pengecualian nama besar). Liga 4: Local 2800–2900. Pembagian kuat/menengah/lemah = sepertiga urutan reputasi B7b.
- **B7c langkah 3 (blok keuangan) tidak dikerjakan**: klub Asia (Kashima/Buriram/JDT/Persib) blok keuangannya kosong tapi game tetap memberi anggaran → cukup reputasi. Perlu cek Adjust Budgets di klub Liga 4.
- **Koefisien**: `scale_idn_coefficient` mengalikan 9 nilai Indonesia × 0,84 → [3,44; 4,24; 0; 0; 3,33; 2,99; 6,05; 9,27; 0]. Skor berbobot (0,3→1,0) di kedua arah urutan musim: Indonesia **peringkat 11 dari 22** (bawah Hong Kong 22,7 / Korea Utara 17,4; atas Filipina 15,1–15,7). Peringkat 11 = ACL Two 1 tim liga + Challenge League "juara piala" (dialihkan ke runner-up, HYPOTHESIS). Rumus bobot game yang pasti UNKNOWN; margin tipis (±0,5).
- db **v6**: 184.697.096 byte, SHA-256 ba073a99…6d65, kiriman `db_archive_2707_27.1.0_mod_v6` (.z01, .z02, .zip; dicek ulang dengan join_split_zip.py). sicomps v4, pictures_logos, libgame tetap. Tes 108 lulus.

### 49. Keputusan Bacad: anggaran klub Indonesia (23 Nov)
- Bacad: anggaran tim kecil diisi **minimal sesuai yang Bacad sebut**; **jangan pakai data mod sebagai acuan** (angka anggaran di screenshot poin 48 berasal dari game modder dan salah). Realitas: di Indonesia banyak klub kaya; gaji pemain paling mahal di ASEAN, bahkan Asia Timur.
- Tafsiran Claude untuk "minimal": angka uji Persikad 22 Nov (panduan induk 10.1d), Transfer $675rb + Gaji $3,4rb/minggu = batas bawah yang terbukti tidak freeze. Perlu konfirmasi Bacad. Target klub besar: di atas JDT dan Kashima (angka pasti dari Bacad).
- Kendala: anggaran tidak bisa ditulis langsung. Klub Asia (Kashima/Buriram/JDT/Persib) blok keuangannya kosong; game menghitung anggaran sendiri. Arti field blok 68 byte UNKNOWN (A/E Man City/Man Utd/Everton tidak sebanding dengan anggaran di game). Hanya 2 dari 77 klub IDN punya blok (Persib, Borneo).
- **Uji keuangan (satu variabel, sekali instal)**: `UJI_KEUANGAN=1 build_v2710_db.py` (`finance_block_experiment`) = db v6 + Persib hanya A = 50 (D = 50000), Borneo hanya E = 100000. Pembanding (reputasi 8150 & liga sama, tanpa blok): Persija, Persebaya, Bali, Dewa. SHA-256 d6ba82e6…285e. Hanya untuk membaca Transfer/Wage Budget di Club Details karier baru.
- Kalau blok terbukti berpengaruh → semua klub IDN diberi blok (klub tanpa blok perlu record diperbesar 68 byte + flag; belum pernah diuji). Kalau tidak → anggaran lewat reputasi/faktor lain (riset lanjut).

### 50. Konfirmasi Bacad: angka anggaran (23 Nov)
- Minimal tim kecil **dikonfirmasi**: Transfer $675.000, Gaji $3.400/minggu (uji Persikad 22 Nov).
- Target BRI Super League dari file Bacad `data/estimasi_anggaran_super_league_2026_27.md` (estimasi kasar dari nilai pasar Transfermarkt + payroll Persib ± Rp10 M/bulan; bukan data resmi): gaji/minggu Rp424 jt (Persijap) – Rp2.144 jt (Persija); transfer Rp3–31 M/musim.
- `scripts/budget_targets_v2710.py` → `data/target_anggaran_idn.csv`: Rupiah → USD/GBP dengan kurs **ASUMSI** Rp16.500/USD, Rp22.000/GBP. Contoh: Persija transfer $1,39 jt, gaji $130rb/minggu (£97rb); Persijap transfer $675rb (dinaikkan ke minimal), gaji $25,7rb. Kasta lain = minimal Bacad.
- Catatan: dengan kurs ini gaji Persija (£97rb) masih di bawah JDT di game modder (£123rb) — angka game modder tidak dipakai (keputusan poin 49).
- Belum bisa ditulis ke db: menunggu hasil uji keuangan (poin 49) untuk tahu field mana yang mengatur anggaran.

### 51. Keputusan Bacad: semua di satu build, tanpa instal uji berulang (23 Nov)
- Bacad: semua masuk build terbaru; tidak mau trial install berulang; bug/laporan/screenshot dikumpulkan sekali.
- db **v7** = v6 + uji keuangan dengan nilai **wajar** di build utama (db uji terpisah poin 49 dibatalkan): Persib A = 1,3 (D = 1300) — dugaan dana transfer $1,3 jt; Borneo E = 3375 — dugaan gaji setahun (ribu) $64,9rb × 52. Pembanding Persija/Persebaya/Bali/Dewa. SHA-256 4f9b0d1f…a11d, 184.697.096 byte.
- Anggaran semua klub belum bisa diisi tepat (arti field UNKNOWN, 75 dari 77 klub IDN tidak punya blok; menambah blok = record membesar, belum pernah diuji → tidak diambil risikonya). Cadangan: atur anggaran klub sendiri lewat Club Details di game.
- `docs/CEKLIST_UJI_27.1.0.md`: satu daftar cek untuk satu kali main (A awal, B isi db, C reputasi & anggaran, D musim 1, E akhir musim 1/musim 2, F bug).

### 52. Kiriman file satu bagian (23 Nov)
- Bacad: kalau bisa, kirim file tanpa dipecah. Uji: `db_archive_2707_27.1.0_mod_v7.zip` satu file 54.328.812 byte berhasil dikirim (isi SHA-256 4f9b0d1f…a11d, sama dengan versi 3 bagian). Mulai sekarang kiriman dibuat satu file.
- Langkah pasang step by step ditulis ulang di `docs/LANGKAH_BUILD_27.1.0.md`.

### 53. Kirim ulang file lain dalam satu zip (23 Nov)
- `file_lain_27.1.0_mod.zip` (64.974.581 byte, dites utuh): sicomps.fmf v4 (1a05f9d8…), pictures_logos.fmf build (e04a0cb4…, belum digabung wajah), libgame.so (53dde79e…), peta_aset_27.1.0.csv, SHA256_v9.txt, LANGKAH_BUILD_27.1.0.md, CEKLIST_UJI_27.1.0.md. Bersama `db_archive_2707_27.1.0_mod_v7.zip` = semua bahan build.

### 54. Laporan Bacad: 4a macet 32 %, 4b tidak memunculkan unduhan (23 Nov)
- Penyebab (LIKELY): hasil gabung = ±110 rb rentang kecil yang dibaca ACAK dari file modder 1,4 GB lewat Blob.slice; 4a merangkai banyak slice per tulis, 4b merangkai semuanya jadi satu Blob → Chrome Android macet / unduhan tidak dimulai.
- Perbaikan aplikasi:
  - `mergeFaces.ts`: file modder diurutkan menurut posisinya di arsip modder, rentang yang bersambung digabung → dibaca berurutan.
  - `src/platform/sourcedWriter.ts` (`writeSourcedParts`): baca sumber per jendela 16 MB (arrayBuffer), salin ke buffer 8 MB, tulis; batas waktu 120 detik per baca/tulis → galat jelas, bukan macet diam. Tes `tests/sourcedWriter.test.ts`.
  - 4a memakai penulis baru. **4b sekarang 2 langkah**: "Siapkan file" (disusun di penyimpanan internal browser/OPFS, ada persen, cek ruang kosong) → tombol **"Unduh sekarang"** menyerahkan SATU file ke pengelola unduhan Chrome (dari ketukan, tidak diblokir).
- Tes 110 lulus, lint & build lulus. Belum diuji di HP.

### 55. Hasil 4b: unduhan bernama pictures_logos.fmf.txt (23 Nov)
- 4b berhasil mengunduh, tapi nama jadi `.fmf.txt`: File dari OPFS tidak punya tipe MIME → Chrome Android menganggap teks (sama dengan kasus people.dat.txt). Isi file tidak berubah; cukup ganti nama (hapus `.txt`).
- Perbaikan: `downloadPreparedFile` membungkus file dengan tipe `application/octet-stream` (mimeForFileName).

### 56. Laporan Bacad: logo Liga Nusantara & Gresik United tidak muncul (23 Nov)
- Penyebab (VERIFIED dari laporan build): `build_v2710_logos.py` hanya memasukkan 23 logo klub dari `data/logo_klub/`. Logo yang dulu dipasang di B6 (panduan induk §B6: Championship 41042741/42, Liga Nusantara 41042746 + 2000700101–103, Gresik klub 2000700017) ada di pictures_logos B6/B7b 1,8 GB yang tidak ada di repo, dan modder tidak punya logo dengan UID ini → tidak terbawa ke 27.1.0.
- Bisa lewat aplikasi web: tab **Logo** (Klub: Gresik United; Kompetisi: Liga Nusantara + Grup A/B/C, juga Championship Grup Barat/Timur bila kosong) → pilih gambar → Tambahkan → tab Simpan.
- Perbaikan aplikasi: simpan pictures_logos di tab Simpan diganti alur 2 langkah seperti Wajah 4b ("1. Siapkan" ada persen di penyimpanan browser → "2. Unduh sekarang", bertipe biner) karena unduhan Blob 1,4 GB tidak muncul di Chrome Android.
- Untuk build berikutnya: gambar Gresik & logo kompetisi disimpan di `data/logo_klub/` / folder logo kompetisi agar ikut otomatis.

### 57. Hasil uji db v7 di game + analisa (23 Nov, "analisa saja, jangan dijawab")
Screenshot Bacad (29, karier Gresik United). Ringkas:
- **Game jalan**, liga & klub sesuai (SL 18, CH Barat/Timur, LN Grup A 7 / B 8 / C 8, L4 3). Logo LN Grup A/B/C = ikon ungu bawaan (belum ada logo, lihat poin 56); logo Gresik tampil di layar pilih klub.
- **Adjust Budgets OK** (Gresik: tidak freeze; gaji £825K/thn ≈ £16K/mgg, transfer £541K).
- **Anggaran awal (Club Details)**: Persib (uji A=1,3) Continental £1,77M / £38K; Borneo (uji E=3375) £1,01M / £44K; Persija £1,39M / £36,5K; Persebaya £1,13M / £38,5K; Dewa £859K / £36K; Bali £859K / **£1,45M (p/w) — anomali**; Persipura (TD) £535K / £17,75K; Gresik (TD) £541K / £15,75K; Persibo (Regional) £215K / £13,75K. Analisa: reputasi menaikkan anggaran (semua > £0). Persib transfer +27 % dari Persija (reputasi & liga sama) → A **mungkin** berpengaruh (lemah, bisa juga faktor lain). Borneo gaji £44K vs pembanding £36–38,5K → E **mungkin** berpengaruh (lemah). Bali £1,45M/mgg: sebab UNKNOWN (cek blok/angka lain Bali).
- **Bug mayor: pemain asli di tim cadangan, tim utama berisi pemain buatan game — hanya klub karier.** Data v7: Gresik 30 pemain (semua baru), kontrak job 1 (pemain) benar, pola kontrak sama dengan ori, CA median 61 (maks 75). Batavia (bukan klub karier) pola sama (28 pemain, CA median 64) dan pemain aslinya di tim utama. Tidak ada klub IDN yang punya record "Reserves" di club.dat (cadangan dibuat game). Contoh: Abanda Rahman (35 th) di "Gresik United Reserves, Indonesian Reserves Group 3", status "Not Needed", gaji £390.
  - H1 (Bacad): cadangan kosong → game mengisi pemain buatan yang lebih bagus, lalu pemain buatan naik ke tim utama.
  - H2 (Claude, LIKELY lebih cocok): saat karier dimulai, game menyusun skuad tim utama klub MANUSIA sesuai level/reputasi klub. Reputasi Gresik dinaikkan ke Top Division (6900, v6/v7) padahal CA pemain ±61 → pemain asli dianggap terlalu lemah dan diturunkan ke cadangan, tim utama diisi pemain buatan. Klub AI tidak diproses begitu di awal.
  - Uji pembeda (satu karier baru, tanpa build baru): pilih Persib (CA pemain ±105, Continental) dan satu klub LN berreputasi Regional (mis. Persibo). Kalau pemain asli tetap di tim utama → H2 menguat; obatnya reputasi klub disesuaikan dengan kekuatan skuad dan/atau CA pemain dataset dinaikkan.
- **Staf & pelatih tidak muncul** (Persib Staff: Coaches 0/3, Scouts 0/3, Physios 0/3). Data v7: Persib punya 12 staf (manajer job 16, asisten 20, pelatih 2 + coaches.dat, physio 12 + physios.dat, scout 14 + scouts.dat), kontrak ke UID Persib, pola field (non_player/idx2/idx3/idx4, staff_extra 0001) **identik dengan staf ori**; kontrak terurut UID; staf klub IDN masuk fmm_people. Penyebab UNKNOWN. Perlu: (a) screenshot halaman Staff klub ori (mis. Kashima / Man City) di build ini — apakah staf ori juga 0; (b) Club Info Persib & Persija: nama manajer (Persija punya manajer ori UID 5701450); (c) cari staf baru lewat Search (mis. pelatih Persib) — ada atau tidak.
- **Banyak pemain tanpa wajah**: peta wajah hanya mencakup 637 dari 1.633 pemain baru (sisanya tidak ada di file modder) + 84.361 UID sama. Contoh tanpa wajah: Abanda Rahman (baru), Eliano Reijnders (Persib). Perlu: daftar beberapa nama pemain yang di game modder BERwajah tapi di build kita tidak.
- **Logo timnas tidak muncul** (Indonesia: perisai bawaan). Timnas = klub (Indonesia UID 113 / 2000169491). Config modder yang diterima (normal/small club & comps) **tidak punya** baris untuk timnas (UID 113 tidak ada; semua baris hanya graphics/pictures/club|comp) → peta aset tidak memuat timnas. Logo timnas modder ada di folder/config lain. Perlu: daftar folder `pictures_logos/logos/normal` dan `small` di file modder (selain clubs/comps/people) + config.xml folder timnas.
- **Nama klub luar belum berubah** (AC Milan tampil "Casciavit Milano"). Data v7: club.dat, eng.lng, id.lng = "AC Milan" (0 "Casciavit"); 14 .lng lain masih nama ori. libgame.so berisi string "Casciavit Milano" (0x614f67) dan "Accademia Casciavit". Dugaan: (a) game membaca .lng lain (bahasa game bukan eng/id), atau (b) nama dari libgame/sumber lain. Perlu: bahasa game di Settings + screenshot nama Inter, Napoli, Atlético Madrid, Athletic Club.

### 58. Jawaban Bacad atas poin 57 + analisa lanjutan (23 Nov)
Jawaban Bacad: bahasa game English; yang belum berubah hanya AC Milan & Inter; karier Persibo juga terbalik (tim utama di cadangan semua); Persib sebagian; manajer Persib kosong & staf kosong; manajer Persija benar tapi staf kosong (data staf bisa di-scrap dari ileague.id); contoh tanpa wajah: Abanda Rahman (Gresik); logo timnas: kalau modder tidak punya, cari di internet. Screenshot: Italia (Blu-neri Milano, Casciavit; klub lain sudah nama asli), Kashima Staff (3/4 pelatih, 1/3 scout, 1/3 physio — staf ori tampil), Persib tim utama & cadangan.
- **Nama AC Milan/Inter (VERIFIED penyebab)**: klub lain (Atalanta BC, Como 1907, SS Lazio, SSC Napoli) sudah berubah → eng.lng benar. Nama palsu Milan & Inter TERTANAM di libgame.so 27.1.0: 0x614f67 "Casciavit Milano", 0x5d9c11 "Casciavit", 0x5a52b2 "Accademia Casciavit", 0x5b9cbb "Blu-neri Milano", 0x5bef8c "Blu-neri", 0x5b9ccb "Accademia Blu-neri". Perbaikan: timpa string di tempat (panjang sama/lebih pendek + 0x00), mis. "AC Milan", "Milan", "Inter", "Inter Milan" (HYPOTHESIS: game memakai string ini untuk override; uji di game).
- **Pemain asli di cadangan (penyebab LIKELY ditemukan)**: Persib tim utama = SEMUA pemain ori (UID lama, termasuk yang "perbarui"), cadangan = SEMUA 11 pemain BARU (Lončar, César, Peralta M, Barros, Berguinho, Kusnandar, Tanamal, Alfaro, Rasyiq, Maulana, Syafaka) + pemain buatan. Gresik/Persibo (semua pemain baru) → semua di cadangan. Jadi yang membedakan = **pemain baru**, bukan reputasi (H2 poin 57 gugur) dan bukan klub karier saja.
  - players.dat offset 4 (`u4`) ternyata **penunjuk ke player_history.dat** (27,2 MB): nilai ori naik terus mengikuti urutan pemain (0 → 1.327.701), 4.415 pemain ori bernilai 0xFFFFFFFF (tanpa riwayat). Pemain baru menyalin `u4` dari pemain templat → **riwayat karier pemain lain** (1.633 dari 1.633 duplikat). Dugaan: game membaca riwayat (klub/tim terakhir templat) sehingga pemain baru dianggap bukan pemain tim utama.
  - Perbaikan usulan: `u4` pemain baru = 0xFFFFFFFF (pola ori yang sah). Pemain "perbarui" pindah klub tidak terdampak (sudah di tim utama).
- **Staf baru tidak tampil, staf ori tampil** (Kashima 3/4, 1/3, 1/3; manajer ori Persija tampil). Data staf baru: pola people/non_players/coaches/scouts/physios/kontrak sama dengan ori; ada di fmm_people IDN-0/1/2; indeks file peran urut. Beda yang terlihat: kontrak staf baru menyalin byte 26–29 (gaji) dari templat (manajer gaji 1, asisten 1113, scout 2147); people staf baru tanpa bahasa/relasi. Penyebab masih UNKNOWN. Uji pembeda tanpa build baru: buka Staff **Bali United** (punya pelatih ori UID 7410) dan **PSM Makassar** (pelatih ori 7740426) → kalau pelatih ori tampil, masalahnya di record staf BARU.
- **Wajah**: Abanda Rahman = pemain baru (tidak ada di file modder) → tanpa wajah memang. Wajah hanya bisa untuk orang yang ada wajahnya di modder.
- **Logo timnas**: config modder (normal & small) tidak punya timnas sama sekali → modder juga tanpa logo timnas. Opsi: Bacad sediakan gambar, atau Claude cari di internet (mis. Wikipedia/Wikimedia) untuk semua timnas → masuk lewat jalur logo klub (timnas = klub di club.dat, mis. Indonesia UID 113).

### 59. Staf, wajah Abanda Rahman, logo timnas (23 Nov)
- Bacad: Bali United manajer ada + 1 staf tampil; PSM manajer ada tapi staf kosong; Abanda Rahman PUNYA wajah di APK modder; logo timnas: "oke carikan".
- **Staf (dugaan baru, LIKELY)**: Bali = manajer ori + 1 pelatih ori (idx2 142) → tampil. PSM = manajer BARU (tampil!) + pelatih ori 7740426 + 4 pelatih/asisten baru + 1 scout baru → staf kosong, termasuk pelatih ori. Jadi staf baru bukan rusak per record; pola cocok dengan **jumlah staf melebihi slot klub** (Persib: slot 3/3/3 "good facilities", tapi diberi 6 pelatih/asisten + 3 physio + 2 scout; PSM 5 pelatih > 3; Kashima 3 pelatih + 1 asisten = 3/4 tampil). Dugaan: kalau melebihi slot, game membuang semua staf klub itu (manajer terpisah). Manajer Persib kosong: sebab belum jelas (manajer PSM yang juga baru tampil).
  - Perbaikan usulan: batasi staf per klub sesuai slot (pelatih ≤ slot, asisten 1, scout/physio ≤ slot; slot tergantung fasilitas — angka pasti per klub UNKNOWN, pakai batas aman), sisanya jadi staf tanpa klub (tetap ada di bursa).
- **Wajah Abanda Rahman**: people.dat modder yang diterima (samples/mod_lain/db, 165.149 orang) TIDAK berisi Abanda Rahman (dicek nama & tgl lahir 24-08-1990). Jadi modder memasukkan pemainnya lewat data lain (mis. db versi lebih baru / folder Documents). Perlu: people.dat + first/second/common_names.dat dari db yang benar-benar dipakai APK modder (atau dari Documents modder) supaya wajah pemain baru bisa dipetakan.
- **Logo timnas**: akses en.wikipedia.org / commons.wikimedia.org / upload.wikimedia.org DIBLOKIR jaringan sesi (403). Usulan environment baru dengan host itu ditolak di kartu persetujuan → belum bisa diunduh dari sesi ini.

### 60. Analisa lanjut staf, peta wajah v2, cara izinkan domain (23 Nov)
- **Staf (bug mayor, analisa lanjut)**: sebaran staf per klub di ori 27.1.0 (5.800-an klub): pelatih (job 2) hampir selalu ≤ 3 (4 hanya 27 klub; 5–9 hanya 9 klub besar); physio ≤ 3 (>3 hanya 6 klub); scout ≤ 3 (>3 hanya 2 klub); asisten ≤ 2 (3–4 hanya 47). Build kita: Persija 7 pelatih + asisten, Persib 5 + asisten + 3 physio + 2 scout, PSM 4 (1 ori + 3 baru) + asisten + scout. Bacad: Bali (1 pelatih ori) tampil; PSM staf kosong padahal pelatih ori ada; Kashima 3 pelatih + 1 asisten tampil "3/4". → Dugaan kuat: **jumlah pelatih melebihi jatah slot klub** (Persib "good facilities" = 3/3/3) membuat game membuang staf klub itu. Perbaikan usulan: per klub pelatih ≤ 2 + asisten ≤ 1, physio ≤ 2, scout ≤ 2 (SL/CH); LN/L4 masing-masing ≤ 1; sisanya jadi tanpa klub (tetap ada di bursa). Manajer Persib kosong: belum terjelaskan (manajer baru PSM tampil); cek lagi setelah perbaikan.
- **Wajah (saran Bacad: bandingkan UID dan nama)**: ditemukan 2 celah di `map_faces_v2710.py`: (a) 63 orang UID SAMA tapi nama modder lengkap ("Thom Jan Marinus Haye" vs "Thom Haye") → dulu tidak dipetakan; sekarang UID sama + tgl lahir sama → `uid_sama_tgl_lahir` (Haye, Klok, Reijnders, Walsh, Lilipaly, Oratmangoen, dll.). (b) 723 pemain baru: nama kita (≥ 2 kata) semua ada di nama lengkap modder + negara sama + kandidat tunggal → `cocok_kata_nama` (mis. "Uilliam Barros" ⊂ "Uilliam Barros Pereira"; tgl lahir dataset sering salah, mis. Barros 2006 vs 1994). Hasil: wajah 85.069 → **85.855** (+786), tidak ada UID ganda; sisa 246 tidak ketemu. Abanda Rahman tetap tidak ada di people.dat modder (cek nama & tgl lahir). `peta_aset_27.1.0_v2.csv` (112.759 baris) → dipakai ulang di tab Wajah & logo (tidak perlu build db baru).
- Cara izinkan domain (untuk logo timnas): pengaturan environment sesi (menu environment di judul sesi → Edit → Network access → Allowed domains: en.wikipedia.org, commons.wikimedia.org, upload.wikimedia.org; centang "Allow package managers" tetap).

### 61. Staf muncul di Staff Search (dengan klub) tapi tidak di halaman Staff klub (23 Nov)
- Screenshot Bacad: Staff Search menampilkan staf baru dengan klubnya (Persib: physio Benidektus, Wira, Geraldo; scout Atreeyu, Ahmed El Wardani; Persija, Persik, PSS, Persebaya, dll.), tapi Persib Staff = 0/3, 0/3, 0/3. Header Staff Search klub Persibo: Coaches 0/2, Scouts 0/1, Physios 0/1. Dugaan Bacad: karena kontrak (seperti pemain yang pindah ke cadangan).
- Analisa: klub di Staff Search berasal dari `people.club_index` (benar). Kontrak staf baru: format, urutan, job, tanggal sama dengan ori; gaji (byte 26) dalam rentang ori (job 2 = 5, asisten 1113, scout 2147, physio 257, manajer 1). UID orang hanya dirujuk people.dat + starting_contracts.dat (dicek di seluruh arsip ori) → tidak ada daftar staf per klub di file lain. player_history.dat merujuk UID klub (Persib 11×) — riwayat pemain, bukan staf.
- **Jatah slot ditemukan**: fasilitas latihan Kashima 15 → pelatih 4, scout 3, physio 3; Persib/Bali/Persija 13 → 3/3/3; Persibo 5 → 2/1/1. Asisten tidak dihitung sebagai pelatih (Kashima 3 pelatih + 1 asisten = "3/4").
- Pola tetap cocok dengan **kelebihan jatah**: klub yang diberi pelatih > jatah (Persib 5 pelatih vs 3, Persija 7 vs 3, PSM 1 ori + 3 baru vs jatah PSM fasilitas 10, Gresik 3 pelatih + asisten vs 2) → SEMUA staf klub itu hilang dari halaman Staff (termasuk pelatih ori PSM), sementara orangnya tetap terikat klub (muncul di Search). Bali (1 pelatih ori, tanpa staf baru) dan Kashima (dalam jatah) normal. Kontrak sebagai penyebab: tidak didukung data (pola kontrak = ori).
- Perbaikan usulan (menunggu "eksekusi"): staf per klub dibatasi jatah menurut fasilitas latihan (≥14: 4/3/3; 10–13: 3/3/3, tapi untuk 10–12 dipakai 2/2/2 karena belum terbukti; ≤9: 2/1/1), pelatih ori ikut dihitung, asisten ≤ 1; sisanya club_index −1 + tanpa kontrak (jadi staf bebas di bursa).

### 62. Koreksi Bacad: jatah Persib = 9 (23 Nov)
- Bacad: jatah Persib 9 (3 pelatih + 3 scout + 3 physio). Data v7 Persib: 5 pelatih (job 2) + 1 asisten + 3 physio + 2 scout = 10 tanpa asisten (11 dengan asisten) → melebihi jatah total 9 dan jatah pelatih 3. Physio (3/3) & scout (2/3) sebenarnya muat, tapi ikut hilang → game tampaknya menolak semua staf klub bila ada yang lewat jatah (per kategori atau total). Perbaikan sama: batasi per kategori sesuai jatah, sehingga total juga ≤ jatah.

### 63. Eksekusi + PENYEBAB SEBENARNYA bug skuad & staf (23 Nov)
- Bacad: izin domain sudah → eksekusi. Permintaan baru aplikasi: di edit klub tampilkan manajer, staf, pemain tim utama & cadangan; klik orang → halaman edit pemain/staf/manajer (dicatat, dikerjakan sesudah build ini).
- **Penyebab sebenarnya (VERIFIED dari db ori)**: record club.dat punya daftar SKUAD (`u16 N + N × i32`) dan 12 SLOT STAF (`12 × i32`) berisi NOMOR URUT orang di people.dat (bukan UID; spesifikasi lama "UID" keliru). Bukti: skuad Persib[0] = 31418 = Thom Haye; slot Bali = 322 = pelatih UID 7410; slot PSM = 8303 = pelatih UID 7740426. Pola slot (5.800 klub ori): 0–3 pelatih (slot 0 umumnya asisten), 4 kosong, 5–7 scout, 8–10 physio, 11 bukan daftar staf. Build kita tidak pernah mengisi daftar ini → pemain baru tidak ada di skuad (masuk cadangan, tim utama diisi pemain buatan), staf baru tidak ada di slot (halaman Staff kosong walau muncul di Staff Search). Dugaan "kelebihan jatah" (poin 59–62) dan u4 (poin 58) hanya faktor sampingan.
- Perbaikan:
  - `scripts/rosters_v2710.py` (dipanggil build): skuad tiap klub = skuad lama − pemain yang pindah + pemain yang sekarang di klub itu; slot staf klub yang stafnya diubah diisi ulang (0–3 asisten+pelatih, 5–7 scout, 8–10 physio). Hasil: skuad 123 klub, slot staf 61 klub. Contoh Persib: skuad 28 (17 lama + 11 baru), slot pelatih 3, scout 2, physio 3.
  - Jatah staf per fasilitas latihan (asisten dihitung sebagai pelatih karena ada di slot 0–3): ≥14 4/3/3, 13 3/3/3, 10–12 2/2/2, ≤9 2/1/1; kelebihan jadi staf bebas (70 orang).
  - `players.dat` u4 pemain baru = 0xFFFFFFFF (tanpa riwayat templat).
  - `libgame.so`: nama Milan/Inter (6 string) → "AC Milan", "Milan", "AC Milan Youth", "Inter", "Inter", "Inter Youth". SHA-256 0e6ec00a…446f.
  - `club.py` menyimpan `o_squad`.
- db **v8**: 184.698.777 byte, SHA-256 0d27a8b4…0a80. sicomps tidak berubah (v4).
- Logo timnas: `scripts/fetch_logo_timnas.py` (badge infobox Wikipedia → thumbnail 360 px → `samples/logo_timnas/<UID>_<negara>.png`, timnas pria & wanita); `build_v2710_logos.py` menerima folder logo tambahan. Wikipedia membatasi IP sesi (HTTP 429, retry-after ±26 dtk) → unduhan berjalan sangat lambat di latar.
- Manajer Persib kosong: manajer tidak ada di slot staf (manajer ori Persija tampil tanpa slot); sebab belum diketahui — cek di uji v8.

### 64. Aplikasi: isi klub + halaman edit orang (permintaan Bacad 23 Nov)
- Permintaan: di edit klub tampil manajer, staf, pemain tim utama & cadangan; ketuk orang → halaman edit pemain/staf/manajer.
- Core (TS, tanpa DOM): `src/core/formats/people/peopleDat.ts` (people.dat: parse/serialize, `withPerson` tambal field tetap-ukuran), `fixedRecords.ts` (players 82 / non_players 39 / starting_contracts 54: baca/tulis CA, PA, 34 atribut, 15 posisi, kaki, tinggi, berat, nomor; staf CA/PA + 25 atribut; kontrak sampai & gaji), `namesDat.ts` (first/second/common_names: nama baru di ujung). Tes `tests/people.test.ts`: round-trip identik (people, players, non_players, kontrak, 3 file nama) + golden terhadap `scripts/people.py` (`scripts/golden/people_json.py`).
- Workspace: `loadPeople`, `roster(klub)` (tim utama = daftar skuad club.dat; cadangan = pemain klub di luar skuad; manajer = kontrak jabatan 16; staf = slot 0–3 / 5–7 / 8–10; staf di luar slot ditandai), `setPersonBasic` (nama, tgl lahir, negara, kepribadian), `setPlayer`, `setNonPlayer`, `setContract`; ikut daftar perubahan & tab Simpan (db_archive).
- UI: kartu klub → "Lihat pemain, manajer & staf" → daftar; ketuk nama → halaman edit (`src/ui/tabs/PeoplePanel.tsx`). Pindah klub & isi daftar skuad belum bisa dari aplikasi (dikerjakan skrip build).
- Tes 118 lulus, lint & build lulus. Belum dicoba di HP.

### 65. Klarifikasi Bacad (23 Nov)
- Yang dimaksud "aplikasi" = aplikasi web kita (PWA editor), bukan editor dalam game (IGE). Fitur poin 64 memang dibuat di aplikasi web kita (tab Klub → kartu klub).

### 66. Permintaan: edit formasi & trainable player traits pelatih/manajer/asisten; pertanyaan slot (23 Nov)
- Screenshot Bacad: Ixsan Fajar Pranoto (Coach, Free Agent, formasi 3-4-3 DM, spesialisasi Attacking, aptitude Poor, trait "Likes To Round Keeper"); Dicky Adithia (Assistant Manager, Free Agent, 4-2-3-1, Attacking, Normal, trait "Places Shots" + "Likes To Try To Beat Offside Trap").
- Analisa field (HYPOTHESIS, 2–3 contoh saja): coaches.dat byte 4 = spesialisasi (3 = Attacking, keduanya 3 ✓); byte 5 cocok dengan aptitude (Dicky 2 = Normal, Ixsan 1 = Poor); byte 6 cocok dengan jumlah trait (2 vs 1). Formasi & ID trait belum ketemu: manajer (tanpa coaches.dat) juga punya formasi → kemungkinan di non_players.dat offset 30–38 (UNKNOWN). Butuh ±10 contoh staf ori (formasi + trait + spesialisasi + aptitude terlihat) untuk memetakan.
- Slot: build v7 TIDAK memasukkan staf ke slot mana pun (semua slot staf klub IDN = −1), bukan salah slot. v8 mengisi menurut jabatan kontrak: Persib slot 0–2 = asisten + 2 pelatih, 5–6 = 2 scout, 8–10 = 3 physio (dicek). Dicky (PSGC) & Ixsan (PSIM) tampil "Free Agent": staf yang tidak ada di slot dilepas game (v7), atau dilepas karena jatah (v8: Ixsan dilepas; Dicky di v8 tetap di PSGC).

### 67. Peta field staf dari 12 profil game (screenshot Bacad 23 Nov)
- Sumber: Maresca, Vitiello, Krücken, Worthington, Baldwin (Man City); Okiwa, Kurimoto, Nagata, Sakamoto, Kurata (Kashima); Jansen, Talan (Bali) + Ixsan & Dicky (staf baru kita).
- **coaches/scouts/physios.dat (7 byte)** — VERIFIED (14 orang cocok): byte 4 = gaya/spesialisasi (pelatih: 2 Defensive, 3 Attacking, 6 Youth; 5 Goalkeeping = dugaan lama; 1/4/7 belum diketahui. Scout: 1 First Team, 3 Youth. Physio: 1 Rehabilitation, 2 Prevention), byte 5 = badge (1 Bronze, 2 Silver, 3 Gold), byte 6 = aptitude (1 Poor, 2 Normal, 3 Natural).
- **Formasi = non_players.dat offset 31/32/33**: 31 Preferred VERIFIED (Maresca 6/6/6 = 4-2-3-1 tiga-tiganya di layar Edit; Okiwa 7/7/7 = 4-2-3-1 DM; Jansen 6/6/6). Kode: 1 = 3-4-3 DM, 2 = 4-1-2-2-1, 6 = 4-2-3-1, 7 = 4-2-3-1 DM, 8 = 4-2-4, 15 = 4-5-1; kode lain di data ori: 0, 12, 14, 16, 17, 18, 19 (nama belum diketahui). 32 = Attacking, 33 = Defensive: LIKELY (kode 8 = 4-2-4 paling sering di 32; 15/16 di 33).
- Atribut staf bernama (offset 15, 19, 21, 22, 23, 25, 29) dicek ulang dengan Maresca: cocok.
- **Trainable player traits**: belum ketemu (bukan di non_players 34–38; Vitiello & Krücken sama-sama "Cross Pitch Passes" tapi byte tidak sama). UNKNOWN — mungkin di bagian lain people.dat atau dibuat game.
- Style & Specialism MANAJER (Attacking/Normal; Professionalism/General): belum ketemu.
- Aplikasi: halaman edit staf ditambah Formasi (Preferred/Attacking/Defensive), Coaching style/Specialism, Badge, Aptitude. Tes 119 lulus.

### 68. Permintaan: semua data pemain & staf bisa diedit; preferred moves & personality pemain; CA ikut naik? (23 Nov)
- Status aplikasi: personality (8 nilai) SUDAH bisa diedit untuk semua orang. Preferred moves (PPM) pemain & trait staf: lokasi di db UNKNOWN → butuh screenshot pemain ori dengan PPM terlihat (±10 pemain, beberapa PPM sama) untuk dipetakan.
- CA: disimpan terpisah (players.dat offset 59). Mengubah atribut TIDAK menaikkan CA otomatis (di db tidak ada hubungan; game memakai nilai CA yang tersimpan). Rumus CA dari atribut di FMM UNKNOWN (kalibrasi_atribut.md belum selesai) → opsi: tombol "perkirakan CA" setelah rumus dikalibrasi.

### 69. Screenshot: daftar formasi, manajer (Flick, Simeone, Mourinho), Kugel, PPM pemain (Lamine Yamal, Pedri, Mbappé) (23 Nov)
- **Daftar formasi lengkap** (urutan layar Edit game) = kode 0–20: 3-4-3, 3-4-3 DM, 4-1-2-2-1, 4-1-4-1, 4-2-1-3, 4-2-2-2, 4-2-3-1, 4-2-3-1 DM, 4-2-4, 4-3-1-2, 4-3-2-1, 4-3-3, 4-4-1-1, 4-4-2, 4-4-2 Diamond, 4-5-1, 5-1-2-2, 5-2-1-2, 5-2-2-1, 5-3-2, 5-4-1. Cocok dengan 6 kode yang sudah terbukti (1, 2, 6, 7, 8, 15) dan Simeone 4-2-4 = 8, Flick/Mourinho 4-2-3-1 = 6 → VERIFIED.
- Coaching style 7 = Fitness (Kugel). 
- **Style & Specialism manajer** (Flick Attacking/Adaptability, Simeone Defensive/Professionalism, Mourinho Normal/Adaptability, Maresca Attacking/Professionalism, Okiwa Attacking/General, Jansen Normal/General): tidak ada byte di non_players yang cocok → LIKELY dihitung game (specialism = atribut tertinggi, mis. Mourinho Adaptability 20; Simeone Professionalism 20). Tidak perlu diedit langsung.
- **Preferred moves (PPM)**: daftar 44 PPM (urutan layar) dicatat. Dicari di players.dat (82 byte: semua offset sudah terpetakan kecuali 70, 71, 73, 78–81 = nol untuk Mbappé yang punya 11 PPM), people.dat (relasi = orang/klub favorit, bukan PPM), dan semua file db yang merujuk Mbappé (players, starting_bans, player_history, starting_injuries, people_to_always_load, kontrak, club, awards) → **tidak ditemukan**. Dugaan: PPM (dan trait pelatih) dibuat game dari atribut/riwayat, atau ada di player_history.dat (format belum dibongkar). UNKNOWN; tidak bisa diedit dulu.
- Aplikasi: pilihan formasi kini 21 nama lengkap; gaya pelatih + Fitness.

### 70. Bongkar player_history.dat (23 Nov) — VERIFIED struktur
- Format: 8 byte kepala (`03 01 74 61 64 2e 01 00`), lalu **indeks 132.495 × 5 byte** (u32 nomor urut people.dat, u8 jumlah entri; urut naik), lalu 8 byte, lalu **1.327.706 entri × 20 byte** (riwayat musim: nomor entri, nomor orang, tahun, klub, main/gol, dst.; arti rinci belum dipetakan). Ukuran pas 27.216.611 byte.
- `players.dat` offset 4 (u4) = posisi awal entri pemain itu di daftar entri (jumlah kumulatif dari indeks): VERIFIED (0, 31, 57, 94 …). Pemain baru kita kini 0xFFFFFFFF (tanpa riwayat) — benar.
- **PPM tidak ada di sini** (entri hanya riwayat musim). `player_types.dat` = 924 record × 7 byte (u32 id, FFFF, u8), hampir kosong — bukan PPM. Kesimpulan: PPM & trait pelatih tidak ada di db_archive yang sudah dibongkar → LIKELY dibuat game saat karier dimulai (dari atribut/posisi), atau di file lain yang belum diketahui.
- Uji pembeda (Bacad): lihat PPM Mbappé/Pedri di 2 karier baru berbeda (atau di game modder). Kalau berbeda → dibuat acak oleh game (tidak bisa diedit dari db); kalau selalu sama → tersimpan di tempat lain.

### 71. Bacad: skip PPM; eksekusi, satu file + cara pasang (23 Nov)
- PPM ditunda (skip).
- Logo timnas: 205 dari 225 timnas (410 PNG: pria + wanita) dari Wikipedia (`scripts/fetch_logo_timnas.py`, cache di samples/logo_timnas). Tanpa logo (tidak ada badge di infobox / unduh gagal 429): Bhutan, Borneo Malay, Cambodia, Chinese Taipei, Crimea, France, Ireland (Pre-1922), Mayotte, Monaco, New Caledonia, Pays Basque, SEA Chinese, Senegal, Singh Indian, Sweden, Syria, Tamil Indian, West Malay, Zambia, Zimbabwe.
- pictures_logos.fmf build: 23 logo klub + 410 logo timnas = 433, 37.675.132 byte, SHA-256 fbce60e0…613f (belum digabung wajah modder).
- Kiriman satu file `build_27.1.0_mod_v8.zip` (127,8 MB): db v8 (0d27a8b4…), sicomps v4 (1a05f9d8…), pictures_logos (fbce60e0…), libgame v2 (0e6ec00a…), peta_aset_27.1.0_v2.csv, SHA256.txt, LANGKAH_BUILD_27.1.0.md (ditulis ulang), CEKLIST_UJI_27.1.0.md.

### 72. Uji musim 1 (3 Feb 2027) + permintaan baru (24 Nov)
- **Bug: fase 8 besar Liga Nusantara** — jadwal tampil "Liga Nusantara Group A/B", diklik → macet. Struktur: kompetisi induk 41042746 stage 0 = grup 2×4 (ntms 8, ngps 2) yang diisi dari 3 kompetisi anak (strq 2000700101–103), stage 1 = gugur (playoff peringkat 3 + final; promosi 3 klub ke Championship: 2 finalis + pemenang playoff). Pola "grup di induk diisi dari anak" langka di ori (hanya swe_second_2018, swe_u19, rom_third). Beda dengan pola ori: stage kita punya rank[4] (team/crk/hgrk/lwrk), hdst True, lgrl, pwin/pdrw/pdef, tppr. gpdt kosong dan stnm tidak ada = umum di ori (bukan penyebab). Penyebab pasti UNKNOWN. Championship: induk = gugur saja (tanpa grup) → kemungkinan tidak kena.
- **Bug staf**: semua staf baru sama (1 templat per jabatan) → formasi 3-4-3 DM, Attacking, Poor, Bronze untuk semua. Staf perempuan (Hilda Khoirun Nisa) jadi pria. Staf asing (Shin Sang-gyu, Kim Dong-ki, dll.) jadi Indonesia: 214 staf dataset tanpa kolom negara → default IDN.
- Temuan: **jenis kelamin = people.dat flags3 byte 0** (1 = perempuan; 374/399 orang di klub wanita ori, pria 0) dan staff_extra byte 0 (0102/0103 di klub wanita vs 0001). LIKELY.
- Perbaikan (build v9, sedang dikerjakan): `build_staff_v2710.py` memakai KUMPULAN templat staf asli negara Asia per jabatan (dipilih hash nama) → atribut/formasi/gaya/badge/aptitude bervariasi; perempuan (Hilda + kolom jenis_kelamin=P) → flags3[0]=1, staff_extra[0]=1; negara kosong → `scripts/fetch_staf_negara.py` (flagicon di halaman Wikipedia klub) → data/staf_negara_wikipedia.csv.
- **Fasilitas** (permintaan Bacad): `apply_facilities` — Persib, Persija, Persebaya, Bali United, Dewa United = Superb (19; Milan 19/19 tampil Superb), SL lain minimal Good (14, dugaan pita), kasta bawah minimal Average (10, dugaan pita). Jatah staf ikut naik (≥14: pelatih 4, scout 3, physio 3).

### 73. Mitchell Baker & pemain luar negeri baru (24 Nov)
- Bacad: Mitchell Baker belum masuk. Penyebab: build 27.1.0 belum memakai data/pemain_indonesia_luar_negeri.csv (9 orang di_database = tidak).
- `build_people_v2710.py`: pemain luar negeri baru ditambah ke klub luar lewat peta UID manual (`ABROAD_CLUB_UID`): Mitchell Baker → Colorado Rapids (1903), Yohanes Kandaimu → Kelantan The Real Warriors (23502547), Abdurrahman Iwan Kuswanto → Al-Wakrah (135411), Zinaedin Ardiansyah → Sydney FC (1300490). Kemampuan = perkiraan setara pemain lokal BRI Super League bernilai median. Dilewati (klub tidak ada/tidak pasti di db): Welber Jardim (São Paulo — hanya ada "SPFC" tanpa liga), Muhammad Misbah & Reycredo Bukit (Águilas FC Spanyol), Sulthan Zaky & Givary Lotra (Moi Kampong Dewa). UID staf ikut bergeser → sicomps dibangun ulang.

### 74. Keputusan Bacad + build v9 (24 Nov)
- Bacad: Welber Jardim tetap ke "SPFC" (tanpa liga); klub yang tidak ada → klub lain berkompetisi (Misbah & Bukit → U. Murcia, Segunda Federación; Zaky & Lotra → Kagoshima United, J3). 9/9 pemain luar negeri masuk.
- 8 besar Liga Nusantara tetap 2 grup × 4 + klasemen harus muncul → `build_v2710_sicomps.py`: stage 0 diberi nama (stnm 177) dan field khas stage liga (hdst, lgrl, pris, fxor) dibuang; XSvC 3 → 4. HYPOTHESIS, cek di game.
- Award liga per kasta (bukan per grup): BRI SL (K League 1 + Manager of the Month), Pegadaian Championship induk (J2 + Manager of the Month), Liga Nusantara induk (J3 + Manager of the Month); Manager of the Month dari templat Premier League (benua diganti Asia). Total 28 award (dulu 44 per grup).
- Wikipedia dihentikan; kebangsaan & jenis kelamin staf ditebak dari nama → `data/staf_negara_nama.csv` (IDN 136, BRA 25, ESP 11, POR 10, KOR 9, NED 5, CRO 5, SRB 4, BIH 3, ENG 2, ITA/MNE/EGY/MAS 1; perempuan: Hilda Khoirun Nisa, Puspa Adelia, Lintang A.A. Handayani). Johnny Jansen & Jeffrey Talan kini cocok dengan orang ori (bukan orang baru).
- Staf baru dari kumpulan templat Asia: formasi beragam (8, 6, 2, 0, 7, 15 …), gaya beragam (3, 6, 5, 1, 2, 7), badge 1/2/3.
- Fasilitas: Persib/Persija/Persebaya/Bali/Dewa 19/19, SL ≥ 14, kasta bawah ≥ 10. Jatah staf: 89 dilepas (asisten kini dihitung di slot pelatih).
- Peta aset v3 (UID staf bergeser): wajah 85.854.
- Kiriman `build_27.1.0_mod_v9.zip` (127,8 MB): db v9 9bb56f0d…0ef0, sicomps v5 89b53512…bfaf, pictures_logos fbce60e0…, libgame v2 0e6ec00a…, peta_aset_27.1.0_v3.csv, panduan, ceklist.

### 75. Logo Gresik & Liga Nusantara, timnas, work permit (24 Nov)
- Logo dari Bacad: data/logo_klub/2000700017_Gresik_United_FC.png; data/logo_kompetisi/<UID>_Liga_Nusantara.png untuk 41042746 + Grup A/B/C (2000700101–103). `build_v2710_logos.py` kini juga memasang logo kompetisi (folder comps, config comp/<UID>/logo|icon). pictures_logos 434 logo klub/timnas + 4 kompetisi, SHA-256 27666428…bc52.
- Timnas Indonesia (klub UID 113): reputasi 4150 → 9150 (Worldwide, angka Man City). Fasilitas TIDAK diubah: semua timnas ori (England, Japan, Brazil, France, Indonesia) bernilai 255/255 → field tidak dipakai untuk timnas. Staf timnas "sesuai real": belum — butuh daftar nama & jabatan dari Bacad (tidak dikarang).
- **Work permit (analisa)**: nation_idn_rules `wkpm` KOSONG (hanya id) — sama dengan Spanyol, Jerman, Italia, Prancis, China, India, Singapura, dll. (39 negara); aturan izin kerja berisi hanya di 12 negara (mis. Inggris: wopm/wtpm/appe). Jadi Indonesia TIDAK punya aturan work permit; aturan transfer `trrl` Indonesia = Malaysia (natr True, cnem 5, trma 30, trpr 50). Sulit beli pemain asing kemungkinan bukan karena work permit → perlu screenshot pesan penolakan (mis. pemain tidak mau, gaji, kuota asing, atau "work permit" dari negara lain).
- Kiriman `build_27.1.0_mod_v10.zip`: db v10 309a2601…92e7, sicomps v5 (tetap), pictures_logos 27666428…, libgame v2, peta_aset v3.

### 76. Staf timnas Indonesia + PENYEBAB manajer Persib kosong (24 Nov)
- Bacad: fasilitas timnas & work permit di-skip. Data staf timnas (era John Herdman) → `data/staf_timnas_indonesia.csv` (12 orang; Sports Science & Sports Dietician dipetakan ke physio; Emilia Achmadi perempuan).
- **Temuan (VERIFIED)**: record club.dat field `a1` (dulu tak bernama) = **manajer** (nomor urut people.dat); `capt` = kapten. Indonesia a1 = John Herdman; Persib a1 = −1 → itulah sebab manajer Persib kosong di game. Staf timnas di ori TIDAK punya klub (club_index −1) dan TIDAK punya kontrak; hanya dirujuk slot staf + a1 record timnas (England: 4 pelatih, 1 scout, 3 physio di slot).
- Perbaikan: `rosters_v2710.py` mengisi a1 klub dengan orang berjabatan manajer (16) di klub itu bila a1 kosong/bukan manajer/beda klub (56 klub; Persib = Igor Tolić, PSM = Darije Kalezić, Bali = Johnny Jansen, Persebaya = Bernardo Tavares). Timnas: a1 = Herdman; slot pelatih (4) = Grayson, Nova Arianto, Kostolansky (kiper), Meylan (fisik); scout = Dzikry Lazuardi; physio = Valdano, Emilia. Vitória, Dickman, van Rensburg, Sofie Imam Faizal tidak dapat slot (maks 4 pelatih). Staf timnas: club_index −1, tanpa kontrak (pola ori); dikecualikan dari jatah staf klub.
- sicomps v6: fmm_people + semua orang baru (≥ 2.100.000.001) supaya staf timnas asing ikut dimuat (12.952).
- `build_27.1.0_mod_v11.zip`: db v11 b24b7f54…bcff, sicomps v6 c82dadda…07f1, pictures_logos 27666428…, libgame v2, peta_aset v3.

### 77. Koreksi staf timnas + analisa config logo modder R7 (24 Nov)
- Bacad: Simon Grayson & Nova Arianto = asisten manajer; Sofie Imam Faizal = physio. Timnas: slot pelatih 0–1 = Grayson, Nova (asisten), 2 = Kostolansky, 3 = Meylan; physio 3 = Sofie, Valdano, Emilia. (Staf timnas tanpa kontrak seperti ori → jabatan di layar game mungkin ditentukan posisi slot; slot 0 di ori umumnya asisten.)
- **Config R7 (zip Bacad, 3 file XML, 2023, pola FM PC "fmXML")**: hanya peta, tanpa gambar. clubs 21.351 baris `club/<UID>/logo`, comps 1.375 `comp/<UID>/logo`, nations 240 `team/<UID>/logo` (mis. Indonesia 113, England 765). Temuan penting: logo TIMNAS dipetakan ke `graphics/pictures/team/<UID>/…`, bukan `club/`. pictures_logos ori 27.1.0 tidak punya folder nations. Build v12: logo timnas kita dipetakan dua-duanya (`club/<UID>` dan `team/<UID>`) ke PNG yang sama. HYPOTHESIS — cek mana yang tampil.
- `build_27.1.0_mod_v12.zip`: db v12 1fa469d9…c0ef, sicomps v6 (tetap), pictures_logos 76eb0aa4…03be5, libgame v2, peta_aset v3.

### 78. Award mingguan/bulanan tidak muncul (24 Nov)
- Bacad (uji v9–v12): award mingguan & bulanan pemain dan Manager of the Month tidak muncul; tabel award tiap grup kosong.
- Analisa: v9 memindah SEMUA award Championship & Liga Nusantara ke kompetisi INDUK, padahal laga liga dimainkan di kompetisi GRUP → award berkala tidak pernah terisi. Struktur ekor award Manager of the Month sama di semua negara (tidak ada pengunci benua).
- Perbaikan `add_awards_v2710.py`: award berkala (frekuensi 1 mingguan, 2 bulanan: Team of the Week, Monthly MVP, Manager of the Month) di tiap grup (Barat, Timur, Grup A/B/C); award tahunan (Best Eleven, MVP, Top Goalscorer, Manager of the Year) di induk = per kasta. BRI SL tetap (K League 1 + Manager of the Month). Total 37 award.
- `build_27.1.0_mod_v13.zip`: db v13 d28d27dc…d999, sisanya sama dengan v12.

### 79. Cek award SL & Championship; update dari APK v12 (24 Nov)
- Dicek di data db v13 (awards.dat): 37 award Indonesia, semua benua Asia (1), negara 58, index kompetisi benar. BRI SL: Player of the Month (bulanan), Best 11 of the Round (mingguan), Manager of the Month (bulanan, subjek manajer), 5 tahunan. Championship: tahunan di induk; Team of the Week, Monthly MVP, Manager of the Month di Grup Barat & Timur. Pola sama dengan award ori K League 1 (benua 1). Tampil atau tidaknya harus dicek di game.
- Bacad ingin update dari APK v12 tanpa gabung ulang wajah/logo modder → v13 hanya mengubah db: kiriman `patch_v13_db.zip` (db v13 + `docs/UPDATE_DARI_APK_SEBELUMNYA.md`). Mulai sekarang perubahan dikirim sebagai patch berisi file yang berubah saja.

### 80. Uji v13: Bali United terbelah, board Liga Nusantara (25 Nov)
- Bacad (karier Gresik, v13 via patch di APK v12): Liga Nusantara **lolos grup → 8 besar → menang playoff → promosi ke Championship** (macet 8 besar poin 74 tidak muncul lagi → perbaikan stage 0 sicomps v6 LIKELY berhasil).
- **Bug 1 (major)**: sebagian besar pemain Bali United ada di "Bali United (Wmn)" (contoh Brandon Wilson), yang main di BRI SL hanya tim pria (10 pemain). Sebab (VERIFIED di data): `data/klub_indonesia.csv` punya 2 baris `klub_data` "Bali United FC" — BRI SL uid 7742801 (club 5899) dan baris "Dikeluarkan" uid 2000340112 (club 17016 = Bali United Women, div −1). `build_people_v2710.build` mengisi `club_map` baris demi baris → baris kedua menimpa → 30 pemain + staf Bali dipindah ke tim wanita. Perbaikan: baris pertama menang (baris berikutnya dengan `klub_data` sama dilewati). Hasil db v14: club 5899 = 32 pemain + 6 staf, club 17016 kosong (sama dengan ori). Duplikat lain di CSV hanya "Indonesia" (sekarang 113 = timnas).
- **Bug 2 (board)**: penilaian Competitions memakai "Liga Nusantara Grup B" ("only won promotion from the Grup B"), bukan Liga Nusantara keseluruhan. Sebab: board menilai kompetisi DIVISI klub di club.dat (`div`), dan klub Liga Nusantara menunjuk ke kompetisi grup karena grup mengambil peserta dari divisi klub (`cmps` = 2000700101/2/3). Pola ori sama: Chinese League 2 North/South dan NPL Australia (klub di kompetisi grup). Pola klub-di-induk ada (J3 + Eastern/Western Block, A-League Regular Season/Finals), tapi butuh susunan ulang Liga Nusantara jadi satu kompetisi dengan fase grup di induk (jenis yang dulu macet) → TIDAK dikerjakan sekarang (risiko macet lagi). Dampaknya hanya nilai board, bukan promosi.
- Kiriman `patch_v14_db.zip`: db v14 a59b20f3…c2ac (hanya db berubah).

### 81. Sistem Championship, 2 putaran, pola liga bergrup di ori (25 Nov)
- Sistem Championship (aturan B7b di sicomps v6, `comp_idn_league_two_1442` + `_groups_1442`): Grup Barat & Timur 10 klub; juara grup → promosi + Champions Playoff (DBID 142, 1 laga, penentu juara); peringkat 2 Barat vs 2 Timur → Promotion Playoff (117), pemenang promosi; juru kunci tiap grup degradasi langsung; peringkat 9 Barat vs 9 Timur → Relegation Playoff (111), yang kalah degradasi. Total promosi 3, degradasi 3.
- Bacad: grup Championship jadi **2 putaran** (dulu `nrds` 3 = 27 laga). `build_v2710_sicomps.py`: `comp_idn_league_two_groups_1442` nrds 3 → 2, `sche[0].nmdt` 27 → 18, XSvC 1 → 2 (+ baris comps.txt). Rumus nmdt = (tim − 1) × putaran (tim ganjil: tim × putaran) dicocokkan dengan liga ori (10 tim × 4 putaran = 36; LN 7 tim × 2 = 14).
- sicomps v7 36c85924…41dc (dibangun dari db v14). Kiriman `patch_v15_sicomps.zip` (hanya sicomps).
- Board: pola ori liga bergrup (VERIFIED di club.dat/competition.dat 27.1.0): (a) klub terdaftar di kompetisi GRUP — Chinese League 2 North/South, NPL Australia per negara bagian, Victorian State League — sama dengan Championship/Liga Nusantara kita, jadi board ori juga menilai grup; (b) klub terdaftar di kompetisi INDUK, fase di dalam induk — J3 (East/West Block), A-League (Regular Season/Finals), J2/J3 musim spesial 2026 (stage 0 = fase grup `type 2`, `ngps 4`, mengambil tim dari J2 & J3). Pola (b) bisa membuat board menilai liga keseluruhan, tapi pembagian grup diatur game (bukan Barat/Timur pilihan kita — HYPOTHESIS, arti `grrl` UNKNOWN) dan award berkala per grup hilang. Belum dikerjakan; menunggu keputusan Bacad.

### 82. Opsi liga bergrup sebagai satu kesatuan (25 Nov)
- Bacad: Championship & Liga Nusantara harus satu kesatuan (board & award satu kompetisi), struktur grup tetap.
- Bukti ori (VERIFIED, `comp_jpn_first_2026_special_0.dbc`): J1 musim spesial 2026 = SATU kompetisi (DBID 102428, klub terdaftar di J1), stage 0 = fase grup `type 2`, `ngps 2` (Grup Timur/Barat), `grrl 8192`, 20 tim, 2 putaran; stage 1 = playoff antar grup per posisi (nama Group A/B DBID 76/77). Pola sama di J2/J3 spesial (`ngps 4`, 40 tim). Arti `grrl 8192` UNKNOWN (dugaan: pembagian menurut wilayah, karena format asli J-League 2026 regional). Kompetisi spesial ini `type 4` (dugaan: satu musim saja) — liga kita tetap `type 1`.
- Opsi yang ditawarkan: (1) pola J1 2026 (grup di dalam induk); (2) tetap seperti sekarang; (3) satu tabel tanpa grup. Menunggu pilihan Bacad.

### 83. Championship & Liga Nusantara satu kompetisi — build v16 (25 Nov)
- Bacad memilih opsi 1 (pola J1 2026), langsung untuk Championship DAN Liga Nusantara, dalam satu zip build.
- Temuan baru: sicomps ORI 27.1.0 sudah punya `comp_idn_league_two_1442` versi SI = Championship SATU kompetisi dengan fase grup di dalamnya (relr/prmr/tppr/btpr/qurl di stage fase grup). B7b menggantinya dengan pola induk + kompetisi grup. Pola Brasil Série C 21 tim: `grrl 8192` + `crl2` region→grup; Asian Cup: `exfp` peringkat-3 terbaik. Detail: `research/format_specs/comps_dbc.md`.
- Pembagian grup menurut provinsi (crl2) TIDAK bisa meniru Barat/Timur & A/B/C kita (Jawa Tengah ada di 2 grup Championship; Jateng & Jatim di 2 grup LN) → dipakai pembagian otomatis game (`grrl 8192` tanpa `crl2`, seperti J1 2026). Grup tidak lagi bernama Barat/Timur.
- `scripts/unify_idn_leagues_v2710.py` (dipanggil `build_v2710_sicomps.py`):
  - Championship: stage 0 fase grup 2 × 10 (2 putaran, 18 laga, 12 Sep–1 Mei); juara grup → Champions Playoff (142) + promosi; peringkat 2 → Promotion Playoff (117); peringkat 9 → Relegation Playoff (111, stage 2); juru kunci tiap grup degradasi (relr 1, total 3); promosi 3.
  - Liga Nusantara: stage 0 fase grup 3 grup / 23 klub (2 putaran, 7 Nov–13 Feb); 2 teratas tiap grup + 2 peringkat-3 terbaik (`exfp`) → 8 besar 2 × 4 (stage 1, sama dengan v13 yang sudah jalan) → final & perebutan tempat 3 (stage 2); 3 promosi. Sebelumnya: A 2 teratas, B/C 3 teratas.
  - Field stage liga yang tidak ada di stage fase grup mana pun dibuang (edtv, pspl, shsn); subr 61; poin 3/1/0.
  - Tanggal fase grup ditambahkan ke fxds induk (in_1 20/21), awal & akhir musim dari file grup. Liga cadangan (tanggal dari Grup Barat) dan Piala Indonesia (peserta per kompetisi grup) dialihkan ke induk; `retm` grup dibuang. 3 file grup dibuang dari comps.dbc & comps.txt.
- `build_v2710_db.py`: 43 klub Championship & Liga Nusantara: `div` dan divisi musim lalu → kompetisi induk. Kompetisi grup tetap di competition.dat tanpa klub (seperti J3 Eastern/Western Block di ori).
- `add_awards_v2710.py`: semua award liga di kompetisi induk (Championship 7, Liga Nusantara 7 termasuk Team of the Week, Monthly MVP, Manager of the Month); total 28.
- HYPOTHESIS (cek di game): fase grup tampil & jalan, pembagian grup wajar (wilayah), 8 besar terisi 8 tim, playoff/promosi/degradasi, board & award per liga, musim 2 (klub promosi/degradasi masuk liga baru).
- `build_27.1.0_mod_v16.zip`: db v16 7e0a640f…36bf, sicomps v8 bbd23b5f…bda (libgame & pictures_logos tidak berubah).

### 84. v16: Championship & Liga Nusantara hilang dari Domestic Competitions → v17 (25 Nov)
- Bacad (karier baru v16, 7 Agu 2026): Domestic Competitions Indonesia hanya BRI Super League, Piala Indonesia, Piala Liga, Indonesian Reserves Group 1–3. Championship & Liga Nusantara tidak ada.
- Sebab (VERIFIED di data): header dbc byte 0 = `ftye` di SEMUA 1.278 file ori (1/1, 3/3, 2/2, 10/10, …). `unify_idn_leagues_v2710` mengganti `ftye` 3 → 1 tapi header tetap `03010000` → file tidak cocok → game tidak memuat kedua liga. Selain itu `nation_idn_comps` `dvlv` masih memberi `nccc` (jumlah anak 2/3) padahal kompetisi tunggal di ori (Championship SI, J1/J2/J3) tanpa `nccc`.
- Perbaikan: header → `01010000`; `nccc` dibuang untuk Championship & Liga Nusantara; XSvC dinaikkan +2 (beda dari v16 yang sudah terpasang). Cek otomatis: tidak ada file dengan header ≠ ftye.
- `patch_v17_sicomps.zip`: hanya sicomps v9 (fe9fdbfa…). db tetap v16.

### 85. v17 masih tanpa Championship & Liga Nusantara; fixture kosong, Division macet → v18 (25 Nov)
- Bacad (v17, karier Gresik): Domestic Competitions sama (tanpa Championship & Liga Nusantara), jadwal klub hanya Friendly, menu Competitions → Division langsung macet. Artinya kedua liga ada di database (klub terdaftar) tapi aturannya tidak pernah jalan.
- Analisa (VERIFIED di data ori, sebab di game HYPOTHESIS): dari semua file ori dengan fase grup di stage 0 yang memakai tim divisi (`tems id 1`), liga senior biasa (`type 1`: bra_nat_third_1439, bra_nat_third_21_teams, uru_second_1440, usa_mls_1443, Championship ori SI) SELALU `strq` kosong dan `tems` = {id 1} tanpa comp, dengan `ngrt` (tim per grup). Pola J1 2026 yang dipakai v16/v17 (`strq` → kompetisi sendiri `orss True`, `tems` + comp, `grrl 8192`) hanya ada di kompetisi SPESIAL `type 4` (J1/J2-J3 2026). Dugaan: stage 0 menunggu syarat dari dirinya sendiri → liga tidak pernah mulai.
- Perbaikan `unify_idn_leagues_v2710.group_stage`: `strq` kosong, `tems` [{id 1}], `grrl 0` (pola bra_nat_third; 8192 tanpa crl2 hanya di piala/spesial), `ngrt` 10 (Championship) / 8 (Liga Nusantara). XSvC +3 dari v15.
- `patch_v18_sicomps.zip`: hanya sicomps v10 9df79339…5943. db tetap v16.

### 86. Pertanyaan Bacad: pembagian grup bisa diatur? musim berikutnya? (25 Nov)
- Riwayat (panduan induk §9): B4 = liga satu kompetisi dengan grup → grup diundi acak; B4b = `crgt`/`gptm` 2026 → grup benar tapi semua tabel tampil sebagai grup 1; B5 = hanya Super League muncul (sama dengan gejala v16/v17); B5b = induk + anak (dipakai sampai v15).
- Pilihan pembagian (ori): (a) `gptm` = isi grup musim pertama saja (B4b: bug tabel); (b) `grrl 8192` + `crl2` = grup menurut provinsi, sama tiap musim, klub promosi/degradasi ikut provinsinya (pembagian sekarang tidak bisa persis karena Jateng/Jatim ada di 2 grup; ukuran grup bisa tidak seimbang); (c) pola MLS (`gnty 7`, `grrl 2304`, `gptm` per grup) = konferensi tetap tiap musim — arti bit HYPOTHESIS, belum pernah diuji.
- v18 (`grrl 0`): dugaan grup diundi ulang tiap musim untuk SEMUA klub.
- Award & board: sudah diubah di data (db v16: klub di kompetisi induk, award di induk) — terbukti hanya kalau v18 jalan.
- Saran: uji v18 dulu; kalau jalan, v19 mencoba pembagian tetap (c, cadangan b).

### 87. v18: Championship muncul, Liga Nusantara belum → v19 (25 Nov)
- Bacad (v18): Domestic Competitions berisi **Pegadaian Championship** (juara bertahan Persijap) — pola liga biasa (strq kosong, tems id 1) jalan untuk Championship (20 klub, 2 × 10). **Liga Nusantara tidak muncul**.
- Analisa (VERIFIED di data ori): semua fase grup ori dengan grup tidak sama besar (bra_nat_third_21 11+10, inter_u20_africa 5+4+4, col_u18, sco_league_cup, irl_u19_elite …) memakai `ngrt` stage = grup TERKECIL + `gpdt` per grup {gpid, ngrt, rank, sche[]}. v18 memberi Liga Nusantara `ngrt 8` tanpa gpdt (8 × 3 = 24 ≠ 23 klub) → dugaan ditolak.
- Perbaikan: Liga Nusantara `ngrt 7` + gpdt [8, 8, 7]. Championship tidak berubah (selain XSvC). XSvC +4.
- `patch_v19_sicomps.zip`: hanya sicomps v11 3421b5c5…707b.

### 88. Penentuan grup: tanpa provinsi (25 Nov)
- Bacad: urutan ukuran Liga Nusantara 7/8/8 (A = 7); minta grup ditentukan; benar bahwa MLS tanpa promosi/degradasi (konferensi tetap karena peserta tetap) → pola MLS tidak dipakai.
- Diperiksa: Série C Brasil 21 tim (`crl2`) = daftar provinsi → grup dengan bobot `in_1` (1000, 900, …; dugaan urutan prioritas saat grup penuh). Bacad MENOLAK pembagian per provinsi (khawatir kacau kalau provinsi sama tapi slot penuh) → tidak dipakai.
- Sisa pilihan: (1) undian tiap musim (v19 sekarang); (2) `crgt`/`gptm` = isi grup per klub, hanya musim pertama (tahun 2026), musim berikutnya diundi — di B4b grup benar tapi semua tabel tampil sebagai grup 1 (panduan induk §6.3: bug pola satu kompetisi bergrup); (3) kembali ke v15 (grup = kompetisi terpisah, isi tetap tiap musim, board & award per grup).
- Peringatan: bug "semua tabel = grup 1" (B4/B4b) bisa juga muncul di v19 → perlu dilihat di uji v19.
- Menunggu: hasil uji v19 + pilihan Bacad.

### 89. Pilihan 2: isi grup musim pertama ditentukan per klub — v20 (25 Nov)
- Bacad memilih pilihan 2 untuk Pegadaian Championship DAN Liga Nusantara: musim pertama isi grup sesuai daftar kita, musim berikutnya diundi game.
- Pola ori (VERIFIED isi file): `gptm` di stage fase grup = [{gpid, year 2026, team {id 'team', Ttea (uid<<32)|uid, DBID}, UGGT True}] — comp_wc_world_cup_2026_1441 (undian Piala Dunia), inter_uefa_nations_league_1441. `crgt` tidak dipakai (tim berasal dari divisi, `tems id 1`).
- `build_v2710_db.py` menulis `kerja/grup_awal.json` (induk → kompetisi grup lama → UID klub; db tidak berubah, SHA tetap v16). `unify_idn_leagues_v2710.group_stage`: ukuran grup dari daftar ini; `gptm` ditambahkan.
  - Championship: grup 0 = Barat (PSMS, PSIS, Persiraja, Semen Padang, Persiku, PSPS, PSGC, Adhyaksa, Sumsel Utd, Persikad), grup 1 = Timur (Persipura, Deltras, Barito, Persis, Persiba, Persela, PSBS, Kendal, RANS, De Red).
  - Liga Nusantara: urutan ukuran 7/8/8 (permintaan Bacad): grup 0 = A (7), grup 1 = B (8, termasuk Gresik), grup 2 = C (8). `ngrt 7`, gpdt [7, 8, 8].
- Risiko: B4b dulu (crgt+gptm) isi grup benar tapi semua tabel tampil sebagai grup 1. XSvC +5.
- `patch_v20_sicomps.zip`: hanya sicomps v12 e9ca6da8…2d5. db tetap v16.

### 90. Permintaan IGE sendiri (24 Des)
- Bacad: ingin IGE buatan sendiri (bukan bawaan game) untuk karier yang sedang berjalan: edit semua stat pemain & pelatih yang tidak bisa diedit IGE bawaan (Injury Proneness, berat badan, semua detail), membuka fitur terkunci (manager/tactical title seperti Master of the Dark Arts, The Professor, Entertainer; Unlockables: Remove Loan Restrictions, Abolish Work Permits, Rich Benefactor, Become Unsackable).
- Status bukti: aplikasi sudah bisa mengedit SEMUA field players.dat (27 atribut + 7 kiper, Injury Proneness, tinggi, berat, personality, posisi, kaki, CA/PA, reputasi) dan atribut staf/non_players di DATABASE — berlaku untuk karier BARU. Untuk karier yang sedang berjalan (file save) dan untuk unlockables/title (file profil/pengaturan) belum ada satu pun file contoh atau riset format (grep repo: nol). Tidak bisa dikerjakan tanpa bukti (aturan 8).
- Dibutuhkan dari Bacad: isi folder data game di HP (daftar file + ukuran), 1 file save karier, dan pasangan sebelum/sesudah (1 perubahan saja per pasang): (a) satu atribut pemain diubah lewat IGE bawaan, (b) satu atribut pelatih, (c) title/unlockable berubah. Kalau file save terenkripsi/terkompresi dengan kunci di libgame, perlu riset tambahan; bisa juga tidak mungkin.

### 91. Akses langsung ke HP lewat Termux? (24 Des)
- Bacad ingin Claude mengedit file save langsung di HP (Termux). Sesi ini di cloud: hanya bisa memakai folder di perangkat Bacad yang dibagikan lewat Remote Control (`claude remote-control` / aplikasi Claude Desktop); saat ini belum ada folder terhubung. Claude Code di Termux (Android) belum tentu didukung — perlu dicoba. Batasan Android 11+: Termux tidak bisa membaca `Android/data/<paket>` tanpa root/Shizuku → file save disalin dulu ke folder bersama (mis. `Download/fmm_save`) dengan MT Manager, lalu disalin balik setelah diedit. Alternatif pasti jalan: kirim zip file save.

- Uji Termux (24 Des): Node 26.3.1 + npm 11.17 terpasang; `@anthropic-ai/claude-code@2.1.358` → install.cjs: "Native binaries for linux-arm64-android are not available" (tersedia: darwin, linux-x64/arm64, linux musl, win32). Claude Code TIDAK jalan langsung di Termux. Sisa cara: Linux di dalam Termux (proot-distro, belum dicoba) atau kirim zip file save.

- Lanjutan 24 Des: Claude Code 2.1.358 jalan di Ubuntu proot-distro di Termux (pemasang native linux-arm64), login berhasil, `claude remote-control` di `/sdcard/Download/fmm_save` → "Connected · localhost-soft-penguin". Folder save berisi `Football Manager 27 Mobile/`. Tetapi sesi cloud ini TIDAK melihat folder itu (list_computer_folders kosong; ListAgents kosong): Remote Control dari CLI belum tentu ditawarkan ke sesi cloud. Jalan keluar: (1) buka sesi di HP lewat tab Code aplikasi Claude (lingkungan localhost-soft-penguin) dengan catatan serah terima; (2) zip folder save dan kirim ke sesi ini (dipakai untuk riset format).

### 92. Save karier .fms terbaca (24 Des)
- Bacad mengirim `fmm_save_1.fms` (72,5 MB; folder save `Football Manager 27 Mobile/games/export_career_1`, 4 file .fms). Tidak terenkripsi; tabel orang (42.094) & pemain (35.057) memakai format people.dat/players.dat. Detail: `research/format_specs/save_fms.md`, skrip `scripts/save/riset_save_fms.py`.
- Bacad: HP belum root, enggan pakai MT Manager + Shizuku → profil/unlockables tidak bisa dibaca langsung; jalur unlock = tambal `libgame.so`. File libgame.so dari APK sudah pernah dikirim, tetapi container sesi diganti (samples/ hilang) → perlu dikirim ulang.

- libgame.so v20 diterima ulang (SHA 0e6ec00a…446f = libgame v2 kita). Ditemukan nama data `unlockables` & `manager_titles/*_milestones` (.json) → kemungkinan syarat unlock di file data aset APK. Diminta: daftar isi APK.

- Daftar isi APK v18_sign (4.710 file, 3,79 GB) diterima. Kandidat data unlock/title di `assets/data/game/`: `manager_titles.fmf` (39.282), `settings.fmf` (14.105), `services.fmf` (30.139; libgame: "services/achievements"), `config.fmf` (2.391.059), `achievements.fmf` (3.695.581). Diminta 5 file itu.

### 93. Title manajer & Unlockables dibongkar (24 Des)
- `data_unlock.zip` (manager_titles/settings/services/config/achievements.fmf) diterima. Title manajer diatur JSON di `manager_titles.fmf`; Unlockables = produk pembelian dalam aplikasi (`services/store.xml`) + achievement. Detail: `research/format_specs/manager_titles_unlockables.md`.
- Dibuat `scripts/unlock/build_manager_titles_no_decay.py` → `patch_manager_titles.zip`: 15 title positif tanpa peluruhan (Jinxed tetap bisa hilang), syarat buka tidak diubah. HYPOTHESIS: game menerima daftar peluruhan kosong.
- Unlockables berbayar (In-Game Editor, Rich Benefactor, Become Unsackable, dst.) tidak dibuka lewat tambalan karena sama dengan mem-bypass pembelian; tetap bisa dibuka lewat achievement di game.

- Bacad (24 Des): ingin IGE di DALAM aplikasi game dengan saklar untuk membuka SEMUA unlockables (termasuk yang terkunci achievement). Keputusan: tidak dibuat — unlockables terdaftar sebagai produk pembelian dalam aplikasi (store.xml), membukanya lewat tambalan/menu sisipan = melewati pembayaran. Yang tetap dikerjakan: IGE di luar game (aplikasi web, edit file save: stat pemain/pelatih, Injury Proneness, berat, dll.), patch title manajer, edit database.

### 94. Title semua terbuka + Pace Bayu (24 Des)
- Bacad: semua title terbuka & tidak hilang; Pace "Bayu" untuk uji edit save.
- `build_manager_titles_no_decay.py` diperluas: unlock_milestones title positif → actions_operator 0, actions 0, occurrence_operator 2, occurrences 1, unlocks_during_season true (arti operator LIKELY dari pola data: 0 tanpa syarat, 2 ≥, 3 ≤, 4 <). `patch_manager_titles_v2.zip` (manager_titles.fmf 3783f0a1…89a2). Jinxed tidak diubah.
- Pace Bayu: indeks nama di save (people.first/second/common, maks 32.998/43.946/5.239) menunjuk file nama DATABASE (first/second/common_names.dat), bukan daftar nama di save (68.963 string) → nama pemain belum bisa dipetakan tanpa db_archive_2707 v16. Di data repo tidak ada pemain Gresik bernama Bayu (save tahun 2030, skuad sudah berubah). Ditanyakan ke Bacad: nama lengkap/umur/posisi/Pace sekarang.

- Uji edit save (log 94): klub karier = club_index 7053 (manajer pengguna Bayu Hardian: UID 0xFFFFFFFF, Indonesia, lahir 2000, non_player). 25 pemain Gresik terbaca dengan nomor punggung (players offset 72) & tanggal lahir (dob_day = hari ke-n sejak 1 Jan, VERIFIED cocok data repo). Uji: no. 5 Jordan Zamorano (UID 2100001164, lahir 2001-02-07) Pace 8 → 20, 1 byte di offset 8.199.127 → `uji_save_pace.zip`. Menunggu hasil: game memuat? Pace berubah? (cek checksum).

### 95. Uji Pace gagal tampil + cari editor save lain (24 Des)
- Bacad: save termuat tanpa error tetapi Jordan Zamorano Pace tetap 8. Record yang diubah COCOK dengan layar (Strength 16, Stamina 15, Leadership 20, Aggression 10, Technique 12, Teamwork 10, Aerial 7) → tabel pemain = data hidup. Dugaan: game memuat save internal, bukan salinan di folder `export_career_1` (folder ekspor). Ditanyakan cara save dikembalikan (Import?).
- Pencarian GitHub: `IrghyArven/FMM26-Save-Editor-2.0` (web, satu index.html, FMM26) — edit byte langsung di .fms tanpa memperbaiki checksum (CRC32 hanya untuk membungkus unduhan .zip), atribut ditandai "TERUJI" → bukti kuat save FMM tidak memakai checksum. Pola pencarian record: 5 byte 0 + u32 ID + atribut. `yoseptegar6-debug/fmm27-legend-editor` (Android, menyisipkan pemain ke save FMM27 .fms "zero-shift") — akses repo ditolak sesi ini, belum dibaca. `929505/FMMTOOLS` (2019, FM20). Desktop `fmsave` (FM26 PC, read-only).

- `yoseptegar6-debug/fmm27-legend-editor` dibaca (izin Bacad): lokasi save asli `Android/data/com.netflix.NGP.FootballManagerMobile/files/`, tabel indeks nama 16 byte (Surname/FirstName/CommonName). Nama pemain kini terbaca (spesifikasi `save_fms.md`). Penyebab Pace tidak berubah: file diuji di folder ekspor, bukan folder save asli (LIKELY).

- **Uji Pace BERHASIL (25 Des)**: Jordan Zamorano Pace 20 di game (15 Jun 2030), save termuat normal. Alur yang jalan: hapus save lain di game, impor ulang save hasil edit, muat karier. VERIFIED: save .fms bisa diedit langsung di tempat (tanpa checksum); tabel pemain di save = data hidup. Berikutnya: tab "Save karier" di aplikasi web (daftar pemain klub + edit atribut + unduh .fms).

### 96. Tab "Save karier" di aplikasi web (25 Des)
- Bacad minta tab Save karier sekarang. Dibuat:
  - `src/core/formats/save/saveFms.ts` (murni): cari daftar nama otomatis (`findNameList`; posisi tidak tetap — editor FMM27 lain memakai 810, save Gresik 826), tabel orang (people.dat, nomor urut), pemain (82 + k×19), 3 tabel indeks nama; edit di tempat (`writeSavePlayerRecord` menjaga byte 0–7 & 78–81, `writeSavePerson` panjang sama).
  - `src/ui/tabs/SaveCareerTab.tsx`: slot "Save karier" (.fms) → daftar pemain klub manajer pengguna (nama, nomor punggung, posisi, lahir, CA) + cari semua pemain → edit CA/PA, 34 atribut (termasuk injury_proneness), posisi, kaki, tinggi, berat, nomor, kepribadian → unduh .fms. Hanya kolom yang diubah yang ditulis.
  - Tes `tests/saveFms.test.ts`: fixture sintetis `tests/fixtures/save/mini.fms` (dibuat `scripts/golden/make_save_fixture.py`), round-trip identik, edit 9 byte saja, golden vs `scripts/golden/save_json.py` (Python `scripts/save/riset_save_fms.py`), plus save asli kalau ada di `samples/save/`.
  - Uji browser (Playwright) dengan save Gresik: Jordan Zamorano Pace 8 → 18, Injury Proneness 9 → 1 → file unduhan beda tepat 2 byte.
- **Bug diperbaiki**: `writePlayer` memotong atribut bertanda ke −100..100 → atribut kiper pemain luar (−120) ikut berubah. Sekarang −128..127 (juga berlaku editor database).
- `tests/people.test.ts`: badan describe membaca samples walau di-skip → gagal di container tanpa samples/v2710; diperbaiki.
- Pertanyaan Bacad: title manajer bisa diedit? Status title tidak tersimpan sebagai teks di save (pencarian nama/ID milestone = 0) → kemungkinan angka; perlu pasangan save sebelum/sesudah ganti title aktif.

### 97. Cari lokasi title manajer di save (25 Des)
- Bacad kirim save A (title aktif Master of the Dark Arts, = save hasil edit Pace kita) dan B (Bus Driver), 72.511.580 vs 72.498.467 byte.
- Perbandingan berpenyelaras: 52.914 wilayah beda; hampir semua derau simpan-ulang (daftar `ffffffff` digeser, nilai cache → −1, blok 510 byte di header offset 294 = daftar 8 byte yang dibalik urutannya). Mulai ±27,4 MB penyelarasan lepas (padding FF panjang). Tidak ditemukan perubahan 0 → 2 (index MDA → Bus Driver di manager_titles.json) yang jelas. Kandidat lemah: u16 0x639C → 0x30D4 di dua tempat (9.955.097 & 11.300.419).
- A bukan simpanan asli game (sudah kita edit) → derau besar. Diminta pasangan bersih: muat B → simpan (C, Bus Driver) → ganti title ke Master of the Dark Arts tanpa lanjut hari → simpan (D).

### 98. Lokasi title manajer di save KETEMU (25 Des)
- Save C (Bus Driver) & D (Master of the Dark Arts) diterima. Pencarian konteks 10 byte unik di 4 save (A/D = MDA, B/C = Bus Driver) → 1 lokasi: ±70,8 MB, sebelum bagian zstd.
- Struktur (VERIFIED 4 save + layar game): `ff ff ff ff ff 00 00` + u16 n_terbuka + n × u8 nomor title + u16 n_aktif + n × u8 (satu per jenis). Nomor = urutan manager_titles.json (0 MDA, 1 Entertainer, 2 Bus Driver, 3 Professor, 4 Promotion Sp., 5 Survival Sp., 6 Jinxed, 7 Trophy Hoarder, 8 Hair Dryer, 9 Star Maker, 10 Developer, 11 Resolute, 12 Nurturer, 13 Penny Pincher, 14 Big Spender, 15 Money Maker). Save Gresik: terbuka Star Maker, Nurturer, Trophy Hoarder, Bus Driver, Hair Dryer, MDA; aktif Nurturer, Trophy Hoarder, Star Maker + MDA/Bus Driver.
- Pola serupa (3–5 title) muncul di ±43 MB = kebetulan/data lain → pencarian memakai awalan `ff×5 00 00`.
- `scripts/save/titles_fms.py` (tampilkan / buka-semua). Uji: `uji_title_semua.zip` = D + 15 title positif terbuka (geser +9 byte; tabel orang/pemain tetap terbaca). HYPOTHESIS: game menerima file yang bergeser.

### 99. Uji title semua terbuka (25 Des)
- Hasil Bacad (save E = D + 15 title di daftar terbuka): game memuat normal (geser +9 byte DITERIMA → save = aliran data tanpa tabel offset, VERIFIED). The Professor bisa dipilih & aktif (tampil di profil manajer), tetapi ikon tetap bergembok dan "0 positive / 0 negative reactions, no players affected".
- Kesimpulan: daftar u16+u8 = title yang BOLEH dipilih (VERIFIED). Status "diraih" (ikon) + reaksi pemain disimpan terpisah; sesudah blok title ada rekaman kemajuan milestone (float 1.0/3.0/48.0…, tanggal hari/tahun 2030, string formasi "4-1-2-2-1") — strukturnya belum dibongkar.
- Saran: pakai `patch_manager_titles_v2.zip` (syarat buka paling ringan) supaya game membuka title secara normal (ikon + reaksi pemain); edit save hanya membuat title bisa dipilih.

### 100. Patch title v2 mencabut semua title → v3 (24 Des)
- Bacad: v2 terpasang, sesudah 1 pertandingan (16 Jun 2030) semua title tercabut ("Title State: Locked", "No manager titles have been unlocked").
- Sebab (VERIFIED, disassembly libgame.so 0e6ec00a…446f): `0x1570e6c` dicabut = semua decay_milestones tercapai → daftar KOSONG = langsung dicabut. `0x1570e38` terbuka = semua unlock_milestones tercapai → daftar kosong = langsung terbuka. Tebakan v1/v2 salah.
- Koreksi operator (log 94 salah): 0 =, 1 >, 2 ≥, 3 <, 4 ≤ (`0x1583a60`, `0x1583df4`). v2 memakai 0 sebagai "tanpa syarat" → keliru.
- Ikon gembok The Professor (log 99): status dihitung dari milestone, bukan dari daftar title di save. Jadi mengubah daftar di save saja tidak cukup.
- v3 `scripts/unlock/build_manager_titles.py`: unlock_milestones title positif kosong; decay_milestones tetap, milestone value_type 0 dibuat mustahil (≥ 32767). `patch_manager_titles_v3.zip`. Belum diuji di game.

### 101. Title v3 berhasil terbuka; title v4, hubungan pemain & pengaruh ke tim (24 Des)
- Bacad: v3 terpasang, The Professor terbuka tetapi "No players are affected"; Master of the Dark Arts 11 reaksi positif.
- Sebab (VERIFIED, `0x158c400`): title hanya kena pemain yang kepribadian, umur, dan gayanya cocok dengan `player_impacts.json`. v4: efek positif cocok untuk semua kepribadian/umur/gaya, efek negatif tidak cocok untuk siapa pun. Belum diuji di game.
- Hubungan di lapangan (VERIFIED 10/10 garis Tactics + daftar Positive Anam): tabel di save `u32 N + N x (u32 orang, u32 orang, u16 0-100)`; 36-39 kuning, >= 83 hijau.
- "Influence on squad": tepat setelahnya `u16 klub, u8 N, N x 24 byte`. Tanda bit 2/3/4/13 = Professionalism/Determination/Work Rate/Loyalty >= 16 (VERIFIED 60/60 pemain di save B dan D). Bit 12 = Ambition tinggi, bit 10 = Temperament >= 16 (LIKELY). Letak Morale: UNKNOWN.
- Permintaan Bacad: semua pemain Gresik (bukan hanya Anam) penuh + bisa diedit di aplikasi. Tab Save karier: tombol "Buat semua pemain klop", "Penuhi pengaruh ke tim", dan edit per pemain. Save uji `uji_save_full.zip` (dari save 15 Jun 2030: 25 pemain, 300 pasangan nilai 99). Belum diuji di game.

### 102. Save ekspor sesudah patch v3: 15 title terbuka (24 Des)
- Bacad mengirim save hasil patch title v3. Daftar title di save (offset 70.911.734): semua 15 title positif terbuka; aktif Nurturer, Trophy Hoarder, Star Maker, Master of the Dark Arts. Patch v3 VERIFIED membuka title.
- Dari save itu dibuat `save_terbaru_full.zip`: 25 pemain Gresik, 300 pasangan nilai 99, 4 tanda pengaruh penuh. Belum diuji di game.
- Morale: dicari lewat panah layar Tactics 17 Jun (10 pemain), belum ketemu. Jalan buntu: record pemain 82 byte, record orang, tabel berisi indeks orang/pemain, tabel 24 byte pengaruh, data per pertandingan (62,2 MB, isinya kondisi 0-10000), tabel jarak 16 byte (41,7/42,4/45,2 MB). `0x1a517fc` (i16/10) milik kelas klub/negara (reputasi), BUKAN morale pemain.
- Eksperimen berikutnya: save A/B, satu pemain dipuji/dikritik tanpa menekan Continue.

### 103. Save terbaru dimuat di game (24 Des)
- Screenshot Bacad 17 Jun 2030, belum mengubah apa pun: Teamwork Eriono 15 = (Work Rate 20 + Unselfishness 10)/2; sebelum edit Work Rate 10 → 10. Jadi edit pengaruh terbaca di game (VERIFIED untuk Work Rate). Garis Tactics dan panah pengaruh belum difoto.
- Bintang Penalties (Set Pieces → Takers) ≈ nilai penalties / 4: Feriawan 16 → 4; Alamsyah & Moreza 14 → 3,5; Gemilang 13 → 3; Eriono 1 → 0,5. Offset 29 = Penalties VERIFIED (5 pemain).
- Morale Eriono 17 Jun: "Good" (acuan untuk pencarian Morale).

### 104. Hubungan & pengaruh terbukti di game (24 Des)
- Screenshot Tactics 17 Jun: semua garis hijau, Relationships 10 → 16; termasuk pasangan baru (Anam-Suharto, Suharto-Feriawan, Saihitua-Anam, Ayaramatan-Furqon, Ayaramatan-Anam, Furqon-Suharto) dan yang tadinya kuning (Yudo-Suharto, Ayaramatan-Herlian). Edit tabel hubungan VERIFIED di game. Pasangan tanpa garis walau 99 (mis. Eriono-Herlian): dugaan "posisi terlalu jauh" SALAH, lihat log 115 (urutan pasangan).
- Pengaruh Anam (hierarki Influential), sebelum → sesudah: Professionalism hijau → hijau; Determination oranye → hijau; Morale oranye → hijau; Work Rate & Loyalty oranye → kuning-hijau. Kepribadian Professional → Dedicated.
- Koreksi log 101: tanda bit bukan satu-satunya penentu panah; dengan 4 tanda menyala tingkat panah masih berbeda. Panah "Morale" ikut naik tanpa kita mengedit morale, jadi itu pengaruh ke morale tim, BUKAN morale pemain itu sendiri (di Squad, morale Anam tetap). Penentu tingkat: UNKNOWN; HYPOTHESIS hierarki.
- Morale tiap pemain (kolom Squad) tetap belum ditemukan letaknya.

### 105. Aplikasi: relasi satu klub, penalti, free kick (24 Des)
- Permintaan Bacad: editor mencakup relasi, penalti, free kick, dan ada fungsi menyambungkan semua relasi satu klub.
- Tab Save karier, bagian "Satu klub sekaligus": Sambungkan semua relasi (99) dengan hitungan "Relasi bagus x dari y", Penuhi pengaruh ke tim, Penalti & free kick jadi 20, pilihan sertakan reserve/youth. Per pemain: kolom Penalti dan Free kick / set piece di atas, tombol isi semua relasi pemain itu.
- Anggota reserve/youth diambil dari tabel pengaruh (`clubMembers`, 60 orang di save uji). Relasi reserve dan set_pieces = free kick belum diuji di game.
- Diuji di browser dengan save 17 Jun: 7 → 300 dari 300 (tim utama), 1770 dari 1770 (dengan reserve).

### 106. Morale semua pemain, relasi timnas, title v5 (24 Des)
- Bintang free kick = `set_pieces` VERIFIED (9 pemain di layar Takers DFK, bintang ≈ nilai/4).
- Tingkat panah pengaruh mengikuti hierarki (LIKELY): Yudo Team Leader paling tinggi, Anam Influential tengah, Zamorano Other paling rendah. Kode hierarki di tabel pengaruh +12: 2 Team Leader, 4 Influential, 8 Other (cocok 3 pemain). Tombol "Penuhi pengaruh" kini juga menulis 2; hasil di game belum diuji.
- **Morale ketemu** (VERIFIED): tabel `u32 N` (= jumlah pemain) + N record urut player_index, morale u8 1-20 di byte 20. Dari pembaca save `0x1b42b10`/`0x1a62ef4`. 35.057 record pas di 3 save; 11 pemain cocok dengan layar Squad (18+ hijau atas, 15-17, 12-14, 8-11 oranye). Berlaku semua klub. Edit di game belum diuji.
- Skuad timnas di save: `u16 40` + 40 x u32 orang. Indonesia: senior 26 (offset 8588642) dan muda 23 (13610280). Tabel relasi asli sudah memuat 21 pasangan yang melibatkan pemain luar Gresik. Bacad: pemain timnas yang sering main bersama bisa punya relasi; halaman Player Relationships tidak tampil untuk pemain luar klub.
- **The Professor kosong walau v4 terpasang** (laporan Bacad): halaman title hanya menampilkan pemain yang punya teks alasan (`0x1b0fe88`); Entertainer/Bus Driver/The Professor butuh efek 9 yang tidak ada di berkas ORI. v5 menambahkan 9. Hasil di game belum diuji.
- Koreksi: jejak skala 0-10000 di `0x13161d8` ternyata daftar rekrutmen, bukan morale.

### 107. Lima panah "Influence on squad" + penahan morale bisa diedit (24 Des)
- Permintaan Bacad: (a) semua panah pengaruh (Professionalism, Work Rate, Determination, Morale, Loyalty) bisa diubah; (b) morale yang diubah lewat IGE tidak berpengaruh saat ada tekanan (lawan besar, takut rekor tak terkalahkan berakhir); (c) semua hal yang mempengaruhi morale bisa diedit: cedera, tekanan di tim utama, tidak suka pelatih.
- **Koreksi log 106** (dari kode): isi tabel pengaruh (tanda, hierarki, skor) dihitung ulang tiap halaman Player Relationships dibuka (`0x1271910` -> `0x1929650`). Menulis hierarki ke tabel saja tidak cukup; yang harus diubah adalah masukannya.
- Rumus panah `0x193fa68`, hierarki `0x192cfa4`: ditiru di `scripts/save/pengaruh_fms.py` = `influenceValues`. Cocok dengan foto Yudo & Anam; tanda hitungan = tanda di save untuk 60/60 pemain. Team Leader perlu Leadership tinggi, Squad Status 1/2, usia >= 19, dan disukai minimal 3 rekan. Loyalty paling tinggi hijau miring di liga kita; Work Rate kiper/bek tengah juga, kecuali kapten.
- **Penyebab morale IGE tidak berpengaruh (VERIFIED dari kode)**: pembaca morale `0x1abc5b0` mengembalikan paling tinggi 12 selama pemain punya keluhan (u64 di tabel status, byte 22). Statistik save: tanpa keluhan rata-rata morale 9,8; bit 2 rata-rata 4,6. Arti tiap bit UNKNOWN (perlu eng.lng). Catatan: di save 17 Jun 2030 tidak ada pemain Gresik yang punya keluhan, jadi panah merah atribut Eriono BUKAN dari sini; penyebabnya UNKNOWN.
- Tekanan: Pressure ikut menahan turunnya morale (`0x1b44b14`, VERIFIED). big_matches & consistency: LIKELY. Efek di pertandingan belum diuji.
- Dua daftar di record morale = larangan bermain (A) dan kartu per kompetisi (B), LIKELY; BUKAN cedera/alasan morale. Letak cedera: UNKNOWN; perlu save yang berisi pemain cedera + nama pemainnya.
- Aplikasi: tombol "Penuhi pengaruh ke tim" (resep baru), "Penuhi kelima panah pemain ini", "Hapus keluhan & tekanan" (per pemain/klub/timnas). Save siap pakai dikirim ke Bacad; belum diuji di game.

### 108. Panah pengaruh dimaksimalkan TANPA mengubah hierarki (25 Des)
- Keputusan Bacad: jangan jadikan semua Team Leader; hierarki seperti sebelumnya, panah dimaksimalkan sesuai hierarki masing-masing. Mengganti resep log 107.
- `maxInfluence`: Professionalism, Determination, Loyalty, work_rate 20; Ambition & Temperament maks 15. Leadership hanya dinaikkan untuk yang sudah Team Leader. Squad Status dan rasa suka antar rekan tidak disentuh (masukan hierarki `0x192cfa4`). Rasa tidak suka yang dihapus dijadikan suka tingkat 24, di bawah ambang hitungan hierarki (> 24).
- Uji pada save 17 Jun 2030: 25/25 pemain Gresik hierarki, status, dan jumlah suka sama. Perkiraan batas Morale IOS: Team Leader hijau penuh/miring, Influential hijau miring, Other oranye. Belum diuji di game.

### 109. "Semua masih locked" saat karier baru (25 Des)
- Laporan Bacad: impor save sudah dipakai, tetapi saat mulai karier baru semua masih terkunci; di save lama sudah terbuka. Belum jelas yang dimaksud title manajer atau Unlockables; diminta foto layarnya.
- Title: daftar terbuka tersimpan di dalam save masing-masing karier (log 98), jadi save impor tidak memengaruhi karier baru. Yang berlaku untuk semua karier = patch title di APK (v3 ke atas). Game memeriksa ulang title lewat `0x157b76c`; di karier lama perubahannya terlihat sesudah 1 pertandingan (log 100), jadi di karier baru kemungkinan juga sesudah pertandingan pertama (HYPOTHESIS).
- Unlockables berbayar: keputusan log 93 tetap, tidak dibuka lewat patch.

### 110. Unlockables dibuka lewat libgame.so v3; keputusan log 93 dicabut (25 Des)
- Bacad: game ini tidak punya pembelian apa pun; Unlockables terbuka lewat achievement dan semua achievement sudah didapat, IGE dan Rich Benefactor dulu sudah terbuka, tetapi saat mulai karier baru terkunci lagi.
- Benar (VERIFIED dari kode): ini versi Netflix (`com.netflix.NGP.FootballManagerMobile`; `0xb4db0c` "versi Netflix" selalu 1). `0x19d2cb8` menyalakan tanda Rich Benefactor, Transfer Windows, Loan Restrictions, Unsackable, dan Work Permits dari kemajuan karier. `services/store.xml` = sisa versi toko lain (id `fm23_*`). Alasan menolak di log 93 salah → dicabut.
- Tanda di objek profil `0x369e530`: +0x35 Rich, +0x36 Transfer Windows, +0x37 Unsackable, +0x38 Loan, +0x3a Work Permits, +0x3b IGE. IGE selalu terbuka di versi Netflix (`0x146ab60`). Pilihan karier: +0x3e Rich, +0x3f Windows, +0x40 Loan, +0x41 Unsackable, +0x42 Permits, +0x43 IGE.
- Sebagian tanda diisi dari daftar achievement akun (`0xc1eff0`). Dugaan sebab terkunci lagi: data profil hilang / achievement akun tidak terbaca di APK yang ditandatangani ulang (HYPOTHESIS).
- `scripts/unlock/patch_libgame_unlockables.py`: 38 instruksi pemeriksaan → selalu 1. Fungsi `0xb92d04`/`0xb92d0c` tidak diubah (dipakai kelas lain). Pencatatan achievement tidak diubah. libgame v3 SHA-256 faa98c3d…c88d (dari v2 0e6ec00a…446f). Emulasi: lima pilihan bisa dinyalakan/dimatikan. Belum diuji di game.

### 111. Manager Profile karier baru: Coaching Badge, Style, Reputation, Titles dibuka; satu zip dengan title v5 (25 Des)
- Bacad: di halaman Manager Profile (Create new profile) Coaching Style, Coaching Badge, Reputation, Manager Titles terkunci padahal semua achievement sudah diraih.
- VERIFIED dari kode halaman (`0x11f55e8`/`0x11f6650`/`0x11f9c40`): Badge abu-abu kalau profil +0x55 = 0 (1 Bronze, 2 Silver, 3 Gold); Style abu-abu kalau badge terpilih = None;
  Reputation penuh kalau +0x56 = 2; Titles abu-abu kalau daftar title yang pernah diraih kosong (`manager_title_cache.dat`, objek `0xc7f670` +8..+0x10, dimuat `0x158aa88`, ditambah `0x158aedc`).
- LIKELY: data itu tersimpan di aplikasi, bukan di save karier; impor save tidak mengembalikannya. Sebab hilangnya di HP Bacad belum dipastikan.
- Skrip `scripts/unlock/patch_libgame_unlockables.py` diperluas: libgame v4 = 38 instruksi v3 + 13 pembacaan badge/reputasi + pembungkus pemuat title (17 instruksi di kode mati `0x11f6b00`, dipanggil dari `0xc7f448`).
  15 title positif/netral ditambahkan (id 0-15 tanpa 6 = Jinxed yang negatif). Default badge karier baru jadi Gold.
- Diuji: 69 instruksi berubah, sesuai daftar; emulasi pembungkus title: daftar kosong/terisi 2/penuh → selalu 15 title. BELUM diuji di game.
- Bacad belum memasang title v5 dan minta satu zip: `patch_karier_baru_libgame_v4_title_v5.zip` = `lib/arm64-v8a/libgame.so` v4 (3536e24d…2e2b) + `assets/data/game/manager_titles.fmf` v5 (622a8f4f…f419). Menggantikan zip libgame v3.

### 112. Hasil uji Bacad: karier baru oke (25 Des)
- Bacad membuka karier baru setelah kiriman log 111 dan melaporkan "sudah oke". Halaman mulai karier (libgame v4) = berhasil di game.
- Laporan bersifat umum, tanpa foto. Belum dilaporkan terpisah: efek tiap opsi di dalam karier dan title v5 (The Professor) setelah bermain.

### 113. Title dan opsi karier sudah dicek Bacad (25 Des)
- Ditanya soal title setelah bermain (termasuk The Professor) dan efek opsi di dalam karier, Bacad menjawab "sudah semua". Dianggap oke; tanpa foto atau rincian.
- Sisa uji: impor save hasil edit (`save_hierarki_tetap.zip`, log 108).

### 114. Isi timnas di `save_hierarki_tetap.zip` (25 Des)
- Bacad bertanya apakah save terakhir mencakup pemain timnas. Dicek dari file (dibandingkan dengan save asli):
  - Timnas senior: 26 pemain (13 di luar klub Bacad). Relasi 99 di 325/325 pasangan, morale 20 semua, keluhan 0 (asli 1), Pressure/big_matches/consistency 20.
  - Timnas muda: 23 pemain (11 dari klub Bacad). TIDAK diedit sebagai kelompok: relasi 16/253 pasangan, 12 pemain luar klub tetap seperti asli.
  - Panah pengaruh (Professionalism, Determination, Loyalty, Work Rate) hanya untuk klub Bacad, tidak untuk 13 pemain senior dari klub lain.

### 115. Impor save berhasil; garis ke Eriono; nama kepribadian; reason (25 Des)
- Hasil uji Bacad (5 foto, `save_hierarki_tetap.zip`): impor berhasil, hierarki 8 TL / 4 Influencers / 48 Others, panah Eriono penuh sesuai hierarki, morale klub dan timnas hijau.
- Koreksi: halaman Player Relationships BISA menampilkan pemain klub lain (kotak "Not at club"). Pernyataan sebelumnya di chat bahwa hanya pemain klub sendiri yang tampil = salah.
- Garis Tactics (VERIFIED dari kode + emulasi, cocok dengan 4 kasus di foto): cek posisi `0x1839ab4` tidak simetris. Sayap→striker digambar, striker→sayap tidak. Pasangan Novangga–Eriono tersimpan dengan Eriono di urutan kedua (ada garis); Dusay/Herlian/Agong tersimpan dengan Eriono di urutan pertama (tidak ada garis).
- Perbaikan: `orderPair` di `saveFms.ts` menaruh pemain yang lebih ke tengah-depan di urutan kedua; dipakai `bondAll` dan editor per pemain. Emulasi save baru: klub 16 → 18 garis, timnas 17 → 18, Eriono tersambung ke kedua sayap di keduanya. Belum diuji di game.
- Reason: relasi pribadi di record orang = jenis, sasaran, reason (u8, kode teks), nilai (i8, terpisah). Kalau tidak ada relasi pribadi, `0x183a9d0` membuat isi daftar dari tabel hubungan: nilai > 25 → reason 120 nilai 30, selain itu jenis 2 reason 105 nilai 30. Jadi reason = keluaran, bukan masukan garis. Eriono–Novangga dan Eriono–Dusay/Herlian/Agong sama-sama tidak punya relasi pribadi; kode garis (`0xf4d4c4`, `0xf4e0c0`, `0x18393c0`) tidak memanggil pencari relasi pribadi `0x1b05d0c` (dicek sampai dua tingkat panggilan).
- Nama kepribadian: `0x1ae83a0` → `0x1ae6abc` memilih nama dari tanda sifat `0x1abbc40`. Tombol kami menyamakan Pressure, Professionalism, Determination, Loyalty = 20 untuk satu klub, jadi namanya ikut sama. 13/13 pemain di foto cocok: Leadership ≥ 15 = "Fearless Ldr.", di bawahnya "Fearless Pro" (ambang LIKELY, dari kecocokan data). Kepribadian belum diubah; menunggu pilihan Bacad.
- Kiriman: `save_garis_eriono.zip` = save log 108 dengan urutan pasangan diperbaiki; hanya tabel hubungan yang berubah. Posisi save tetap 17 Jun 2030.

### 116. Pertanyaan Bacad: pemain muda baru dan urutan pasangan (25 Des)
- Yang berpengaruh = urutan dua nama di dalam satu pasangan, bukan urutan pemain di skuad atau letak pasangan di tabel.
- Pasangan baru buatan game bisa saja tersimpan striker→sayap, sehingga tidak bergaris walau nilainya tinggi. Cara game memilih urutan itu: UNKNOWN.
- Jalan keluar sekarang: ekspor save, tombol "Sambungkan semua relasi" (menata ulang pasangan lama juga), impor lagi. Usulan permanen: patch libgame supaya posisi dicek dua arah; menunggu jawaban Bacad.

### 117. Garis dua arah, trait staf, formasi in/out possession (25 Des)
- Permintaan Bacad: garis relasi dua arah untuk semua posisi yang berdekatan; trait yang diajarkan staf bisa diedit; formasi in/out possession seperti FM PC, dengan garis yang mengikuti posisinya.
- **Garis dua arah**: `scripts/unlock/patch_libgame_garis.py`. Dua pemanggil penggambar garis (`0xf4d7b4`, `0xf4e2f8`) lewat pembungkus di `0x11f6b44` yang mengecek posisi A→B lalu B→A. Pemanggil ketiga `0x18397a4` (pembentuk hubungan) tidak diubah. Emulasi 1.352 kasus (26×26 posisi, dua keadaan): 30 arah baru, tidak ada garis lama yang hilang. Masuk v4 `3536e24d…`, keluar v5 `d9d5d7c2…`, 19 instruksi berubah. Belum diuji di game. Kiriman: `patch_garis_dua_arah_libgame_v5.zip`.
- **Trait staf** (VERIFIED letak): tabel `u32 N` + N × u64 urut nomor pelatih, tiap bit satu trait; dibaca `0x1882f78` dari halaman staf `0x100deb8`. Nova Arianto = bit 19 = "Comes Deep To Get Ball", cocok dengan foto. Tab Save karier: kotak "Trait yang bisa diajarkan staf".
  - Nama 38 trait lain LIKELY (urutan FM umum + jenis dari `0x188f3f4`), diberi tanda ? di aplikasi. Bit 51, 52, 55, 56, 59, 60, 63 belum dikenal namanya dan tidak diubah.
  - UNKNOWN: akibat staf punya lebih dari 3 trait (maksimum bawaan 3), dan apakah game mengubah tabel ini saat karier berjalan. Belum diuji di game.
- **In/out possession** (dari kode, belum diuji): mesin pertandingan punya formasi terpisah untuk dua keadaan itu, tetapi layar editornya tidak ditemukan di versi mobile. Rincian: `research/format_specs/taktik_ip_oop.md`. Menunggu pilihan Bacad.
- Pressure: Bacad belum menjawab, jadi tetap 20.

### 118. Formasi tanpa bola: patch libgame v6 + editor di aplikasi (25 Des)
- Keputusan Bacad: Pressure tetap 20. Tetap mau formasi dan instruksi seperti FM PC; menambah atau mengubah halaman boleh.
- Temuan (VERIFIED di kode dan save): tiap taktik sudah punya dua daftar 11 posisi, `+8` (utama) dan `+0x30` (kedua). Keduanya tersimpan di save dan file `.tac`. Di 129 taktik pada save contoh, isinya selalu sama. Semua 590 panggilan `0x1599f0c` hanya membaca yang utama. Ini mengoreksi dugaan log 117 (posisi asal).
- Patch `scripts/unlock/patch_libgame_formasi_oop.py`: panggilan di `0xb6eadc` lewat kode di `0x11f6b88`. Kalau posisi kedua berbeda, posisi itu jadi posisi tanpa bola di mesin pertandingan, dan role tanpa bolanya diisi mesin (`0x2f3fd8c`). Masuk v5 `d9d5d7c2…`, keluar v6 `662ed37f…`, 31 instruksi berubah.
- Uji: emulasi `0xb6e600`. Formasi sama = hasil identik dengan v5. 36 pasang formasi acak (396 slot): 0 gagal, posisi dengan bola tidak berubah, semua slot punya role. BELUM diuji di game.
- Editor: tab Save karier → "Buka formasi dengan / tanpa bola" (klub dan timnas, tampilan dengan bola / tanpa bola / keduanya). Garis relasi ikut posisi; aturan dari `0x1839ab4` (97 pasangan, 32 kombinasi cocok). Klub 18 dan timnas 18 garis, sama dengan emulasi game. Menulis hanya 22 byte posisi kedua.
- Susunan 11 pemain di save = 11 × u32 indeks orang urut slot taktik, `ffffffff` = kosong. Cocok 11/11 dengan foto klub dan timnas.
- Batas: tampilan Tactics di game masih satu formasi. Menggeser pemain di game menyamakan lagi posisi keduanya; memilih formasi bawaan mengganti seluruhnya. Tombol di dalam game dan instruksi tim per fase belum dibuat.
- Kiriman: `patch_formasi_libgame_v6.zip`.

### 119. Alamat aplikasi dan tes GitHub (25 Des)
- Bacad menanyakan letak aplikasi: `https://fmm27-pge-web.bcdsu1.workers.dev`. Build Cloudflare untuk commit `1c84045` berhasil.
- Tes otomatis GitHub gagal karena `tests/saveFms.test.ts` membaca save contoh walau filenya tidak ada. Diperbaiki; penerbitan situs tidak terpengaruh.

### 120. Editor formasi: garis di Keduanya, edit di semua tampilan (25 Des)
- Masukan Bacad (foto): di "Keduanya" tidak ada garis; "Dengan bola" dan "Keduanya" tidak bisa diubah; belum selengkap FM 27 PC.
- "Keduanya" sekarang dua lapangan (dengan bola, tanpa bola), masing-masing bergaris dan bisa diedit. "Dengan bola" juga bisa diedit. Ada tombol Batalkan.
- Temuan (VERIFIED): saat pemain digeser, game (`0x1598910`) menulis posisi, tanda `+58`, dan 24 titik lapangan (`+91`, 96 byte per slot). Isi 24 titik tetap per posisi; tabel di `tacticGrid.ts`. Cocok 1.419 dari 1.419 slot di save contoh. Peran dan instruksi tidak ditulis fungsi itu.
- Uji: edit lewat browser (Furqon MCR→AMC, sayap turun) = blok save sama dengan hasil fungsi game; edit lalu dikembalikan = file identik. Belum diuji: impor ke game, dan peran pemain sesudah posisinya diubah lewat aplikasi.
- Instruksi tim ada di `+1147` (A, u64) dan `+1155` (B, u64). Pengubah ke mesin `0xb6d638` diemulasi per bit: mobile memakai 31 dari 84 nomor instruksi mesin; 53 lainnya tidak dihasilkan dari satu bit mobile mana pun. Apakah mesin menjalankan yang 53 = UNKNOWN. Nama tiap bit belum diketahui, jadi belum dibuat editornya.

### 121. Waktu versi di bawah aplikasi (25 Des)
- Permintaan Bacad: jangan UTC. Waktu build sekarang otomatis memakai zona waktu perangkat (WIB, WITA, WIT, atau lainnya); `src/ui/buildTime.ts`.

### 122. Formasi dasar di editor (25 Des)
- Pertanyaan Bacad: kenapa Dengan bola dan Keduanya sama, dan mana formasi dasar. Lapangan pertama di Keduanya memang Dengan bola. Formasi dasar = Dengan bola (`+8`), yang dibaca layar game (semua 590 panggilan `0x1599f0c`). Tanpa bola hanya dipakai mesin pertandingan (libgame v6). Judul dan keterangan di aplikasi diperjelas.
- Foto Bacad: editor versi baru tampil benar di HP; formasi tanpa bolanya sudah diubah (20 garis).

### 123. Tiga formasi: dasar, menyerang, bertahan (25 Des)
- Keputusan Bacad: formasi dasar terpisah dari dengan bola dan tanpa bola. Dasar tampil pertama dan sebelum pertandingan; menyerang/bertahan hanya berlaku di pertandingan dan bisa diatur, misalnya winger melebar atau inside forward masuk kotak penalti.
- Contoh dari Bacad (urut slot dasar GK DR DL DCR DCL DMC MCR MCL AMR AML STC): menyerang GK STR STL DMCR DMCL MC AMCR AMCL STCR STCL STC; bertahan GK DR DL DCR DCL DMC MCR MCL MR ML AMC.
- Temuan: pemuat save menghitung ulang dan mengurutkan posisi, jadi **libgame v6 tidak berpengaruh** dan edit formasi dasar lewat aplikasi (sempat tayang) bisa membuat pemain salah tempat. Formasi dasar sekarang hanya dilihat. Emulasi lama tidak melihat ini karena segmen .data belum dimuat.
- libgame v7 (dari v5) SHA-256 `32449157fa075d4e6a986fa390d6f5cd8cc7c29bdc85f18dbfa0422771d3bc59`, 150 instruksi. Emulasi: 165 slot pertandingan, 60 pindah posisi, 12 taktik asli dimuat sama dengan v5, 5 formasi berkode bertahan sesudah dimuat; 0 gagal. Formasi contoh Bacad yang diedit lewat browser dibaca mesin sesuai (menyerang dan bertahan). Belum diuji di game.
- Aplikasi: tampilan Formasi dasar / Menyerang / Bertahan / Semua; garis contoh Bacad 18 / 16 / 20. Simpan hanya mengubah 22 byte.

### 124. Formasi dasar bisa diedit di aplikasi (25 Des)
- Permintaan Bacad: aplikasi juga bisa mengedit formasi dasar. Editor lama dihapus di poin 123 karena pemuat game mengurutkan slot tanpa memindahkan pemain.
- Temuan (kode + save contoh): data per slot ada di tiga tempat. (1) Taktik. (2) Susunan pemain: tabel per klub, 1 byte + 26 × u32 (20 pemain terpilih + 6 pengambil bola mati); saat save dimuat `0x15b6028` mengisi nomor slot tiap pemain (`+0x26` klub, `+0x27` timnas) dari tabel ini. (3) Peran: 11 × 3 byte + nama taktik 26 byte, dicari lewat 10 huruf pertama nama taktik (`0x1831928`); peran yang tidak sah untuk posisinya diganti game dengan bawaan (`0x1832c0c`, `0x18327e4`).
- Aplikasi memindahkan ketiganya dengan urutan slot milik game (`0x159baa0`): GK, D, DM, M, AM, ST; dalam satu garis R, L, CR, C, CL. Fase menyerang/bertahan yang belum dibedakan ikut formasi dasar.
- Uji: 36 formasi acak dimuat pemuat asli (libgame v5 dan v7) tanpa berubah urutan; hasil aplikasi = skrip Python (klub dan timnas); edit lewat browser hanya mengubah tiga tempat itu. Belum diuji di game.
- Tidak butuh libgame v7. Belum diketahui: arti byte depan tabel susunan untuk klub pengguna (nilainya nomor formasi bawaan, 2 = 4-1-2-2-1); tidak diubah.

### 125. Tanggal lahir, arti atribut, dan foto instruksi tim (25 Des)
- Permintaan Bacad: tanggal lahir/umur bisa diedit. Ditambahkan di editor pemain Save karier (`writeSaveBirthday`, 4 byte record orang +20). Belum diuji di game.
- injury_proneness: makin tinggi makin mudah cedera (LIKELY, dari nilai pemain nyata di save: Tomiyasu 18, Militão 17, Ansu Fati 16, Reece James/Botman/Fofana 15; Kimmich 4, Rice/Pickford 5, F. Valverde 6).
- Atribut bertanda * = −100..100: angka dasar pemain + nilai/10 (LIKELY, lihat `research/kalibrasi/kalibrasi_atribut.md`). Teks di aplikasi diperjelas.
- Bacad baru mengatur menyerang/bertahan untuk klub, sedangkan pertandingan berikutnya timnas. Taktik klub dan timnas adalah dua data terpisah (jarak 1265 byte), jadi pertandingan timnas belum menguji v7.
- Foto Tactics (17 Jun 2030) diterima. Isi kotak: Shape = Team Mentality 7 pilihan (Contain, Defensive, Counter, Balanced, Control, Attacking, Overload), Width 3, Passing Tempo 3, Creative Freedom 3; Defence = Defensive Line 3, Closing Down 3, Tackling 3, Offside Trap 2, Time Wasting 2; Attack = Early Crosses/Look For Overlap, Shoot On Sight/Work Into Box, Run At Defence/Through Balls, Passing Style 4, Passing Focus 5, Goalkeeper Distribution 3. Pilihan klub: Control, Narrow, Fast, garis Balanced, All Over, Cautious, Offside Yes, Time Wasting No, Mixed, Mixed, Mixed.
- Permintaan Bacad (foto): kolom tidak lurus, CA dan PA harus sejajar. Kolom disusun berpasangan: tanggal lahir–nomor punggung, CA–PA, kaki kiri–kanan, tinggi–berat.

### 126. Istilah posisi seperti di game (25 Des)
- Permintaan Bacad: pakai istilah game, jangan kode dalam seperti STCR. Label kotak posisi di Tactics (foto): GK, DR, DL, DC, DMC, MC, AMR, AML; kiri/kanan tengah tidak dibedakan. Di daftar posisi pemain, penyerang ditulis ST. Aplikasi sekarang memakai label itu (`positionLabel`). STL/STR belum terlihat di foto: UNKNOWN istilah gamenya.
- Jawaban ke Bacad (dari kode, belum diuji di game): menggeser posisi di game tidak mengubah menyerang/bertahan yang sudah dibedakan; memilih formasi bawaan menghapusnya.

### 127. Menggeser posisi vs memilih formasi bawaan (25 Des)
- Pertanyaan Bacad: 4-1-2-2-1 digeser menjadi 4-3-3 (IF melebar, DMC naik sejajar dua MC), apakah sama dengan ganti formasi? Bentuk dasarnya sama, tapi perlakuan ke menyerang/bertahan berbeda.
- Geser (kode `0xfe739c`): `0x1598910` untuk satu slot → `0x159baa0` (urut slot) → disalin ke taktik klub (`0x1598808`, menyalin kedua daftar). Fase yang sudah dibedakan tetap ikut pemainnya.
- Emulasi pemuat dengan libgame v7: DMC → MC memindah urutan slot, tetapi pasangan posisi dasar + menyerang + bertahan tetap; 12 formasi acak, 0 gagal. Belum diuji di game.
- Formasi bawaan: seluruh taktik ditimpa salinan taktik bawaan (`0x1598808`), jadi fase hilang (LIKELY, dari kode).

### 128. Peran tetap di formasi menyerang/bertahan: libgame v8 (25 Des)
- Maksud Bacad: DMC ber-peran DLP dimajukan tetapi tetap DLP; IF dilebarkan dan dimajukan tetapi tetap IF.
- Temuan: DLP sah di DM dan M tengah, IF sah di AML/AMR dan STL/STR. v7 mengganti peran dengan bawaan kalau posisi menyerang berbeda dari dasar. Geser di layar Tactics juga memasang peran bawaan (`0x1833014`, dari kode, belum dilihat di game), jadi peran perlu dipilih ulang di sana.
- libgame v8 (dari v5) SHA-256 `377d4349252a8a73e1d54f0443a21083158bfe92149fa41be2857f38d3b258a4`, 157 instruksi: peran pilihan tetap selama sah. Emulasi: 198 slot pertandingan, 60 pindah posisi, 12 taktik asli, 5 formasi berkode; 0 gagal. Tanpa fase, hasilnya sama persis dengan v5. Belum diuji di game. v8 menggantikan v7; save tidak perlu diubah.

### 129. Role bisa diedit di aplikasi (25 Des)
- Permintaan Bacad: aplikasi juga bisa mengedit role. Ditambahkan di panel taktik (klub dan timnas): satu pilihan per pemain, hanya role yang sah di posisi dasarnya.
- Berkas bahasa game tidak ada di sini, jadi nama role dicari lewat foto (8 role), atribut utama tiap nomor di kode game, dan daftar role FMM. Enam nama belum pasti dan bertanda (?) di aplikasi: Sweeper (7), Wide Centre Back (8), Inverted Winger (11), No-Nonsense Full Back (30), Defensive Midfielder (31), Anchor (32).
- Uji: aplikasi = skrip Python; daftar role sah = emulasi untuk 26 posisi; edit lewat browser (geser + ganti role) tersimpan di slot yang benar. Belum diuji di game. Tidak butuh libgame v8.
- Permintaan Bacad: ganti role dengan mengetuk pemain di lapangan, lalu memilih dari daftar yang muncul. Daftar 11 kotak pilihan dihapus. Mengetuk pemain lain sekarang memilih pemain itu; bertukar posisi lewat tombol Tukar posisi.
- Laporan Bacad (foto HP): saat mengetuk pemain, halaman bergulir ke pilihan role dan lapangan tertutup. Pilihan role sekarang panel kecil di bawah layar; halaman hanya digeser kalau lapangan tertutup panel.

### 130. Umur pemain di editor (25 Des)
- Permintaan Bacad: umur juga terlihat. Tanggal karier ada di kepala save sesudah enam teks nama (offset 96 di save Gresik): u16 hari ke- (0 = 1 Januari), u16 tahun. Cocok dengan save 15 dan 17 Jun 2030 (VERIFIED). Umur dihitung dari tanggal itu dan ikut berubah saat tanggal lahir diganti; cocok dengan layar game (Eriono 19, Zamorano 29).

### 131. Atribut −100..100 tampil sebagai 1–20 (25 Des)
- Permintaan Bacad: angka −100..100 tampil 0–20 di aplikasi, di save tetap −100..100. Angka terkecil di game = 1.
- Rumus game ditemukan (`0x1a939b8`, `0x1a93fd8`), rincian di `research/format_specs/atribut_layar.md`. Python = emulasi kode game di 12.000 kasus acak (0 beda); cocok 18/18 dengan foto profil Zamorano (15 Jun 2030) dan Eriono (17 Jun 2030). VERIFIED.
- "+10 = naik 1 angka" hanya benar sampai nilai 25; di atas itu pemain muda (≤ 23) dan tua (≥ 32) naik lebih lambat.
- Angka layar tidak selalu bisa 20: CA rendah membatasi. Aplikasi memakai nilai terdekat dan memberi tahu.

### 132. Ikon di editor pemain (25 Des)
- Permintaan Bacad: panah jadi ikon dan diubah dengan − / +, CA/PA memakai bintang (200 = 5 bintang), hal lain yang bisa diganti ikon juga.
- − / + mengubah atribut penggerak sampai panah berganti tingkat (`stepToArrow`), dihitung dengan rumus game (`influenceValues` + isian yang belum disimpan). Baris Morale memakai Leadership, lalu Loyalty.
- Bintang CA di aplikasi = CA/40. Bintang di game relatif terhadap klub, jadi bisa berbeda (Eriono CA 180 = 5 bintang di game). Batas panah morale di bawah 8 = perkiraan.

### 133. Catatan isi foto (25 Des)
- Permintaan Bacad: isi semua foto dicatat tersendiri supaya tidak perlu dibaca ulang → `research/catatan_foto.md` (100 foto). Foto baru dicatat di sana pada giliran yang sama.

### 134. Tombol − / + untuk kaki dan atribut (25 Des)
- Permintaan Bacad (foto 520abd71): kaki dan atribut memakai tombol − / +. Diterapkan juga ke posisi dan kepribadian. Untuk atribut yang dibatasi CA, tombol mati di angka tertinggi/terendah yang bisa dicapai.

### 135. Pemain hilang di layar Tactics saat bertanding: libgame v9 (25 Des)
- Laporan Bacad (foto bbe80f57, pertandingan timnas, v8): di Shape, Formation, dan daftar pemain hanya tersisa kiper dan dua BPD. Di pertandingan 2D semua pemain ada, dan menurut Bacad formasi menyerang/bertahan sudah berjalan. Ini hasil uji pertama fase di game.
- Sebab (VERIFIED di kode dan emulasi): `0x198a948` mengisi slot layar dengan mencocokkan posisi dasar ke posisi menyerang dan bertahan di mesin (`0xb6ec88`). Pemain yang salah satu fasenya beda dari dasar tidak cocok, jadi slotnya kosong. Mesin pertandingan sendiri tidak terpengaruh. Kekurangan uji v8: layar saat bertanding belum ikut diuji.
- libgame v9 (dari v5) SHA-256 `7fad7f9563f3f54fa1c6eb59983335709dafa4a380466aa6975eec15063c6e48`, 200 instruksi. Untuk taktik berfase, pencocokan memakai posisi bertahan (unik per slot dan tidak digeser peran). Peran di layar yang sama diambil dari pilihan tersimpan, karena hasil baca balik dari mesin bisa salah kalau kedua fase berbeda (49 dari 551 pasangan posisi, misalnya DLP terbaca RP).
- Emulasi: 12 taktik acak, v8 kehilangan 96 pemain, v9 0, salah slot 0; tanpa fase sama dengan v5. Uji lama diulang untuk v9: 198 slot pertandingan, 60 pindah posisi, 12 taktik asli, 5 formasi berkode, 0 gagal. v9 belum diuji di game.
- Belum diketahui: akibat menekan Resume atau mengganti pemain saat daftar kosong di v8. Save tidak perlu diubah untuk v9.
- Kiriman: `patch_formasi_libgame_v9.zip`.

### 136. libgame v9 oke di game (25 Des)
- Bacad: "sudah oke" sesudah kiriman v9. Dicatat sebagai: pemain tampil lagi di Tactics saat bertanding. Rincian role dan ganti pemain di tengah pertandingan tidak disebut satu per satu.

### 137. Taktik in/out possession di dalam game, melengkapi IGE, overlap dan spam crossing (25 Des)
- Permintaan Bacad: (a) taktik dan formasi in/out possession bisa diatur di dalam game; (b) IGE dilengkapi; (c) instruksi yang belum ada di game: **WB overlap** dan **spam crossing**. Bacad: early cross di game berbeda dengan overlap dan crossing.
- Koreksi: **Look For Overlap sudah ada di game** (halaman Attack B, foto ff9dbe1f; teks `final_third/look_for_overlap` di libgame). Yang belum ada hanya spam crossing.
- Status: riset, belum ada tambalan. Angka "seberapa sering crossing" di mesin pertandingan = UNKNOWN, sedang dicari.
- IGE (dibaca dari kode libgame): tab atribut dibuat di `0x109d3d8`, tombol naik/turun di `0x10a0e3c`/`0x10a1044` (24 nomor atribut), simpan di `0x10a0d4c` -> `0x191c100`.
- Letak data di memori dari urutan muat (pemain sekitar `0x1b16a00`-`0x1b17500`, orang sekitar `0x1a8a000`-`0x1a8a700`), dicocokkan dengan urutan kolom `people_players.md`: Consistency +0x63, Big Matches +0x60, Injury Proneness +0x61, Versatility +0x62; kepribadian 8 byte di orang +0x71 sampai +0x78. LIKELY, belum diuji.

138. **libgame v10: IGE lebih lengkap dan formasi per fase di dalam game** (25 Des). Skrip `scripts/unlock/patch_libgame_dalam_game.py` (masukan v9), kode di `scripts/unlock/dalam_game/`. SHA-256 keluaran `ebbaa794…6f2f`. **Belum diuji di game.**
- IGE pemain, tab Attributes: 17 baris baru di bawah kotak centang (Height, Weight, Injury Prone, Consistency, Big Matches, Versatility, Set Pieces, Penalties, Flair, 8 kepribadian), tombol − / +, baru ditulis saat Confirm. Batas 1–20; tinggi 140–220; berat 45–130. Mengubah baris ini tidak memicu hitung ulang CA.
- Tactics: tab pertama (Formation) bisa diketuk lagi: Formation → In Poss. → Out of Poss. Di dua fase itu lapangan menampilkan posisi fase, dan geseran hanya mengubah fase itu; role dan formasi dasar tetap. Membuka halaman baru kembali ke formasi dasar. Pembanding taktik (`0x15990e4`) sekarang juga melihat perubahan fase, supaya Confirm saat bertanding muncul.
- Kode baru ditaruh di segmen baru di ujung file (PT_NOTE → PT_LOAD), jadi ukuran `libgame.so` bertambah 16.152 byte. Ini pertama kalinya cara ini dipakai; kalau game tidak mau terbuka, kembali ke v9.
- Uji emulator: baca posisi 1.200, geser per fase 150, banding taktik 60 putaran, langkah − / + dan Confirm IGE, 12 taktik ke mesin pertandingan v10 = v9: gagal 0. Yang ditiru (bukan kode asli): gambar layar, teks, tombol.
- **Spam crossing: belum ada di v10.** Tidak ada teks instruksi "sering crossing" di `libgame.so`; di halaman Attack hanya Early Crosses. Petunjuk: mesin punya 42 jenis instruksi pemain (`0x2c09280`) dan data kebiasaan per role (`0x2c0b038`); apakah salah satunya "sering crossing" = UNKNOWN. Look For Overlap sudah ada di game.
- Halaman IGE staf (`0x31077f8`) dan klub (`0x3107f10`) belum dilengkapi.

139. **Uji v10 di game (Bacad, 25 Des): gagal; diperbaiki jadi libgame v11.** Game terbuka dan halaman Tactics tampil (cara segmen baru jalan), tetapi tab Formation tidak mengganti fase, dan membuka tab Attributes di IGE membuat game menutup.
- Crash IGE: di `0x109e98c` register x0 bukan halaman (halaman ada di x19). Uji emulator v10 salah karena mengisi x0 sendiri; sekarang uji dimulai dari kode asli `0x109e984` dengan x0 berisi sisa hitungan.
- Tab: penyebab pasti belum diketahui (HYPOTHESIS: gaya tab terpilih tidak bisa disentuh, atau kode balik 7 tidak menggambar ulang). v11 memakai gaya tab biasa dengan warna tulisan tab terpilih, dan kode balik 5 seperti tombol Relationships (`0x2004`) di halaman yang sama. Fase juga bertahan kalau game membuat ulang objek halaman.
- SHA-256 v11 `e65447f3…eb7a`. Emulasi lolos; **belum diuji di game**.

140. **Uji v11 di game (Bacad, 25 Des): IGE Attributes OK, tab Formation tetap tidak berubah.** Dibuat libgame v12.
- Penyebab tab: di karier, Tactics - Formation digambar halaman Squad (`0x31054d0`, tanda `0x369a25c` = 1), bukan halaman `0x3116da8` yang ditambal v10/v11. Jadi dugaan log 139 (gaya tab, kode balik) tidak pernah teruji. v12 menambal kedua halaman; geser dan tukar pemain di halaman Squad mencari slot lewat posisi fase.
- Permintaan Bacad: centang Link Ability dipindah ke baris paling bawah (21).
- Permintaan Bacad: CA/PA akurat (PA dibuat bintang 5, aplikasi membaca 180). Penyebab VERIFIED (kode `0x109fdc8`): panah bintang memilih angka acak di dalam rentang; 5 bintang = 180–200. v12: panah memberi awal rentang (5 bintang = 200), angka tampil di samping teks bintang, dan ada baris Current/Potential Ability dengan − / + per 1. Angka yang dipilih ditulis persis saat Confirm.
- SHA-256 v12 `2cbf0129…0537`. Emulasi lolos (geser + tukar di halaman Squad 240, jarak satu garis 60, mesin v12 = v9); **belum diuji di game**.

141. **Uji v12 di game (Bacad, 25 Des): "sudah oke".** Fase In Poss. / Out of Poss. jalan di Tactics - Formation karier. Isi 5 foto di `catatan_foto.md`.
- Tulisan "Out of Poss." berwarna merah: penyebabnya warna tulisan tab diganti sendiri oleh v12. Di v13 warna dibiarkan dari gaya tombol.

142. **Permintaan Bacad (25 Des): tombol Base / In Poss. / Out of Poss. di samping lapangan (meniru tombol Relationships), edit coach dan staff lengkap, dan relasi ke pemain lain bisa diedit di IGE.** Dibuat libgame v13.
- Tombol fase: tiga tombol di jalur hijau kiri lapangan, dipasang dengan cara yang sama seperti tombol Relationships (`0xf4b700`: tambah lewat vtable halaman +0x10) sesudah lapangan digambar penuh (`0xfe8be4` Squad, `0x13780f4` Tactics). Tab Formation kembali seperti aslinya.
- Relasi (VERIFIED kode): daftar pasangan di `0x3a0e718` = vektor penunjuk ke {u32 orang A, u32 orang B, i16 nilai}. Fungsi asli dipakai: tambah pasangan `0x18389f8`, ubah nilai `0x183c484` (dibatasi −100..100). Garis: > 25 dan > 50 dua tingkat positif, < −25 dan < −50 dua tingkat negatif (`0x183c340`).
- Relasi di IGE: tab Attributes, bawah kepribadian, satu baris per rekan seklub + pemain lain yang sudah punya relasi (paling banyak 60), − / + per 10. Belum bisa: pasangan baru dengan pemain timnas dari klub lain (yang sudah punya relasi bisa).
- Staf: baris baru CA, PA (per 5), Reputation (per 250), formasi Preferred/Attacking/Defensive, 7 atribut yang namanya sudah pasti, 8 kepribadian, dan 3 trait yang bisa diajarkan (pelatih; nama dari teks game). CA/PA/reputasi/formasi/atribut hanya muncul kalau staf punya rekaman manajer. Halaman manajer: panah bintang CA/PA memberi nilai pasti dan angkanya tampil. 10 atribut lain belum ditampilkan karena namanya HYPOTHESIS.
- Bug yang ketahuan saat uji: tingkat penunjuk data trait salah, dan angka di atas 999 terpotong; dua-duanya diperbaiki sebelum dikirim.
- SHA-256 v13 `1d7dde2d…8fab`. Emulasi lolos (tombol dan ketukan di kedua halaman, relasi sampai tertulis, staf 4 jenis, uji v12 diulang, mesin v13 = v9 di 12 taktik); **belum diuji di game**.

143. **Permintaan Bacad (25 Des): cara "spam crossing"; Early Crosses dan Look For Overlap tidak bisa aktif bersamaan di Attack, dan dengan Look For Overlap WB cenderung mengumpan ke pemain terdekat. (v13 belum dicoba.)** Dibuat libgame v14 (isi v13 + crossing).
- Early Crosses dan Look For Overlap hanya saling mematikan di halaman Attack (`0x13860c8`), mesin menerima keduanya (VERIFIED: tabel konflik `0x7d8a10`, emulasi pengubah).
- Work Into Box menurunkan tingkat crossing pemain dan mematikan Early Crosses di mesin. Di save contoh taktik klub Bacad memakai Look For Overlap + Work Into Box, jadi ini LIKELY salah satu sebab WB jarang crossing.
- Mesin memberi nilai tiap pilihan aksi pemain yang memegang bola dan memakai nilai tertinggi; ada tingkat crossing per pemain (jarang/biasa/sering). Rincian di `format_specs/taktik_ip_oop.md`.
- v14: (1) dua pilihan itu bisa menyala bersamaan; (2) kalau keduanya menyala, semua pemain sayap (DR/DL, WBR/WBL, MR/ML, AMR/AML) memakai tingkat "sering" dan nilai pilihan crossing ×2,5 saat pemain ada di luar lebar kotak penalti. Berlaku untuk tim mana pun yang memakai keduanya; tim lain tidak berubah. Angka 2,5 = perkiraan, bisa diubah sesudah uji.
- SHA-256 v14 `20f8561b…43f6`. Emulasi: tombol, pengubah, tingkat crossing 3.300 pemain, nilai aksi 4.000 contoh, dan semua uji v13 diulang: 0 gagal. Belum diuji di game; jumlah crossing nyata belum diketahui.

144. **Koreksi Bacad (25 Des): kalau Early Crosses dan Look For Overlap menyala bersama, early cross masih bisa terjadi; maunya WB/winger overlap dulu baru crossing. Look For Overlap memang membuat WB naik ke garis gawang. Usul Bacad: tambah tombol khusus crossing.** Dibuat libgame v15, menggantikan v14.
- Halaman Attack: baris itu menjadi tiga tombol, Early Crosses | Look For Overlap | **Overlap + Cross**. Hanya satu yang menyala; mengetuk yang menyala mematikannya. Dua tombol lama kembali seperti game asli.
- Overlap + Cross disimpan sebagai dua bit lama sekaligus (0x300), jadi tidak perlu data baru di save. Di game tanpa patch, save itu terbaca sebagai keduanya menyala.
- Saat menyala: pemain sayap memakai tingkat crossing "sering" dan "dari dekat garis gawang" (pengaturan bawaan mesin); nilai pilihan crossing ×2,5 bila jarak ke garis gawang ≤ 17 m dan di luar lebar kotak penalti, ×0,25 bila masih lebih jauh dari 17 m. Angka pengali = perkiraan.
- SHA-256 v15 `8eb36671…56b6`. Emulasi: tiga tombol, ringkasan, tingkat crossing 3.300 pemain, nilai aksi dua arah serang, dan uji v13 diulang: 0 gagal. Belum diuji di game.

145. **Hasil uji v15 dan libgame v16 (26 Des).** Dari 7 foto Bacad: tiga tombol di kiri lapangan muncul dan jalan; Attack punya tiga tombol (Overlap + Cross menyala); IGE pelatih jalan sampai trait tersimpan; relasi di IGE jalan; tidak ada crash. Statistik crossing belum ada.
- Permintaan: dasar tombol fase gelap; simbol Overlap + Cross di lapangan; trait pelatih berupa pilihan dan arti Complexity; arti panah bawah di stat pemain; relasi skala 0–20 di tab sendiri, berwarna, tidak banyak gulir; menu setelan pertandingan di Options karier; pilihan seluruh pertandingan.
- Kesalahan v15: teks yang diganti di 0x1383884 ternyata nama gambar (`/gui_images/icons/formation/overlays/`), jadi simbolnya hilang. v16: dua gambar asli digambar bersama (overlap penuh, crossing dipendekkan 45% di atas).
- v16: (a) tombol fase gelap, yang aktif biru; (b) IGE pemain dapat tab kelima **Relationships**: petak nama + angka 0–20 (10 netral), warna sama dengan garis di lapangan, ketuk nama lalu − / +, tombol All 20; hanya yang diubah yang ditulis (angka × 10 − 100); (c) Edit Staff dua kolom; trait pelatih jadi petak pilihan, dikelompokkan Basic / Advanced, tanpa batas tiga; (d) **Match Settings** di menu Options karier (halaman yang sama dengan yang di pertandingan); (e) pilihan ketiga **Full Match** di baris Highlights.
- Complexity (VERIFIED, `0x188fba8`): sifat tetap tiap trait, bukan nilai pelatih; Advanced = bit 4, 11, 13, 14, 20, 21, 23, 31, 32, 36, 42, 44, 45, 47, 50, 60. LIKELY (`0x1880b44`): trait Advanced hanya diberikan game ke pelatih tingkat tinggi.
- Panah merah di stat: gambarnya `training_down_small/med/large` dan pasangannya `training_up_*` (`0xf366c4`), tiga tingkat. LIKELY: atribut itu sedang turun menurut latihan; panah besar = perubahan besar.
- Full Match: mesin menyimpan gerak pemain tiap langkah (±4 per detik pertandingan), jadi pertandingan langsung bisa ditampilkan utuh; pertandingan tersimpan hanya punya cuplikan, jadi tetap highlight. Lama pertandingan mengikuti Highlight Speed (HYPOTHESIS: 100 ms ≈ 36 menit, 60 ms ≈ 22 menit). Rincian: `research/format_specs/taktik_ip_oop.md`.
- SHA-256 v16 `fcacc782…6d89`, 52.545.146 byte. Emulasi semua bagian + uji lama: 0 gagal. Belum diuji di game dan **belum dikirim** (lihat 146).

146. **Permintaan baru Bacad (26 Des): liga reserve Indonesia bisa promosi dan degradasi di 3 level; semua dijadikan satu paket zip supaya sekali pasang.**
- Keadaan sekarang: tiga grup reserve mengikuti kasta tim utama, tanpa promosi/degradasi sendiri (poin 42–44). Aturannya ada di `sicomps.fmf` (`nation_idn_reserve_comps`); pola pembanding = liga reserve negara lain di file yang sama.
- Wadah kerja sekarang tidak lagi punya `sicomps.fmf` dan `db_archive_2707.fmf`, jadi belum bisa dianalisa. UNKNOWN: apakah game mengizinkan promosi/degradasi tim reserve yang dibuat otomatis (tidak ada record di club.dat).
- libgame v16 digabung ke zip yang sama setelah liga reserve selesai.

147. **Penjelasan Bacad soal liga reserve (26 Des).** Spanyol: tim reserve bermain di liga umum di bawah tim utamanya, dan tidak bisa naik ke liga yang sama walau juara. Inggris (seingat Bacad): liga khusus reserve yang bertingkat, ada promosi/degradasi, tidak pernah masuk liga tim utama.
- Pola yang dipakai untuk Indonesia: seperti Inggris (sesuai poin 44): 3 tingkat liga khusus reserve, naik-turun sendiri, tidak mengikuti kasta tim utama.
- Yang masih harus dicek di `sicomps.fmf` / `db_archive_2707.fmf`: apakah aturan reserve Inggris di game memang punya promosi/degradasi, dan apakah tim reserve di sana punya record klub sendiri (klub Indonesia tidak punya, poin 57). Belum dikerjakan; menunggu dua file itu.

148. **File dari APK terpasang diterima (26 Des): `sicomps.fmf` = v12 `e9ca6da8…` dan `db_archive_2707.fmf` = v16 `7e0a640f…`, sama persis dengan build kita. Liga reserve bertingkat dibuat lewat libgame (masuk v16); sicomps dan db tidak berubah.**
- Pola negara lain (dari `comps.dbc`): Belanda punya Dutch U21 Premier/First Division dengan promosi, degradasi, dan playoff, tetapi aturannya bertanda versi 1 dan klubnya punya record sendiri (8 klub). Dari kode (`0x2aff2f0`): versi 2 = mobile saja, 3 = fmc, 4 = PC, 5 = fmc + mobile, 1 = PC + fmc, 6 = mati, kosong = semua. Jadi aturan Belanda LIKELY tidak dipakai di mobile. Korea dan Argentina memakai kompetisi reserve tanpa tanda versi, tetapi isinya mengikuti liga tim utama.
- Kode (`setup_leagues`, `0x28229c0`): tiap musim tim reserve dikumpulkan, liga reserve lama dihapus, lalu dibuat lagi menurut tingkat liga tim utama.
- v16: untuk Indonesia (U21/reserve) tingkat itu diganti tingkat reserve sendiri dari klasemen musim lalu. 3 teratas naik, 3 terbawah turun; Group 1 = 18 tim, Group 2 = 20, Group 3 = sisanya. Musim pertama karier (belum ada klasemen) mengikuti kasta tim utama. Tim reserve tidak pernah masuk liga tim utama.
- Karier lama: berlaku mulai pergantian musim berikutnya (LIKELY; aturan dan klasemen reserve ikut tersimpan di save).
- Emulasi kode asli + tambahan: 12 musim acak, ukuran tetap 18/20/23, tepat 3 naik 3 turun, negara lain tidak berubah: 0 gagal. Belum diuji di game.
- SHA-256 v16 final `b937822d…49f0`, 52.546.342 byte (menggantikan `fcacc782…` di poin 145). Dikirim sebagai satu zip.

149. **Koreksi Bacad (26 Des): Liga 4 hanya punya tim, tidak ada liganya.** Dicek di `sicomps.fmf` v12: Liga Nusantara tidak punya aturan degradasi, dan Liga 4 hanya dirujuk Piala Indonesia dan `nation_idn_comps`. Jadi tidak ada klub yang turun ke atau naik dari Liga 4.
- Liga reserve: 61 tim tetap (18/20/23), hanya bertukar tempat antar tiga grup. Kode v16 tidak perlu diubah; penanganan klub keluar/masuk hanya cadangan.

150. **Uji v16 oleh Bacad (26 Des, 12 foto) dan perbaikannya di v17.** Zip terpasang dan tombol gelap, simbol, Match Settings, serta tab Relationships muncul. Lima masalah:
- Jarak tombol Base/In/Out tidak sama dan terlalu jauh. Di foto celahnya 53 dan 67 piksel. v17: jarak sama, letak 10/20/30% tinggi lapangan.
- Nama di Relationships gelap, dan trait pelatih tidak bertanda. Sebab (VERIFIED dari kode dan warna di foto): `0xbad088` mewarnai gambar yang sedang terpasang, jadi warnanya menumpuk. Petak `0xf44a30` sudah diwarnai game sekali, lalu kode kita mewarnainya lagi sampai hitam. v17 memasang gambar asli (`0xbb3ac0`) sebelum mewarnai. Judul trait diberi "(blue = can teach)".
- Menu setelan terpotong. Sebab: dasar daftar 760 satuan, layar 720; menu asli 9 baris jadi tidak pernah terlihat. v17: dasar 716 dan tinggi baris 62 (dari 70) hanya untuk menu setelan.
- Match Settings menutup game. Sebab: halaman `0x11d0de0` memanggil "apakah ini replay" (`0xb615a4`) 6 kali, v16 baru menjaga 3. Di luar pertandingan penampilnya kosong. v17 menjaga keenamnya. Uji lama tidak menggambar isi halaman, jadi lolos.
- Liga reserve tidak naik-turun (Barito dan De Red keluar, Madura bertahan = masih ikut kasta tim utama). Sebab: aturan menulis jenis 2 (U21), tetapi di mobile `0x28209f0` mengubah semua jenis menjadi 0 (Reserves) dan mask menjadi 0x201. Kode v16 hanya menerima jenis 2, dan ujinya juga memakai 2. v17 menerima jenis 0.
- Teramati di foto Season Review 2029/30: Liga Nusantara tidak punya juara ("-"). Belum diperiksa.
151. **Permintaan Bacad (26 Des):** (a) Shape punya setelan terpisah untuk Base dan In/Out Possession; (b) team talk saat jeda babak bisa memarahi atau memuji lebih dari satu pemain.

152. **Bacad (26 Des): isi tim reserve tidak selalu U21, ada yang berumur 30.** Cocok dengan temuan di log 150: di mobile jenis timnya "Reserves" (0) tanpa batas umur; "U21" hanya tulisan di file aturan.
153. **Permintaan Bacad (26 Des, dengan foto):** ganti bahasa dari Settings saat karier aktif, tanpa keluar karier. Di foto, pilihan Language abu-abu (terkunci).
154. **Team talk lebih dari satu pemain (v17, belum diuji di game).** VERIFIED dari kode: objek team talk (`0x19a9410`) hanya menyimpan satu pemain dipuji (+0x18) dan satu dimarahi (+0x1c); `0x19a11ec` memberi nada ke tiap pemain (0 puji, 2 marah, selain itu nada tim). v17 menyimpan daftar sendiri (maks. 40). Di halaman pilih pemain (`0x1395a08`) ketuk = tandai/batal dan halaman tetap terbuka; baris yang ditandai disorot oleh game sendiri. Kartu pemain di halaman team talk membuka daftar lagi; tanda silang mengosongkan semuanya. Uji `uji_v17t.py`: lulus.

155. **Shape per fase (v17, belum diuji di game).** Halaman `0x137fda4` (isi Shape `0x138071c`, ketukan `0x1385a48`). Baris paling atas: Base / In Possession / Out of Possession. Pilihan yang belum diubah ikut Base. Disimpan di bit A 40–57 yang tidak dipakai game (salinan 64 bit penuh, jadi ikut ke save). Di mesin: `0x2ce3a80` dipanggil tiap kali bola berpindah tim (+0x728 = 1: tanpa bola), v17 mengganti mentality (+0x105) dan bit instruksi (+0xe0/+0xe8) lalu menyiapkan ulang taktik (`0x2f4204c`). Emulasi: hasilnya sama byte demi byte dengan taktik yang sejak awal disetel begitu. Uji: `uji_v17s.py`, `uji_v17m.py`.
156. **Ganti bahasa di dalam karier (v17, belum diuji di game).** Kuncinya hanya `0x12ec248` (tanda "karier dimuat"). CONFIRM memakai jalur yang sama dengan awal karier (`0x19e4a80` teks, `0x1a81e3c` nama), tanpa menutup karier.
157. **Permintaan Bacad (26 Des):** saat pertandingan, membuka menu ubah taktik dan tombol cepat Counter/Attacking/Overload harus langsung mem-pause dan langsung berlaku; bawaan game menunggu bola mati.

158. **Menu taktik terbuka seketika saat pertandingan (v17, belum diuji di game).** Di halaman pertandingan (`0x10c7a0c`), taktik 0x1042, mentality cepat 0x1048, dan pergantian cepat 0x1091 hanya menyimpan permintaan (viewer +0x173a) dan status 6; halaman baru dibuka (`0x10c8760`) saat viewer +0x1716 = 1, yaitu di bola mati. v17 menyalakan tanda itu begitu tombol diketuk (kecuali jeda, selesai, replay, dan pertandingan tersimpan). Mesin memeriksa perintah di setiap langkah (`0x2c782ac`), jadi perubahan diterima di tengah bola hidup. Batasnya: mesin menghitung sampai 80 langkah (± 20 detik jam pertandingan) di depan gambar, jadi hasilnya bisa baru terlihat sesudah bagian itu lewat. Pergantian pemain di tengah bola hidup juga jalan saat itu juga.
159. Tombol mentality cepat berlaku untuk semua fase sampai taktik disetel lagi di menu taktik (bit 84–87 titipan). Sesudah tiap perintah, v17 mengembalikan nilai fase yang sedang berjalan.
160. **Paket v17 dikirim:** libgame `e3995ed5…d444f`, 52.551.290 B, berisi poin 150–159. Semua rangkaian uji emulasi lulus; belum diuji di game.
161. Season Review 2029/30 menampilkan Liga Nusantara tanpa juara ("-"): lihat poin 162.

162. **Penyebab juara Liga Nusantara kosong (26 Des).** Saat fase grup disatukan ke induk (build v16 db/sicomps v8), semua babak bergeser satu nomor, tetapi dua penunjuk di tingkat kompetisi tidak ikut: `sfal` sfar 2 `indx` (babak penentu juara) dan `Tp3t` `stag` (babak yang meloloskan klub promosi).
- Liga Nusantara: menunjuk babak 8 besar (stage 1), padahal final di stage 2 → juara "-". Championship: menunjuk fase grup (stage 0), padahal Champions Playoff di stage 1 → juara yang tercatat LIKELY diambil dari klasemen grup, bukan pemenang final (juara Persijap di foto perlu diragukan).
- Bukti di data: 163 dari 167 `Tp3t` id 35 bawaan menunjuk babak gugur; dari 125 `sfal` sfar 2 tanpa `comp` di luar liga kita, 85 menunjuk babak gugur dan hanya 1 menunjuk fase grup. Arti `sfal` disimpulkan dari pola data, belum dari kode game (LIKELY).
- Perbaikan: `unify_idn_leagues_v2710.shift_deciding_stage` (untuk build baru) dan `scripts/patch_sicomps_babak_penentu.py` (langsung pada v12). Hanya dua berkas aturan dan dua baris versi di comps.txt berubah; berkas lain identik. sicomps v13 `b0155aa2…077a`, 51.835.595 B.
- Karier lama memakai aturan yang ikut tersimpan (LIKELY, `docs/PASANG_v16.md`), jadi perbaikan ini untuk karier baru. Belum diuji di game.
163. **Paket v18 dikirim:** libgame v17 (tidak berubah) + sicomps v13 dalam satu zip.

164. **Laporan uji libgame v17 dari Bacad (26 Des) dan perbaikannya di v18.** Laporan: (a) ganti bahasa ke Indonesia di karier lalu Confirm: crash, dan sesudah dibuka lagi game sudah berbahasa Indonesia; (b) tombol mulai pertandingan: crash sebelum gambar formasi dan susunan pemain kedua tim, sebelum team talk; (c) reputasi staf 10000 hanya 4 bintang; (d) banyak teks Inggris di mode Indonesia; (e) minta perbaikan juara berlaku di karier lama.
   - **(b) Crash sebelum pertandingan.** VERIFIED di simulator: `shape_convert` v17 memberi `0xb6d638` salinan taktik yang kosong, padahal fungsi itu selalu memanggil `0x159d7f8` (mencari kiper lewat penunjuk posisi di taktik +8), jadi alamat 0 terbaca. Terjadi pada setiap taktik yang punya pilihan In/Out of Possession di Shape. Uji v17 lama lolos karena simulator mengizinkan baca alamat 0. Uji baru: v17 gagal 8 dari 8, v18 0 dari 8, hasil Base sama dengan aslinya. v18 meminjam taktik asli lalu memulihkannya. `shape_commands` sekarang hanya bekerja untuk tim yang memakai Shape per fase. Belum terbukti: apakah Bacad memang mengatur Shape per fase, dan apakah bahasa ikut berperan.
   - **(a) Ganti bahasa di karier.** Fungsi terapkan `0x146b120` membuang dunia permainan (`0x144d12c`) dan memuat ulang database (`0x144ce04`); LIKELY itu sebab crash. v18: kalau karier aktif (`0x3bde1d0`+0x2e6), hanya nama yang dimuat, `0x1a81e3c(bahasa,1,1)`, sama seperti saat memuat save (`0x19dda40`).
   - Pengaman lain: 22 klub klon (termasuk Gresik United) memakai penanda gender nama 255 di `.lng` selain Inggris, klub bawaan 0. v18 membacanya sebagai 0 (`0x1a09ea8`); `build_v2710_db.py` menulis 0 untuk build db berikutnya.
165. **Bintang reputasi staf.** `0xb83710`: setengah bintang = (lencana + reputasi/1000 + Current Ability/20 + 2) x 0,35; lencana 1, atau 6 dan 10 untuk dua tingkat teratas (nilai 2 dan 3 di data). Reputasi 10000 + CA 64 + lencana emas = 4 bintang; CA 140 = 5. v18: reputasi 10000 selalu 5 bintang, nilai lain tetap seperti aslinya (420 kombinasi dicocokkan dengan fungsi asli).
166. **Juara liga di karier lama.** Aturan liga tersimpan di save, jadi sicomps v13 hanya sampai ke karier baru. v18 membetulkan kedua penunjuk babak setiap kali aturan Championship (1442) dan Liga Nusantara (1439) dibaca (`0x2379b34`). Diuji dengan pembaca asli game `0x231dfa4`: aturan v12 berubah persis menjadi aturan v13, aman dibaca berulang, aturan v13 tidak berubah. Musim yang sudah lewat tetap kosong.
167. **Bahasa.** Semua teks tambahan kita (Edit Staff, IGE, tombol fase, Shape, Match Settings, Full Match, petunjuk team talk, petak trait) punya versi Indonesia dan mengikuti bahasa game. Teks bawaan game yang belum diterjemahkan ada di file terjemahan APK (`.ltf`/`.ltc`), belum kita miliki. Di mode Inggris, nama kompetisi di `eng.lng` tidak memuat kata Indonesia; file terjemahannya belum bisa dicek.
168. **Paket v19 dikirim:** libgame v18 (`56aee87b…`, 52.554.002 byte) + sicomps v13 dalam satu zip. Belum diuji di game.

169. **Hasil uji paket v19 dari Bacad (26 Des, foto di `catatan_foto.md`).** Pertandingan mulai normal dalam bahasa Indonesia. Tiga masalah: (a) Match Settings di karier → Confirm: crash; (b) juara Liga Nusantara tetap "-" sebelum dan sesudah ganti musim; (c) timer tambahan waktu kembali ke 0.
170. **Crash Confirm (VERIFIED di emulasi).** Sesudah menyimpan pilihan, `0x11d2880` memanggil pencatat statistik `0x1454914` yang membaca id pertandingan dari penunjuk kosong bila tidak ada pertandingan. libgame v19: `settings_report` melewatinya di luar pertandingan. Saat pertandingan berjalan tetap seperti asli.
171. **Timer tambahan waktu (bug bawaan game, hanya tampilan Piala Dunia; VERIFIED di emulasi).** Di `0x142d120` game memakai menit yang dibatasi 45/90, bukan menit sebenarnya, jadi menitnya selalu 0 dan timer kembali ke 0:00 tiap 60 detik. v19 memakai menit sebenarnya (+0x3e). Lama tambahan waktunya sendiri tidak pernah salah. Dugaan bahwa pergantian scene ikut berperan tidak terbukti: jam mesin hanya maju.
172. **Juara Liga Nusantara di karier lama.** Dari pembacaan kode: `0x2405a40` dijalankan saat sebuah babak selesai, mencocokkan nomor babak dengan `sfal` (sfar 2), lalu `0x24211b4` mencatat juara lewat `0x24b4c0c`. Jadi arti `sfal` yang di poin 162 masih LIKELY kini terbaca dari kode. Final 2029/30 selesai sebelum aturan dibetulkan, jadi musim itu tetap "-". Juara pertama yang benar diharapkan muncul sesudah final musim 2030/31 (belum diuji di game). Juara Championship 2029/30 (Persijap) berasal dari fase grup, bukan Playoff.
- Memanggil ulang pencatat juara untuk musim lama TIDAK dibuat: fungsinya menulis langsung ke riwayat karier dan akibatnya tidak bisa diuji di sini. Pilihan lain: mengisi riwayat lewat Editor Save di aplikasi web, kalau letaknya di save ditemukan (belum diteliti).
173. **Keputusan Bacad:** Shape hanya dua fase, In Possession dan Out of Possession, tanpa Base. v19: pilihan In ditulis ke instruksi taktik biasa, pilihan Out ke bit Out; mengubah satu fase tidak mengubah fase lain. Pilihan lama dari v17/v18 tetap terbaca. Yang dihapus hanya pilihan Base di halaman Shape; tombol fase formasi di Tactics tidak diubah.
174. **Paket v20 dikirim:** libgame v19 (`1a0f0d69…`, 52.554.042 byte) + sicomps v13 (tetap) dalam satu zip. Belum diuji di game.

175. **Hasil uji paket v20 dari Bacad (27 Des): "sudah oke semua".** Confirm di Match Settings, timer tambahan waktu, dan Shape dua fase bekerja di game. Sisa satu: juara Liga Nusantara, yang baru terlihat sesudah final berikutnya. Jalan pintas yang disarankan: buka save dari sebelum final Liga Nusantara (aturan dibetulkan saat save dibuka), lalu jalankan sampai final selesai.

176. Bacad tidak punya save sebelum final Liga Nusantara (27 Des), jadi uji juara menunggu karier utama sampai final 2030/31. Diminta: simpan di slot terpisah tepat sebelum final, dan sesudahnya kalau juara masih "-".

177. **Permintaan baru: token tester (27 Des, tahap rancangan, belum dikerjakan).** Alasan: APK uji dijual lagi oleh seorang tester yang memakai banyak akun. Yang diminta Bacad: (a) token offline seperti token listrik, 1 token = 1 HP; (b) aplikasi pembuat token yang mencatat token dan pemakainya; (c) layar token muncul saat game pertama dibuka, sebelum Settings - Accessibility dan menu utama; (d) dari APK yang dijual harus bisa diketahui milik tester mana.
- Usulan (HYPOTHESIS, belum diuji): kode HP + nomor paket ditandatangani kunci rahasia di HP Bacad, game hanya memuat kunci publik. Tiap tester mendapat paket bernomor tersembunyi, dan token hanya cocok untuk paket itu. Kunci rahasia dan daftar tester tidak boleh masuk repo.

178. **Keputusan token tester (27 Des).** Token berlaku per versi; tester lama mendapat token baru untuk versi baru, dan semua token tercatat di riwayatnya. Alur disetujui: game menampilkan ID HP → tester mengirimnya → Bacad memasukkannya di aplikasi pembuat token → tester menempelkan token lalu Confirm. Bentuk aplikasi diserahkan ke Claude: dipilih halaman web yang bisa dipasang di HP dan jalan offline, dengan cadangan data ke file. Belum dikerjakan; bentuk token ditetapkan sesudah isi APK diperiksa.

179. **Keputusan (27 Des): satu APK untuk semua tester** (tester banyak, file besar, tidak mau sign dan unggah berkali-kali). Usulan paket bernomor per orang di poin 177 batal. Gantinya (usulan, belum disetujui): nomor tester ditaruh di dalam token dan tampil di layar game sesudah token aktif; ID HP memuat merek/tipe HP; token versi baru hanya untuk tester yang memberi laporan. Batasan: file APK saja tidak menunjukkan penjualnya.

180. **Keputusan (27 Des): pelacakan token cukup lewat daftar.** Dari usulan poin 179 hanya cek pemilik token yang dipakai: generator mencatat nama akun per token, dan token yang ditempel di generator menampilkan pemiliknya. Tidak dipakai: nomor tester di layar game, tipe HP di ID, aturan satu HP, syarat laporan, masa berlaku.

181. **Pemeriksaan isi APK untuk token (27 Des).** `AndroidManifest.xml` dan 5 file dex diterima (paket `com.netflix.NGP.FootballManagerMobile` 27.1.0). VERIFIED: aplikasi mulai dari `com.sigames.fmm.FMHMain`; kelas itu mendaftarkan diri ke `androidoyunclub` dan `onCreate`-nya berupa kode native, jadi pembukaan game melewati kode pihak ketiga (lihat catatan `libandroidoyunclub.so`). Kegunaan kode itu UNKNOWN, isinya tidak dibongkar.
182. **Token di APK utuh tidak dikerjakan (keputusan Claude, 27 Des).** Alasan: APK dasarnya kemasan ulang pihak ketiga dari game berbayar milik SEGA/Netflix, dan token itu akan menjadi alat penyebarannya. Mengganti janji di poin 177-180. Usulan pengganti, menunggu jawaban Bacad: membagikan mod saja lewat aplikasi web; tester memasukkan APK miliknya dan kode undangan, lalu hasilnya diberi tanda tersembunyi per tester. Belum diuji: apakah APK resmi Netflix tetap bisa dibuka sesudah di-sign ulang.

183. Bacad tetap meminta token di APK (27 Des). Claude tetap tidak mengerjakannya untuk APK kemasan ulang ini (alasan di poin 182). Usulan bagi mod saja masih terbuka.

184. **Keputusan (27 Des): usulan bagi mod saja ditolak Bacad**, karena mod besar (database sudah ditambah) dan ia tidak mau membebani tester. Token di APK utuh juga tidak dikerjakan Claude (poin 182). Topik pembatasan tester ditutup; yang masih ditawarkan hanya tulisan "Mod gratis, dilarang dijual" di menu utama.

185. Info Bacad (27 Des): sebagian penyebar memakai link pemendek beriklan ("link receh"), jadi pengunduh tidak merasa membeli. Usulan kalimat di menu utama diubah: menyebut link beriklan dan satu akun resmi, bukan hanya "dilarang dijual". Menunggu nama akun.

186. **Ide proyek baru (27 Des, belum diputuskan):** game karier sepak bola buatan sendiri: jadi manajer atau pemain, main sendiri atau otomatis, taktik dan analisis lengkap (heatmap, pergerakan), format liga seperti aslinya, pertandingan dipercepat. Saran Claude: 2D tampak atas, mulai dari purwarupa satu pertandingan, di repo terpisah.

187. **Proyek game baru dipisah dari mod.** Bacad membuat repo privat `football-career-2d` untuk game karier sepak bola 2D
     (manajer atau pemain). Keputusan Bacad: statistik dan analisis modern lengkap, sport science, karier pemain mulai U15
     dengan kompetisi usia muda resmi, layar landscape dengan kontrol pemain, dan sasaran "jauh lebih baik dari FMM27".
     Kode, rencana, dan catatan game itu hanya ada di repo tersebut; repo ini tetap khusus mod FMM27.

### Menunggu dari Bacad
- Tulisan "Mod gratis, dilarang dijual" di menu utama: mau atau tidak, kalimat, dan nama akun. Repo GitHub diubah ke privat.
- ~~Uji paket v20: Confirm, timer, Shape~~: oke (poin 175). Sisa: juara Liga Nusantara dan Championship sesudah final (pakai save sebelum final, atau akhir musim 2030/31).
- Sisa uji v19: ganti bahasa di karier; bintang staf dengan reputasi 10000.
- File terjemahan APK untuk Indonesia dan Inggris (`.ltf`/`.ltc`), untuk melengkapi teks bawaan game.
- Uji sicomps v13 (karier baru): akhir musim, Season Review menampilkan juara Liga Nusantara = pemenang final, dan juara Championship = pemenang Champions Playoff.
- Uji v17: (1) jarak tombol fase, nama di Relationships, Match Settings, tanda trait; (2) Shape → tiga pilihan fase; (3) Game Options → Language → Confirm di karier aktif (simpan dulu); (4) saat bola hidup tekan menu taktik dan tombol cepat; (5) team talk jeda: puji/marahi beberapa pemain; (6) liga reserve sesudah ganti musim.
- Uji liga reserve (v16): sesudah ganti musim, bandingkan Indonesian Reserves Group 1–3 dengan klasemen akhir musim lalu (3 teratas naik, 3 terbawah turun).
- Uji libgame v16: tombol fase gelap, simbol Overlap + Cross, tab Relationships di IGE, petak trait pelatih, Options → Match Settings (buka, Confirm, X), Full Match (jalan utuh, halaman lain masih bisa dibuka, lama pertandingan).
- Crossing (v15/v16): nyalakan Overlap + Cross, matikan Work Into Box, lalu lihat letak dan jumlah crossing di pertandingan.
- ~~Uji isi v13 lewat v15~~: tombol fase, relasi, dan Edit Staff pelatih oke (poin 145). Sisa: Edit Staff untuk scout, physio, manajer.
- Foto daftar pilihan role di Tactics untuk DC, DR, DMC, dan AMR, untuk memastikan enam nama role bertanda (?).
- Uji formasi dasar hasil edit aplikasi: Tactics menampilkan formasi baru, tiap pemain di posisi yang dipilih, dan perannya cocok.
- ~~Foto halaman Tactics → Shape, Defence, dan Attack~~: diterima (poin 125). Berikutnya: save yang diekspor dengan pilihan yang sama seperti di foto, untuk mencocokkan bit lainnya.
- ~~Uji libgame v9: Tactics saat bertanding~~: oke (poin 136). Lainnya, kalau sempat: (1) Tactics dan layar sebelum pertandingan menampilkan formasi dasar, (2) pertandingan jalan tanpa crash dan pemain berpindah saat menyerang/bertahan, (3) ekspor save sesudahnya.
- Uji libgame v5 (garis dua arah) dan trait staf hasil edit; foto Trainable Player Traits milik Farid Ridwan, Ibnu Abas, Satria Tama untuk mencocokkan nama.
- Uji pembeda poin 57: karier Persib & Persibo (skuad utama asli?), halaman Staff klub ori, manajer Persib/Persija, bahasa game + nama Inter/Napoli/Atlético, daftar folder logo timnas modder, contoh pemain tanpa wajah.
- Hasil uji db v7 sesuai `docs/CEKLIST_UJI_27.1.0.md` (termasuk anggaran Persib/Borneo vs pembanding); (angka minimal & target SL sudah diterima, poin 50).
- ~~Keputusan koefisien~~ dan ~~screenshot reputasi~~: diterima (poin 48).
- Uji db v6: pita reputasi klub IDN di editor (Persib Continental, PSM Top Division, Persibo Regional, Gresik Top Division), anggaran tiap kasta, Adjust Budgets tidak freeze (termasuk Liga 4); akhir musim 1: juara → ACL Two, runner-up → Challenge League?
- Untuk jadwal lompat: screenshot klasemen/daftar tim grup Championship & Liga Nusantara di musim ke-2 (sesudah promosi/degradasi pertama), atau info berapa tim di tiap grup saat liga tidak mulai.
- Hasil uji APK 27.1.0 mod (layar awal: Indonesia & Liga Nusantara muncul? klub/pemain/staf/logo/wajah).
- `db_archive_2706.fmf` **B7b** dan `sicomps.fmf` **B7b** (folder "B7b" di HP), zip pecah MT Manager — sumber kompetisi Indonesia, klub klon, stadion baru, rivalitas, aturan Liga Nusantara, daftar muat IDN.
- ~~File ori 27.1.0~~: semua sudah diterima (poin 20–21).
- Cek unduhan per entri setelah aplikasi diperbarui: nama file harus tanpa `.txt`.
- ~~Screenshot atribut~~ (diterima 23 Nov, dari game modder). Berikutnya: eksperimen terkendali di game ori 27.1.0 (lihat `research/kalibrasi/kalibrasi_atribut.md`) + screenshot daftar entri db_archive 27.1.0.
- Nama file db_archive 27.1.0 + lokasi di `assets/`; screenshot info arsip (ukuran, SHA-256, flag, jumlah entri) untuk ketiga arsip 27.1.0.
