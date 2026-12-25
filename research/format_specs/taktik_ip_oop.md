# Taktik: garis relasi dan formasi in/out possession (libgame.so 27.1.0)

Sumber: pembacaan kode dan emulasi (log 115, 117). Belum ada bagian yang diuji di game.

## Garis relasi
- Cek posisi `0x1839ab4(_, taktik, posisi A, posisi B)`, aslinya tidak simetris. Penggambar: `0xf4d4c4`, `0xf4e0c0`. Pembentuk hubungan: `0x18393c0`.
- Pasangan yang aslinya satu arah: DCL/DCR–MCL/MC/MCR, DML/DMR–AML/AMR, DMCL–DCR, DMCR–DCR, ML/MR–MC, AML/AMR–AMC, AML/AMR–STC, AMCL–AMCR.

## Formasi per keadaan di mesin pertandingan (dari kode)
- Taktik mesin: slot in possession `+0x120` (0x48 per slot), out of possession `+0x440`, peta antar keduanya `+0x7b4`. Pengisi: `0x2f476ec`, `0x2f4779c`, `0x2f476c8`.
- `0xb6e600` mengubah taktik mobile menjadi taktik mesin. Posisi per slot dari `0xb6ec88` (dipanggil di `0xb6eadc`): 32 bit bawah = in possession, 32 bit atas = out of possession. Sekarang keduanya diturunkan dari posisi dan role yang sama.
- Taktik mobile hanya punya satu formasi: `0x1599f0c` selalu dipanggil dengan keadaan 0. Array posisi kedua di `+0x30` LIKELY posisi asal, bukan formasi out possession.
- Layar editor in/out possession: tidak ditemukan kelas halaman maupun teksnya.

## Kemungkinan tahap
1. Formasi out possession otomatis lewat aturan di `0xb6eadc` (mis. AML/AMR turun jadi ML/MR). HYPOTHESIS: bisa jalan; risiko crash dan kecocokan role UNKNOWN.
2. Formasi kedua yang bisa dipilih pengguna + tombol tampilan. Butuh tempat simpan baru dan ubahan layar.
3. Layar lengkap seperti PC. Butuh halaman baru di kode biner.
