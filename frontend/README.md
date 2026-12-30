# TaggIoT — Frontend

Antarmuka web untuk portal manajemen inventaris palet dan stock opname RFID **TaggIoT** (PT Dingin Segar Logistik · Gudang A & B).

## Teknologi yang Digunakan
- React + Vite
- Tailwind CSS
- Lucide React (ikon)

## Fitur Saat Ini
- **Landing Page TaggIoT** (tema putih bersih & aksen deep emerald)
- **Simulasi ROI** interaktif (estimasi penghematan waktu opname manual vs RFID)
- **Paket Layanan** (Starter, Cold Storage Pro, Enterprise)
- **FAQ** interaktif & **Form Pengajuan Demo** (tersimpan sementara di `localStorage`)
- **Footer Tim Insight**

> **Catatan:** Harga dan detail paket pada `PACKAGES` di `src/pages/LandingPage.jsx` masih berupa estimasi sementara dan mudah diperbarui saat draft final dari tim Business Development siap.

## Cara Menjalankan di Lokal
Folder `node_modules` dan `dist` sengaja tidak disertakan di repositori agar tetap ringan. Jalankan perintah berikut dari folder root repositori:

```bash
cd frontend
npm install
npm run dev
