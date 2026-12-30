# Product Requirements Document (PRD)

## TaggIoT RFID Inventory Portal — Sistem Manajemen Inventaris & Stock Opname Berbasis Web

| Informasi Dokumen | Detail |
| --- | --- |
| **Kode Proyek** | `TT26-KEL-B` |
| **Nama Tim** | Kelompok B — Tim Insight |
| **Klien (Skenario)** | PT Dingin Segar Logistik (cold storage, Semarang) |
| **Program** | Program Magang TaggIoT 2026 — PT Teknologi Tata Data |
| **Mentor Pendamping** | Hendriansyah (Direktur Utama PT Teknologi Tata Data) |
| **Stack Frontend** | React `19.3.1`, Vite `8.4.5`, Tailwind CSS `4.3.5`, Lucide React `1.96.0` |
| **Stack Backend (Target Integrasi)** | Python (FastAPI) + PostgreSQL |
| **Batas Pengumpulan / Presentasi** | 14 Januari 2027 (23.59 WIB) / 15 Januari 2027 |
| **Versi Dokumen** | 1.0 (disusun berdasarkan kode aktual di folder `E:\frontend`) |

---

## 1. Ringkasan Produk

**TaggIoT RFID Inventory Portal** adalah aplikasi web untuk mengelola inventaris berbasis RFID di gudang berpendingin (**Gudang A — Beku** dan **Gudang B — Segar**). Produk mencakup dua area utama:

1. **Halaman Publik (`LandingPage`)** untuk calon klien solusi RFID: penjelasan solusi, kalkulator simulasi ROI, perbandingan paket layanan, FAQ, dan formulir pengajuan demo.
2. **Portal Internal (Berbasis Role / RBAC)** untuk operasional gudang: registrasi palet & pairing tag EPC, rekonsiliasi stock opname dari file CSV handheld reader, alur persetujuan penyesuaian oleh Supervisor, laporan inventaris & tren akurasi, Audit Trail *read-only*, dan manajemen akun pengguna oleh Admin.

---

## 2. Latar Belakang & Tujuan

### Masalah Utama
- Stock opname manual memakan waktu hingga **2 hari** dan rawan selisih.
- Palet yang keluar tanpa dokumen pengiriman tidak terdeteksi secara cepat.
- Palet berisiko rusak jika tertahan terlalu lama di area *dock* (luar ruang dingin).

### Tujuan Produk
- Memangkas durasi stock opname dari hitungan hari menjadi hitungan jam melalui rekonsiliasi RFID terstruktur.
- Menerapkan kontrol inventaris yang aman melalui **RBAC**, **pemisahan tugas** (*staf pelaksana ≠ penyetuju penyesuaian*), dan **Audit Trail *read-only***.
- Menghubungkan sisi teknis portal dengan sisi bisnis melalui halaman produk publik dan simulasi ROI.

---

## 3. Ruang Lingkup

### Termasuk (*In-Scope*)
- Halaman publik solusi RFID, paket layanan, simulasi ROI, FAQ, dan form pengajuan demo (`localStorage`).
- Autentikasi multi-role, persistensi sesi (`localStorage` / `sessionStorage`), dan status akun aktif/nonaktif.
- Manajemen akun pengguna oleh Admin yang tersinkronisasi dengan proses login (`userStore.js`).
- Registrasi palet, pairing tag EPC, validasi format 24 karakter heksadesimal & anti-duplikat EPC.
- Sesi stock opname, unggah/simulasi file CSV, rekonsiliasi 5 kategori status, perhitungan akurasi, dan alur status sesi (`terbuka`, `empty`, `menunggu`, `ditolak`, `ditutup`).
- Persetujuan atau penolakan pengajuan penyesuaian stok oleh Supervisor (alasan tolak wajib).
- Laporan riwayat stock opname, stok per produk, grafik tren akurasi, perbandingan antar gudang, serta ekspor PDF (print preview) & CSV.
- Audit Trail *read-only* dengan filter multi-dimensi, modal detail sebelum/sesudah, dan ekspor CSV.
- Dashboard monitoring kepatuhan & aktivitas audit.
- Mode terang / malam (`dark mode`) dan tampilan responsif (mobile/tablet/desktop).

