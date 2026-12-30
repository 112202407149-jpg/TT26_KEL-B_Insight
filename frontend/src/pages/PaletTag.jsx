import { useState, useEffect, useRef } from 'react';
import { Plus, Boxes, PackageCheck, PackageX, Tag, ChevronDown, ChevronLeft, ChevronRight, Check, X, SearchX, CheckCircle2, Copy, RefreshCw, AlertCircle } from 'lucide-react';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { INITIAL_PALETS, PRODUK_OPTIONS } from '../data/paletData';
import { TODAY_REF, shortenEpc } from '../utils/uiHelpers';

const ITEMS_PER_PAGE = 6;

const STATUS_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'hilang', label: 'Hilang' },
  { id: 'nonaktif', label: 'Nonaktif' },
];

const GUDANG_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'A', label: 'Gudang A' },
  { id: 'B', label: 'Gudang B' },
];

const STATUS_BADGE = {
  aktif: {
    label: 'Aktif',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  hilang: {
    label: 'Hilang',
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
  nonaktif: {
    label: 'Nonaktif',
    dot: 'bg-slate-400',
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

const formatTanggal = (iso) => {
  if (!iso) return '-';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const getExpiryMeta = (iso) => {
  if (!iso) return null;
  const diffMs = new Date(`${iso}T00:00:00`) - new Date(`${TODAY_REF}T00:00:00`);
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return {
      daysLeft,
      level: 'expired',
      label: 'Kedaluwarsa',
      rowCls: 'bg-rose-50/45 hover:bg-rose-50/75',
      textCls: 'text-rose-700 font-bold',
      badgeCls: 'bg-rose-50 text-rose-700 border-rose-200/90',
    };
  }
  if (daysLeft <= 7) {
    return {
      daysLeft,
      level: 'critical',
      label: daysLeft === 0 ? 'Hari ini' : `${daysLeft} hari lagi`,
      rowCls: 'bg-amber-50/45 hover:bg-amber-50/75',
      textCls: 'text-amber-800 font-bold',
      badgeCls: 'bg-amber-100/80 text-amber-800 border-amber-300/80',
    };
  }
  if (daysLeft <= 30) {
    return {
      daysLeft,
      level: 'soon',
      label: `${daysLeft} hari lagi`,
      rowCls: 'hover:bg-slate-50/80',
      textCls: 'text-amber-700 font-semibold',
      badgeCls: 'bg-amber-50 text-amber-700 border-amber-200/80',
    };
  }
  return {
    daysLeft,
    level: 'safe',
    label: null,
    rowCls: 'hover:bg-slate-50/80',
    textCls: 'text-ink-muted',
    badgeCls: '',
  };
};

const generateNextId = (list, gudang) => {
  const nums = list.filter((p) => p.gudang === gudang).map((p) => Number(p.id_palet.split('-')[2]) || 0);
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `PLT-${gudang}-${String(next).padStart(4, '0')}`;
};

export default function PaletTag({ searchQuery = '' }) {
  const [palets, setPalets] = useState(INITIAL_PALETS);
  const [statusFilter, setStatusFilter] = useState('semua');
  const [gudangFilter, setGudangFilter] = useState('semua');
  const [openDropdown, setOpenDropdown] = useState(null); // 'status' | 'gudang' | null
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
  const [showModal, setShowModal] = useState(false);
  const [formError, setFormError] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const [form, setForm] = useState({
    id_palet: '',
    epc: '',
    nama_produk: PRODUK_OPTIONS[0].nama,
    jumlah: '40 Box',
    tanggal_masuk: '2026-04-15',
    tanggal_kedaluwarsa: '2027-04-15',
    gudang: 'A',
  });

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

  const openAddModal = () => {
    const defaultGudang = 'A';
    setForm({
      id_palet: generateNextId(palets, defaultGudang),
      epc: '',
      nama_produk: PRODUK_OPTIONS[0].nama,
      jumlah: '40 Box',
      tanggal_masuk: '2026-04-15',
      tanggal_kedaluwarsa: '2027-04-15',
      gudang: defaultGudang,
    });
    setFormError('');
    setShowModal(true);
  };

  const handleGudangChange = (nextGudang) => {
    setForm((prev) => ({
      ...prev,
      gudang: nextGudang,
      id_palet: generateNextId(palets, nextGudang),
    }));
  };

  const handleCopyEpc = (epc) => {
    navigator.clipboard?.writeText(epc);
    showToast(`Kode EPC ${shortenEpc(epc)} disalin.`);
  };

  const handleToggleStatus = (idPalet) => {
    setPalets((prev) =>
      prev.map((item) => {
        if (item.id_palet !== idPalet) return item;
        const nextStatus = item.status === 'nonaktif' ? 'aktif' : 'nonaktif';
        showToast(`${item.id_palet} diubah menjadi ${nextStatus === 'aktif' ? 'Aktif' : 'Nonaktif'}.`);
        return { ...item, status: nextStatus };
      }),
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const normalizedEpc = form.epc.trim().toUpperCase();

    if (!normalizedEpc || !form.nama_produk.trim()) {
      setFormError('Kode EPC dan nama produk wajib diisi.');
      return;
    }

    if (!/^[0-9A-F]{24}$/.test(normalizedEpc)) {
      setFormError('Kode EPC harus 24 karakter heksadesimal (0-9, A-F).');
      return;
    }

    const isDuplicateEpc = palets.some((item) => item.epc.toUpperCase() === normalizedEpc);
    if (isDuplicateEpc) {
      setFormError(`Kode EPC ${shortenEpc(normalizedEpc)} sudah terdaftar pada palet lain (duplikat ditolak).`);
      return;
    }

    const newItem = {
      id_palet: form.id_palet,
      epc: normalizedEpc,
      nama_produk: form.nama_produk,
      jumlah: form.jumlah.trim() || '1 Box',
      kategori: form.gudang === 'A' ? 'Beku' : 'Segar',
      gudang: form.gudang,
      tanggal_masuk: form.tanggal_masuk,
      tanggal_kedaluwarsa: form.tanggal_kedaluwarsa,
      status: 'aktif',
    };

    setPalets((prev) => [newItem, ...prev]);
    setFormError('');
    setShowModal(false);
    setCurrentPage(1);
    showToast(`Palet ${newItem.id_palet} berhasil didaftarkan di Gudang ${newItem.gudang}.`);
  };

  const countByStatus = (status) => palets.filter((item) => item.status === status).length;

  const filteredPalets = palets.filter((item) => {
    const matchStatus = statusFilter === 'semua' || item.status === statusFilter;
    const matchGudang = gudangFilter === 'semua' || item.gudang === gudangFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = item.id_palet.toLowerCase().includes(q) || item.epc.toLowerCase().includes(q) || item.nama_produk.toLowerCase().includes(q);
    return matchStatus && matchGudang && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPalets.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedPalets = filteredPalets.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const showFrom = filteredPalets.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + ITEMS_PER_PAGE, filteredPalets.length);

  const activeStatusLabel = STATUS_FILTERS.find((opt) => opt.id === statusFilter)?.label ?? 'Semua';
  const activeGudangLabel = GUDANG_FILTERS.find((opt) => opt.id === gudangFilter)?.label ?? 'Semua';

  const kpiCards = [
    {
      title: 'Total Palet',
      value: palets.length,
      sub: 'Seluruh gudang',
      cardBg: 'bg-emerald-50/80 border-emerald-200/75',
      ringActive: 'ring-2 ring-emerald-500 border-emerald-400',
      iconWrap: 'bg-brand text-white shadow-emerald-900/20',
      valueColor: 'text-emerald-950',
      titleColor: 'text-emerald-800',
      icon: Boxes,
      statusKey: 'semua',
    },
    {
      title: 'Aktif',
      value: countByStatus('aktif'),
      sub: 'Tag terpairing',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      ringActive: 'ring-2 ring-sky-500 border-sky-400',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      icon: PackageCheck,
      statusKey: 'aktif',
    },
    {
      title: 'Hilang',
      value: countByStatus('hilang'),
      sub: 'Perlu pelacakan',
      cardBg: 'bg-rose-50/80 border-rose-200/75',
      ringActive: 'ring-2 ring-rose-500 border-rose-400',
      iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
      valueColor: 'text-rose-950',
      titleColor: 'text-rose-800',
      icon: PackageX,
      statusKey: 'hilang',
    },
    {
      title: 'Nonaktif',
      value: countByStatus('nonaktif'),
      sub: 'Tidak ikut opname',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      ringActive: 'ring-2 ring-amber-500 border-amber-400',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-950',
      titleColor: 'text-amber-800',
      icon: Tag,
      statusKey: 'nonaktif',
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
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Palet &amp; Tag</h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {palets.length} Palet Terdaftar
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Daftar master palet &amp; status tag RFID <span className="text-slate-300 mx-1">•</span> Gudang A (Beku) &amp; Gudang B (Segar)
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand text-white text-xs font-bold shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Daftarkan Palet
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

      {/* Tabel Daftar Master Palet */}
      <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
        {/* Toolbar Rapi: Identitas Kiri, Semua Filter Kanan */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 rounded-t-3xl">
          <div>
            <h2 className="text-base font-bold text-ink">Daftar Master Palet</h2>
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
                <th className="px-6 py-3.5">ID Palet</th>
                <th className="px-6 py-3.5">Kode EPC</th>
                <th className="px-6 py-3.5">Nama Produk</th>
                <th className="px-6 py-3.5">Jumlah</th>
                <th className="px-6 py-3.5">Gudang</th>
                <th className="px-6 py-3.5">Kedaluwarsa</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedPalets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                        <SearchX className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-ink">Data tidak ditemukan</p>
                      <p className="text-xs text-ink-muted mt-1 max-w-sm">{searchQuery ? `Tidak ada palet atau EPC yang cocok dengan "${searchQuery}".` : 'Tidak ada data yang sesuai dengan filter yang dipilih.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedPalets.map((row) => {
                  const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.aktif;
                  const expiry = getExpiryMeta(row.tanggal_kedaluwarsa);

                  return (
                    <tr key={row.id_palet} className={`transition-colors ${expiry?.rowCls ?? 'hover:bg-slate-50/80'}`}>
                      <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-ink">{row.id_palet}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button type="button" onClick={() => handleCopyEpc(row.epc)} title="Salin EPC lengkap" className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-brand transition-colors cursor-pointer">
                          <span>{shortenEpc(row.epc)}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-ink whitespace-nowrap">{row.nama_produk}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold text-ink tabular-nums">{row.jumlah}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-xs font-semibold text-ink">Gudang {row.gudang}</p>
                        <p className="text-[11px] text-ink-muted">{row.kategori}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className={`font-mono text-xs tabular-nums ${expiry?.textCls ?? 'text-ink-muted'}`}>{formatTanggal(row.tanggal_kedaluwarsa)}</p>
                        {expiry?.label && <span className={`inline-flex items-center mt-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${expiry.badgeCls}`}>{expiry.label}</span>}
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
                          onClick={() => handleToggleStatus(row.id_palet)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer ${
                            row.status === 'nonaktif' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          {row.status === 'nonaktif' ? 'Aktifkan' : 'Nonaktifkan'}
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
        {filteredPalets.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
            <p className="text-xs text-ink-muted">
              Menampilkan{' '}
              <span className="font-bold text-ink tabular-nums">
                {showFrom}–{showTo}
              </span>{' '}
              dari <span className="font-bold text-ink tabular-nums">{filteredPalets.length}</span> palet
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

      {/* Modal daftarkan palet & pasang tag */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="dropdown-pop w-full max-w-lg rounded-3xl bg-white border border-border-subtle shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-ink">Daftarkan Palet &amp; Pasang Tag</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">ID Palet (Otomatis)</label>
                <input type="text" readOnly value={form.id_palet} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-600 cursor-not-allowed" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Kode EPC</label>
                <input
                  required
                  type="text"
                  value={form.epc}
                  onChange={(e) => {
                    setForm({ ...form, epc: e.target.value });
                    if (formError) setFormError('');
                  }}
                  placeholder="E28011700000000000003D07"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-white border text-xs font-mono focus:outline-none focus:ring-2 ${
                    formError ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500' : 'border-slate-200 focus:ring-brand/20 focus:border-brand'
                  }`}
                />
                {formError && (
                  <div className="mt-2 flex items-start gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span className="leading-snug">{formError}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Nama Produk</label>
                  <select
                    value={form.nama_produk}
                    onChange={(e) => {
                      const picked = PRODUK_OPTIONS.find((p) => p.nama === e.target.value);
                      setForm((prev) => ({
                        ...prev,
                        nama_produk: e.target.value,
                        gudang: picked?.gudang ?? prev.gudang,
                        id_palet: generateNextId(palets, picked?.gudang ?? prev.gudang),
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  >
                    {PRODUK_OPTIONS.map((p) => (
                      <option key={p.kode} value={p.nama}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Jumlah</label>
                  <input
                    required
                    type="text"
                    value={form.jumlah}
                    onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
                    placeholder="40 Box"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Tanggal Masuk</label>
                  <input
                    required
                    type="date"
                    value={form.tanggal_masuk}
                    onChange={(e) => setForm({ ...form, tanggal_masuk: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">Tanggal Kedaluwarsa</label>
                  <input
                    required
                    type="date"
                    value={form.tanggal_kedaluwarsa}
                    onChange={(e) => setForm({ ...form, tanggal_kedaluwarsa: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Gudang</label>
                <select
                  value={form.gudang}
                  onChange={(e) => handleGudangChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                >
                  <option value="A">Gudang A (Beku)</option>
                  <option value="B">Gudang B (Segar)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-ink hover:bg-slate-50 transition-colors cursor-pointer">
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand-hover shadow-sm active:scale-95 transition-all cursor-pointer">
                  Simpan Palet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BackToTop />
    </div>
  );
}
