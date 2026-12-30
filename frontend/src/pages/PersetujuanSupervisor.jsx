import { useState, useEffect, useRef } from 'react';
import { ClipboardCheck, Clock, CheckCircle2, XCircle, ChevronDown, ChevronLeft, ChevronRight, Check, X, SearchX, Eye, AlertCircle } from 'lucide-react';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { INITIAL_PENGAJUAN } from '../data/persetujuanData';

const ITEMS_PER_PAGE = 6;

const STATUS_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'menunggu', label: 'Menunggu' },
  { id: 'disetujui', label: 'Disetujui' },
  { id: 'ditolak', label: 'Ditolak' },
];

const GUDANG_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'A', label: 'Gudang A' },
  { id: 'B', label: 'Gudang B' },
];

const STATUS_BADGE = {
  menunggu: {
    label: 'Menunggu',
    dot: 'bg-amber-500',
    cls: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  disetujui: {
    label: 'Disetujui',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  ditolak: {
    label: 'Ditolak',
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
};

export default function PersetujuanSupervisor({ searchQuery = '' }) {
  const [items, setItems] = useState(INITIAL_PENGAJUAN);
  const [statusFilter, setStatusFilter] = useState('semua');
  const [gudangFilter, setGudangFilter] = useState('semua');
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterKey = `${statusFilter}|${gudangFilter}|${searchQuery}`;
  const [pagination, setPagination] = useState({ page: 1, key: filterKey });
  const currentPage = pagination.key === filterKey ? pagination.page : 1;
  const setCurrentPage = (updater) => {
    setPagination((prev) => {
      const base = prev.key === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { page: next, key: filterKey };
    });
  };
  const [selectedItem, setSelectedItem] = useState(null);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const filterGroupRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterGroupRef.current && !filterGroupRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const openReviewModal = (row) => {
    setSelectedItem(row);
    setShowRejectBox(false);
    setRejectReason('');
    setRejectError('');
  };

  const closeReviewModal = () => {
    setSelectedItem(null);
    setShowRejectBox(false);
    setRejectReason('');
    setRejectError('');
  };

  const handleApprove = (idPengajuan) => {
    setItems((prev) => prev.map((item) => (item.id_pengajuan === idPengajuan ? { ...item, status: 'disetujui', alasan_tolak: '' } : item)));
    closeReviewModal();
    showToast(`Pengajuan ${idPengajuan} berhasil disetujui.`);
  };

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) {
      setRejectError('Alasan penolakan wajib diisi sebelum menolak pengajuan.');
      return;
    }
    setItems((prev) => prev.map((item) => (item.id_pengajuan === selectedItem.id_pengajuan ? { ...item, status: 'ditolak', alasan_tolak: rejectReason.trim() } : item)));
    const id = selectedItem.id_pengajuan;
    closeReviewModal();
    showToast(`Pengajuan ${id} ditolak & dikembalikan ke staf.`);
  };

  const countByStatus = (status) => items.filter((item) => item.status === status).length;

  const filteredItems = items.filter((item) => {
    const matchStatus = statusFilter === 'semua' || item.status === statusFilter;
    const matchGudang = gudangFilter === 'semua' || item.gudang === gudangFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = item.id_pengajuan.toLowerCase().includes(q) || item.sesi_id.toLowerCase().includes(q) || item.diajukan_oleh.toLowerCase().includes(q);
    return matchStatus && matchGudang && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const showFrom = filteredItems.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + ITEMS_PER_PAGE, filteredItems.length);

  const activeStatusLabel = STATUS_FILTERS.find((opt) => opt.id === statusFilter)?.label ?? 'Semua';
  const activeGudangLabel = GUDANG_FILTERS.find((opt) => opt.id === gudangFilter)?.label ?? 'Semua';

  const pendingCount = countByStatus('menunggu');

  const kpiCards = [
    {
      title: 'Total Pengajuan',
      value: items.length,
      sub: 'Seluruh sesi',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      ringActive: 'ring-2 ring-sky-500 border-sky-400',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      icon: ClipboardCheck,
      statusKey: 'semua',
    },
    {
      title: 'Menunggu Tinjauan',
      value: pendingCount,
      sub: 'Perlu keputusan',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      ringActive: 'ring-2 ring-amber-500 border-amber-400',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-950',
      titleColor: 'text-amber-800',
      icon: Clock,
      statusKey: 'menunggu',
    },
    {
      title: 'Disetujui',
      value: countByStatus('disetujui'),
      sub: 'Stok diperbarui',
      cardBg: 'bg-emerald-50/80 border-emerald-200/75',
      ringActive: 'ring-2 ring-emerald-500 border-emerald-400',
      iconWrap: 'bg-brand text-white shadow-emerald-900/20',
      valueColor: 'text-emerald-950',
      titleColor: 'text-emerald-800',
      icon: CheckCircle2,
      statusKey: 'disetujui',
    },
    {
      title: 'Ditolak',
      value: countByStatus('ditolak'),
      sub: 'Perlu revisi staf',
      cardBg: 'bg-rose-50/80 border-rose-200/75',
      ringActive: 'ring-2 ring-rose-500 border-rose-400',
      iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
      valueColor: 'text-rose-950',
      titleColor: 'text-rose-800',
      icon: XCircle,
      statusKey: 'ditolak',
    },
  ];

  return (
    <div className="space-y-4 pb-4">
      {/* Toast Sukses (Tengah Bawah • Emerald Solid) */}
      {toastMsg && (
        <div className="dropdown-pop fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 pl-3.5 pr-2.5 py-2.5 rounded-2xl bg-gradient-to-r from-brand to-emerald-600 text-white border border-emerald-400/30 shadow-[0_18px_40px_-10px_rgba(15,81,50,0.45)]">
          <div className="w-7 h-7 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold whitespace-nowrap">{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg('')} className="p-1 rounded-lg text-emerald-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer" aria-label="Tutup notifikasi">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header Utama */}
      <div className="reveal-up flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Persetujuan Supervisor</h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tabular-nums ${
                pendingCount > 0 ? 'bg-amber-50 border-amber-200/80 text-amber-800' : 'bg-emerald-50 border-emerald-200/80 text-emerald-800'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${pendingCount > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              {pendingCount > 0 ? (
                <>
                  <AnimatedNumber value={pendingCount} duration={700} /> Menunggu Tinjauan
                </>
              ) : (
                'Semua Sudah Ditinjau'
              )}
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1">Tinjau, setujui, atau tolak pengajuan penyesuaian stok dari hasil sesi stock opname.</p>
        </div>
      </div>

      {/* 4 Kartu KPI */}
      <div className="reveal-up grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.statusKey;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => setStatusFilter(isSelected && card.statusKey !== 'semua' ? 'semua' : card.statusKey)}
              className={`group text-left rounded-3xl p-4 border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] active:scale-[0.98] cursor-pointer flex flex-col justify-between ${card.cardBg} ${
                isSelected ? card.ringActive : 'shadow-[var(--shadow-bento)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={`text-[11px] font-bold ${card.titleColor}`}>{card.title}</p>
                <div className={`w-8 h-8 rounded-xl shadow-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${card.iconWrap}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-4">
                <p className={`text-3xl font-extrabold tracking-tight tabular-nums leading-none ${card.valueColor}`}>
                  <AnimatedNumber value={card.value} duration={700} />
                </p>
                <p className="text-[11px] font-medium text-ink-muted mt-1.5">{card.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabel Daftar Pengajuan */}
      <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 rounded-t-3xl">
          <div>
            <h2 className="text-base font-bold text-ink">Daftar Pengajuan Penyesuaian</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2" ref={filterGroupRef}>
            {(statusFilter !== 'semua' || gudangFilter !== 'semua') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('semua');
                  setGudangFilter('semua');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            {/* Dropdown Status */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'status' ? null : 'status'))}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                  statusFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span>Status: {activeStatusLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${openDropdown === 'status' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'status' && (
                <div className="dropdown-pop absolute right-0 mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                  {STATUS_FILTERS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(opt.id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        statusFilter === opt.id ? 'bg-emerald-50 text-emerald-800' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {statusFilter === opt.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown Gudang */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'gudang' ? null : 'gudang'))}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                  gudangFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span>Gudang: {activeGudangLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${openDropdown === 'gudang' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'gudang' && (
                <div className="dropdown-pop absolute right-0 mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                  {GUDANG_FILTERS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setGudangFilter(opt.id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        gudangFilter === opt.id ? 'bg-emerald-50 text-emerald-800' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {gudangFilter === opt.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">ID &amp; Sesi</th>
                <th className="px-6 py-3.5">Gudang</th>
                <th className="px-6 py-3.5">Diajukan Oleh</th>
                <th className="px-6 py-3.5">Akurasi</th>
                <th className="px-6 py-3.5">Selisih</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                        <SearchX className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-ink">Data tidak ditemukan</p>
                      <p className="text-xs text-ink-muted mt-1 max-w-sm">{searchQuery ? `Tidak ada pengajuan yang cocok dengan "${searchQuery}".` : 'Tidak ada data yang sesuai dengan filter yang dipilih.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((row) => {
                  const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.menunggu;
                  const totalSelisih = row.ringkasan_selisih.hilang + row.ringkasan_selisih.tidak_terduga + row.ringkasan_selisih.salah_lokasi;
                  return (
                    <tr key={row.id_pengajuan} className={`transition-colors ${row.status === 'menunggu' ? 'bg-amber-50/30 hover:bg-amber-50/60' : 'hover:bg-slate-50/80'}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-ink">{row.id_pengajuan}</p>
                        <p className="text-[11px] text-ink-muted mt-0.5">{row.sesi_id}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">Gudang {row.gudang}</p>
                        <p className="text-[11px] text-ink-muted">{row.kategori}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">{row.diajukan_oleh}</p>
                        <p className="font-mono text-[11px] text-ink-muted mt-0.5">{row.tanggal_pengajuan}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-xs font-bold tabular-nums ${row.akurasi >= 95 ? 'text-emerald-700' : row.akurasi >= 85 ? 'text-amber-700' : 'text-rose-700'}`}>{row.akurasi.toFixed(1).replace('.', ',')}%</span>
                        <p className="text-[11px] text-ink-muted mt-0.5">{row.total_sampel} sampel</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-xs font-semibold text-ink tabular-nums">{totalSelisih} item</span>
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {row.ringkasan_selisih.hilang} hilang • {row.ringkasan_selisih.salah_lokasi} salah lokasi
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openReviewModal(row)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                            row.status === 'menunggu'
                              ? 'bg-brand text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700/80'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {row.status === 'menunggu' ? 'Tinjau' : 'Detail'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Pills */}
        {filteredItems.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
            <p className="text-xs text-ink-muted">
              Menampilkan{' '}
              <span className="font-bold text-ink tabular-nums">
                {showFrom}–{showTo}
              </span>{' '}
              dari <span className="font-bold text-ink tabular-nums">{filteredItems.length}</span> pengajuan
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Halaman sebelumnya"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 px-0.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`min-w-[34px] h-[34px] px-3 rounded-full text-xs font-bold tabular-nums transition-all active:scale-95 cursor-pointer ${
                      page === currentPage
                        ? 'bg-brand text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-[0_6px_16px_-6px_rgba(15,81,50,0.55)]'
                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-brand'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label="Halaman berikutnya"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tinjauan / Detail Pengajuan */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="dropdown-pop w-full max-w-xl rounded-3xl bg-white border border-border-subtle shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-ink">
                  Tinjauan {selectedItem.sesi_id} ({selectedItem.id_pengajuan})
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Gudang {selectedItem.gudang} ({selectedItem.kategori}) • Diajukan oleh {selectedItem.diajukan_oleh}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReviewModal}
                className="w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              {/* Ringkasan Cepat */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 text-center">
                  <p className="text-[11px] font-semibold text-ink-muted">Akurasi</p>
                  <p className="text-lg font-extrabold text-ink tabular-nums mt-0.5">{selectedItem.akurasi.toFixed(1).replace('.', ',')}%</p>
                </div>
                <div className="rounded-2xl bg-rose-50/70 border border-rose-200/70 p-3 text-center">
                  <p className="text-[11px] font-semibold text-rose-700">Hilang</p>
                  <p className="text-lg font-extrabold text-rose-900 tabular-nums mt-0.5">{selectedItem.ringkasan_selisih.hilang}</p>
                </div>
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3 text-center">
                  <p className="text-[11px] font-semibold text-amber-700">Salah Lokasi</p>
                  <p className="text-lg font-extrabold text-amber-900 tabular-nums mt-0.5">{selectedItem.ringkasan_selisih.salah_lokasi}</p>
                </div>
              </div>

              {/* Catatan Staf */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
                <p className="text-[11px] font-bold text-ink mb-1">Catatan Staf</p>
                <p className="text-xs text-ink-muted">{selectedItem.catatan_staf}</p>
              </div>

              {/* Alasan Tolak (jika status ditolak) */}
              {selectedItem.status === 'ditolak' && selectedItem.alasan_tolak && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200/80 p-3.5 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold text-rose-800">Alasan Penolakan</p>
                    <p className="text-xs text-rose-700 mt-0.5">{selectedItem.alasan_tolak}</p>
                  </div>
                </div>
              )}

              {/* Daftar Item Selisih */}
              {selectedItem.detail_item.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-ink mb-2">Daftar Item Selisih ({selectedItem.detail_item.length})</p>
                  <div className="rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
                    {selectedItem.detail_item.map((d) => (
                      <div key={d.id_palet} className="flex items-start justify-between gap-3 px-4 py-2.5 bg-white">
                        <div>
                          <p className="font-mono text-xs font-bold text-ink">
                            {d.id_palet} <span className="font-sans font-semibold text-ink-muted">— {d.nama_produk}</span>
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5">{d.keterangan}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold shrink-0">{d.kategori}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Form Alasan Tolak */}
              {showRejectBox && selectedItem.status === 'menunggu' && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-rose-800">Alasan Penolakan *</label>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => {
                      setRejectReason(e.target.value);
                      setRejectError('');
                    }}
                    placeholder="Contoh: Rak 7 belum dipindai, ulangi."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/40 border border-rose-200 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
                  />
                  {rejectError && <p className="text-[11px] font-semibold text-rose-600">{rejectError}</p>}
                </div>
              )}
            </div>

            {/* Footer Aksi */}
            <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              {selectedItem.status === 'menunggu' ? (
                showRejectBox ? (
                  <>
                    <button type="button" onClick={() => setShowRejectBox(false)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-ink hover:bg-slate-50 cursor-pointer">
                      Batal Tolak
                    </button>
                    <button type="button" onClick={handleConfirmReject} className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shadow-sm active:scale-95 transition-all cursor-pointer">
                      Konfirmasi Tolak
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRejectBox(true)}
                      className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
                    >
                      Tolak Pengajuan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedItem.id_pengajuan)}
                      className="px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand-hover shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      Setujui Penyesuaian
                    </button>
                  </>
                )
              ) : (
                <button type="button" onClick={closeReviewModal} className="px-5 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-ink hover:bg-slate-200 transition-colors cursor-pointer">
                  Tutup
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <BackToTop />
    </div>
  );
}
