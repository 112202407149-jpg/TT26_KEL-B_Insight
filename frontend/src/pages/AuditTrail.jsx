import { useState, useEffect, useRef } from 'react';
import { FileSpreadsheet, ShieldCheck, CheckCircle2, AlertTriangle, XCircle, ChevronDown, ChevronLeft, ChevronRight, Check, X, SearchX, Eye, Lock } from 'lucide-react';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { INITIAL_AUDIT_LOGS } from '../data/auditData';
import { TODAY_REF, AKSI_BADGE, AUDIT_STATUS_BADGE, downloadCsv } from '../utils/uiHelpers';

const ITEMS_PER_PAGE = 6;

const AKSI_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'Pairing Tag', label: 'Pairing Tag' },
  { id: 'Penyesuaian', label: 'Penyesuaian' },
  { id: 'Persetujuan', label: 'Persetujuan' },
  { id: 'Opname', label: 'Opname' },
  { id: 'Unduh Laporan', label: 'Unduh Laporan' },
  { id: 'Login', label: 'Login' },
];

const STATUS_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'Berhasil', label: 'Berhasil' },
  { id: 'Ditolak', label: 'Ditolak' },
  { id: 'Gagal', label: 'Gagal' },
];

const RENTANG_FILTERS = [
  { id: 'semua', label: 'Semua Waktu' },
  { id: '7', label: '7 Hari Terakhir' },
  { id: '30', label: '30 Hari Terakhir' },
];

const PENGGUNA_FILTERS = [{ id: 'semua', label: 'Semua' }, ...Array.from(new Set(INITIAL_AUDIT_LOGS.map((item) => item.pengguna))).map((nama) => ({ id: nama, label: nama }))];

const isWithinDays = (waktuStr, maxDays) => {
  if (maxDays === 'semua') return true;
  const dateOnly = waktuStr.slice(0, 10);
  const diffMs = new Date(`${TODAY_REF}T00:00:00`) - new Date(`${dateOnly}T00:00:00`);
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= Number(maxDays);
};

const exportAuditToCsv = (rows) => {
  const header = ['ID Log', 'Waktu', 'Pengguna', 'Peran', 'Aksi', 'Entitas', 'Detail Perubahan', 'IP Address', 'Status'];
  const csvRows = rows.map((r) => [r.id_log, r.waktu, r.pengguna, r.peran, r.aksi, r.entitas, r.detail, r.ip_address, r.status]);
  downloadCsv('audit-trail-taggiot.csv', header, csvRows);
};

