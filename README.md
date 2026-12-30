# TaggIoT RFID Inventory Portal — Sistem Manajemen Inventaris & Stock Opname Berbasis Web

![Proyek](https://img.shields.io/badge/Proyek-TT26--KEL--B-0f5132)
![React](https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-f7df1e?logo=javascript&logoColor=000000)
![Status](https://img.shields.io/badge/Status-Active_Development-2563eb)
![Backend](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![Database](https://img.shields.io/badge/PostgreSQL-Database-4169e1?logo=postgresql&logoColor=white)

> Repositori resmi proyek pengembangan portal inventaris berbasis RFID (registrasi palet & pairing tag EPC, rekonsiliasi stock opname, persetujuan penyesuaian, laporan akurasi, audit trail, serta halaman solusi klien) untuk **PT Dingin Segar Logistik (Semarang)**. Dirancang oleh **Kelompok B — Tim Insight (`TT26-KEL-B`)** dalam **Program Magang TaggIoT 2026** — PT Teknologi Tata Data.

---

## Informasi Proyek

| Item              | Keterangan                                           |
| ----------------- | ---------------------------------------------------- |
| Kode Proyek       | `TT26-KEL-B`                                         |
| Nama Tim          | Kelompok B — Tim Insight                             |
| Mentor Pendamping | Hendriansyah (Direktur Utama PT Teknologi Tata Data) |
| Batas Pengumpulan | Kamis, 14 Januari 2027 pukul 23.59 WIB               |
| Presentasi Akhir  | Jumat, 15 Januari 2027                               |
| URL Demo          | _(isi setelah deploy ke staging/demo server)_        |

### Anggota Tim & Peran

| Nama                         | Posisi                          | Peran dalam Proyek                                        |
| ---------------------------- | ------------------------------- | --------------------------------------------------------- |
| Nur Syifa Hayati             | Junior System Analyst           | Ketua Kelompok & System Analyst / Product Owner           |
| Arya Winata                  | Junior Software Engineer        | Software Engineer — Backend & Mesin Rekonsiliasi          |
| Alief Kariel Ramadhan        | Junior Web Developer Specialist | Web Developer — Frontend Portal & Halaman Produk          |
| Pramitha Witawacita Astadewi | Junior Business Development     | Business Development — Paket Solusi RFID & Simulasi Klien |
| Andika Dwi Putra             | Junior Auditor                  | Auditor — Kontrol Inventaris, Audit Trail & Kepatuhan     |

---

## Fitur & Use Case

| ID       | Use Case                                                                      | Aktor                                            | Halaman / Modul                                               |
| -------- | ----------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------- |
| `UC-B01` | Login & akses berbasis role (RBAC)                                            | Admin, Staf Gudang, Supervisor, Manajer, Auditor | `LoginPage.jsx`, `config/roleAccess.js`, `KelolaPengguna.jsx` |
| `UC-B02` | Registrasi palet & pairing tag RFID (tolak EPC duplikat & wajib 24 char hex)  | Staf Gudang                                      | `PaletTag.jsx`                                                |
| `UC-B03` | Stock opname RFID & rekonsiliasi per kategori selisih                         | Staf Gudang, Supervisor                          | `StockOpname.jsx`, `PersetujuanSupervisor.jsx`                |
| `UC-B04` | Laporan stok per produk, akurasi & ekspor PDF / CSV                           | Manajer, Supervisor                              | `Laporan.jsx`                                                 |
| `UC-B05` | Meninjau Audit Trail (read-only) dengan filter waktu, pengguna, aksi & status | Auditor                                          | `AuditTrail.jsx`, `Dashboard.jsx`                             |
| `UC-B06` | Halaman solusi RFID publik, paket layanan, simulasi ROI & form pengajuan demo | Calon Klien (publik)                             | `LandingPage.jsx`                                             |

### Alur Alternatif (`UC-B03`)

- **A1** — Format CSV tidak valid / kolom wajib kosong: ditolak dengan daftar baris bermasalah (`ModalErrorCsv.jsx`).
- **A2** — Pemisahan tugas: staf yang mengajukan penyesuaian tidak dapat menyetujuinya sendiri _(ditegakkan di level RBAC frontend; validasi HTTP 403 dilengkapi saat integrasi backend)_.
- **A3** — Supervisor menolak pengajuan dengan alasan wajib; sesi kembali ke staf dengan banner alasan penolakan.
- **A4** — Sistem mencegah pembuatan sesi opname baru pada gudang yang masih memiliki sesi aktif (`ModalSesiBaru.jsx`).

### Nilai Tambah (Opsional)

- Grafik tren akurasi opname antar sesi pada halaman **Laporan**.
- Dukungan **mode terang / mode malam** (`dark mode`) di seluruh portal.
- Simulasi kalkulator penghematan waktu (ROI) interaktif pada **Landing Page**.

---

## Teknologi

### Frontend

- **React** `19.3.1`
- **Vite** `8.4.5`
- **Tailwind CSS** `4.3.5` (`@tailwindcss/vite`)
- **Lucide React** `1.96.0`
- **ESLint** `10.17.0`

### Backend _(Integrasi Tim Backend)_

- **Python** — **FastAPI**
- **PostgreSQL**

---

## Akun Demo

Semua akun aktif menggunakan password: **`password123`**

| Username     | Email                          | Role        | Status   | Menu yang Dapat Diakses                |
| ------------ | ------------------------------ | ----------- | -------- | -------------------------------------- |
| `staf`       | `staf@dinginsegar.co.id`       | Staf Gudang | Aktif    | Palet & Tag, Stock Opname              |
| `supervisor` | `supervisor@dinginsegar.co.id` | Supervisor  | Aktif    | Persetujuan, Laporan                   |
| `manajer`    | `manajer@dinginsegar.co.id`    | Manajer     | Aktif    | Laporan                                |
| `auditor`    | `auditor@dinginsegar.co.id`    | Auditor     | Aktif    | Dashboard, Audit Trail _(read-only)_   |
| `admin`      | `admin@dinginsegar.co.id`      | Admin       | Aktif    | Kelola Pengguna                        |
| `nonaktif`   | `nonaktif@dinginsegar.co.id`   | Staf Gudang | Nonaktif | Ditolak saat login (uji akun nonaktif) |

> **Catatan:** Perubahan akun (tambah, edit, hapus, atau ubah status) di menu **Kelola Pengguna** disimpan di `localStorage` (`taggiot_users`) dan langsung memengaruhi autentikasi di halaman Login.

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat

- **Node.js** 18+ (disarankan versi LTS terbaru)
- **npm** 9+

### Langkah

```bash
# 1. Masuk ke folder frontend
cd frontend

# 2. Pasang dependensi
npm install

# 3. Jalankan server pengembangan
npm run dev
```

Buka URL yang tampil di terminal (umumnya `http://localhost:5173`).

### Script Tersedia

| Perintah          | Fungsi                                     |
| ----------------- | ------------------------------------------ |
| `npm run dev`     | Menjalankan dev server Vite dengan HMR     |
| `npm run build`   | Membuild aplikasi ke folder `dist/`        |
| `npm run preview` | Meninjau hasil build produksi secara lokal |
| `npm run lint`    | Menjalankan pemeriksaan kode dengan ESLint |

---

## Arsitektur & Struktur Folder

```text
frontend/
├── index.html                        # Entry HTML (font Plus Jakarta Sans & JetBrains Mono)
├── package.json
├── vite.config.js                    # Konfigurasi Vite + React + Tailwind v4
├── eslint.config.js                  # Konfigurasi ESLint
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx                      # Mount React root
    ├── App.jsx                       # Routing state (Landing / Login / Portal) & guard RBAC
    ├── index.css                     # Token tema, penyesuaian dark mode & animasi global
    ├── assets/                       # Logo & aset gambar
    ├── config/
    │   └── roleAccess.js             # Matriks menu default & izin akses tiap role
    ├── components/
    │   ├── AnimatedNumber.jsx        # Angka animasi count-up
    │   ├── BackToTop.jsx             # Tombol kembali ke atas dengan progress ring
    │   ├── BadgeStatus.jsx           # Badge status rekonsiliasi opname
    │   ├── BrandLogo.jsx             # Komponen logo TaggIoT
    │   ├── ModalErrorCsv.jsx         # Modal error validasi file CSV (simulasi HTTP 422)
    │   ├── ModalKonfirmasiAjukan.jsx # Modal konfirmasi pengajuan penyesuaian stok
    │   ├── ModalSesiBaru.jsx         # Modal buat sesi opname baru + cek A4
    │   ├── Sidebar.jsx               # Navigasi samping adaptif role + modal konfirmasi keluar
    │   └── Topbar.jsx                # Profil, pencarian global, theme toggle & notifikasi per role
    ├── data/                         # Dataset simulasi frontend (sementara sebelum integrasi API)
    │   ├── authData.js
    │   ├── auditData.js
    │   ├── laporanData.js
    │   ├── paletData.js
    │   ├── persetujuanData.js
    │   └── stockOpnameData.js
    ├── pages/
    │   ├── LandingPage.jsx           # Halaman publik solusi RFID, ROI, paket & form demo
    │   ├── LoginPage.jsx             # Halaman masuk portal + akses cepat akun demo
    │   ├── Dashboard.jsx             # Ringkasan monitoring audit & akurasi gudang
    │   ├── StockOpname.jsx           # Rekonsiliasi opname RFID & simulasi alur sesi
    │   ├── PaletTag.jsx              # Master palet & pairing tag EPC (validasi duplikat)
    │   ├── PersetujuanSupervisor.jsx # Tinjau, setujui, atau tolak pengajuan penyesuaian
    │   ├── Laporan.jsx               # Tren akurasi, stok per produk & ekspor PDF/CSV
    │   ├── AuditTrail.jsx            # Riwayat log read-only + modal detail sebelum/sesudah
    │   └── KelolaPengguna.jsx        # CRUD akun portal, role & status aktif (Admin)
    └── utils/
        ├── uiHelpers.js              # TODAY_REF, badge audit, format akurasi, EPC & ekspor CSV
        └── userStore.js              # Store pengguna bersama berbasis localStorage
```

---

## Rumus Akurasi Inventaris

Sesuai spesifikasi dataset dan kontrak data proyek:

```text
Akurasi Inventaris (%) = (Jumlah palet Ditemukan ÷ Jumlah palet tercatat di gudang tersebut) × 100%
```

Palet dengan kategori `tidak_terduga` (belum terdaftar) dan `salah_lokasi` (tercatat di gudang lain) **tidak** dimasukkan ke pembagi gudang tersebut.

---

## Catatan Status & Integrasi Backend

Repositori ini saat ini mencakup **antarmuka frontend** dengan data simulasi. Hal yang perlu dihubungkan saat integrasi penuh:

- Generator dataset (300 palet / 40 jenis produk, seed tetap) dan file CSV pindaian handheld.
- Endpoint API autentikasi, manajemen pengguna, registrasi palet, sesi opname, rekonsiliasi CSV, persetujuan (termasuk penolakan HTTP `403` untuk **A2**), audit trail permanen, dan form pengajuan demo.
- Ekspor laporan `.xlsx` asli (saat ini masih `.csv`) agar angka identik dengan PDF.
- Konfigurasi **Docker Compose** (saat digabungkan bersama backend & database di repo utama `TT26_KEL-B_Insight`).
- Kompresi aset `src/assets/Tulisan Logo.png` (~5,96 MB) sebelum deployment produksi agar waktu muat halaman optimal.

---

## Screenshot

> _(Tambahkan tangkapan layar Landing Page, Login, Stock Opname, Palet & Tag, Persetujuan, Laporan, Audit Trail, dan Kelola Pengguna sebelum pengumpulan akhir.)_

---

## Lisensi & Kredit

Dikembangkan untuk **Program Magang TaggIoT 2026** — PT Teknologi Tata Data (Semarang).  
**Kelompok B — Tim Insight**.
