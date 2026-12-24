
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