export default function AuditTrail({ searchQuery = '' }) {
  const [aksiFilter, setAksiFilter] = useState('semua');
  const [statusFilter, setStatusFilter] = useState('semua');
  const [penggunaFilter, setPenggunaFilter] = useState('semua');
  const [rentangFilter, setRentangFilter] = useState('semua');
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterKey = `${aksiFilter}|${statusFilter}|${penggunaFilter}|${rentangFilter}|${searchQuery}`;
  const [pagination, setPagination] = useState({ page: 1, key: filterKey });
  const currentPage = pagination.key === filterKey ? pagination.page : 1;
  const setCurrentPage = (updater) => {
    setPagination((prev) => {
      const base = prev.key === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { page: next, key: filterKey };
    });
  };
  const [selectedLog, setSelectedLog] = useState(null);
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

  const countByStatus = (st) => INITIAL_AUDIT_LOGS.filter((item) => item.status === st).length;

  const filteredLogs = INITIAL_AUDIT_LOGS.filter((row) => {
    const matchAksi = aksiFilter === 'semua' || row.aksi === aksiFilter;
    const matchStatus = statusFilter === 'semua' || row.status === statusFilter;
    const matchPengguna = penggunaFilter === 'semua' || row.pengguna === penggunaFilter;
    const matchRentang = isWithinDays(row.waktu, rentangFilter);
    const q = searchQuery.toLowerCase();
    const matchSearch = row.id_log.toLowerCase().includes(q) || row.pengguna.toLowerCase().includes(q) || row.entitas.toLowerCase().includes(q) || row.detail.toLowerCase().includes(q) || row.aksi.toLowerCase().includes(q);
    return matchAksi && matchStatus && matchPengguna && matchRentang && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const showFrom = filteredLogs.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + ITEMS_PER_PAGE, filteredLogs.length);
  const activeAksiLabel = AKSI_FILTERS.find((opt) => opt.id === aksiFilter)?.label ?? 'Semua';
  const activeStatusLabel = STATUS_FILTERS.find((opt) => opt.id === statusFilter)?.label ?? 'Semua';
  const activePenggunaLabel = PENGGUNA_FILTERS.find((opt) => opt.id === penggunaFilter)?.label ?? 'Semua';
  const activeRentangLabel = RENTANG_FILTERS.find((opt) => opt.id === rentangFilter)?.label ?? 'Semua Waktu';

  const handleExport = () => {
    if (filteredLogs.length === 0) return;
    exportAuditToCsv(filteredLogs);
    showToast(`${filteredLogs.length} entri audit berhasil diekspor ke CSV.`);
  };

  const kpiCards = [
    {
      title: 'Total Entri Log',
      value: INITIAL_AUDIT_LOGS.length,
      sub: 'Seluruh aktivitas • Des 2026',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      ringActive: 'ring-2 ring-sky-500 border-sky-400',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      icon: ShieldCheck,
      statusKey: 'semua',
    },
    {
      title: 'Berhasil',
      value: countByStatus('Berhasil'),
      sub: 'Tercatat normal',
      cardBg: 'bg-emerald-50/80 border-emerald-200/75',
      ringActive: 'ring-2 ring-emerald-500 border-emerald-400',
      iconWrap: 'bg-brand text-white shadow-emerald-900/20',
      valueColor: 'text-emerald-950',
      titleColor: 'text-emerald-800',
      icon: CheckCircle2,
      statusKey: 'Berhasil',
    },
    {
      title: 'Ditolak',
      value: countByStatus('Ditolak'),
      sub: 'Keputusan supervisor',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      ringActive: 'ring-2 ring-amber-500 border-amber-400',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-950',
      titleColor: 'text-amber-800',
      icon: AlertTriangle,
      statusKey: 'Ditolak',
    },
    {
      title: 'Gagal / Anomali',
      value: countByStatus('Gagal'),
      sub: 'Perlu pemeriksaan',
      cardBg: 'bg-rose-50/80 border-rose-200/75',
      ringActive: 'ring-2 ring-rose-500 border-rose-400',
      iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
      valueColor: 'text-rose-950',
      titleColor: 'text-rose-800',
      icon: XCircle,
      statusKey: 'Gagal',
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
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Audit Trail</h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-slate-700 text-xs font-bold">
              <Lock className="w-3 h-3" />
              Read-Only
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Rekam jejak seluruh aktivitas pengguna &amp; perubahan data sistem <span className="text-slate-300 mx-1">•</span> Tidak dapat diubah atau dihapus
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-ink text-xs font-bold hover:bg-slate-50 hover:-translate-y-0.5 active:scale-95 transition-all shadow-sm cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
          Ekspor CSV
        </button>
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
              className={`group text-left rounded-3xl p-4 border transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-bento-hover)] active:scale-[0.98] cursor-pointer flex flex-col justify-between ${card.cardBg} ${
                isSelected ? card.ringActive : 'shadow-[var(--shadow-bento)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={`text-[11px] font-bold ${card.titleColor}`}>{card.title}</p>
                <div className={`w-8 h-8 rounded-xl shadow-md flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 ${card.iconWrap}`}>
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

      {/* Tabel Audit Trail */}
      <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 rounded-t-3xl">
          <div>
            <h2 className="text-base font-bold text-ink">Riwayat Log Audit</h2>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center sm:justify-end" ref={filterGroupRef}>
            {/* Tombol Reset */}
            {(aksiFilter !== 'semua' || statusFilter !== 'semua' || penggunaFilter !== 'semua' || rentangFilter !== 'semua') && (
              <button
                type="button"
                onClick={() => {
                  setAksiFilter('semua');
                  setStatusFilter('semua');
                  setPenggunaFilter('semua');
                  setRentangFilter('semua');
                }}
                className="col-span-2 sm:col-span-1 w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            {/* Dropdown Aksi (kolom kiri di HP → popup left-0) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'aksi' ? null : 'aksi'))}
                className={`w-full sm:w-auto inline-flex items-center justify-between gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 transition-all cursor-pointer ${
                  aksiFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span className="truncate">Aksi: {activeAksiLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${openDropdown === 'aksi' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'aksi' && (
                <div className="dropdown-pop absolute left-0 sm:left-auto sm:right-0 mt-2 w-48 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                  {AKSI_FILTERS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setAksiFilter(opt.id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        aksiFilter === opt.id ? 'bg-emerald-50 text-emerald-800' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {aksiFilter === opt.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown Status (kolom kanan di HP → popup right-0) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'status' ? null : 'status'))}
                className={`w-full sm:w-auto inline-flex items-center justify-between gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 transition-all cursor-pointer ${
                  statusFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span className="truncate">Status: {activeStatusLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${openDropdown === 'status' ? 'rotate-180' : ''}`} />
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

            {/* Dropdown Pengguna (kolom kiri di HP → popup left-0) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'pengguna' ? null : 'pengguna'))}
                className={`w-full sm:w-auto inline-flex items-center justify-between gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 transition-all cursor-pointer ${
                  penggunaFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span className="truncate">Pengguna: {activePenggunaLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${openDropdown === 'pengguna' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'pengguna' && (
                <div className="dropdown-pop absolute left-0 sm:left-auto sm:right-0 mt-2 w-48 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                  {PENGGUNA_FILTERS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPenggunaFilter(opt.id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        penggunaFilter === opt.id ? 'bg-emerald-50 text-emerald-800' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {penggunaFilter === opt.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown Rentang (kolom kanan di HP → popup right-0) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'rentang' ? null : 'rentang'))}
                className={`w-full sm:w-auto inline-flex items-center justify-between gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 transition-all cursor-pointer ${
                  rentangFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                }`}
              >
                <span className="truncate">Rentang: {activeRentangLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${openDropdown === 'rentang' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'rentang' && (
                <div className="dropdown-pop absolute right-0 mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                  {RENTANG_FILTERS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setRentangFilter(opt.id);
                        setOpenDropdown(null);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        rentangFilter === opt.id ? 'bg-emerald-50 text-emerald-800' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {rentangFilter === opt.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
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
                <th className="px-6 py-3.5">Waktu</th>
                <th className="px-6 py-3.5">Pengguna</th>
                <th className="px-6 py-3.5">Aksi</th>
                <th className="px-6 py-3.5">Entitas</th>
                <th className="px-6 py-3.5">Detail Perubahan</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                        <SearchX className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-ink">Log tidak ditemukan</p>
                      <p className="text-xs text-ink-muted mt-1 max-w-sm">{searchQuery ? `Tidak ada entri audit yang cocok dengan "${searchQuery}".` : 'Tidak ada data yang sesuai dengan filter yang dipilih.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((row) => {
                  const st = AUDIT_STATUS_BADGE[row.status] ?? AUDIT_STATUS_BADGE.Berhasil;
                  return (
                    <tr key={row.id_log} className={`transition-colors ${row.status === 'Gagal' ? 'bg-rose-50/35 hover:bg-rose-50/65' : row.status === 'Ditolak' ? 'bg-amber-50/25 hover:bg-amber-50/55' : 'hover:bg-slate-50/80'}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-mono text-xs text-ink-muted tabular-nums">{row.waktu}</p>
                        <p className="font-mono text-[10px] text-slate-400 mt-0.5">{row.id_log}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-xs font-bold text-ink">{row.pengguna}</p>
                        <p className="text-[11px] text-ink-muted">{row.peran}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${AKSI_BADGE[row.aksi] ?? AKSI_BADGE.Login}`}>{row.aksi}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-semibold text-ink">{row.entitas}</td>
                      <td className="px-6 py-4 text-xs text-ink-muted min-w-[240px]">{row.detail}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(row)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Detail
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
        {filteredLogs.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
            <p className="text-xs text-ink-muted">
              Menampilkan{' '}
              <span className="font-bold text-ink tabular-nums">
                {showFrom}–{showTo}
              </span>{' '}
              dari <span className="font-bold text-ink tabular-nums">{filteredLogs.length}</span> entri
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

      {/* Modal Detail Log Audit (Read-Only) */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="dropdown-pop w-full max-w-lg rounded-3xl bg-white border border-border-subtle shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-ink">Detail Log {selectedLog.id_log}</h3>
                <p className="text-xs text-ink-muted font-mono mt-0.5">
                  {selectedLog.waktu} • IP {selectedLog.ip_address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                  <p className="text-[11px] text-ink-muted">Pengguna</p>
                  <p className="font-bold text-ink mt-0.5">{selectedLog.pengguna}</p>
                  <p className="text-[11px] text-ink-muted">{selectedLog.peran}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                  <p className="text-[11px] text-ink-muted">Kategori &amp; Entitas</p>
                  <p className="font-bold text-ink mt-0.5">{selectedLog.aksi}</p>
                  <p className="font-mono text-[11px] text-ink-muted">{selectedLog.entitas}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5">
                <p className="text-[11px] font-bold text-ink mb-1">Ringkasan Aktivitas</p>
                <p className="text-xs text-ink-muted">{selectedLog.detail}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3">
                  <p className="text-[11px] font-semibold text-ink-muted mb-1">Nilai Sebelum</p>
                  <p className="text-xs font-medium text-ink">{selectedLog.sebelum}</p>
                </div>
                <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200/70 p-3">
                  <p className="text-[11px] font-semibold text-emerald-800 mb-1">Nilai Sesudah</p>
                  <p className="text-xs font-semibold text-emerald-950">{selectedLog.sesudah}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                  <Lock className="w-3 h-3" />
                  Entri log bersifat permanen (read-only)
                </span>
                <button type="button" onClick={() => setSelectedLog(null)} className="px-5 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-ink hover:bg-slate-200 transition-colors cursor-pointer">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BackToTop />
    </div>
  );
}
