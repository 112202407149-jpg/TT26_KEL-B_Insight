#!/usr/bin/env python3
"""Generator dataset TaggIoT RFID Inventory Portal (Kelompok B).

Membuat data simulasi yang dipakai seluruh anggota tim (Bagian 7 dokumen use case):

  produk.csv                       40 jenis produk: 20 beku (Gudang A), 20 segar (Gudang B)
  palet.csv                        300 palet terdaftar (150 per gudang), 1 EPC unik per palet
  pindaian_gudang_A.csv            hasil pindaian handheld Gudang A
  pindaian_gudang_B.csv            hasil pindaian handheld Gudang B
  demo_palet_baru.csv              5 palet baru untuk skenario demo langkah 2
  pindaian_gudang_A_demo.csv       pindaian Gudang A + 5 palet demo (skenario demo langkah 3)
  pindaian_contoh_tidak_valid.csv  file rusak untuk menguji alur alternatif A1
  kunci_jawaban.json               hasil rekonsiliasi yang diharapkan untuk setiap file pindaian

Seed tetap: menjalankan ulang dengan seed yang sama menghasilkan file yang identik.
Hanya memakai pustaka standar Python, tidak perlu pip install.

Pemakaian:
    python generator/generate_dataset.py
    python generator/generate_dataset.py --seed 2026 --out data
"""
from __future__ import annotations

import argparse
import csv
import json
import random
from datetime import date, datetime, timedelta
from pathlib import Path

DEFAULT_SEED = 2026
DEFAULT_OUT = Path(__file__).resolve().parent.parent / "data"

WAREHOUSES = ("A", "B")
OTHER = {"A": "B", "B": "A"}
PALLETS_PER_WAREHOUSE = 150
EPC_PREFIX = "E2801170"  # sama dengan awalan EPC pada contoh di dokumen use case
OPNAME_DATE = date(2026, 12, 14)
SCAN_START = {"A": datetime(2026, 12, 14, 8, 0, 0), "B": datetime(2026, 12, 14, 10, 0, 0)}
OPERATOR = {"A": "staf.gudangA", "B": "staf.gudangB"}
TIME_FORMAT = "%Y-%m-%d %H:%M:%S"

# Selisih yang sengaja dimasukkan ke file pindaian setiap gudang (lihat README).
TRULY_MISSING = {"A": 8, "B": 8}  # palet tidak ada di gudang mana pun
MOVED_AWAY = {"A": 5, "B": 4}     # palet gudang ini yang secara fisik berada di gudang lain
UNEXPECTED = {"A": 5, "B": 5}     # tag yang tidak terdaftar sama sekali
DEMO_NEW_PALLETS = 5

PRODUCT_HEADER = ["kode_produk", "nama_produk", "kategori", "satuan", "umur_simpan_hari", "gudang"]
PALLET_HEADER = ["id_palet", "epc", "kode_produk", "jumlah", "gudang", "tanggal_masuk", "tanggal_kedaluwarsa"]
SCAN_HEADER = ["epc", "waktu_pindai", "rssi", "operator"]

# (nama produk, satuan, umur simpan dalam hari)
FROZEN_PRODUCTS = [
    ("Nugget Ayam 500 g", "karton", 365),
    ("Sosis Sapi 1 kg", "karton", 365),
    ("Bakso Sapi 1 kg", "karton", 270),
    ("Udang Kupas Beku 1 kg", "karton", 540),
    ("Ikan Dori Fillet 1 kg", "karton", 540),
    ("Cumi Beku 1 kg", "karton", 540),
    ("Daging Sapi Slice 500 g", "karton", 365),
    ("Kentang Goreng Beku 2500 g", "karton", 540),
    ("Dimsum Ayam 500 g", "karton", 270),
    ("Siomay Ikan 500 g", "karton", 270),
    ("Otak-otak Ikan 500 g", "karton", 270),
    ("Chicken Karaage 500 g", "karton", 365),
    ("Burger Patty Sapi 1 kg", "karton", 365),
    ("Fish Ball 500 g", "karton", 365),
    ("Pempek Kapal Selam Beku", "karton", 180),
    ("Roti Maryam Beku", "karton", 270),
    ("Sayuran Campur Beku 1 kg", "karton", 540),
    ("Es Krim Vanila 1500 ml", "karton", 365),
    ("Paha Ayam Beku 1 kg", "karton", 365),
    ("Kebab Beku isi 10", "karton", 270),
]
FRESH_PRODUCTS = [
    ("Susu Segar Pasteurisasi 1 L", "krat", 14),
    ("Yoghurt Plain 500 g", "krat", 30),
    ("Keju Cheddar 2 kg", "karton", 90),
    ("Mentega Tawar 5 kg", "karton", 120),
    ("Daging Ayam Segar 1 kg", "krat", 7),
    ("Fillet Ikan Kakap Segar 1 kg", "krat", 7),
    ("Tahu Putih", "krat", 7),
    ("Tempe", "krat", 5),
    ("Telur Ayam Negeri", "karton", 21),
    ("Bayam Hijau", "krat", 7),
    ("Brokoli", "krat", 14),
    ("Wortel", "krat", 21),
    ("Tomat", "krat", 14),
    ("Selada Keriting", "krat", 7),
    ("Paprika Merah", "krat", 14),
    ("Jamur Kancing", "krat", 7),
    ("Apel Fuji", "karton", 30),
    ("Jeruk Mandarin", "karton", 21),
    ("Anggur Merah", "karton", 14),
    ("Stroberi 250 g", "karton", 7),
]


