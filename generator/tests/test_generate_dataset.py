"""Unit test generator dataset.

Jalankan dari root repo:
    python -m unittest discover -s generator/tests -v
"""
import csv
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path

GENERATOR_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(GENERATOR_DIR))

import generate_dataset as gd  # noqa: E402

EPC_RE = re.compile(r"^[0-9A-F]{24}$")
SCAN_FILES = ("pindaian_gudang_A.csv", "pindaian_gudang_B.csv")


def read_csv(path):
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def reconcile(pallets, scan_rows, warehouse):
    """Rekonsiliasi referensi sederhana, hanya untuk memeriksa kunci jawaban."""
    registered = {p["epc"]: p["gudang"] for p in pallets}
    scanned = {row["epc"] for row in scan_rows}  # set = pembacaan ganda otomatis terbuang
    here = {epc for epc, wh in registered.items() if wh == warehouse}
    return {
        "ditemukan": here & scanned,
        "hilang": here - scanned,
        "salah_lokasi": {e for e in scanned if e in registered and registered[e] != warehouse},
        "tidak_terduga": {e for e in scanned if e not in registered},
    }


def is_valid_scan_row(row):
    if not EPC_RE.match(row["epc"] or ""):
        return False
    try:
        datetime.strptime(row["waktu_pindai"], gd.TIME_FORMAT)
        int(row["rssi"])
    except ValueError:
        return False
    return bool(row["operator"])


class GeneratorTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls._tmp.name)
        gd.generate(cls.out)
        cls.products = read_csv(cls.out / "produk.csv")
        cls.pallets = read_csv(cls.out / "palet.csv")
        cls.demo = read_csv(cls.out / "demo_palet_baru.csv")
        cls.key = json.loads((cls.out / "kunci_jawaban.json").read_text(encoding="utf-8"))["file"]

    @classmethod
    def tearDownClass(cls):
        cls._tmp.cleanup()

    def test_jumlah_produk_dan_palet(self):
        self.assertEqual(len(self.products), 40)
        self.assertEqual(len(self.pallets), 300)
        for wh in gd.WAREHOUSES:
            self.assertEqual(sum(p["gudang"] == wh for p in self.pallets), 150)
        self.assertEqual({p["kode_produk"] for p in self.pallets}, {p["kode_produk"] for p in self.products})
        self.assertEqual(len(self.demo), 5)

    def test_produk_beku_di_gudang_A_segar_di_gudang_B(self):
        category = {p["kode_produk"]: p["kategori"] for p in self.products}
        for p in self.pallets + self.demo:
            self.assertEqual(category[p["kode_produk"]], "Beku" if p["gudang"] == "A" else "Segar", p["id_palet"])

    def test_epc_24_heksadesimal_dan_unik(self):
        epcs = [p["epc"] for p in self.pallets + self.demo]
        for name in SCAN_FILES:
            epcs += self.key[name]["epc_tidak_terduga"]
        self.assertEqual(len(epcs), len(set(epcs)))
        for epc in epcs:
            self.assertRegex(epc, EPC_RE)

    def test_belum_kedaluwarsa_saat_opname(self):
        for p in self.pallets + self.demo:
            masuk = date.fromisoformat(p["tanggal_masuk"])
            kedaluwarsa = date.fromisoformat(p["tanggal_kedaluwarsa"])
            self.assertLessEqual(masuk, gd.OPNAME_DATE, p["id_palet"])
            self.assertGreater(kedaluwarsa, gd.OPNAME_DATE, p["id_palet"])

    def test_memenuhi_spesifikasi_minimal_dokumen(self):
        for name in SCAN_FILES:
            r = self.key[name]
            self.assertGreaterEqual(r["hilang"], 8, name)
            self.assertGreaterEqual(r["tidak_terduga"], 5, name)
            self.assertGreaterEqual(r["salah_lokasi"], 4, name)
            self.assertGreater(r["pembacaan_ganda_dibuang"], 0, name)

    def test_ada_pembacaan_ganda_di_detik_yang_sama(self):
        for name in SCAN_FILES:
            rows = read_csv(self.out / name)
            pairs = [(r["epc"], r["waktu_pindai"]) for r in rows]
            self.assertLess(len(set(pairs)), len(pairs), name)

    def test_file_pindaian_sesuai_kunci_jawaban(self):
        cases = [
            ("pindaian_gudang_A.csv", "A", self.pallets),
            ("pindaian_gudang_B.csv", "B", self.pallets),
            ("pindaian_gudang_A_demo.csv", "A", self.pallets + self.demo),
        ]
        for name, wh, registered in cases:
            with self.subTest(file=name):
                rows = read_csv(self.out / name)
                expected = self.key[name]
                result = reconcile(registered, rows, wh)
                self.assertEqual(len(rows), expected["baris_data"])
                for category in ("ditemukan", "hilang", "salah_lokasi", "tidak_terduga"):
                    self.assertEqual(len(result[category]), expected[category], category)
                self.assertEqual(sorted(result["hilang"]), expected["epc_hilang"])
                self.assertEqual(sorted(result["salah_lokasi"]), expected["epc_salah_lokasi"])
                self.assertEqual(sorted(result["tidak_terduga"]), expected["epc_tidak_terduga"])
                accuracy = round(len(result["ditemukan"]) / expected["palet_tercatat"] * 100, 2)
                self.assertEqual(accuracy, expected["akurasi_persen"])

    def test_salah_lokasi_dihitung_hilang_di_gudang_asal(self):
        # Palet B yang ditemukan di Gudang A harus tercatat Hilang pada opname Gudang B, dan sebaliknya.
        for here, there in (("A", "B"), ("B", "A")):
            misplaced = set(self.key[f"pindaian_gudang_{here}.csv"]["epc_salah_lokasi"])
            missing_there = set(self.key[f"pindaian_gudang_{there}.csv"]["epc_hilang"])
            self.assertTrue(misplaced <= missing_there)

    def test_file_tidak_valid_menandai_baris_yang_tepat(self):
        rows = read_csv(self.out / "pindaian_contoh_tidak_valid.csv")
        bad_lines = {p["baris"] for p in self.key["pindaian_contoh_tidak_valid.csv"]["baris_bermasalah"]}
        self.assertTrue(bad_lines)
        for line, row in enumerate(rows, start=2):
            self.assertEqual(not is_valid_scan_row(row), line in bad_lines, f"baris {line}")

    def test_file_tidak_valid_memuat_operator_kosong(self):
        rows = read_csv(self.out / "pindaian_contoh_tidak_valid.csv")
        problems = {p["baris"]: p["masalah"] for p in self.key["pindaian_contoh_tidak_valid.csv"]["baris_bermasalah"]}
        lines = [line for line, row in enumerate(rows, start=2) if not row["operator"]]
        self.assertEqual(len(lines), 1)
        self.assertEqual(problems[lines[0]], "Kolom operator kosong")

    def test_seed_sama_menghasilkan_file_identik(self):
        # Dijalankan sebagai proses terpisah dengan PYTHONHASHSEED berbeda,
        # supaya urutan set/dict tidak diam-diam memengaruhi hasil.
        script = GENERATOR_DIR / "generate_dataset.py"
        with tempfile.TemporaryDirectory() as tmp:
            for hash_seed in ("1", "2"):
                out = Path(tmp) / hash_seed
                env = {**os.environ, "PYTHONHASHSEED": hash_seed}
                subprocess.run([sys.executable, str(script), "--out", str(out)], env=env, check=True,
                               capture_output=True)
                for f in sorted(self.out.iterdir()):
                    self.assertEqual(f.read_bytes(), (out / f.name).read_bytes(), f"{f.name} (hash seed {hash_seed})")

    def test_seed_berbeda_menghasilkan_data_berbeda(self):
        with tempfile.TemporaryDirectory() as tmp:
            gd.generate(Path(tmp), seed=1)
            self.assertNotEqual((self.out / "palet.csv").read_bytes(), (Path(tmp) / "palet.csv").read_bytes())


if __name__ == "__main__":
    unittest.main()
