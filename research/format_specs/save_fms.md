
## Unlockables & title manajer — petunjuk dari libgame.so (v20 = SHA 0e6ec00a…446f, 24 Des)
String di libgame.so (VERIFIED ada; cara pakai HYPOTHESIS): `unlockables` dengan kunci `rich_benefactor`, `become_unsackable`,
`abolish_transfer_windows`, `abolish_work_permits`, `remove_loan_restrictions`, `in_game_editor`; data title
`manager_titles/manager_titles`, `manager_titles/unlock_milestones`, `manager_titles/decay_milestones`,
`manager_titles/player_impacts`, `manager_titles/manager_impacts`, akhiran `.json`; kelas `MANAGER_TITLE_MILESTONE`;
achievement terkait: `achievement_no_work_permits_required`, `achievement_no_loan_restrictions`, `achievement_master_of_dark_arts`,
`achievement_bus_driver`, `achievement_trophy_hoarder`; kanal `ACHIEVEMENTS_NETFLIX_CHANNEL` (versi Netflix).
Dugaan: syarat buka kunci & ambang title dibaca dari file JSON di dalam aset APK → kalau ketemu, cukup ubah data (ambang 0)
tanpa menambal kode. Perlu daftar isi APK (`unzip -l`).

- Log 94: people.first/second/common di save menunjuk file nama database (maks 32.998 / 43.946 / 5.239), bukan daftar nama di save. Untuk memetakan nama perlu first/second/common_names.dat dari db_archive_2707 yang terpasang.
- Manajer pengguna: people UID 0xFFFFFFFF (non_player); club_index-nya = klub karier. Nomor punggung = players offset 72. dob_day = hari ke-n sejak 1 Jan (VERIFIED: Jordan Zamorano 2001-02-07).

- Kepala save (VERIFIED untuk tanggal, log 130): 3 teks nama klub (u32 panjang + isi), 8 byte, 3 teks nama negara, 8 byte, lalu tanggal karier u16 hari ke- (0 = 1 Januari) + u16 tahun. Kode: `readGameDate`.

## Lokasi save & tabel indeks nama (25 Des; sumber: yoseptegar6-debug/fmm27-legend-editor, dicek ulang di file Bacad)
- Save asli: `Android/data/com.netflix.NGP.FootballManagerMobile/files/` (folder karier). File di `export_career_1` adalah salinan ekspor; mengubahnya tidak mengubah karier (uji Pace log 95). Sesudah menaruh save: tutup game dari Recent Apps lalu Load Game.
- Tabel indeks nama: 3 tabel berurutan `FF×8 + u32 N + N × 16 byte` = Surname (43.947), FirstName (32.999), CommonName (12.770); u32 pertama tiap entri = index daftar nama (tabel 0). people.second → Surname, people.first → FirstName, people.common → CommonName. Di file ini mulai offset 41.751.057. VERIFIED: Lionel Messi, Jordan Zamorano, Bayu Hardian, 25 pemain Gresik.
- Save tidak memakai checksum: VERIFIED (uji Pace Jordan Zamorano 8 → 20 tampil di game; save dimasukkan lewat impor ulang sesudah save lain dihapus).
- **Title manajer pengguna** (log 98, VERIFIED 4 save): `ff ff ff ff ff 00 00` + u16 n_terbuka + n × u8 nomor title + u16 n_aktif + n × u8 (satu per jenis; jenis 1 taktik, 2 spesialisasi, 3 man management, 4 squad building). Nomor = urutan manager_titles.json. ±70,8 MB (sebelum zstd). Skrip `scripts/save/titles_fms.py`. Menambah title terbuka menggeser isi file — DITERIMA game (uji log 99). Daftar ini = title yang boleh dipilih; ikon "diraih" & reaksi pemain disimpan di rekaman milestone sesudahnya (UNKNOWN).

## Hubungan pemain & pengaruh ke tim (log 101)
Urutan pasangan berpengaruh pada garis Tactics (VERIFIED kode + emulasi, log 115): cek posisi `0x1839ab4` menerima sayap→striker, tidak striker→sayap. Pemain yang lebih ke tengah-depan ditulis kedua (`orderPair`). Reason relasi tidak dibaca oleh garis.

