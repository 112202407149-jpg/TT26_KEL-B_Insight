import { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet,
  AlertCircle,
  UploadCloud,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
  PackageCheck,
  RotateCcw,
  PackageX,
  HelpCircle,
  MapPinOff,
  ArrowUpRight,
  X,
  CheckCircle2,
  Clock,
  Lock,
  SearchX,
  ClipboardList,
} from 'lucide-react';

import BadgeStatus from '../components/BadgeStatus';
import ModalKonfirmasiAjukan from '../components/ModalKonfirmasiAjukan';
import ModalErrorCsv from '../components/ModalErrorCsv';
import ModalSesiBaru from '../components/ModalSesiBaru';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { SESSION_INFO, INITIAL_ROWS } from '../data/stockOpnameData';
import { shortenEpc } from '../utils/uiHelpers';

const STATE_OPTIONS = [
  { id: 'terbuka', label: 'Terbuka' },
  { id: 'empty', label: 'Empty' },
  { id: 'menunggu', label: 'Menunggu' },
  { id: 'ditolak', label: 'Ditolak A3' },
  { id: 'ditutup', label: 'Ditutup' },
];

const FILTER_OPTIONS = [
  { id: 'semua', label: 'Semua Status' },
  { id: 'ditemukan', label: 'Ditemukan' },
  { id: 'ditemukan_kembali', label: 'Ditemukan Kembali' },
  { id: 'hilang', label: 'Hilang' },
  { id: 'tidak_terduga', label: 'Tidak Terduga' },
  { id: 'salah_lokasi', label: 'Salah Lokasi' },
];

const SELISIH_CATEGORIES = ['hilang', 'salah_lokasi', 'tidak_terduga'];
const ITEMS_PER_PAGE = 6;

const NOTE_PLACEHOLDER = {
  hilang: 'Contoh: Tidak ada di rak 7',
  salah_lokasi: 'Contoh: Tertaruh di rak B2 Gudang A',
  tidak_terduga: 'Contoh: Tag baru belum terdaftar',
};

const formatWaktu = (iso) => (iso ? `${iso.slice(11, 19)} WIB` : '-');

function Sparkline({ color, points, delay = 0 }) {
  return (
    <svg viewBox="0 0 100 28" className="w-14 h-6 shrink-0 overflow-visible opacity-90 group-hover:scale-105 transition-transform duration-300">
      <polyline fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={points} className="sparkline-draw" style={{ animationDelay: `${delay}ms` }} />
    </svg>
  );
}

function AccuracyGauge({ percent = 0, isEmpty = false }) {
  const totalTicks = 36;
  const activeTicks = isEmpty ? 0 : Math.round((percent / 100) * totalTicks);

  const getTickColor = () => {
    if (percent >= 98) return '#10B981';
    if (percent >= 75) return '#F59E0B';
    return '#E11D48';
  };

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 240 132" className="w-full max-w-[215px]">
        {Array.from({ length: totalTicks }).map((_, i) => {
          const angle = Math.PI + (i / (totalTicks - 1)) * Math.PI;
          const rInner = 76;
          const rOuter = i % 5 === 0 ? 104 : 98;
          const x1 = 120 + rInner * Math.cos(angle);
          const y1 = 120 + rInner * Math.sin(angle);
          const x2 = 120 + rOuter * Math.cos(angle);
          const y2 = 120 + rOuter * Math.sin(angle);
          const isActive = i < activeTicks;

          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? getTickColor() : '#E2E8E5'}
              strokeWidth={isActive ? '3.4' : '2.4'}
              strokeLinecap="round"
              className={isActive ? 'gauge-tick-in' : ''}
              style={isActive ? { animationDelay: `${i * 18}ms` } : undefined}
            />
          );
        })}
      </svg>
      <div className="-mt-14 text-center">
        <p className="text-3xl font-extrabold tracking-tight text-ink tabular-nums leading-none">{isEmpty ? '-' : <AnimatedNumber value={percent} decimals={1} duration={1000} suffix="%" />}</p>
        <p className="text-[11px] font-medium text-ink-muted mt-1">{isEmpty ? 'Belum ada data' : 'Akurasi Sesi'}</p>
      </div>
    </div>
  );
}