### Tidak Termasuk (*Out-of-Scope*)
- Pelacakan pergerakan palet *real-time* di gate/zona gudang (dikerjakan Kelompok A).
- Integrasi langsung ke perangkat handheld reader fisik (cukup unggah file CSV).
- Pembayaran/penagihan online.
- Deployment ke server produksi klien (cukup server demo/staging).

---

## 4. Pengguna, Role & Matriks Hak Akses (RBAC)

Sumber kebenaran akses menu di frontend berada pada `src/config/roleAccess.js`.

| Role | Menu Default | Menu yang Diizinkan | Batasan Utama |
| --- | --- | --- | --- |
| **Admin** | `kelola-pengguna` | Kelola Pengguna | Tidak menyetujui penyesuaian stok gudang; tidak mengubah/menghapus Audit Trail. |
| **Staf Gudang** | `stock-opname` | Palet & Tag, Stock Opname | Tidak dapat menyetujui penyesuaian sendiri; tidak mengakses Audit Trail atau Kelola Pengguna. |
| **Supervisor** | `persetujuan` | Persetujuan, Laporan | Tidak melakukan pairing tag/opname staf; tidak mengelola pengguna atau mengubah Audit Trail. |
| **Manajer** | `laporan` | Laporan | Tidak melakukan opname/pairing tag, tidak menyetujui penyesuaian, tidak mengelola pengguna. |
| **Auditor** | `dashboard` | Dashboard, Audit Trail | *Read-only* penuh; tidak dapat mengubah data stok, menyetujui penyesuaian, atau mengubah Audit Trail. |

### Akun Demo Tersedia (`src/data/authData.js`)

Password default untuk seluruh akun demo: **`password123`**

| Username | Email | Nama | Role | Status |
| --- | --- | --- | --- | --- |
| `staf` | `staf@dinginsegar.co.id` | Alief Kariel R | Staf Gudang | Aktif |
| `supervisor` | `supervisor@dinginsegar.co.id` | Sari Wulandari | Supervisor | Aktif |
| `manajer` | `manajer@dinginsegar.co.id` | Rendra Pratama | Manajer | Aktif |
| `auditor` | `auditor@dinginsegar.co.id` | Andika Putra | Auditor | Aktif |
| `admin` | `admin@dinginsegar.co.id` | Dina Maharani | Admin | Aktif |
| `nonaktif` | `nonaktif@dinginsegar.co.id` | Budi Santoso | Staf Gudang | Nonaktif (login ditolak) |

---

## 5. Kebutuhan Fungsional per Modul

### 5.1 Halaman Produk Publik — `LandingPage.jsx` (`UC-B06`)
- Navbar sticky dengan tautan scroll halus: **Solusi**, **Simulasi ROI**, **Paket**, **FAQ**, serta tombol **Masuk Portal** (sekunder) dan **Ajukan Demo** (utama). Tersedia menu drawer di mobile.
- Hero section dengan console mockup ringkasan sesi opname (`137 / 150 palet`, akurasi `91,3%`, `13` hilang, `4` salah lokasi).
- Bagian Keunggulan Utama (`01–03`).
- Kalkulator **Simulasi ROI** interaktif: slider jumlah palet (`100–1500`) dan frekuensi opname/bulan (`1–12`), menampilkan estimasi penghematan durasi (%), jam dihemat/bulan, dan perbandingan bar manual vs RFID.
- 3 Kartu Paket Layanan: **Starter** (`~Rp 4,5 jt/bulan`), **Cold Storage Pro** (`~Rp 8,5 jt/bulan`, unggulan), **Enterprise** (`Kustom`). Memilih paket mengisi otomatis dropdown pada form demo.
- Accordion FAQ (4 pertanyaan utama).
- Form **Ajukan Demo** (validasi wajib: nama, perusahaan, email bisnis; opsional: WhatsApp, paket, catatan). Pengajuan tersimpan di `localStorage` (`taggiot_demo_requests`) dengan ID `DEMO-{timestamp}`.
- Footer menampilkan navigasi (termasuk tautan **Masuk Portal**) dan daftar 5 anggota **Tim Insight**.

