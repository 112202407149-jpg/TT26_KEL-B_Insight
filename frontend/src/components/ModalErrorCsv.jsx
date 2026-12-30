import { FileWarning, X } from 'lucide-react';

const DEFAULT_ERRORS = [
  {
    baris: 'Baris 3',
    pesan: 'EPC harus 24 karakter, terisi 23',
  },
  {
    baris: 'Baris 6',
    pesan: 'Kolom epc kosong',
  },
  {
    baris: 'Baris 19',
    pesan: 'Nilai rssi kosong atau bukan angka',
  },
];

export default function ModalErrorCsv({ isOpen, onClose, onRetry, fileName = 'pindaian_contoh_tidak_valid.csv', errors = DEFAULT_ERRORS }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 dark:bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="dropdown-pop relative w-full max-w-lg bg-white/95 dark:bg-[#111a2b] backdrop-blur-xl border border-rose-200/80 dark:border-rose-500/30 rounded-3xl p-6 shadow-[0_24px_60px_-20px_rgba(190,18,60,0.22)]">
        {/* Tombol Close X (Pojok Kanan Atas) */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
          aria-label="Tutup modal"
        >
          <X className="w-4 h-4" strokeWidth={2.25} />
        </button>

        {/* Header Rata Tengah */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/20 mb-3">
            <FileWarning className="w-6 h-6" />
          </div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-1 ring-rose-200 dark:ring-rose-500/30 text-[11px] font-bold font-mono mb-1.5">
            HTTP 422 • FILE_TIDAK_VALID
          </span>
          <h2 className="text-lg font-extrabold text-ink leading-tight">File CSV Tidak Dapat Diproses</h2>
        </div>

        {/* Deskripsi (Tetap Rata Kiri) */}
        <p className="text-sm text-ink-muted mt-4 leading-relaxed text-left">
          Seluruh file <span className="font-mono font-semibold text-ink">{fileName}</span> ditolak (tidak ada data tersimpan). Perbaiki {errors.length} baris berikut lalu unggah ulang:
        </p>

        {/* Daftar Error (Tetap Rata Kiri) */}
        <ul className="mt-4 divide-y divide-rose-100 dark:divide-rose-500/20 rounded-2xl border border-rose-200/70 dark:border-rose-500/25 bg-rose-50/40 dark:bg-rose-500/10 overflow-hidden text-left">
          {errors.map((err) => (
            <li key={err.baris} className="flex items-start gap-3 p-3.5 text-sm">
              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-rose-500/20 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold whitespace-nowrap">{err.baris}</span>
              <span className="text-ink text-xs leading-relaxed mt-0.5">{err.pesan}</span>
            </li>
          ))}
        </ul>

        {/* Tombol Aksi */}
        <div className="flex items-center justify-end gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-ink dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
          >
            Tutup
          </button>
          <button type="button" onClick={onRetry} className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-hover active:scale-95 transition-all cursor-pointer">
            Pilih File Lain
          </button>
        </div>
      </div>
    </div>
  );
}
