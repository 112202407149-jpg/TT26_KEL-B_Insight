import { X, Send } from 'lucide-react';

export default function ModalKonfirmasiAjukan({ isOpen, onClose, onConfirm, sessionInfo, counts, note, onNoteChange }) {
  if (!isOpen) return null;

  const totalSelisih = counts.hilang + counts.tidak_terduga + counts.salah_lokasi;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
      <div className="dropdown-pop w-full max-w-md bg-white/95 backdrop-blur-xl border border-emerald-900/10 rounded-3xl p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.3)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-brand text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-ink leading-tight">Ajukan Penyesuaian?</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {sessionInfo.id} • {sessionInfo.gudang} ({sessionInfo.kategori})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" strokeWidth={2.25} />
          </button>
        </div>

        {/* Ringkasan Selisih */}
        <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-4 mb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-ink">Total Item Selisih</p>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-bold tabular-nums">{totalSelisih} item</span>
          </div>

          <div className="flex flex-wrap gap-2 mt-3 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 ring-1 ring-rose-200/80">{counts.hilang} Hilang</span>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 ring-1 ring-sky-200/80">{counts.tidak_terduga} Tidak Terduga</span>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200/80">{counts.salah_lokasi} Salah Lokasi</span>
            {counts.ditemukan_kembali > 0 && <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 ring-1 ring-violet-200/80">{counts.ditemukan_kembali} Ditemukan Kembali</span>}
          </div>

          <p className="text-[11px] text-ink-muted mt-3 leading-relaxed">Usulan perubahan stok akan disusun otomatis oleh backend untuk ditinjau Supervisor.</p>
        </div>

        {/* Catatan Sesi */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-ink mb-1.5">
            Catatan Sesi untuk Supervisor <span className="font-normal text-ink-muted">(opsional)</span>
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Contoh: Sudah dicek ulang rak 1-12."
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none transition-all"
          />
        </div>

        {/* Tombol Aksi */}
        <div className="flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-semibold text-ink hover:bg-slate-50 active:scale-95 transition-all cursor-pointer">
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(15,81,50,0.45)] hover:bg-brand-hover active:scale-95 transition-all cursor-pointer"
          >
            Kirim Pengajuan
          </button>
        </div>
      </div>
    </div>
  );
}