### 5.2 Autentikasi — `LoginPage.jsx` (`UC-B01`)
- Form login menerima email atau username + password (dengan toggle lihat/sembunyikan password).
- Checkbox **Ingat sesi ini** memilih penyimpanan sesi (`localStorage` jika dicentang, `sessionStorage` jika tidak) pada key `taggiot_user`.
- Membaca data pengguna dari `loadUsers()` (`src/utils/userStore.js`) sehingga sinkron dengan perubahan oleh Admin.
- Menolak login jika: field kosong, kredensial tidak cocok, atau status akun `nonaktif`.
- Tombol akses cepat demo untuk 5 role aktif + 1 akun nonaktif.
- Modal **Lupa Password** (arahan kontak Admin TI).
- Tombol **Kembali ke Beranda** untuk kembali ke `LandingPage`.

### 5.3 Layout Portal — `App.jsx`, `Sidebar.jsx`, `Topbar.jsx`
- **Guard RBAC:** `effectiveMenu` di `App.jsx` otomatis memaksa menu kembali ke `defaultMenu` role apabila `activeMenu` berada di luar `allowedMenus`.
- **Sidebar:**
  - Hanya menampilkan menu yang diizinkan oleh `roleAccess.js`.
  - Dapat diperluas/diciutkan (disimpan di `localStorage` key `taggiot_sidebar_collapsed`), dengan tooltip otomatis saat ciut.
  - Drawer responsif pada mobile/tablet.
  - Tombol **Keluar** dengan modal konfirmasi (mendukung tombol `Escape` dan portal DOM).
- **Topbar:**
  - Dropdown profil pengguna dengan ringkasan hak akses yang selaras dengan `roleAccess.js` + modal **Informasi Akun** (*read-only*).
  - Tanggal & jam WIB *live* (pembaruan setiap 60 detik).
  - Input pencarian global dengan placeholder kontekstual sesuai halaman aktif.
  - Toggle **Mode Terang / Malam** (disimpan di `localStorage` key `taggiot_theme`, aktif hanya saat sudah login).
  - Dropdown notifikasi yang otomatis difilter sesuai `allowedMenus` role aktif, lengkap dengan badge jumlah belum dibaca, tombol **Tandai dibaca**, dan empty state jika tidak ada notifikasi relevan.

### 5.4 Dashboard Monitoring — `Dashboard.jsx` (`UC-B05`)
- 4 Kartu KPI interaktif: Total Log Audit, Total Palet Terdaftar (`300`), Akurasi Sesi `#12` (`91,33%`), Selisih Sesi `#12` (`17`).
- Klik kartu KPI atau kartu gudang menavigasi ke halaman terkait **jika diizinkan oleh `roleAccess.js`**; jika dibatasi untuk role aktif, menampilkan toast pemberitahuan.
- Grafik bar **Distribusi Aktivitas Audit** (6 kategori, dapat diklik untuk memfilter tabel di bawah).
- Panel **Akurasi per Gudang** (`Gudang A` & `Gudang B` terhadap target `≥ 98%`).
- Tabel **Log Aktivitas Terbaru** (menampilkan 3 baris teratas sesuai filter/pencarian) + tombol ekspor CSV.

### 5.5 Palet & Tag — `PaletTag.jsx` (`UC-B02`)
- 4 Kartu KPI (berfungsi sebagai filter status): Total Palet, Aktif, Hilang, Nonaktif.
- Filter dropdown **Status** & **Gudang**, pencarian global, pagination (6 baris/halaman).
- Tabel master palet: ID Palet, Kode EPC (dipersingkat + tombol salin ke clipboard), Nama Produk, Jumlah, Gudang, Tanggal Kedaluwarsa (dengan penanda warna: *Kedaluwarsa*, `≤ 7 hari`, `≤ 30 hari`, aman), Status, dan aksi **Aktifkan / Nonaktifkan**.
- Modal **Daftarkan Palet & Pasang Tag**:
  - ID Palet dibuat otomatis per gudang (`PLT-A-XXXX` / `PLT-B-XXXX`).
  - Pilihan produk otomatis menyesuaikan gudang default.
  - **Validasi wajib EPC:** tidak boleh kosong, wajib **24 karakter heksadesimal (`^[0-9A-F]{24}$`)**, dan **menolak EPC duplikat** yang sudah terdaftar.