Kode: `findChemistry`, `setChemistry`, `findInfluence`, `syncInfluence` di `src/core/formats/save/saveFms.ts`; Python `scripts/save/relasi_fms.py`.
- Hubungan (VERIFIED): `u32 N` + N x (`u32 orang A, u32 orang B, u16 nilai 0-100`). Pasangan yang tidak ada = belum punya nilai. Letaknya dicari (70.867.445 di save D).
- Pengaruh, tepat sesudahnya: `u16 klub, u8 N`, N x 24 byte: `u32 orang, i16 skor (LIKELY), u16 ?, u32 tanda, u32 hierarki (LIKELY: 4 Influential, 8 Other), u32 grup sosial (HYPOTHESIS), u32 alasan (HYPOTHESIS)`.
- Tanda (VERIFIED 60/60): bit 2 Professionalism, 3 Determination, 4 Work Rate, 13 Loyalty, menyala kalau atribut >= 16. Bit lain dibiarkan. Morale: UNKNOWN.
- Hasil di game (log 104): edit hubungan VERIFIED (semua garis hijau). Tanda pengaruh menaikkan panah, tetapi tingkatnya juga ditentukan hal lain (UNKNOWN). Panah "Morale" di Influence on squad = pengaruh ke morale tim, bukan morale pemain.

## Morale semua pemain (VERIFIED, log 106)
`u32 N` (= jumlah pemain) lalu N record urut player_index, panjang tak tetap. Baca: `scripts/save/morale_fms.py`, `findMorale` di `saveFms.ts`.
- Kepala 34 byte: u8, u8, 3 tanda u8 0/1, u8, 7 x u16, **morale u8 (1-20) di +20**, 5 x u8, u32, u32. Lalu u8 jumlah daftar A dan isinya, u8 jumlah daftar B dan isinya (opaque).
- Ekor 83 byte berisi 6 tanggal (+19, +24, +55, +64, +73, +77; hari = 9 bit bawah). Dipakai untuk menemukan batas record bila daftar A/B berisi.
- Panah: di bawah 4, 4-7, 8-11, 12-14, 15-17, 18-20.

## Hierarki & skuad timnas (log 106)
- Tabel pengaruh +12 (u32): 2 Team Leader, 4 Influential, 8 Other.
- Skuad timnas: `u16 40` + 40 x u32 orang (0xFFFFFFFF kosong).

## Tabel status/kontrak (VERIFIED, log 107)
N orang x 83 byte urut nomor orang, pembaca `0xcf7c0c`. TS `findStatus`, Python `pengaruh_fms.find_status`.
- +0 i16 klub, +2 u32 orang, +15 tanggal akhir kontrak, **+22 u64 keluhan** (1 bit = 1 keluhan; arti bit UNKNOWN), +42 i8 puas waktu bermain (LIKELY), +43 u8 tingkat (> 2: morale dibatasi 15), +45 i8 puas di klub (LIKELY), +46 Squad Status. Sisanya opaque.
- Keluhan tidak 0 -> morale yang dipakai game paling tinggi 12 (`0x1abc5b0`).

## Relasi pribadi (VERIFIED susunan, log 107)
Akhir record orang: u16 jumlah + n x 8 byte: u8 jenis (1 suka, 2 tidak suka), u8 sasaran (3 orang, 1 klub), u32 nomor, u8 alasan (114 = "fantastic mentor"), i8 tingkat. Menambah relasi menggeser isi file; hasil di game belum diuji.

## Koreksi tabel pengaruh (log 107)
Tanda, hierarki, dan skor dihitung ulang game tiap halaman dibuka. Ubah atribut, Squad Status, dan relasi, bukan hanya tabelnya. Rumus: `scripts/save/pengaruh_fms.py`.

## Trait yang bisa diajarkan staf (log 117)
- VERIFIED: `u32 N` + N × `u64`, urut `idx2` (nomor pelatih); bit = trait. Save contoh: N 2.575, offset 70.920.117 (bergeser antar save; cari dengan pola). Tiap pelatih punya 1–3 bit.
- Pembaca: `0x1882f78`. Nama teks: `0x1af2218`; jenis: `0x188f3f4`; tanda sulit: `0x188fba8`.
- VERIFIED: bit 19 = Comes Deep To Get Ball. LIKELY: nama lain di `src/core/formats/save/staffTraits.ts`.
- UNKNOWN: nama bit 51, 52, 55, 56, 59, 60, 63.
