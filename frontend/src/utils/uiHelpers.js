/**
 * Tanggal referensi statis untuk perhitungan selisih hari pada data demo.
 */
export const TODAY_REF = '2026-12-28';

/**
 * Gaya badge kategori aksi log (dipakai di Dashboard dan Audit Trail).
 */
export const AKSI_BADGE = {
  Login: 'bg-slate-100 text-slate-700 border-slate-200',
  Persetujuan: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  Penyesuaian: 'bg-sky-50 text-sky-700 border-sky-200/80',
  Opname: 'bg-amber-50 text-amber-800 border-amber-200/80',
  'Pairing Tag': 'bg-blue-50 text-blue-700 border-blue-200/80',
  'Unduh Laporan': 'bg-slate-100 text-slate-700 border-slate-200',
};

/**
 * Gaya badge status log audit (dipakai di Dashboard dan Audit Trail).
 */
export const AUDIT_STATUS_BADGE = {
  Berhasil: {
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  Ditolak: {
    dot: 'bg-amber-500',
    cls: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  Gagal: {
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
};

/**
 * Mempersingkat tampilan kode EPC panjang agar muat di kolom tabel.
 */
export const shortenEpc = (epc) => `${epc.slice(0, 8)}...${epc.slice(-4)}`;

/**
 * Memformat angka akurasi dengan koma desimal ala Indonesia.
 */
export const formatAkurasi = (val, digits = 2) => val.toFixed(digits).replace('.', ',');

/**
 * Mengunduh array baris data sebagai file CSV.
 */
export const downloadCsv = (filename, header, rows) => {
  const escapeCell = (cell) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [header.join(','), ...rows.map((row) => row.map(escapeCell).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};