### 5.6 Stock Opname — `StockOpname.jsx` (`UC-B03`)
- Utility **Preview Bar** untuk mensimulasikan 5 state sesi: `Terbuka`, `Empty`, `Menunggu`, `Ditolak A3`, `Ditutup` (dengan loading shimmer).
- Tombol **Tes Error CSV** menampilkan modal `ModalErrorCsv.jsx` (simulasi `HTTP 422 • FILE_TIDAK_VALID` beserta daftar baris bermasalah — **A1**).
- Tombol **Sesi Baru** membuka `ModalSesiBaru.jsx` yang mencegah pembuatan sesi baru pada gudang yang masih memiliki sesi aktif (`409 SESI_MASIH_TERBUKA` — **A4**).
- Banner penolakan persisten (**A3**) menampilkan nama penolak dan alasan penolakan saat status `ditolak`.
- 5 Kartu KPI (berfungsi sebagai filter kategori + sparkline): `Ditemukan`, `Ditemukan Kembali`, `Hilang`, `Tidak Terduga`, `Salah Lokasi`.
- Panel **Alur Sesi** (stepper 3 tahap beranimasi), **Sumber Pindaian** (ringkasan file CSV, EPC unik, baris data, ganda dibuang), dan **Ringkasan Akurasi** (radial gauge SVG).
- Rumus akurasi di frontend mengikuti spesifikasi dokumen:
  $$\text{Akurasi} = \frac{\text{jumlah Ditemukan} + \text{Ditemukan Kembali}}{\text{jumlah palet tercatat di gudang tersebut}} \times 100\%$$
- Tabel rekonsiliasi palet dengan kolom keterangan opsional (dapat diedit pada kategori selisih saat status `terbuka` atau `ditolak`), pencarian global, dan pagination (6 baris/halaman).
- Tombol **Ajukan Penyesuaian / Ajukan Ulang** membuka `ModalKonfirmasiAjukan.jsx` (ringkasan jumlah selisih + catatan untuk Supervisor).

### 5.7 Persetujuan Supervisor — `PersetujuanSupervisor.jsx` (`UC-B03`)
- 4 Kartu KPI (berfungsi sebagai filter status): Total Pengajuan, Menunggu Tinjauan, Disetujui, Ditolak.
- Filter dropdown **Status** & **Gudang**, pencarian global, pagination (6 baris/halaman).
- Tabel daftar pengajuan dengan badge status, persentase akurasi, dan ringkasan selisih.
- Modal **Tinjauan / Detail Pengajuan**:
  - Menampilkan ringkasan metrik (Akurasi, Hilang, Salah Lokasi), catatan staf, alasan penolakan (jika ditolak), dan daftar item selisih.
  - Aksi **Setujui Penyesuaian** (mengubah status menjadi `disetujui`) atau **Tolak Pengajuan** (wajib mengisi alasan penolakan — **A3**).

### 5.8 Laporan Inventaris & Opname — `Laporan.jsx` (`UC-B04`)
- 4 Kartu KPI: Total Palet Terdaftar, Akurasi Sesi Terbaru, Total Gudang A (Beku), Total Gudang B (Segar).
- **Grafik Batang Tren Akurasi Opname** (6 sesi terakhir, skala `80%–100%`, garis target `98%`; batang dapat diklik untuk memfilter tabel per gudang — *Nilai Tambah Bagian 14*).
- Panel **Perbandingan Akurasi Gudang** (`Gudang A` & `Gudang B`) lengkap dengan delta terhadap sesi sebelumnya dan terhadap target `98%`.
- Tab beranimasi:
  - **Riwayat Stock Opname:** filter status & gudang, pagination, ekspor per baris (**PDF** & **CSV/XLSX**) maupun seluruh data.
  - **Stok per Produk:** menampilkan jumlah palet, total box, dan penanda `Segera` untuk kedaluwarsa `≤ 14 hari`.
- Ekspor PDF menggunakan jendela pratinjau cetak (`window.print()`).

### 5.9 Audit Trail — `AuditTrail.jsx` (`UC-B05`)
- Tampilan *read-only* penuh (badge `Read-Only` & catatan permanen).
- 4 Kartu KPI (berfungsi sebagai filter status): Total Entri Log, Berhasil, Ditolak, Gagal / Anomali.
- Filter multi-dimensi: **Aksi** (`Pairing Tag`, `Penyesuaian`, `Persetujuan`, `Opname`, `Unduh Laporan`, `Login`), **Status**, **Pengguna**, **Rentang Waktu** (`Semua`, `7 Hari`, `30 Hari`), plus pencarian global.
- Modal **Detail Log** menampilkan waktu, IP Address, pengguna & peran, kategori & entitas, ringkasan aktivitas, **Nilai Sebelum**, dan **Nilai Sesudah**.
- Ekspor CSV sesuai hasil filter aktif.

