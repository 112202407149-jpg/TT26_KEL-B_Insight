"""Mesin rekonsiliasi stock opname RFID (UC-B03).

Alur:
    1. parse_scan_file()  validasi file CSV hasil pindaian handheld (alur alternatif A1)
    2. deduplicate()      buang pembacaan ganda: 1 EPC dihitung 1 tag
    3. reconcile()        klasifikasi Ditemukan / Hilang / Tidak Terduga / Salah Lokasi + akurasi

Modul ini hanya berisi logika, tanpa database dan tanpa FastAPI, supaya mudah diuji.
Endpoint API cukup memanggil run_reconciliation().
"""
from __future__ import annotations

import csv
import io
import math
import re
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal

REQUIRED_COLUMNS = ("epc", "waktu_pindai", "rssi", "operator")
TIME_FORMAT = "%Y-%m-%d %H:%M:%S"
EPC_LENGTH = 24
HEX_PATTERN = re.compile(r"[0-9A-F]+")


@dataclass(frozen=True)
class RowError:
    baris: int  # nomor baris di file; header = baris 1
    masalah: str


class ScanFileError(Exception):
    """File pindaian ditolak. Memuat SEMUA baris yang bermasalah, bukan hanya yang pertama."""

    def __init__(self, errors: list[RowError]):
        self.errors = errors
        super().__init__(f"File pindaian tidak valid: {len(errors)} baris bermasalah")


@dataclass(frozen=True)
class ScanRead:
    """Satu baris pembacaan dari handheld reader."""

    baris: int
    epc: str
    waktu_pindai: datetime
    rssi: float
    operator: str


@dataclass(frozen=True)
class TagRead:
    """Satu tag unik setelah pembacaan ganda dibuang."""

    epc: str
    pertama_terbaca: datetime
    jumlah_baca: int
    rssi_terkuat: float


@dataclass(frozen=True)
class ReconciliationResult:
    gudang: str
    palet_tercatat: int
    ditemukan: list[str]
    hilang: list[str]
    tidak_terduga: list[str]
    salah_lokasi: dict[str, str]  # EPC -> gudang tempat palet itu tercatat
    akurasi_persen: float | None  # None bila gudang tidak punya palet tercatat
    baris_data: int
    epc_unik: int
    pembacaan_ganda_dibuang: int


def parse_scan_file(content: bytes | str) -> list[ScanRead]:
    """Baca dan validasi file pindaian. Satu baris saja salah, seluruh file ditolak (ScanFileError)."""
    if isinstance(content, bytes):
        try:
            # utf-8-sig juga membuang BOM yang biasa ditambahkan Excel saat menyimpan CSV.
            content = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise ScanFileError([RowError(1, "File bukan teks UTF-8; pastikan formatnya CSV")]) from None
    content = content.removeprefix("\ufeff")

    reader = csv.DictReader(io.StringIO(content, newline=""))
    if not reader.fieldnames:
        raise ScanFileError([RowError(1, "File kosong")])
    reader.fieldnames = [name.strip().lower() for name in reader.fieldnames]
    missing_columns = [c for c in REQUIRED_COLUMNS if c not in reader.fieldnames]
    if missing_columns:
        raise ScanFileError([RowError(1, f"Kolom wajib tidak ada di header: {', '.join(missing_columns)}")])

    reads: list[ScanRead] = []
    errors: list[RowError] = []
    for row in reader:
        line = reader.line_num
        values = {c: (row.get(c) or "").strip() for c in REQUIRED_COLUMNS}
        problems: list[str] = []

        epc = values["epc"].upper()
        if not epc:
            problems.append("Kolom epc kosong")
        elif len(epc) != EPC_LENGTH:
            problems.append(f"EPC harus {EPC_LENGTH} karakter, terisi {len(epc)}")
        elif not HEX_PATTERN.fullmatch(epc):
            problems.append("EPC mengandung karakter non-heksadesimal")

        scanned_at = None
        if not values["waktu_pindai"]:
            problems.append("Kolom waktu_pindai kosong")
        else:
            try:
                scanned_at = datetime.strptime(values["waktu_pindai"], TIME_FORMAT)
            except ValueError:
                problems.append("Format waktu_pindai salah (harus YYYY-MM-DD HH:MM:SS)")

        rssi = None
        if not values["rssi"]:
            problems.append("Kolom rssi kosong")
        else:
            try:
                rssi = float(values["rssi"])
            except ValueError:
                pass
            if rssi is None or not math.isfinite(rssi):
                problems.append("Kolom rssi bukan angka")

        if not values["operator"]:
            problems.append("Kolom operator kosong")

        if problems:
            errors.append(RowError(line, "; ".join(problems)))
        else:
            reads.append(ScanRead(line, epc, scanned_at, rssi, values["operator"]))

    if errors:
        raise ScanFileError(errors)
    if not reads:
        raise ScanFileError([RowError(1, "File tidak berisi data pindaian")])
    return reads


def deduplicate(reads: Iterable[ScanRead]) -> list[TagRead]:
    """Gabungkan pembacaan ganda: setiap EPC menjadi satu tag, diurutkan berdasarkan EPC."""
    grouped: dict[str, list[ScanRead]] = {}
    for read in reads:
        grouped.setdefault(read.epc, []).append(read)
    return [
        TagRead(
            epc=epc,
            pertama_terbaca=min(r.waktu_pindai for r in group),
            jumlah_baca=len(group),
            rssi_terkuat=max(r.rssi for r in group),
        )
        for epc, group in sorted(grouped.items())
    ]


def accuracy(found: int, recorded: int) -> float | None:
    """Akurasi = ditemukan / tercatat x 100%, dibulatkan 2 desimal dengan aturan setengah ke atas.

    Memakai Decimal, bukan round() bawaan Python, karena round(0.125, 2) menghasilkan 0.12.
    """
    if recorded == 0:
        return None
    value = Decimal(found) * 100 / Decimal(recorded)
    return float(value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def reconcile(reads: list[ScanRead], registered: Mapping[str, str], warehouse: str) -> ReconciliationResult:
    """Bandingkan hasil pindaian satu gudang dengan data palet terdaftar.

    registered berisi EPC -> gudang untuk SEMUA gudang, bukan hanya gudang yang diopname,
    karena itu yang dibutuhkan untuk membedakan Salah Lokasi dari Tidak Terduga.
    """
    registered = {epc.upper(): wh for epc, wh in registered.items()}
    tags = deduplicate(reads)
    scanned = {tag.epc for tag in tags}
    here = {epc for epc, wh in registered.items() if wh == warehouse}

    found = here & scanned
    missing = here - scanned  # termasuk palet gudang ini yang ternyata ada di gudang lain
    unexpected = scanned - registered.keys()
    misplaced = {
        epc: registered[epc]
        for epc in sorted(scanned)
        if epc in registered and registered[epc] != warehouse
    }

    return ReconciliationResult(
        gudang=warehouse,
        palet_tercatat=len(here),
        ditemukan=sorted(found),
        hilang=sorted(missing),
        tidak_terduga=sorted(unexpected),
        salah_lokasi=misplaced,
        akurasi_persen=accuracy(len(found), len(here)),
        baris_data=len(reads),
        epc_unik=len(tags),
        pembacaan_ganda_dibuang=len(reads) - len(tags),
    )


def run_reconciliation(content: bytes | str, registered: Mapping[str, str], warehouse: str) -> ReconciliationResult:
    """Validasi file lalu rekonsiliasi. Melempar ScanFileError bila file tidak valid."""
    return reconcile(parse_scan_file(content), registered, warehouse)