def build_products() -> list[dict]:
    products = []
    for prefix, category, warehouse, items in (
        ("BKU", "Beku", "A", FROZEN_PRODUCTS),
        ("SGR", "Segar", "B", FRESH_PRODUCTS),
    ):
        for i, (name, unit, shelf_life) in enumerate(items, start=1):
            products.append({
                "kode_produk": f"{prefix}-{i:02d}",
                "nama_produk": name,
                "kategori": category,
                "satuan": unit,
                "umur_simpan_hari": shelf_life,
                "gudang": warehouse,
            })
    return products


def new_epc(rng: random.Random, used: set[str]) -> str:
    """EPC 24 karakter heksadesimal, unik terhadap semua EPC yang sudah dibuat."""
    while True:
        epc = f"{EPC_PREFIX}{rng.getrandbits(64):016X}"
        if epc not in used:
            used.add(epc)
            return epc


def make_pallet(rng: random.Random, pallet_id: str, product: dict, used: set[str]) -> dict:
    shelf_life = product["umur_simpan_hari"]
    max_age = 90 if product["kategori"] == "Beku" else 10
    # Umur palet dibatasi supaya semua palet belum kedaluwarsa pada tanggal opname.
    age = rng.randint(0, min(max_age, shelf_life - 3))
    entered = OPNAME_DATE - timedelta(days=age)
    return {
        "id_palet": pallet_id,
        "epc": new_epc(rng, used),
        "kode_produk": product["kode_produk"],
        "jumlah": rng.randint(20, 60),
        "gudang": product["gudang"],
        "tanggal_masuk": entered.isoformat(),
        "tanggal_kedaluwarsa": (entered + timedelta(days=shelf_life)).isoformat(),
    }