### 5.10 Kelola Pengguna — `KelolaPengguna.jsx` (`UC-B01` Admin)
- 4 Kartu KPI: Total Akun, Akun Aktif, Role Sistem (`5`), Akun Nonaktif.
- Filter dropdown **Role** & **Status**, pencarian global, pagination (6 baris/halaman).
- Operasi CRUD akun pengguna (tersimpan ke `localStorage` melalui `src/utils/userStore.js`):
  - **Tambah Pengguna:** validasi wajib nama, email (anti-duplikat), password sementara min. 6 karakter.
  - **Edit Pengguna:** ubah nama, email, role, zona akses, dan status (`aktif` / `nonaktif`).
  - **Hapus Pengguna:** modal konfirmasi hapus sebelum data dihapus.
- Toast notifikasi konsisten (tengah-bawah, gradien hijau).

---

## 6. Komponen & Utilitas Bersama

| File | Fungsi |
| --- | --- |
| `src/components/AnimatedNumber.jsx` | Animasi angka *count-up* (`easeOutCubic`) dengan dukungan `decimals`, `duration`, `suffix`, dan format lokal `id-ID`. |
| `src/components/BackToTop.jsx` | Tombol kembali ke atas dengan progress ring scroll. |
| `src/components/BadgeStatus.jsx` | Badge warna + titik indikator untuk 5 kategori rekonsiliasi opname. |
| `src/components/BrandLogo.jsx` | Logo TaggIoT (`logo.png` + `Tulisan Logo.png`), mendukung varian `dark`/`light`, `size`, dan mode `collapsed`. |
| `src/components/ModalErrorCsv.jsx` | Dialog penolakan CSV tidak valid (**A1**). |
| `src/components/ModalKonfirmasiAjukan.jsx` | Dialog konfirmasi pengajuan penyesuaian stok. |
| `src/components/ModalSesiBaru.jsx` | Dialog pembuatan sesi baru dengan validasi gudang aktif (**A4**). |
| `src/utils/uiHelpers.js` | `TODAY_REF`, `AKSI_BADGE`, `AUDIT_STATUS_BADGE`, `shortenEpc`, `formatAkurasi`, dan `downloadCsv` (dengan escaping CSV). |
| `src/utils/userStore.js` | `loadUsers`, `saveUsers`, dan `toSafeUser` untuk sinkronisasi akun antara `KelolaPengguna` dan `LoginPage`. |
| `src/config/roleAccess.js` | Konfigurasi `ROLE_ACCESS` & `getRoleConfig(role)`. |

---

## 7. Data & Kontrak Data

### Format File Pindaian Handheld (CSV)
```csv
epc,waktu_pindai,rssi,operator
E2801170503DC86B01503D07,2026-12-14 08:15:02,-48,staf.gudangA
```
*(EPC valid wajib 24 karakter heksadesimal unik.)*

### Sumber Data Simulasi Saat Ini (`src/data/`)

| File | Isi Utama | Jumlah Data Simulasi Saat Ini |
| --- | --- | --- |
| `authData.js` | Akun demo 5 role + 1 nonaktif (`DEMO_USERS`) | 6 akun |
| `paletData.js` | Master produk (`PRODUK_OPTIONS`) & palet (`INITIAL_PALETS`) | 10 produk, 10 palet |
| `stockOpnameData.js` | Info sesi aktif (`SESSION_INFO`) & sampel rekonsiliasi (`INITIAL_ROWS`) | 1 sesi (`#12`), 10 baris sampel |
| `persetujuanData.js` | Daftar pengajuan penyesuaian (`INITIAL_PENGAJUAN`) | 7 pengajuan (`ADJ-2026-006` s.d. `012`) |
| `laporanData.js` | Riwayat sesi (`INITIAL_LAPORAN`) & stok per produk (`STOK_PER_PRODUK`) | 8 sesi (`#5–#12`), 4 ringkasan produk |
| `auditData.js` | Log aktivitas audit (`INITIAL_AUDIT_LOGS`) | 10 entri (`LOG-119` s.d. `LOG-128`) |

