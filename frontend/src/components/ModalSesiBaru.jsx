import { useState } from 'react';
import { X, Plus, Warehouse, AlertCircle } from 'lucide-react';

const GUDANG_OPTIONS = [
  { kode: 'A', nama: 'Gudang A', kategori: 'Beku' },
  { kode: 'B', nama: 'Gudang B', kategori: 'Segar' },
];

export default function ModalSesiBaru({ isOpen, onClose, onCreate, activeGudangs = [] }) {
  const [selectedGudang, setSelectedGudang] = useState('B');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (activeGudangs.includes(selectedGudang)) {
      setErrorMsg(`409 SESI_MASIH_TERBUKA: Gudang ${selectedGudang} masih memiliki sesi opname aktif (A4). Selesaikan atau batalkan sesi tersebut terlebih dahulu.`);
      return;
    }
    setErrorMsg('');
    onCreate(selectedGudang);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
      <form onSubmit={handleSubmit} className="dropdown-pop w-full max-w-md bg-white/95 backdrop-blur-xl border border-emerald-900/10 rounded-3xl p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.3)]">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-brand text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-ink leading-tight">Buat Sesi Opname Baru</h2>
              <p className="text-xs text-ink-muted mt-0.5">Pilih gudang untuk memulai pindaian RFID baru</p>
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

        <div className="space-y-2.5 mb-4">
          {GUDANG_OPTIONS.map((g) => {
            const isSelected = selectedGudang === g.kode;
            const isBusy = activeGudangs.includes(g.kode);

            return (
              <button
                key={g.kode}
                type="button"
                onClick={() => {
                  setSelectedGudang(g.kode);
                  setErrorMsg('');
                }}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20' : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isSelected ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                    <Warehouse className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink">{g.nama}</p>
                    <p className="text-xs text-ink-muted">Kategori produk: {g.kategori}</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isBusy ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'}`}>
                  {isBusy ? 'Sesi Aktif' : 'Tersedia'}
                </span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs mb-4">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm font-semibold text-ink hover:bg-slate-50 cursor-pointer">
            Batal
          </button>
          <button type="submit" className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(15,81,50,0.45)] hover:bg-brand-hover active:scale-95 transition-all cursor-pointer">
            Mulai Sesi
          </button>
        </div>
      </form>
    </div>
  );
}
