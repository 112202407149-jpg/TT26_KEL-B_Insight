# Kontrak API: TaggIoT RFID Inventory Portal

| | |
|---|---|
| Status | **Draf v0.1, menunggu review** |
| Pemilik | Arya Winata (backend) |
| Reviewer | Alief (frontend), Syifa (aturan bisnis), Andika (hak akses, audit trail & batas persetujuan) |
| Stack | Backend FastAPI + PostgreSQL, frontend React + Tailwind |

Dokumen ini adalah kesepakatan bentuk data antara frontend dan backend. Setelah disepakati, backend dibangun mengikuti dokumen ini, dan halaman Swagger di `/docs` menjadi versi hidupnya. Perubahan setelah disepakati dicatat di bagian **Riwayat versi**.

Bagian yang masih perlu diputuskan ada di [bagian 8](#8-pertanyaan-terbuka).

---

## 1. Aturan umum

- **Base URL:** `/api`. Lokal: `http://localhost:8000/api`. URL staging menyusul.
- **Format:** JSON UTF-8. Nama field memakai `snake_case` bahasa Indonesia, sama dengan kolom dataset di `data/`.
- **Tanggal:** `"YYYY-MM-DD"`. **Waktu:** ISO 8601 dengan zona WIB, misalnya `"2026-12-14T08:15:02+07:00"`.
- **Autentikasi:** header `Authorization: Bearer <token>` di semua endpoint, kecuali login, health, dan endpoint publik. Token berlaku 8 jam. Setelah itu backend membalas `401` dan pengguna harus login ulang.
- **Paginasi:** endpoint daftar menerima `halaman` (bawaan 1) dan `per_halaman` (bawaan 20, maksimal 100). Bentuk balasannya:

```json
{ "data": [], "halaman": 1, "per_halaman": 20, "total": 300 }
```

- **Format error** (sama untuk semua error, termasuk validasi). Frontend menampilkan `pesan`, sedangkan logika program memakai `kode`.

```json
{
  "error": {
    "kode": "EPC_SUDAH_DIPAKAI",
    "pesan": "EPC sudah terpasang pada palet PLT-A-0001",
    "detail": { "id_palet": "PLT-A-0001" }
  }
}
```

| HTTP | Arti |
|---|---|
| 200 / 201 | Berhasil / data baru dibuat |
| 401 | Belum login atau token tidak valid |
| 403 | Role tidak berhak, atau melanggar pemisahan tugas |
| 404 | Data tidak ditemukan |
| 409 | Konflik: EPC duplikat, sesi masih terbuka, status sesi tidak sesuai |
| 413 | File terlalu besar |
| 422 | Data atau file tidak valid |
| 429 | Terlalu banyak permintaan (form publik) |

---

## 2. Role & hak akses

Draf ini mengikuti dokumen use case. Versi final mengikuti matriks akses dari Andika.

Role: `admin`, `staf_gudang`, `supervisor`, `manajer`, `auditor`.

| Kemampuan | admin | staf_gudang | supervisor | manajer | auditor |
|---|:-:|:-:|:-:|:-:|:-:|
| Kelola pengguna | ✓ | | | | |
| Lihat produk, palet, dan sesi opname | ✓ | ✓ | ✓ | ✓ | ✓ |
| Daftarkan palet & pasang tag | | ✓ | | | |
| Buat sesi opname, unggah file, ajukan penyesuaian | | ✓ | | | |
| Setujui / tolak penyesuaian | | | ✓ | | |
| Batalkan sesi opname | | ✓ (pembuat) | ✓ | | |
| Lihat & unduh laporan | | | ✓ | ✓ | |
| Lihat audit trail | | | | | ✓ |
| Lihat & tindak lanjuti pengajuan demo | ✓ | | | ✓ | |

Aturan pemisahan tugas: **orang yang mengajukan penyesuaian tidak boleh memutuskan (menyetujui atau menolak) penyesuaian itu**, apa pun role-nya.

Menyembunyikan menu di frontend bukan pengamanan. Backend tetap memeriksa role di setiap endpoint.

---

## 3. Daftar endpoint

"Semua" berarti semua pengguna yang sudah login.

| Method | Path | Role | UC |
|---|---|---|---|
| POST | `/api/auth/login` | publik | B01 |
| GET | `/api/auth/saya` | semua | B01 |
| GET | `/api/pengguna` | admin | B01 |
| POST | `/api/pengguna` | admin | B01 |
| PATCH | `/api/pengguna/{id}` | admin | B01 |
| GET | `/api/gudang` | semua | – |
| GET | `/api/produk` | semua | – |
| GET | `/api/palet` | semua | B02 |
| GET | `/api/palet/{id_palet}` | semua | B02 |
| POST | `/api/palet` | staf_gudang | B02 |
| GET | `/api/opname` | semua | B03 |
| POST | `/api/opname` | staf_gudang | B03 |
| GET | `/api/opname/{id}` | semua | B03 |
| POST | `/api/opname/{id}/file` | staf_gudang | B03 |
| GET | `/api/opname/{id}/file` | semua | B03 |
| GET | `/api/opname/{id}/hasil` | semua | B03 |
| POST | `/api/opname/{id}/penyesuaian` | staf_gudang | B03 |
| POST | `/api/opname/{id}/penyesuaian/setujui` | supervisor | B03 |
| POST | `/api/opname/{id}/penyesuaian/tolak` | supervisor | B03 |
| POST | `/api/opname/{id}/batalkan` | staf_gudang (pembuat), supervisor | B03 |
| GET | `/api/laporan/inventaris` | supervisor, manajer | B04 |
| GET | `/api/laporan/opname/{id}` | supervisor, manajer | B04 |
| GET | `/api/audit` | auditor | B05 |
| GET | `/api/audit/jenis` | auditor | B05 |
| POST | `/api/publik/pengajuan-demo` | publik | B06 |
| GET | `/api/pengajuan-demo` | admin, manajer | B06 |
| PATCH | `/api/pengajuan-demo/{id}` | admin, manajer | B06 |
| GET | `/api/health` | publik | – |

---

## 4. Detail endpoint

### 4.1 Autentikasi (UC-B01)

#### `POST /api/auth/login`

```json
{ "username": "staf.gudangA", "password": "contoh-sandi" }
```

Balasan `200`:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "kedaluwarsa_dalam_detik": 28800,
  "pengguna": {
    "id": 3,
    "username": "staf.gudangA",
    "nama": "Staf Gudang A",
    "role": "staf_gudang",
    "gudang": "A"
  }
}
```

Error:
- `401 LOGIN_GAGAL`: username atau password salah. Pesannya sengaja sama untuk keduanya, supaya tidak bisa dipakai menebak username.
- `403 AKUN_NONAKTIF`

#### `GET /api/auth/saya`

Mengembalikan objek Pengguna yang sedang login. Frontend memakainya untuk menentukan menu yang tampil.

### 4.2 Pengguna (UC-B01, admin)

Objek **Pengguna**:

```json
{
  "id": 3,
  "username": "staf.gudangA",
  "nama": "Staf Gudang A",
  "role": "staf_gudang",
  "gudang": "A",
  "aktif": true,
  "dibuat_pada": "2026-12-14T07:00:00+07:00"
}
```

`gudang` diisi (`"A"` atau `"B"`) untuk `staf_gudang` dan `supervisor`, dan `null` untuk role lain.

| Endpoint | Keterangan |
|---|---|
| `GET /api/pengguna?role=&aktif=` | Daftar pengguna (paginasi) |
| `POST /api/pengguna` | Body: `username, nama, password (min. 8 karakter), role, gudang`. Balasan `201`. Error `409 USERNAME_SUDAH_DIPAKAI`. |
| `PATCH /api/pengguna/{id}` | Body berisi field yang diubah saja: `nama, role, gudang, aktif, password`. |

Pengguna **tidak bisa dihapus**, hanya dinonaktifkan (`aktif: false`), supaya jejak audit trail tetap utuh. Admin tidak bisa menonaktifkan akunnya sendiri.

### 4.3 Data master

#### `GET /api/gudang`

```json
[
  { "kode": "A", "nama": "Gudang A", "kategori_produk": "Beku" },
  { "kode": "B", "nama": "Gudang B", "kategori_produk": "Segar" }
]
```

#### `GET /api/produk?gudang=A`

Daftar 40 produk, tanpa paginasi. Isinya sama dengan `data/produk.csv`:

```json
[
  {
    "kode_produk": "BKU-06",
    "nama_produk": "Cumi Beku 1 kg",
    "kategori": "Beku",
    "satuan": "karton",
    "umur_simpan_hari": 540,
    "gudang": "A"
  }
]
```

### 4.4 Palet & tag (UC-B02)

Objek **Palet**:

```json
{
  "id_palet": "PLT-A-0001",
  "epc": "E2801170503DC86B01504585",
  "kode_produk": "BKU-06",
  "nama_produk": "Cumi Beku 1 kg",
  "jumlah": 57,
  "satuan": "karton",
  "gudang": "A",
  "status": "aktif",
  "tanggal_masuk": "2026-11-25",
  "tanggal_kedaluwarsa": "2028-05-18",
  "didaftarkan_oleh": null,
  "didaftarkan_pada": "2026-12-14T07:00:00+07:00"
}
```

- `status`: `aktif`, atau `hilang` (sudah dikeluarkan dari stok lewat penyesuaian yang disetujui).
- `didaftarkan_oleh` bernilai `null` untuk palet dari data awal (`data/palet.csv`). Untuk palet yang didaftarkan lewat portal, isinya `{ "id": 3, "nama": "Staf Gudang A" }`.

#### `GET /api/palet?gudang=A&status=aktif&kode_produk=&cari=`

Daftar palet (paginasi). `cari` mencocokkan sebagian `id_palet` atau `epc`.

#### `GET /api/palet/{id_palet}`

Detail satu palet. Error `404 TIDAK_DITEMUKAN`.

#### `POST /api/palet`

Registrasi palet sekaligus pemasangan (pairing) tag.

```json
{
  "epc": "E28011702F0F52C7891CF669",
  "kode_produk": "BKU-04",
  "jumlah": 23,
  "gudang": "A",
  "tanggal_masuk": "2026-10-15",
  "tanggal_kedaluwarsa": "2028-04-07"
}
```

Balasan `201`: objek Palet. `id_palet` dibuat otomatis secara berurutan per gudang (contoh: `PLT-A-0151`).

Validasi:
- `epc` harus 24 karakter heksadesimal. Huruf kecil diubah ke huruf besar.
- `epc` belum dipakai palet mana pun, termasuk palet berstatus `hilang`. Kalau sudah dipakai: `409 EPC_SUDAH_DIPAKAI`, dengan `detail.id_palet` berisi palet pemiliknya.
- `kode_produk` harus terdaftar. Kalau tidak: `422 PRODUK_TIDAK_DITEMUKAN`.
- `jumlah` harus lebih dari 0, dan `tanggal_kedaluwarsa` harus setelah `tanggal_masuk`. Kalau tidak: `422 VALIDASI_GAGAL`.

Untuk demo langkah 2, data 5 palet baru ada di `data/demo_palet_baru.csv`. Untuk menunjukkan penolakan EPC duplikat, pakai EPC milik `PLT-A-0001`: `E2801170503DC86B01504585`.

### 4.5 Stock opname & penyesuaian (UC-B03)

#### Status sesi

```
terbuka ──unggah file (boleh diulang)──────► terbuka
terbuka ──ajukan penyesuaian───────────────► menunggu_persetujuan
menunggu_persetujuan ──setujui─────────────► selesai     (stok diperbarui, sesi ditutup)
menunggu_persetujuan ──tolak + alasan──────► terbuka     (A3: pindai ulang / perbaiki)
terbuka ──batalkan + alasan────────────────► dibatalkan
```

Satu gudang hanya boleh punya **satu** sesi berstatus `terbuka` atau `menunggu_persetujuan` (A4).

Objek **SesiOpname**:

```json
{
  "id": 12,
  "gudang": "A",
  "status": "menunggu_persetujuan",
  "dibuat_oleh": { "id": 3, "nama": "Staf Gudang A" },
  "dibuat_pada": "2026-12-14T07:55:00+07:00",
  "file": {
    "nama": "pindaian_gudang_A.csv",
    "diunggah_pada": "2026-12-14T09:40:00+07:00",
    "baris_data": 188
  },
  "ringkasan": {
    "palet_tercatat": 150,
    "ditemukan": 137,
    "hilang": 13,
    "tidak_terduga": 5,
    "salah_lokasi": 4,
    "akurasi_persen": 91.33,
    "epc_unik": 146,
    "pembacaan_ganda_dibuang": 42
  },
  "penyesuaian": {
    "diajukan_oleh": { "id": 3, "nama": "Staf Gudang A" },
    "diajukan_pada": "2026-12-14T10:05:00+07:00",
    "catatan": "Sudah dicek ulang rak 1-12.",
    "usulan_perubahan": [
      { "epc": "E2801170058F7EB666426014", "id_palet": "PLT-A-0141", "tindakan": "keluarkan_dari_stok", "dari": "A", "ke": null, "keterangan": "Tidak ada di rak 7" },
      { "epc": "E2801170091B59FEAAC179FB", "id_palet": "PLT-B-0064", "tindakan": "pindahkan_gudang", "dari": "B", "ke": "A", "keterangan": null },
      { "epc": "E280117002CEB8AD2B3C179B", "id_palet": null, "tindakan": "catat_saja", "dari": null, "ke": null, "keterangan": null }
    ],
    "diputuskan_oleh": null,
    "diputuskan_pada": null,
    "catatan_keputusan": null
  },
  "riwayat_penolakan": []
}
```

- `file` dan `ringkasan` bernilai `null` sebelum file diunggah. `penyesuaian` bernilai `null` sebelum diajukan.
- Angka di contoh ini adalah hasil sebenarnya untuk `data/pindaian_gudang_A.csv`.
- `riwayat_penolakan` berisi `{ "ditolak_oleh": {...}, "ditolak_pada": "...", "alasan": "..." }` untuk setiap kali penyesuaian ditolak.

#### `GET /api/opname?gudang=&status=`

Daftar sesi (paginasi). Field `penyesuaian.usulan_perubahan` tidak disertakan.

#### `POST /api/opname`

```json
{ "gudang": "A" }
```

Balasan `201`: SesiOpname berstatus `terbuka`. Error `409 SESI_MASIH_TERBUKA` (A4), dengan `detail.id_sesi` berisi sesi yang masih terbuka.

#### `GET /api/opname/{id}`

Detail SesiOpname.

#### `POST /api/opname/{id}/file`: unggah hasil pindaian

`multipart/form-data` dengan field `file` (`.csv`, maksimal 5 MB). Hanya bisa saat status `terbuka`. Mengunggah ulang akan menggantikan hasil sebelumnya.

Format file sama dengan `data/pindaian_gudang_*.csv`: `epc, waktu_pindai, rssi, operator`, dengan waktu `YYYY-MM-DD HH:MM:SS` WIB.

Balasan `200`: SesiOpname yang sudah berisi `ringkasan`.

Kalau file tidak valid (A1), **seluruh file ditolak** dan semua baris bermasalah dilaporkan (header = baris 1):

```json
{
  "error": {
    "kode": "FILE_TIDAK_VALID",
    "pesan": "File pindaian ditolak: 7 baris bermasalah",
    "detail": {
      "baris_bermasalah": [
        { "baris": 3, "masalah": "EPC harus 24 karakter, terisi 23" },
        { "baris": 6, "masalah": "Kolom epc kosong" }
      ]
    }
  }
}
```

Error lain: `409 STATUS_SESI_TIDAK_SESUAI`, `413 FILE_TERLALU_BESAR`.

Pembandingnya adalah semua palet berstatus `aktif` di **semua** gudang, diambil saat file diunggah. Data gudang lain diperlukan untuk mendeteksi Salah Lokasi.

#### `GET /api/opname/{id}/file`

Mengunduh file CSV asli yang diunggah, sebagai bukti pindaian.

#### `GET /api/opname/{id}/hasil?kategori=`

Rincian hasil rekonsiliasi (paginasi). `kategori` bisa `ditemukan`, `hilang`, `tidak_terduga`, atau `salah_lokasi`. Tanpa `kategori`, semua kategori ditampilkan.

```json
{
  "data": [
    {
      "epc": "E2801170058F7EB666426014",
      "kategori": "hilang",
      "id_palet": "PLT-A-0141",
      "kode_produk": "BKU-14",
      "nama_produk": "Fish Ball 500 g",
      "gudang_tercatat": "A",
      "jumlah_baca": 0,
      "pertama_terbaca": null,
      "rssi_terkuat": null
    },
    {
      "epc": "E2801170091B59FEAAC179FB",
      "kategori": "salah_lokasi",
      "id_palet": "PLT-B-0064",
      "kode_produk": "SGR-09",
      "nama_produk": "Telur Ayam Negeri",
      "gudang_tercatat": "B",
      "jumlah_baca": 1,
      "pertama_terbaca": "2026-12-14T08:05:00+07:00",
      "rssi_terkuat": -40
    },
    {
      "epc": "E280117002CEB8AD2B3C179B",
      "kategori": "tidak_terduga",
      "id_palet": null,
      "kode_produk": null,
      "nama_produk": null,
      "gudang_tercatat": null,
      "jumlah_baca": 1,
      "pertama_terbaca": "2026-12-14T08:12:39+07:00",
      "rssi_terkuat": -39
    }
  ],
  "halaman": 1,
  "per_halaman": 20,
  "total": 159
}
```

#### `POST /api/opname/{id}/penyesuaian`: ajukan penyesuaian

Hanya bisa saat status `terbuka` dan file sudah diunggah.

```json
{
  "catatan": "Sudah dicek ulang rak 1-12.",
  "keterangan_item": [
    { "epc": "E2801170058F7EB666426014", "keterangan": "Tidak ada di rak 7" }
  ]
}
```

`keterangan_item` bersifat opsional dan hanya boleh berisi EPC yang termasuk selisih (hilang, salah lokasi, atau tidak terduga). Kalau tidak: `422 EPC_BUKAN_SELISIH`.

Backend menyusun `usulan_perubahan` dari hasil rekonsiliasi. **Usulan aturannya (perlu konfirmasi Syifa):**

| Kategori | Tindakan saat disetujui |
|---|---|
| Hilang | `keluarkan_dari_stok`: status palet menjadi `hilang` |
| Salah lokasi | `pindahkan_gudang`: gudang palet diubah ke gudang sesi ini |
| Tidak terduga | `catat_saja`: stok tidak berubah. Kalau ternyata palet klien, didaftarkan lewat registrasi palet |
| Ditemukan | Tidak ada perubahan |

Balasan `200`: SesiOpname berstatus `menunggu_persetujuan`.

Di draf ini **semua penyesuaian wajib disetujui supervisor**, berapa pun selisihnya. Kalau kebijakan Andika menetapkan batas (issue #34), alurnya berubah: penyesuaian di bawah batas bisa langsung `selesai`, atau penyesuaian di atas batas butuh persetujuan tambahan. Lihat pertanyaan 10 di bagian 8.

#### `POST /api/opname/{id}/penyesuaian/setujui`

```json
{ "catatan": "Disetujui." }
```

Pemeriksaan dilakukan berurutan:
1. Pengguna adalah pengaju → `403 PEMISAHAN_TUGAS` ("Anda tidak boleh memutuskan penyesuaian yang Anda ajukan sendiri"). Percobaan ini juga dicatat di audit trail. Pemeriksaan ini sengaja diletakkan **sebelum** pemeriksaan role, supaya di demo langkah 4 pesan pemisahan tugas yang muncul.
2. Role bukan `supervisor` → `403 AKSES_DITOLAK`.
3. Status bukan `menunggu_persetujuan` → `409 STATUS_SESI_TIDAK_SESUAI`.

Balasan `200`: SesiOpname berstatus `selesai`. Semua `usulan_perubahan` diterapkan ke stok dalam satu transaksi database.

#### `POST /api/opname/{id}/penyesuaian/tolak`

```json
{ "alasan": "Rak 7 belum dipindai, ulangi." }
```

`alasan` wajib diisi. Pemeriksaannya sama dengan endpoint setujui. Balasan `200`: SesiOpname kembali berstatus `terbuka`, dan penolakannya ditambahkan ke `riwayat_penolakan` (A3).

#### `POST /api/opname/{id}/batalkan`

```json
{ "alasan": "Salah memilih gudang." }
```

Hanya bisa saat status `terbuka`, oleh staf pembuat sesi atau supervisor. Balasan `200`: SesiOpname berstatus `dibatalkan`.

### 4.6 Laporan (UC-B04)

Kedua endpoint menerima `format=json` (bawaan), `pdf`, atau `xlsx`. Ketiga format dibuat dari **satu fungsi yang sama**, jadi angkanya pasti identik (demo langkah 5). Setiap unduhan PDF/Excel dicatat di audit trail.

| Format | Content-Type | Nama file |
|---|---|---|
| `pdf` | `application/pdf` | `laporan-inventaris-2026-12-14.pdf` |
| `xlsx` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | `laporan-inventaris-2026-12-14.xlsx` (satu sheet per bagian) |

#### `GET /api/laporan/inventaris?gudang=&format=`

Tanpa `gudang`, laporan mencakup semua gudang.

```json
{
  "dibuat_pada": "2026-12-14T11:00:00+07:00",
  "dibuat_oleh": { "id": 6, "nama": "Manajer Operasional" },
  "filter": { "gudang": null },
  "ringkasan_gudang": [
    { "gudang": "A", "palet_aktif": 150, "total_jumlah": 5917, "palet_hilang": 0 },
    { "gudang": "B", "palet_aktif": 150, "total_jumlah": 5995, "palet_hilang": 0 }
  ],
  "stok_per_produk": [
    {
      "kode_produk": "BKU-06",
      "nama_produk": "Cumi Beku 1 kg",
      "gudang": "A",
      "jumlah_palet": 7,
      "total_jumlah": 299,
      "satuan": "karton",
      "kedaluwarsa_terdekat": "2028-03-08"
    }
  ],
  "opname_terakhir": [
    { "id_sesi": 12, "gudang": "A", "status": "selesai", "tanggal": "2026-12-14", "ditemukan": 137, "hilang": 13, "tidak_terduga": 5, "salah_lokasi": 4, "akurasi_persen": 91.33 }
  ],
  "riwayat_akurasi": [
    { "id_sesi": 12, "gudang": "A", "tanggal": "2026-12-14", "akurasi_persen": 91.33 }
  ]
}
```

Angka `ringkasan_gudang` dan `stok_per_produk` di atas adalah angka sebenarnya dari `data/palet.csv`, sebelum ada penyesuaian. `riwayat_akurasi` juga bisa dipakai untuk grafik tren akurasi (nilai tambah opsional).

#### `GET /api/laporan/opname/{id}?format=`

Laporan satu sesi: SesiOpname lengkap (ringkasan, pengaju, penyetuju, dan usulan perubahan), ditambah semua item selisih.

### 4.7 Audit trail (UC-B05)

#### `GET /api/audit?dari=&sampai=&pengguna_id=&jenis=&objek_tipe=&objek_id=`

Daftar event (paginasi), urut dari yang terbaru.

```json
{
  "data": [
    {
      "id": 341,
      "waktu": "2026-12-14T10:20:31+07:00",
      "pengguna": { "id": 5, "username": "spv.gudangA", "nama": "Supervisor Gudang A", "role": "supervisor" },
      "jenis": "penyesuaian_disetujui",
      "objek_tipe": "opname",
      "objek_id": "12",
      "ringkasan": "Menyetujui penyesuaian sesi opname #12 (Gudang A)",
      "data": { "diajukan_oleh": 3, "jumlah_perubahan": 22 },
      "alamat_ip": "10.0.0.15"
    }
  ],
  "halaman": 1,
  "per_halaman": 20,
  "total": 1
}
```

Untuk menelusuri satu penyesuaian dari pengaju sampai penyetuju (demo langkah 6), pakai `?objek_tipe=opname&objek_id=12`. Hasilnya berurutan: sesi dibuat → file diunggah → penyesuaian diajukan → percobaan menyetujui sendiri → penyesuaian disetujui.

#### `GET /api/audit/jenis`

Daftar jenis event untuk dropdown filter: `[{ "kode": "login_berhasil", "label": "Login berhasil" }, ...]`.

**Tidak ada endpoint untuk menambah, mengubah, atau menghapus audit trail.** Event hanya ditulis oleh backend (append-only).

### 4.8 Halaman publik & pengajuan demo (UC-B06)

Konten halaman produk (paket layanan, ROI, FAQ) dibuat **statis di frontend**, jadi tidak butuh API.

#### `POST /api/publik/pengajuan-demo`

Tanpa login.

```json
{
  "nama": "Budi Santoso",
  "perusahaan": "PT Contoh Logistik",
  "email": "budi@example.com",
  "telepon": "081234567890",
  "paket": "standar",
  "jumlah_gudang": 2,
  "pesan": "Ingin demo untuk 2 gudang cold storage.",
  "website": ""
}
```

- Wajib diisi: `nama`, `perusahaan`, `email` (format valid). Field lain opsional.
- `paket` berisi kode paket dari halaman produk (menunggu konten dari Pramitha).
- `website` adalah *honeypot* anti-bot: disembunyikan di form dan harus kosong. Kalau terisi, backend tetap membalas `201`, tapi datanya tidak disimpan.
- Maksimal 5 pengajuan per menit dari satu IP. Lebih dari itu: `429 TERLALU_BANYAK_PERMINTAAN`.

Balasan `201`:

```json
{ "id": 7, "pesan": "Terima kasih, tim kami akan menghubungi Anda dalam 1x24 jam kerja." }
```

#### `GET /api/pengajuan-demo?status=` dan `PATCH /api/pengajuan-demo/{id}`

Untuk admin dan manajer menindaklanjuti pengajuan. `status`: `baru`, `dihubungi`, atau `selesai`. Body PATCH: `{ "status": "dihubungi", "catatan": "Dijadwalkan demo 20 Des." }`.

### 4.9 Lain-lain

- `GET /api/health` → `{ "status": "ok" }`, untuk mengecek server setelah deploy.
- `GET /docs`: Swagger UI, dokumentasi API otomatis dari FastAPI.

---

## 5. Kode error

| Kode | HTTP | Kapan |
|---|---|---|
| `TIDAK_TERAUTENTIKASI` | 401 | Token tidak ada, tidak valid, atau kedaluwarsa |
| `LOGIN_GAGAL` | 401 | Username atau password salah |
| `AKUN_NONAKTIF` | 403 | Akun dinonaktifkan admin |
| `AKSES_DITOLAK` | 403 | Role tidak berhak memakai endpoint ini |
| `PEMISAHAN_TUGAS` | 403 | Pengaju mencoba memutuskan penyesuaiannya sendiri (A2) |
| `TIDAK_DITEMUKAN` | 404 | Data yang diminta tidak ada |
| `EPC_SUDAH_DIPAKAI` | 409 | EPC sudah terpasang di palet lain |
| `USERNAME_SUDAH_DIPAKAI` | 409 | Username sudah terdaftar |
| `SESI_MASIH_TERBUKA` | 409 | Gudang masih punya sesi opname yang belum selesai (A4) |
| `STATUS_SESI_TIDAK_SESUAI` | 409 | Aksi tidak cocok dengan status sesi saat ini |
| `FILE_TERLALU_BESAR` | 413 | File pindaian lebih dari 5 MB |
| `VALIDASI_GAGAL` | 422 | Isi body tidak valid. `detail.field` berisi `[{ "field": "jumlah", "masalah": "harus lebih dari 0" }]` |
| `PRODUK_TIDAK_DITEMUKAN` | 422 | `kode_produk` tidak terdaftar |
| `FILE_TIDAK_VALID` | 422 | File pindaian ditolak (A1) |
| `EPC_BUKAN_SELISIH` | 422 | `keterangan_item` berisi EPC yang tidak termasuk selisih |
| `TERLALU_BANYAK_PERMINTAAN` | 429 | Batas pengajuan demo terlampaui |

---

## 6. Jenis event audit trail

Draf ini akan disesuaikan dengan daftar event wajib dari Andika.

| Kode | Dicatat saat |
|---|---|
| `login_berhasil`, `login_gagal` | Percobaan login |
| `pengguna_dibuat`, `pengguna_diubah` | Admin mengelola akun |
| `palet_didaftarkan` | Palet baru didaftarkan dan tag dipasang |
| `epc_duplikat_ditolak` | Percobaan memasang EPC yang sudah dipakai |
| `sesi_opname_dibuat`, `sesi_opname_dibatalkan` | Sesi opname dibuat atau dibatalkan |
| `file_pindaian_diunggah`, `file_pindaian_ditolak` | File pindaian diterima atau ditolak |
| `penyesuaian_diajukan` | Staf mengajukan penyesuaian |
| `percobaan_setujui_sendiri` | Pengaju mencoba memutuskan penyesuaiannya sendiri |
| `penyesuaian_disetujui`, `penyesuaian_ditolak` | Supervisor memutuskan penyesuaian |
| `laporan_diunduh` | Laporan PDF/Excel diunduh |
| `akses_ditolak` | Pengguna mencoba endpoint yang bukan haknya |

---

## 7. Catatan untuk frontend

- **Unduh PDF/Excel:** endpoint laporan butuh header `Authorization`, jadi `<a href>` biasa tidak bisa dipakai. Gunakan `fetch` → `blob()` → `URL.createObjectURL()`.
- **Unggah file pindaian:** gunakan `FormData` dengan field bernama `file`.
- **Balasan `401` dari endpoint mana pun:** hapus token, lalu arahkan ke halaman login.
- **Sambil menunggu backend jadi:** pakai contoh JSON di dokumen ini dan file di `data/` sebagai data tiruan. Bentuknya sudah sama dengan balasan API sebenarnya.

---

## 8. Pertanyaan terbuka

| # | Pertanyaan | Usulan | Untuk |
|---|---|---|---|
| 1 | Apa efek persetujuan penyesuaian pada stok? | Tabel tindakan di 4.5 | Syifa |
| 2 | Apakah staf gudang dan supervisor terikat ke satu gudang (hanya boleh mengurus gudangnya sendiri)? | Ya, lewat field `gudang` di Pengguna, dengan error `403 BUKAN_GUDANG_ANDA` | Syifa, Andika |
| 3 | Apakah produk beku hanya boleh didaftarkan ke Gudang A, dan produk segar ke Gudang B? | Ya, ditolak bila tidak sesuai | Syifa |
| 4 | Bagaimana kalau palet yang sudah berstatus `hilang` terpindai lagi? | Ditampilkan sebagai "ditemukan kembali", lalu statusnya kembali `aktif` saat penyesuaian disetujui | Syifa |
| 5 | Apakah pengaju juga tidak boleh **menolak** penyesuaiannya sendiri? | Ya, sama dengan menyetujui | Andika |
| 6 | Siapa saja yang boleh melihat audit trail? | Hanya auditor | Andika |
| 7 | Berapa lama token login berlaku? | 8 jam (satu shift) | Andika |
| 8 | Perlukah fitur ganti tag rusak (pasang EPC baru ke palet lama)? | Belum termasuk. Bisa ditambah `PUT /api/palet/{id_palet}/tag` | Syifa |
| 9 | Apa kode paket untuk form demo? | `dasar`, `standar`, `lengkap` | Pramitha |
| 10 | Adakah batas penyesuaian yang memerlukan persetujuan (issue #34)? Misalnya selisih kecil boleh langsung diterapkan tanpa persetujuan, atau selisih besar perlu disetujui manajer juga. Kalau ada, batasnya dihitung dari apa (jumlah palet, jumlah unit, atau persentase akurasi)? | Tanpa batas: semua penyesuaian wajib disetujui supervisor, sesuai UC-B03 dan demo langkah 4 | Andika |

---

## Riwayat versi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 21 Desember 2026 | Draf awal (Arya) |
