# Title manajer & Unlockables FMM27 — dibongkar 24 Des 2026 (log 93)

Sumber: APK v18_sign (Bacad), `assets/data/game/*.fmf` (fmf flag 0, dibaca `scripts/fmfio.py`).

## manager_titles.fmf (39.282 byte, 5 entri) — VERIFIED isi
| Entri | Isi |
|---|---|
| `manager_titles/manager_titles.json` | 16 title: `{id, type 1–4, is_hidden, is_negative, is_implemented, unlock_milestones[], decay_milestones[], player_impacts[], manager_impacts[]}` |
| `manager_titles/unlock_milestones.json` | 40 milestone buka |
| `manager_titles/decay_milestones.json` | 39 milestone peluruhan (title terkunci lagi) |
| `manager_titles/player_impacts.json`, `manager_impacts.json` | efek title ke pemain/manajer |

Title: type 1 taktik (Master of the Dark Arts, Entertainer, Bus Driver, The Professor), type 2 spesialisasi (Promotion
Specialist, Survival Specialist, Jinxed [negatif], Trophy Hoarder), type 3 man management (Hair Dryer, Star Maker, Developer,
Resolute), type 4 squad building (Nurturer, Penny Pincher, Big Spender, Money Maker).
Milestone: `{id, action_types[], occurrence_type, value_type, actions, occurrences, action_type_evaluator, actions_operator,
occurrence_operator, occurrence_tracking_type, occurrence_tracking_count, unlocks_during_season, clear_progress_period,
clear_progress_period_type, game_value_type}`. Contoh: MDA_Unlock_RedCards = kartu merah (action 61) ≥ 4 kali
(occurrence_operator 2); MDA_Decay_RedCards = operator 4, occurrences 3. Operator VERIFIED dari kode: 0 =, 1 >, 2 ≥, 3 <, 4 ≤.

Keputusan game (VERIFIED, log 100): terbuka = SEMUA unlock tercapai; dicabut = SEMUA decay tercapai; daftar kosong = tercapai.
Patch v3: `scripts/unlock/build_manager_titles.py`. v1/v2 (decay kosong) SALAH: semua title tercabut.

## Unlockables (Additional Options) — dibuka lewat libgame.so v3 dan v4 (log 110, 111)
Versi Netflix tidak punya pembelian; `services/store.xml` adalah sisa versi toko lain. Tanda terbuka ada di objek profil `0x369e530`
(+0x35 Rich, +0x36 Transfer Windows, +0x37 Unsackable, +0x38 Loan, +0x3a Work Permits, +0x3b IGE), dinyalakan oleh `0x19d2cb8` dari
kemajuan karier atau `0xc1eff0` dari achievement akun. Patch: `scripts/unlock/patch_libgame_unlockables.py` (karier baru oke, log 112).

## Halaman Manager Profile karier baru — dibuka lewat libgame.so v4 (log 111)
- Coaching Badge: profil +0x55 (0 None, 1 Bronze, 2 Silver, 3 Gold); 0 = terkunci. Coaching Style terkunci kalau badge terpilih None.
- Starting Reputation: profil +0x56 = 2 → semua pilihan.
- Manager Titles: daftar title yang pernah diraih di `manager_title_cache.dat` (1 byte jumlah + id 1 byte); kosong = terkunci. Id 0-15 = urutan title di JSON (6 = Jinxed, LIKELY dari topeng `0xffbf` di `0xc20468`).
Diuji Bacad 25 Des: karier baru oke (log 112).

## player_impacts (VERIFIED dari kode `0x158c400`, log 101)
Pemain terpengaruh kalau `kepribadian & personality != 0`, tidak kena `clashing_personalities`, umur masuk `age_groups` (1 < 23, 2 23-29, 3 >= 30), dan gaya ada di `styles` (kosong = semua). v4 membuat efek positif cocok untuk semua pemain.

## Teks alasan di halaman title (VERIFIED dari kode `0x1571948` dan `0x1b0fe88`, log 106)
Pemain yang terpengaruh hanya ditampilkan kalau game punya teks alasan. Alasan positif Entertainer, Bus Driver, dan The Professor mensyaratkan
efek 9 pada player_impacts; berkas ORI tidak memuatnya. Efek positif: 1, 3, 5, 7, 9, 12, 13, 15, 17; negatif: 2, 4, 6, 8, 10, 11, 14, 16, 18.
Pemain yang sedang tidak puas tidak ditampilkan; beberapa alasan juga bergantung pada hasil tim musim ini.