### Spesifikasi Target Dataset Backend (Bagian 7 Dokumen Tugas)
- **300 palet** (`150` per gudang) untuk **40 jenis produk**; setiap palet memiliki EPC 24 karakter heksadesimal unik.
- Minimal **8 palet hilang**, **5 tag tidak terduga**, **4 salah lokasi**, dan pembacaan ganda per file pindaian gudang.
- Menggunakan *seed* acak tetap agar dataset dapat dibuat ulang secara konsisten.

---

## 8. Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
| --- | --- |
| **Responsivitas** | Mendukung desktop, tablet, dan mobile (sidebar berubah menjadi drawer, tabel menggunakan `overflow-x-auto`). |
| **Tema** | Mendukung mode terang dan mode malam (`.dark` class + token CSS di `src/index.css`). |
| **Kualitas Kode** | Lulus `npm run lint` (ESLint `0 error, 0 warning`) dan `npm run build` tanpa error. |
| **Aksesibilitas Dasar** | Label `aria-label` pada tombol ikon/close modal, dialog logout mendukung `Escape`. |
| **Persistensi Client-Side** | State sesi (`taggiot_user`), pengguna (`taggiot_users`), tema (`taggiot_theme`), status sidebar (`taggiot_sidebar_collapsed`), dan pengajuan demo (`taggiot_demo_requests`). |

---

## 9. Skenario Demo Wajib (Penerimaan Produk)

1. Calon klien membuka `LandingPage`, membandingkan paket, melihat simulasi ROI, dan mengajukan demo.
2. Staf Gudang A mendaftarkan palet baru dan memasang tag EPC; pemasangan **EPC duplikat ditolak**.
3. Staf membuat sesi opname Gudang A dan mengunggah file pindaian → hasil rekonsiliasi tampil per kategori beserta persentase akurasi.
4. Staf mengajukan penyesuaian stok lalu mencoba menyetujuinya sendiri → **ditolak (A2)**; Supervisor menyetujui → stok diperbarui & sesi ditutup.
5. Manajer mengunduh laporan inventaris & akurasi dalam **PDF** dan **Excel** dengan angka yang identik.
6. Auditor membuka Audit Trail, menelusuri penyesuaian dari pengaju hingga penyetuju, lalu memaparkan hasil review kontrol.

---

## 10. Kesenjangan Saat Ini & Rencana Integrasi Backend

Karena folder `E:\frontend` saat ini berisi aplikasi **frontend dengan data simulasi**, item berikut perlu diselesaikan saat integrasi dengan **Python (FastAPI) + PostgreSQL**:

1. **API & Database:** Ganti seluruh data di `src/data/` dan `localStorage` dengan API backend (autentikasi JWT/session, RBAC server-side, CRUD pengguna & palet, upload & parsing CSV nyata, mesin rekonsiliasi & dedup, persetujuan, audit trail *immutable*, dan penyimpanan form demo).
2. **Penegakan A2 di Backend:** Pastikan endpoint persetujuan mengembalikan HTTP `403` apabila pengaju mencoba menyetujui pengajuannya sendiri.
3. **Dataset Generator:** Sinkronkan dataset ke spesifikasi **300 palet / 40 produk**.
4. **Ekspor Excel Asli (`.xlsx`):** Saat ini tombol `Unduh Excel` / `XLSX` di `Laporan.jsx` masih menghasilkan file `.csv`. Integrasikan ekspor `.xlsx` dari backend agar angkanya identik dengan PDF.
5. **Tanggal Referensi Dinamis:** `TODAY_REF` (`'2026-12-28'` di `src/utils/uiHelpers.js`) digunakan untuk perhitungan kedaluwarsa & rentang filter data demo; ganti dengan waktu server/hari berjalan saat data sudah dinamis.
6. **Optimasi Performa & Kebersihan Aset:**
   - Kompres `src/assets/Tulisan Logo.png` (~`5,96 MB`) ke PNG/WebP yang jauh lebih ringan sebelum deployment.
   - Pertimbangkan *code splitting* (`React.lazy`) karena bundle JS produksi saat ini `~504 kB`.
   - Hapus aset bawaan template Vite yang tidak terpakai (`src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`) jika tidak diperlukan.
7. **Rincian Biaya Paket (Tim BD):** Tambahkan estimasi biaya satuan tag & handheld reader pada paket di `LandingPage.jsx` setelah draft final siap.