function SessionTimeline({ sessionState, isEmpty, fileName }) {
  const isWaiting = sessionState === 'menunggu';
  const isRejected = sessionState === 'ditolak';
  const isClosed = sessionState === 'ditutup';
  const hasFile = !isEmpty;

  const badgeLabel = isClosed ? 'Ditutup' : isRejected ? 'Ditolak' : isWaiting ? 'Menunggu' : hasFile ? 'Siap Diajukan' : 'Belum Unggah';

  const badgeClass = isClosed
    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
    : isRejected
      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80'
      : isWaiting
        ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80'
        : hasFile
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200';

  const steps = [
    {
      num: 1,
      title: hasFile ? 'File Pindaian Terunggah' : 'Unggah File CSV',
      desc: hasFile ? `${fileName} • status sesi: ${isClosed ? 'ditutup' : 'terbuka'}` : 'Menunggu unggahan hasil pindaian RFID',
      state: isClosed || isWaiting || hasFile ? 'done' : 'active',
      icon: UploadCloud,
    },
    {
      num: 2,
      title: isRejected ? 'Ditolak (A3)' : isClosed ? 'Disetujui Supervisor' : 'Menunggu Persetujuan',
      desc: isClosed
        ? 'Penyesuaian stok telah disetujui'
        : isRejected
          ? 'Perlu perbaikan & ajukan ulang'
          : isWaiting
            ? 'Sedang ditinjau oleh Supervisor'
            : hasFile
              ? 'Cek selisih lalu klik Ajukan Penyesuaian'
              : 'Menunggu file CSV selesai dipindai',
      state: isClosed ? 'done' : isRejected ? 'error' : isWaiting ? 'active' : hasFile ? 'ready' : 'pending',
      icon: isRejected ? AlertCircle : Clock,
    },
    {
      num: 3,
      title: 'Ditutup',
      desc: isClosed ? 'Sesi terkunci • stok gudang diperbarui' : 'Stok gudang otomatis diperbarui',
      state: isClosed ? 'locked' : 'pending',
      icon: Lock,
    },
  ];

  return (
    <div className="rounded-3xl bg-surface border border-border-subtle p-5 shadow-[var(--shadow-bento)] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-ink">Alur Sesi</h2>
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}>{badgeLabel}</span>
      </div>

      <ol className="space-y-0 flex-1 flex flex-col justify-center">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isLast = idx === steps.length - 1;

          const dotClass =
            step.state === 'done'
              ? 'bg-emerald-600 text-white'
              : step.state === 'locked'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-4 ring-emerald-500/15'
                : step.state === 'active'
                  ? 'bg-gradient-to-br from-emerald-500 to-brand text-white shadow-md shadow-emerald-600/25 ring-4 ring-emerald-500/15'
                  : step.state === 'ready'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : step.state === 'error'
                      ? 'bg-rose-600 text-white ring-4 ring-rose-500/15'
                      : 'bg-slate-100 text-slate-400';

          const lineClass = step.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200';

          return (
            <li key={step.num} className="relative flex gap-3.5">
              <div className="flex flex-col items-center">
                <div className="relative">
                  {(step.state === 'active' || step.state === 'ready' || step.state === 'error') && <span className={`absolute inset-0 rounded-xl animate-ping opacity-35 ${step.state === 'error' ? 'bg-rose-400' : 'bg-emerald-400'}`} />}
                  <div className={`relative w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${dotClass}`}>{step.state === 'done' ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}</div>
                </div>

                {!isLast && (
                  <div className={`relative w-0.5 flex-1 min-h-[26px] my-1 rounded-full overflow-hidden ${lineClass}`}>
                    {(step.state === 'done' || step.state === 'error') && (
                      <span className={`track-beam absolute inset-x-0 top-0 h-1/2 rounded-full bg-gradient-to-b from-transparent to-white ${step.state === 'error' ? 'via-rose-200' : 'via-emerald-200'}`} />
                    )}
                  </div>
                )}
              </div>

              <div className={isLast ? 'pb-0' : 'pb-4'}>
                <p className={`text-xs font-bold leading-snug ${step.state === 'error' ? 'text-rose-700' : step.state === 'pending' ? 'text-slate-400' : 'text-ink'}`}>
                  {step.num}. {step.title}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">{step.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SkeletonBento() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="rounded-3xl bg-surface p-4 border border-border-subtle space-y-3">
            <div className="flex justify-between items-center">
              <div className="h-3 w-16 rounded-full skeleton-shimmer" />
              <div className="h-8 w-8 rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-7 w-12 rounded-xl skeleton-shimmer" />
            <div className="h-2.5 w-20 rounded-full skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="lg:col-span-4 rounded-3xl bg-surface p-5 border border-border-subtle h-56 skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}

export default function StockOpname({ searchQuery = '' }) {
  const [sessionInfo, setSessionInfo] = useState(SESSION_INFO);
  const [sessionState, setSessionState] = useState('terbuka');
  const [statusFilter, setStatusFilter] = useState('semua');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [rows, setRows] = useState(INITIAL_ROWS);
  const [isLoading, setIsLoading] = useState(false);
  const filterKey = `${statusFilter}|${searchQuery}|${sessionState}`;
  const [pagination, setPagination] = useState({ page: 1, key: filterKey });
  const currentPage = pagination.key === filterKey ? pagination.page : 1;
  const setCurrentPage = (updater) => {
    setPagination((prev) => {
      const base = prev.key === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { page: next, key: filterKey };
    });
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCsvErrorModal, setShowCsvErrorModal] = useState(false);
  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [catatanSupervisor, setCatatanSupervisor] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const switchStateWithShimmer = (nextState) => {
    setIsLoading(true);
    setTimeout(() => {
      setSessionState(nextState);
      setIsLoading(false);
    }, 280);
  };

  const isEmpty = sessionState === 'empty';
  const isWaiting = sessionState === 'menunggu';
  const isRejected = sessionState === 'ditolak';
  const isClosed = sessionState === 'ditutup';
  const canEdit = sessionState === 'terbuka' || isRejected;

  const countByStatus = (status) => rows.filter((r) => r.kategori === status).length;
  const totalDitemukan = countByStatus('ditemukan') + countByStatus('ditemukan_kembali');
  // Sesuai Bagian 7: akurasi = jumlah palet Ditemukan / jumlah palet tercatat di gudang tersebut x 100%
  const totalTercatatGudang = rows.filter((r) => r.gudang_tercatat === sessionInfo.gudang).length;
  const akurasiNum = totalTercatatGudang ? (totalDitemukan / totalTercatatGudang) * 100 : 0;

  const filteredRows = rows.filter((row) => {
    const matchStatus = statusFilter === 'semua' || row.kategori === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = row.epc.toLowerCase().includes(q) || (row.id_palet ?? '').toLowerCase().includes(q) || (row.nama_produk ?? '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedRows = filteredRows.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const showFrom = filteredRows.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + ITEMS_PER_PAGE, filteredRows.length);

  const activeFilterLabel = FILTER_OPTIONS.find((opt) => opt.id === statusFilter)?.label ?? 'Semua Status';

  const handleNoteChange = (epc, value) => {
    setRows((prev) => prev.map((row) => (row.epc === epc ? { ...row, keterangan: value } : row)));
  };

  const handleCreateSession = (gudangKode) => {
    setShowNewSessionModal(false);
    setSessionInfo((prev) => ({
      ...prev,
      id: prev.id + 1,
      gudang: gudangKode,
      kategori: gudangKode === 'A' ? 'Beku' : 'Segar',
    }));
    switchStateWithShimmer('empty');
    showToast(`Sesi baru #${sessionInfo.id + 1} (Gudang ${gudangKode}) berhasil dibuat.`);
  };

  const lastRejection = sessionInfo.riwayat_penolakan[0];

  const kpiCards = [
    {
      title: 'Ditemukan',
      value: countByStatus('ditemukan'),
      sub: 'Sesuai sistem',
      cardBg: 'bg-emerald-50/80 border-emerald-200/75',
      ringActive: 'ring-2 ring-emerald-500 border-emerald-400',
      iconWrap: 'bg-emerald-600 text-white shadow-emerald-600/25',
      valueColor: 'text-emerald-950',
      titleColor: 'text-emerald-800',
      sparkColor: '#059669',
      points: '0,22 20,16 40,18 60,9 80,12 100,4',
      icon: PackageCheck,
      statusKey: 'ditemukan',
    },
    {
      title: 'Ditemukan Kembali',
      value: countByStatus('ditemukan_kembali'),
      sub: 'Ex-hilang terbaca',
      cardBg: 'bg-violet-50/80 border-violet-200/75',
      ringActive: 'ring-2 ring-violet-500 border-violet-400',
      iconWrap: 'bg-violet-600 text-white shadow-violet-600/25',
      valueColor: 'text-violet-950',
      titleColor: 'text-violet-800',
      sparkColor: '#7C3AED',
      points: '0,24 25,20 50,14 75,16 100,6',
      icon: RotateCcw,
      statusKey: 'ditemukan_kembali',
    },
    {
      title: 'Hilang',
      value: countByStatus('hilang'),
      sub: 'Tidak terbaca',
      cardBg: 'bg-rose-50/80 border-rose-200/75',
      ringActive: 'ring-2 ring-rose-500 border-rose-400',
      iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
      valueColor: 'text-rose-950',
      titleColor: 'text-rose-800',
      sparkColor: '#E11D48',
      points: '0,8 25,14 50,12 75,20 100,24',
      icon: PackageX,
      statusKey: 'hilang',
    },
    {
      title: 'Tidak Terduga',
      value: countByStatus('tidak_terduga'),
      sub: 'Belum terdaftar',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      ringActive: 'ring-2 ring-sky-500 border-sky-400',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      sparkColor: '#0284C7',
      points: '0,18 20,22 45,10 70,15 100,9',
      icon: HelpCircle,
      statusKey: 'tidak_terduga',
    },
    {
      title: 'Salah Lokasi',
      value: countByStatus('salah_lokasi'),
      sub: 'Lintas gudang',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      ringActive: 'ring-2 ring-amber-500 border-amber-400',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-950',
      titleColor: 'text-amber-800',
      sparkColor: '#D97706',
      points: '0,20 20,12 45,18 75,8 100,11',
      icon: MapPinOff,
      statusKey: 'salah_lokasi',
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

      {/* Utility Preview Bar */}
      <div className="reveal-up flex flex-wrap items-center justify-between gap-2.5 bg-white/70 backdrop-blur-sm border border-border-subtle rounded-2xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted px-2">Preview</span>
          {STATE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => switchStateWithShimmer(opt.id)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all active:scale-95 cursor-pointer ${sessionState === opt.id ? 'bg-ink text-white shadow-sm' : 'text-ink-muted hover:text-ink hover:bg-canvas'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => switchStateWithShimmer(sessionState)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle text-xs font-semibold text-ink hover:bg-canvas active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>

          <button
            type="button"
            onClick={() => setShowCsvErrorModal(true)}
            className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
          >
            Tes Error CSV
          </button>
        </div>
      </div>

      {/* Header Utama */}
      <div className="reveal-up flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Stock Opname</h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sesi #{sessionInfo.id}
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            <span className="font-semibold text-ink">
              Gudang {sessionInfo.gudang} ({sessionInfo.kategori})
            </span>{' '}
            <span className="text-slate-300 mx-1">•</span> Klik salah satu kartu KPI untuk menyaring tabel rekonsiliasi.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowNewSessionModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-50 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700/80 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Sesi Baru
          </button>

          <button
            type="button"
            disabled={!canEdit || isEmpty}
            onClick={() => setShowConfirmModal(true)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
              canEdit && !isEmpty ? 'bg-brand text-white shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer' : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <span>{isClosed ? 'Sesi Ditutup' : isWaiting ? 'Menunggu Persetujuan' : isRejected ? 'Ajukan Ulang' : 'Ajukan Penyesuaian'}</span>
            {canEdit && !isEmpty && <ArrowUpRight className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Banner Persistent Penolakan (A3) */}
      {isRejected && lastRejection && (
        <div className="reveal-up flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/30">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-500/20 border border-rose-200/80 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-rose-800 dark:text-rose-300 leading-snug">
              Penyesuaian Sesi #{sessionInfo.id} Ditolak oleh {lastRejection.ditolak_oleh.nama}
            </p>
            <p className="text-xs text-rose-700/90 dark:text-rose-100/85 mt-0.5 leading-relaxed">
              Alasan: {lastRejection.alasan} — silakan periksa kembali hasil pindaian lalu klik <strong className="font-bold text-rose-900 dark:text-white">Ajukan Ulang</strong>.
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <SkeletonBento />
      ) : (
        <>
          {/* ROW 1: 5 Kartu KPI Sejajar */}
          <div className="reveal-up grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              const isSelected = statusFilter === card.statusKey;
              const isLastOdd = idx === kpiCards.length - 1;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => setStatusFilter(isSelected ? 'semua' : card.statusKey)}
                  className={`group text-left rounded-3xl p-4 border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] active:scale-[0.98] cursor-pointer flex flex-col justify-between ${card.cardBg} ${
                    isSelected ? card.ringActive : 'shadow-[var(--shadow-bento)]'
                  } ${isLastOdd ? 'col-span-2 sm:col-span-1' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-[11px] font-bold leading-snug ${card.titleColor}`}>{card.title}</p>
                    <div className={`w-8 h-8 rounded-xl shadow-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${card.iconWrap}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2 mt-4">
                    <div>
                      <p className={`text-3xl font-extrabold tracking-tight tabular-nums leading-none ${card.valueColor}`}>{isEmpty ? '-' : <AnimatedNumber value={card.value} duration={700} />}</p>
                      <p className="text-[11px] font-medium text-ink-muted mt-1.5">{card.sub}</p>
                    </div>
                    {!isEmpty && <Sparkline color={card.sparkColor} points={card.points} delay={idx * 70} />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* ROW 2: Bento Seimbang 4 / 4 / 4 */}
          <div className="reveal-up grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Kiri: Alur Sesi */}
            <div className="lg:col-span-4">
              <SessionTimeline sessionState={sessionState} isEmpty={isEmpty} fileName={sessionInfo.file.nama} />
            </div>

            {/* Tengah: Sumber Pindaian */}
            <div className="lg:col-span-4 rounded-3xl bg-surface border border-border-subtle p-5 shadow-[var(--shadow-bento)] flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-ink">Sumber Pindaian</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-mono font-semibold text-slate-600">.csv • maks 5 MB</span>
              </div>

              {isEmpty ? (
                <div className="flex-1 rounded-2xl border-2 border-dashed border-emerald-200/90 bg-emerald-50/40 p-5 flex flex-col items-center justify-center text-center transition-colors hover:bg-emerald-50/70">
                  <div className="w-11 h-11 rounded-2xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-sm mb-3">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-ink">Belum ada file pindaian</p>
                  <p className="text-[11px] text-ink-muted mt-1 leading-relaxed">
                    Format kolom: <span className="font-mono text-slate-600">epc, waktu_pindai, rssi, operator</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => switchStateWithShimmer('terbuka')}
                    className="mt-4 px-5 py-2 rounded-full bg-brand text-white text-xs font-semibold hover:bg-brand-hover shadow-sm active:scale-95 transition-all cursor-pointer"
                  >
                    Unggah File CSV
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-between gap-2.5">
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-emerald-50/55 border border-emerald-200/80 p-3.5 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-sm shrink-0">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-mono font-bold text-ink truncate" title={sessionInfo.file.nama}>
                          {sessionInfo.file.nama}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-700 mt-0.5 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Siap direkonsiliasi
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isWaiting || isClosed}
                        onClick={() => switchStateWithShimmer('empty')}
                        className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-ink text-[11px] font-semibold hover:bg-slate-50 disabled:opacity-50 active:scale-95 transition-all cursor-pointer shrink-0"
                      >
                        Ganti
                      </button>
                    </div>

                    {/* Ringkasan validasi file */}
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50/90 border border-slate-100 text-[11px]">
                      <span className="text-ink-muted">
                        EPC Unik: <strong className="font-mono text-ink">{sessionInfo.ringkasan.epc_unik}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Format valid
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-center">
                    <div className="rounded-2xl bg-slate-50 border border-slate-100 py-2">
                      <p className="text-[11px] font-medium text-ink-muted">Baris Data</p>
                      <p className="text-base font-extrabold text-ink tabular-nums">
                        <AnimatedNumber value={sessionInfo.file.baris_data} duration={800} />
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-100 py-2">
                      <p className="text-[11px] font-medium text-ink-muted">Ganda Dibuang</p>
                      <p className="text-base font-extrabold text-ink tabular-nums">
                        <AnimatedNumber value={sessionInfo.ringkasan.pembacaan_ganda_dibuang} duration={800} />
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Kanan: Radial Gauge Akurasi */}
            <div className="lg:col-span-4 rounded-3xl bg-surface border border-border-subtle p-5 shadow-[var(--shadow-bento)] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">Ringkasan Akurasi</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">Target ≥ 98%</span>
              </div>

              <div className="my-1">
                <AccuracyGauge percent={akurasiNum} isEmpty={isEmpty} />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-center">
                <div className="rounded-2xl bg-slate-50 border border-slate-100 py-2">
                  <p className="text-[11px] font-medium text-ink-muted">Terbaca</p>
                  <p className="text-base font-extrabold text-ink tabular-nums">{isEmpty ? '-' : <AnimatedNumber value={totalDitemukan} duration={750} />}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 py-2">
                  <p className="text-[11px] font-medium text-ink-muted">Tercatat Gudang</p>
                  <p className="text-base font-extrabold text-ink tabular-nums">{isEmpty ? '-' : <AnimatedNumber value={totalTercatatGudang} duration={750} />}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabel Rekonsiliasi */}
          <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 rounded-t-3xl">
              <div>
                <h2 className="text-base font-bold text-ink">Daftar Rekonsiliasi Palet</h2>
              </div>

              <div className="flex items-center gap-2">
                {statusFilter !== 'semua' && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('semua')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}

                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((o) => !o)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                      statusFilter !== 'semua' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-slate-100 text-ink hover:bg-slate-200/80'
                    }`}
                  >
                    <span>Filter: {activeFilterLabel}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <div className="dropdown-pop absolute right-0 mt-2 w-52 rounded-2xl bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] border border-slate-200 z-40">
                      {FILTER_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setStatusFilter(opt.id);
                            setDropdownOpen(false);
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
              </div>
            </div>

            {isEmpty ? (
              <div className="py-14 px-6 text-center rounded-b-3xl">
                <div className="w-14 h-14 rounded-3xl bg-white border border-emerald-200 text-emerald-600 shadow-sm dark:bg-slate-900/60 dark:border-slate-700/70 mx-auto flex items-center justify-center mb-3.5">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-ink">Belum ada data rekonsiliasi</p>
                <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">Silakan unggah file .csv pindaian RFID pada kartu Sumber Pindaian di atas.</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">EPC &amp; ID Palet</th>
                        <th className="px-6 py-3.5">Produk</th>
                        <th className="px-6 py-3.5">Gudang Tercatat</th>
                        <th className="px-6 py-3.5">Pindaian (Baca / RSSI)</th>
                        <th className="px-6 py-3.5">Kategori</th>
                        <th className="px-6 py-3.5">Keterangan (Opsional)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-14 text-center">
                            <div className="flex flex-col items-center justify-center">
                              <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                                <SearchX className="w-5 h-5" />
                              </div>
                              <p className="text-sm font-bold text-ink">Data tidak ditemukan</p>
                              <p className="text-xs text-ink-muted mt-1 max-w-sm">
                                {searchQuery ? (
                                  <>
                                    Tidak ada palet atau EPC yang cocok dengan kata kunci <span className="font-mono font-semibold text-ink">&quot;{searchQuery}&quot;</span>.
                                  </>
                                ) : (
                                  'Tidak ada data yang sesuai dengan filter kategori yang dipilih.'
                                )}
                              </p>
                              {statusFilter !== 'semua' && (
                                <button
                                  type="button"
                                  onClick={() => setStatusFilter('semua')}
                                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reset Filter</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row) => {
                          const isSelisih = SELISIH_CATEGORIES.includes(row.kategori);
                          return (
                            <tr key={row.epc} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <p className="font-mono text-xs font-semibold text-ink" title={row.epc}>
                                  {shortenEpc(row.epc)}
                                </p>
                                <p className="font-mono text-[11px] text-ink-muted mt-0.5">{row.id_palet ?? 'Tidak terdaftar'}</p>
                              </td>
                              <td className="px-6 py-4">
                                <p className="font-semibold text-ink text-xs">{row.nama_produk ?? 'Belum terdaftar'}</p>
                                <p className="font-mono text-[11px] text-ink-muted mt-0.5">{row.kode_produk ?? '-'}</p>
                              </td>
                              <td className="px-6 py-4 text-xs text-ink whitespace-nowrap">{row.gudang_tercatat ? `Gudang ${row.gudang_tercatat}` : '-'}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <p className="text-xs font-semibold text-ink tabular-nums">
                                  {row.jumlah_baca}x baca
                                  {row.rssi_terkuat !== null ? ` • ${row.rssi_terkuat} dBm` : ''}
                                </p>
                                <p className="font-mono text-[11px] text-ink-muted mt-0.5">{formatWaktu(row.pertama_terbaca)}</p>
                              </td>
                              <td className="px-6 py-4">
                                <BadgeStatus status={row.kategori} />
                              </td>
                              <td className="px-6 py-4">
                                {isSelisih && canEdit ? (
                                  <input
                                    type="text"
                                    value={row.keterangan}
                                    onChange={(e) => handleNoteChange(row.epc, e.target.value)}
                                    placeholder={NOTE_PLACEHOLDER[row.kategori] ?? 'Opsional: tambah alasan...'}
                                    className="w-full min-w-48 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
                                  />
                                ) : (
                                  <span className="text-xs text-ink-muted">{row.keterangan || '-'}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Pills */}
                {filteredRows.length > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
                    <p className="text-xs text-ink-muted">
                      Menampilkan{' '}
                      <span className="font-bold text-ink tabular-nums">
                        {showFrom}–{showTo}
                      </span>{' '}
                      dari <span className="font-bold text-ink tabular-nums">{filteredRows.length}</span> Data
                    </p>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Halaman sebelumnya"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-ink disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-1 px-0.5">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                          const isActive = page === currentPage;
                          return (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`min-w-[34px] h-[34px] px-3 rounded-full text-xs font-bold tabular-nums transition-all active:scale-95 cursor-pointer ${
                                isActive
                                  ? 'bg-brand text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-[0_6px_16px_-6px_rgba(15,81,50,0.55)]'
                                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-brand'
                              }`}
                            >
                              {page}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        aria-label="Halaman berikutnya"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-slate-200 disabled:hover:text-ink disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* Semua Modal */}
      <ModalKonfirmasiAjukan
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={() => {
          setShowConfirmModal(false);
          switchStateWithShimmer('menunggu');
          showToast(`Penyesuaian Sesi #${sessionInfo.id} berhasil diajukan ke Supervisor.`);
        }}
        sessionInfo={{
          id: `Sesi #${sessionInfo.id}`,
          gudang: `Gudang ${sessionInfo.gudang}`,
          kategori: sessionInfo.kategori,
        }}
        counts={{
          hilang: countByStatus('hilang'),
          tidak_terduga: countByStatus('tidak_terduga'),
          salah_lokasi: countByStatus('salah_lokasi'),
          ditemukan_kembali: countByStatus('ditemukan_kembali'),
        }}
        note={catatanSupervisor}
        onNoteChange={setCatatanSupervisor}
      />

      <ModalErrorCsv
        isOpen={showCsvErrorModal}
        onClose={() => setShowCsvErrorModal(false)}
        onRetry={() => {
          setShowCsvErrorModal(false);
          switchStateWithShimmer('empty');
        }}
      />

      <ModalSesiBaru isOpen={showNewSessionModal} onClose={() => setShowNewSessionModal(false)} onCreate={handleCreateSession} activeGudangs={[sessionInfo.gudang]} />

      <BackToTop />
    </div>
  );
}
