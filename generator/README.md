# Generator Dataset

Script ini membuat data simulasi palet, tag RFID, dan file hasil pindaian handheld sesuai Bagian 7 dokumen use case. Semua anggota tim memakai data yang sama dari folder [`data/`](../data).

## Cara menjalankan

Hanya butuh Python 3.10 atau lebih baru, tanpa library tambahan. Jalankan dari root repo:

```bash
python generator/generate_dataset.py                 # seed 2026, hasil ke data/
python generator/generate_dataset.py --seed 7 --out /tmp/coba
```

Seed-nya tetap, jadi menjalankan ulang dengan seed yang sama menghasilkan file yang identik. File di `data/` sudah di-commit, jadi anggota lain tidak perlu menjalankan script ini.

## File yang dihasilkan

| File | Isi |
|---|---|
| `produk.csv` | 40 jenis produk: `BKU-01`–`BKU-20` (beku, Gudang A) dan `SGR-01`–`SGR-20` (segar, Gudang B) |
| `palet.csv` | 300 palet terdaftar: `PLT-A-0001`–`PLT-A-0150` dan `PLT-B-0001`–`PLT-B-0150` |
| `pindaian_gudang_A.csv` | Hasil pindaian handheld Gudang A |
| `pindaian_gudang_B.csv` | Hasil pindaian handheld Gudang B |
| `demo_palet_baru.csv` | 5 palet baru (`PLT-A-0151`–`PLT-A-0155`) untuk demo langkah 2 |
| `pindaian_gudang_A_demo.csv` | Pindaian Gudang A ditambah 5 palet demo, untuk demo langkah 3 |
| `pindaian_contoh_tidak_valid.csv` | File rusak untuk menguji alur alternatif A1 |
| `kunci_jawaban.json` | Hasil rekonsiliasi yang benar untuk setiap file, lengkap dengan daftar EPC per kategori |

### Kolom

- `produk.csv`: `kode_produk, nama_produk, kategori, satuan, umur_simpan_hari, gudang`
- `palet.csv` dan `demo_palet_baru.csv`: `id_palet, epc, kode_produk, jumlah, gudang, tanggal_masuk, tanggal_kedaluwarsa`
- File pindaian: `epc, waktu_pindai, rssi, operator`, dengan format waktu `YYYY-MM-DD HH:MM:SS`

EPC berupa 24 karakter heksadesimal huruf besar, unik di seluruh dataset. Semua palet belum kedaluwarsa pada tanggal opname (14 Desember 2026).

## Kunci jawaban rekonsiliasi (seed 2026)

| File | Tercatat | Ditemukan | Hilang | Tidak terduga | Salah lokasi | Akurasi | Baris / EPC unik |
|---|---|---|---|---|---|---|---|
| `pindaian_gudang_A.csv` | 150 | 137 | 13 | 5 | 4 | 91,33% | 188 / 146 |
| `pindaian_gudang_B.csv` | 150 | 138 | 12 | 5 | 5 | 92,00% | 191 / 148 |
| `pindaian_gudang_A_demo.csv` | 155 | 142 | 13 | 5 | 4 | 91,61% | 196 / 151 |

Akurasi = Ditemukan ÷ palet tercatat di gudang tersebut × 100%, dibulatkan 2 desimal. Mesin rekonsiliasi di backend harus menghasilkan angka yang sama persis dengan tabel ini dan dengan `kunci_jawaban.json`.

### Kenapa Hilang di Gudang A = 13, bukan 8?

Datanya dibuat konsisten dengan kondisi fisik gudang:

- 8 palet A benar-benar hilang (tidak ada di gudang mana pun).
- 5 palet A secara fisik ada di Gudang B. Di pindaian B mereka muncul sebagai **Salah Lokasi**, sedangkan di opname A mereka tetap **Hilang** karena tidak terpindai di gudang tempat mereka tercatat.

Hal yang sama berlaku untuk Gudang B: 8 hilang + 4 palet B yang ada di Gudang A, jadi total 12. Spesifikasi minimal dokumen (8 hilang, 5 tidak terduga, 4 salah lokasi, ada pembacaan ganda) tetap terpenuhi di kedua file.

### Pembacaan ganda

Handheld reader bisa membaca tag yang sama berkali-kali, kadang di detik yang sama dengan RSSI berbeda (persis seperti contoh di dokumen). Satu EPC dihitung **satu kali** saat rekonsiliasi.

## Untuk skenario demo (Bagian 9)

1. **Langkah 2:** daftarkan 5 palet dari `demo_palet_baru.csv` ke Gudang A. Untuk menunjukkan penolakan EPC duplikat, coba pasangkan EPC milik `PLT-A-0001`, yaitu `E2801170503DC86B01504585`.
2. **Langkah 3:** buat sesi opname Gudang A, lalu unggah `pindaian_gudang_A_demo.csv`. Hasil yang benar ada di baris ketiga tabel di atas.

Database demo harus di-reset ke isi `palet.csv` sebelum demo. Kalau tidak, angkanya bisa berbeda dari kunci jawaban.

## File tidak valid (alur alternatif A1)

`pindaian_contoh_tidak_valid.csv` harus ditolak seluruhnya. Baris yang bermasalah (header = baris 1):

| Baris | Masalah |
|---|---|
| 3 | EPC hanya 23 karakter |
| 4 | EPC mengandung karakter non-heksadesimal `Z` |
| 6 | Kolom `epc` kosong |
| 7 | Kolom `waktu_pindai` kosong |
| 8 | Format `waktu_pindai` salah (`14/12/2026 08:15:44`) |
| 9 | Kolom `rssi` bukan angka |

Baris 2, 5, dan 10 valid.

## Menjalankan test

```bash
python -m unittest discover -s generator/tests -v
```

Test memeriksa jumlah data, keunikan dan format EPC, kecocokan setiap file pindaian dengan kunci jawaban, file tidak valid, serta memastikan seed yang sama selalu menghasilkan file yang identik.

## Perlu dikonfirmasi tim

- Kolom mana saja yang wajib di file pindaian. Saat ini file tidak valid hanya memuat kasus yang jelas salah; `operator` kosong belum dimasukkan.
- Pembulatan akurasi ke 2 desimal.
