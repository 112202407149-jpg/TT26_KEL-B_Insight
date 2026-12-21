"""Unit test mesin rekonsiliasi.

Jalankan dari folder backend/:
    python -m pytest -v
"""
import csv
import json
from datetime import datetime
from pathlib import Path

import pytest

from app.services.reconciliation import (
    ScanFileError,
    accuracy,
    deduplicate,
    parse_scan_file,
    reconcile,
    run_reconciliation,
)

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
ANSWER_KEY = json.loads((DATA_DIR / "kunci_jawaban.json").read_text(encoding="utf-8"))["file"]

HEADER = "epc,waktu_pindai,rssi,operator\n"
EPC_1 = "E28011700000020A1B2C3D07"  # contoh EPC dari dokumen use case
EPC_2 = "E28011700000020A1B2C3D08"
EPC_3 = "E28011700000020A1B2C3D09"
EPC_4 = "E28011700000020A1B2C3D0A"


def csv_text(*rows: str) -> str:
    return HEADER + "".join(f"{row}\n" for row in rows)


def load_registered(*file_names: str) -> dict[str, str]:
    registered = {}
    for name in file_names:
        with (DATA_DIR / name).open(newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                registered[row["epc"]] = row["gudang"]
    return registered


# --- Dataset generator vs kunci jawaban -------------------------------------------------------

@pytest.mark.parametrize(
    "file_name, warehouse, pallet_files",
    [
        ("pindaian_gudang_A.csv", "A", ["palet.csv"]),
        ("pindaian_gudang_B.csv", "B", ["palet.csv"]),
        ("pindaian_gudang_A_demo.csv", "A", ["palet.csv", "demo_palet_baru.csv"]),
    ],
)
def test_dataset_sesuai_kunci_jawaban(file_name, warehouse, pallet_files):
    expected = ANSWER_KEY[file_name]
    content = (DATA_DIR / file_name).read_bytes()

    result = run_reconciliation(content, load_registered(*pallet_files), warehouse)

    assert result.palet_tercatat == expected["palet_tercatat"]
    assert len(result.ditemukan) == expected["ditemukan"]
    assert result.hilang == expected["epc_hilang"]
    assert result.tidak_terduga == expected["epc_tidak_terduga"]
    assert sorted(result.salah_lokasi) == expected["epc_salah_lokasi"]
    assert result.akurasi_persen == expected["akurasi_persen"]
    assert result.baris_data == expected["baris_data"]
    assert result.epc_unik == expected["epc_unik"]
    assert result.pembacaan_ganda_dibuang == expected["pembacaan_ganda_dibuang"]


def test_salah_lokasi_menyebut_gudang_tempat_palet_tercatat():
    content = (DATA_DIR / "pindaian_gudang_A.csv").read_bytes()
    result = run_reconciliation(content, load_registered("palet.csv"), "A")
    assert set(result.salah_lokasi.values()) == {"B"}


def test_file_tidak_valid_ditolak_dengan_nomor_baris_yang_tepat():
    expected_lines = [p["baris"] for p in ANSWER_KEY["pindaian_contoh_tidak_valid.csv"]["baris_bermasalah"]]
    with pytest.raises(ScanFileError) as exc:
        parse_scan_file((DATA_DIR / "pindaian_contoh_tidak_valid.csv").read_bytes())
    assert [e.baris for e in exc.value.errors] == expected_lines


# --- Klasifikasi ------------------------------------------------------------------------------

def test_empat_kategori_dan_akurasi():
    registered = {EPC_1: "A", EPC_2: "A", EPC_3: "B"}
    reads = parse_scan_file(csv_text(
        f"{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA",
        f"{EPC_3},2026-12-14 08:00:05,-55,staf.gudangA",
        f"{EPC_4},2026-12-14 08:00:09,-60,staf.gudangA",
    ))

    result = reconcile(reads, registered, "A")

    assert result.ditemukan == [EPC_1]
    assert result.hilang == [EPC_2]
    assert result.salah_lokasi == {EPC_3: "B"}
    assert result.tidak_terduga == [EPC_4]
    assert result.palet_tercatat == 2
    assert result.akurasi_persen == 50.0


def test_epc_terdaftar_huruf_kecil_tetap_cocok():
    reads = parse_scan_file(csv_text(f"{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA"))
    result = reconcile(reads, {EPC_1.lower(): "A"}, "A")
    assert result.ditemukan == [EPC_1]


# --- Pembacaan ganda --------------------------------------------------------------------------

def test_pembacaan_ganda_dihitung_sekali():
    # Persis seperti contoh di dokumen: EPC dan waktu sama, RSSI berbeda.
    reads = parse_scan_file(csv_text(
        f"{EPC_1},2026-12-14 08:15:02,-48,staf.gudangA",
        f"{EPC_1},2026-12-14 08:15:02,-51,staf.gudangA",
        f"{EPC_1},2026-12-14 08:15:04,-60,staf.gudangA",
    ))

    tags = deduplicate(reads)

    assert len(tags) == 1
    assert tags[0].jumlah_baca == 3
    assert tags[0].rssi_terkuat == -48
    assert tags[0].pertama_terbaca == datetime(2026, 12, 14, 8, 15, 2)

    result = reconcile(reads, {EPC_1: "A"}, "A")
    assert result.epc_unik == 1
    assert result.pembacaan_ganda_dibuang == 2


# --- Validasi file (alur alternatif A1) -------------------------------------------------------

def test_epc_huruf_kecil_dinormalisasi_ke_huruf_besar():
    reads = parse_scan_file(csv_text(f"{EPC_1.lower()},2026-12-14 08:00:01,-50,staf.gudangA"))
    assert reads[0].epc == EPC_1


def test_bom_excel_dan_header_huruf_besar_diterima():
    content = ("EPC,Waktu_Pindai,RSSI,Operator\n" f"{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA\n")
    reads = parse_scan_file(content.encode("utf-8-sig"))
    assert reads[0].epc == EPC_1


def test_kolom_tambahan_diabaikan():
    content = f"epc,waktu_pindai,rssi,operator,antena\n{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA,2\n"
    assert len(parse_scan_file(content)) == 1


def test_rssi_desimal_diterima():
    reads = parse_scan_file(csv_text(f"{EPC_1},2026-12-14 08:00:01,-48.5,staf.gudangA"))
    assert reads[0].rssi == -48.5


def test_header_tanpa_kolom_wajib_ditolak():
    with pytest.raises(ScanFileError) as exc:
        parse_scan_file(f"epc,waktu,rssi,operator\n{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA\n")
    assert exc.value.errors[0].baris == 1
    assert "waktu_pindai" in exc.value.errors[0].masalah


@pytest.mark.parametrize("content", ["", HEADER, b"\xff\xfe\x00rusak"])
def test_file_kosong_atau_bukan_teks_ditolak(content):
    with pytest.raises(ScanFileError):
        parse_scan_file(content)


def test_semua_masalah_di_satu_baris_digabung():
    with pytest.raises(ScanFileError) as exc:
        parse_scan_file(csv_text(",,abc,"))
    [error] = exc.value.errors
    assert error.baris == 2
    for keyword in ("epc kosong", "waktu_pindai kosong", "rssi bukan angka", "operator kosong"):
        assert keyword in error.masalah


@pytest.mark.parametrize("rssi", ["nan", "inf", "-"])
def test_rssi_bukan_angka_terbatas_ditolak(rssi):
    with pytest.raises(ScanFileError):
        parse_scan_file(csv_text(f"{EPC_1},2026-12-14 08:00:01,{rssi},staf.gudangA"))


def test_satu_baris_salah_seluruh_file_ditolak():
    with pytest.raises(ScanFileError) as exc:
        parse_scan_file(csv_text(
            f"{EPC_1},2026-12-14 08:00:01,-50,staf.gudangA",
            f"{EPC_2[:-1]},2026-12-14 08:00:02,-50,staf.gudangA",
            f"{EPC_3},2026-12-14 08:00:03,-50,staf.gudangA",
        ))
    assert [e.baris for e in exc.value.errors] == [3]


# --- Akurasi ----------------------------------------------------------------------------------

@pytest.mark.parametrize(
    "found, recorded, expected",
    [
        (137, 150, 91.33),
        (2, 3, 66.67),
        (1, 8, 12.5),
        (1, 800, 0.13),  # round() bawaan Python akan memberi 0.12
        (5, 5, 100.0),
        (0, 5, 0.0),
    ],
)
def test_akurasi_dibulatkan_dua_desimal_setengah_ke_atas(found, recorded, expected):
    assert accuracy(found, recorded) == expected


def test_akurasi_gudang_tanpa_palet_adalah_none():
    assert accuracy(0, 0) is None