def build_pallets(rng: random.Random, products: list[dict], used: set[str]) -> list[dict]:
    pallets = []
    for warehouse in WAREHOUSES:
        candidates = [p for p in products if p["gudang"] == warehouse]
        # Setiap produk muncul minimal 7 kali, sisanya dipilih acak sampai 150 palet.
        assignment = candidates * (PALLETS_PER_WAREHOUSE // len(candidates))
        assignment += rng.sample(candidates, PALLETS_PER_WAREHOUSE - len(assignment))
        rng.shuffle(assignment)
        for i, product in enumerate(assignment, start=1):
            pallets.append(make_pallet(rng, f"PLT-{warehouse}-{i:04d}", product, used))
    return pallets


def build_scan_rows(rng: random.Random, epcs: list[str], warehouse: str, start: datetime) -> list[list]:
    """Simulasi handheld reader: urutan acak, sebagian tag terbaca 2-3 kali (pembacaan ganda)."""
    order = sorted(epcs)  # diurutkan dulu agar hasil acak tidak bergantung pada urutan input
    rng.shuffle(order)
    rows = []
    t = start
    for epc in order:
        t += timedelta(seconds=rng.randint(2, 15))
        roll = rng.random()
        reads = 3 if roll < 0.05 else 2 if roll < 0.20 else 1
        for _ in range(reads):
            rows.append([epc, t.strftime(TIME_FORMAT), -rng.randint(35, 75), OPERATOR[warehouse]])
            # Pembacaan ulang terjadi di detik yang sama atau 1-2 detik kemudian.
            t += timedelta(seconds=rng.choice((0, 0, 1, 2)))
    return rows


def build_invalid_rows(rng: random.Random, valid_epcs: list[str]) -> tuple[list[list], list[dict]]:
    """File pindaian rusak untuk alur alternatif A1. Nomor baris dihitung dengan header = baris 1."""
    e = rng.sample(sorted(valid_epcs), 9)
    op = OPERATOR["A"]
    entries = [
        ([e[0], "2026-12-14 08:15:02", -48, op], None),
        ([e[1][:-1], "2026-12-14 08:15:09", -52, op], "EPC hanya 23 karakter (harus 24)"),
        ([e[2][:-1] + "Z", "2026-12-14 08:15:17", -47, op], "EPC mengandung karakter non-heksadesimal 'Z'"),
        ([e[3], "2026-12-14 08:15:25", -60, op], None),
        (["", "2026-12-14 08:15:31", -55, op], "Kolom epc kosong"),
        ([e[4], "", -49, op], "Kolom waktu_pindai kosong"),
        ([e[5], "14/12/2026 08:15:44", -58, op], "Format waktu_pindai salah (harus YYYY-MM-DD HH:MM:SS)"),
        ([e[6], "2026-12-14 08:15:50", "abc", op], "Kolom rssi bukan angka"),
        ([e[7], "2026-12-14 08:15:58", -51, op], None),
        ([e[8], "2026-12-14 08:16:05", -53, ""], "Kolom operator kosong"),
    ]
    rows = [row for row, _ in entries]
    problems = [
        {"baris": line, "masalah": problem}
        for line, (_, problem) in enumerate(entries, start=2)
        if problem
    ]
    return rows, problems


def expected_result(
    warehouse: str,
    registered: list[str],
    truly_missing: list[str],
    moved_away: list[str],
    misplaced: list[str],
    unexpected: list[str],
    rows: list[list],
) -> dict:
    """Hasil rekonsiliasi yang benar, dihitung dari cara data dibuat (bukan dari mesin rekonsiliasi)."""
    missing = sorted(truly_missing + moved_away)
    found = len(registered) - len(missing)
    unique = len({row[0] for row in rows})
    return {
        "gudang": warehouse,
        "palet_tercatat": len(registered),
        "baris_data": len(rows),
        "epc_unik": unique,
        "pembacaan_ganda_dibuang": len(rows) - unique,
        "ditemukan": found,
        "hilang": len(missing),
        "tidak_terduga": len(unexpected),
        "salah_lokasi": len(misplaced),
        "akurasi_persen": round(found / len(registered) * 100, 2),
        "rincian_hilang": {
            "tidak_ada_di_gudang_mana_pun": len(truly_missing),
            f"ada_di_gudang_{OTHER[warehouse]}": len(moved_away),
        },
        "epc_hilang": missing,
        "epc_tidak_terduga": sorted(unexpected),
        "epc_salah_lokasi": sorted(misplaced),
    }


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def as_rows(records: list[dict], header: list[str]) -> list[list]:
    return [[record[column] for column in header] for record in records]


def generate(out_dir: Path, seed: int = DEFAULT_SEED) -> dict:
    """Membuat seluruh file dataset di out_dir dan mengembalikan isi kunci_jawaban.json."""
    rng = random.Random(seed)
    used: set[str] = set()

    products = build_products()
    pallets = build_pallets(rng, products, used)
    by_warehouse = {wh: [p for p in pallets if p["gudang"] == wh] for wh in WAREHOUSES}

    # Pilih palet yang hilang betul dan palet yang secara fisik pindah ke gudang lain.
    truly_missing, moved_away = {}, {}
    for wh in WAREHOUSES:
        chosen = [p["epc"] for p in rng.sample(by_warehouse[wh], TRULY_MISSING[wh] + MOVED_AWAY[wh])]
        truly_missing[wh] = chosen[:TRULY_MISSING[wh]]
        moved_away[wh] = chosen[TRULY_MISSING[wh]:]

    unexpected = {wh: [new_epc(rng, used) for _ in range(UNEXPECTED[wh])] for wh in WAREHOUSES}

    scans: dict[str, list[list]] = {}
    files: dict[str, dict] = {}
    for wh in WAREHOUSES:
        registered = [p["epc"] for p in by_warehouse[wh]]
        absent = set(truly_missing[wh]) | set(moved_away[wh])
        stayed = [epc for epc in registered if epc not in absent]
        misplaced = moved_away[OTHER[wh]]  # palet gudang lain yang secara fisik ada di sini
        scans[wh] = build_scan_rows(rng, stayed + misplaced + unexpected[wh], wh, SCAN_START[wh])
        files[f"pindaian_gudang_{wh}.csv"] = expected_result(
            wh, registered, truly_missing[wh], moved_away[wh], misplaced, unexpected[wh], scans[wh]
        )

    # Skenario demo: 5 palet baru didaftarkan ke Gudang A, lalu ikut terpindai saat opname.
    frozen = [p for p in products if p["gudang"] == "A"]
    demo_pallets = [
        make_pallet(rng, f"PLT-A-{PALLETS_PER_WAREHOUSE + i:04d}", rng.choice(frozen), used)
        for i in range(1, DEMO_NEW_PALLETS + 1)
    ]
    last_scan = datetime.strptime(scans["A"][-1][1], TIME_FORMAT)
    demo_rows = scans["A"] + build_scan_rows(rng, [p["epc"] for p in demo_pallets], "A", last_scan)
    demo_result = expected_result(
        "A",
        [p["epc"] for p in by_warehouse["A"] + demo_pallets],
        truly_missing["A"],
        moved_away["A"],
        moved_away["B"],
        unexpected["A"],
        demo_rows,
    )
    files["pindaian_gudang_A_demo.csv"] = {
        "prasyarat": "5 palet di demo_palet_baru.csv sudah didaftarkan ke Gudang A",
        **demo_result,
    }

    invalid_rows, problems = build_invalid_rows(rng, [p["epc"] for p in by_warehouse["A"]])
    files["pindaian_contoh_tidak_valid.csv"] = {"harus_ditolak": True, "baris_bermasalah": problems}

    answer_key = {
        "seed": seed,
        "tanggal_opname": OPNAME_DATE.isoformat(),
        "rumus_akurasi": "ditemukan / palet_tercatat x 100, dibulatkan 2 desimal",
        "file": files,
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(out_dir / "produk.csv", PRODUCT_HEADER, as_rows(products, PRODUCT_HEADER))
    write_csv(out_dir / "palet.csv", PALLET_HEADER, as_rows(pallets, PALLET_HEADER))
    write_csv(out_dir / "demo_palet_baru.csv", PALLET_HEADER, as_rows(demo_pallets, PALLET_HEADER))
    for wh in WAREHOUSES:
        write_csv(out_dir / f"pindaian_gudang_{wh}.csv", SCAN_HEADER, scans[wh])
    write_csv(out_dir / "pindaian_gudang_A_demo.csv", SCAN_HEADER, demo_rows)
    write_csv(out_dir / "pindaian_contoh_tidak_valid.csv", SCAN_HEADER, invalid_rows)
    with (out_dir / "kunci_jawaban.json").open("w", newline="", encoding="utf-8") as f:
        json.dump(answer_key, f, ensure_ascii=False, indent=2)
        f.write("\n")

    return answer_key


def main() -> None:
    parser = argparse.ArgumentParser(description="Generator dataset RFID Inventory Portal (Kelompok B)")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED, help=f"seed acak (bawaan: {DEFAULT_SEED})")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="folder keluaran (bawaan: data/)")
    args = parser.parse_args()

    answer_key = generate(args.out, args.seed)

    print(f"Dataset dibuat di {args.out} (seed {args.seed})")
    print(f"{'File':<30}{'Tercatat':>9}{'Ditemukan':>10}{'Hilang':>8}{'Tdk terduga':>12}{'Salah lok.':>11}{'Akurasi':>9}")
    for name, r in answer_key["file"].items():
        if "ditemukan" in r:
            print(f"{name:<30}{r['palet_tercatat']:>9}{r['ditemukan']:>10}{r['hilang']:>8}"
                  f"{r['tidak_terduga']:>12}{r['salah_lokasi']:>11}{r['akurasi_persen']:>8.2f}%")


if __name__ == "__main__":
    main()
