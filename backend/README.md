# Backend: RFID Inventory Portal

Backend memakai Python + FastAPI + PostgreSQL. Saat ini isinya baru mesin rekonsiliasi; API, database, dan Docker Compose menyusul.

## Menjalankan test

Dari folder `backend/`:

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # macOS / Linux
pip install -r requirements-dev.txt
python -m pytest -v
```

## Mesin rekonsiliasi

Lokasinya di [`app/services/reconciliation.py`](app/services/reconciliation.py). Modul ini berupa logika murni tanpa database, supaya mudah diuji. Endpoint stock opname nanti cukup memanggil `run_reconciliation(isi_file, palet_terdaftar, gudang)`.

| Langkah | Fungsi | Aturan |
|---|---|---|
| Validasi file (A1) | `parse_scan_file` | Kolom `epc, waktu_pindai, rssi, operator` wajib ada dan terisi. EPC 24 karakter heksadesimal (huruf kecil diubah ke huruf besar). Waktu berformat `YYYY-MM-DD HH:MM:SS`. RSSI harus angka. **Satu baris saja salah, seluruh file ditolak**, dan semua baris bermasalah dilaporkan dengan nomor barisnya (header = baris 1). |
| Pembacaan ganda | `deduplicate` | Satu EPC dihitung satu kali. Dicatat juga waktu pertama terbaca, jumlah pembacaan, dan RSSI terkuat. |
| Klasifikasi | `reconcile` | **Ditemukan**: tercatat di gudang ini dan terpindai. **Hilang**: tercatat di gudang ini tapi tidak terpindai. **Salah Lokasi**: terpindai di sini tapi tercatat di gudang lain. **Tidak Terduga**: terpindai tapi tidak terdaftar di mana pun. |
| Akurasi | `accuracy` | Ditemukan ÷ palet tercatat × 100%, dibulatkan 2 desimal (setengah ke atas). Bernilai `None` bila gudang tidak punya palet. |

`reconcile` butuh data palet terdaftar dari **semua** gudang, bukan hanya gudang yang diopname. Tanpa itu, palet salah lokasi akan terbaca sebagai Tidak Terduga.

Test di `tests/test_reconciliation.py` mencocokkan hasil mesin ini dengan `data/kunci_jawaban.json` dari generator dataset, ditambah kasus-kasus kecil untuk setiap aturan di atas.
