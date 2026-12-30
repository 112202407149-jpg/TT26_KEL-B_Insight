import { useState, useEffect, useRef } from 'react';
import { FileSpreadsheet, FileText, Boxes, Target, Snowflake, Leaf, ChevronDown, ChevronLeft, ChevronRight, Check, X, SearchX, CheckCircle2 } from 'lucide-react';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { INITIAL_LAPORAN, STOK_PER_PRODUK } from '../data/laporanData';
import { TODAY_REF, formatAkurasi, downloadCsv } from '../utils/uiHelpers';

const ITEMS_PER_PAGE = 6;
const TARGET_AKURASI = 98;

const STATUS_FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'menunggu', label: 'Menunggu' },
  { id: 'ditutup', label: 'Ditutup' },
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
  ditutup: {
    label: 'Ditutup',
    dot: 'bg-emerald-500',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  ditolak: {
    label: 'Ditolak',
    dot: 'bg-rose-500',
    cls: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
};

const formatTanggalIndo = (iso) => {
  if (!iso) return '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const [y, m, d] = iso.split('-');
  return `${d} ${months[Number(m) - 1]} ${y}`;
};

const formatSelisih = (row) => {
  const parts = [];
  if (row.hilang > 0) parts.push(`${row.hilang} Hilang`);
  if (row.salah_lokasi > 0) parts.push(`${row.salah_lokasi} Salah Lokasi`);
  return parts.length ? parts.join(' • ') : 'Tidak ada selisih';
};

const isNearExpiry = (iso) => {
  const diffMs = new Date(`${iso}T00:00:00`) - new Date(`${TODAY_REF}T00:00:00`);
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return daysLeft >= 0 && daysLeft <= 14;
};

const exportToCsv = (rows, filename) => {
  const header = ['ID Sesi', 'Gudang', 'Tanggal', 'Petugas', 'Terbaca', 'Total', 'Akurasi (%)', 'Hilang', 'Salah Lokasi', 'Status'];
  const csvRows = rows.map((r) => [r.sesi, `Gudang ${r.gudang}`, r.tanggal, r.petugas, r.terbaca, r.total, r.akurasi.toFixed(2), r.hilang, r.salah_lokasi, STATUS_BADGE[r.status]?.label ?? r.status]);
  downloadCsv(filename, header, csvRows);
};

// Generator pratinjau cetak siap Simpan sebagai PDF (tanpa backend/library eksternal)
const openPrintablePdf = (title, rows) => {
  const printWindow = window.open('', '_blank', 'width=900,height=680');
  if (!printWindow) return false;

  const avgAkurasi = rows.length ? rows.reduce((s, r) => s + r.akurasi, 0) / rows.length : 0;

  const rowsHtml = rows
    .map(
      (r) => `
      <tr>
        <td><strong>${r.sesi}</strong></td>
        <td>Gudang ${r.gudang} (${r.kategori})</td>
        <td>${r.tanggal}</td>
        <td>${r.petugas}</td>
        <td>${formatAkurasi(r.akurasi)}% (${r.terbaca}/${r.total})</td>
        <td>${formatSelisih(r)}</td>
        <td>${STATUS_BADGE[r.status]?.label ?? r.status}</td>
      </tr>`,
    )
    .join('');

  printWindow.document.write(`
    <!doctype html>
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f5132; padding-bottom: 16px; margin-bottom: 24px; }
          .brand { font-size: 20px; font-weight: 800; color: #0f5132; margin: 0; }
          .sub { font-size: 12px; color: #64748b; margin: 4px 0 0; }
          .meta { text-align: right; font-size: 12px; color: #475569; }
          .summary { display: flex; gap: 16px; margin-bottom: 20px; }
          .box { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; }
          .box-label { font-size: 11px; color: #64748b; margin: 0; }
          .box-val { font-size: 20px; font-weight: 800; color: #0f5132; margin: 4px 0 0; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #0f5132; color: #fff; text-align: left; padding: 10px; font-size: 11px; text-transform: uppercase; }
          td { border-bottom: 1px solid #e2e8f0; padding: 10px; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 28px; font-size: 11px; color: #64748b; text-align: right; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <p class="brand">TaggIoT — ${title}</p>
            <p class="sub">PT. Dingin Segar Logistik • Sistem Inventaris RFID</p>
          </div>
          <div class="meta">
            <div>Tanggal Cetak: ${formatTanggalIndo(TODAY_REF)}</div>
            <div>Jumlah Sesi: ${rows.length} sesi</div>
          </div>
        </div>

        <div class="summary">
          <div class="box">
            <p class="box-label">Total Sesi Tercetak</p>
            <p class="box-val">${rows.length}</p>
          </div>
          <div class="box">
            <p class="box-label">Rata-rata Akurasi</p>
            <p class="box-val">${formatAkurasi(avgAkurasi)}%</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>ID Sesi</th>
              <th>Gudang</th>
              <th>Tanggal</th>
              <th>Petugas</th>
              <th>Akurasi</th>
              <th>Selisih</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="footer">Dicetak otomatis dari sistem TaggIoT</div>
        <script>
          window.onload = () => { setTimeout(() => { window.print(); }, 250); }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
  return true;
};

export default function Laporan({ searchQuery = '' }) {
  const [activeTab, setActiveTab] = useState('riwayat'); // 'riwayat' | 'produk'
  const [statusFilter, setStatusFilter] = useState('semua');
  const [gudangFilter, setGudangFilter] = useState('semua');
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterKey = `${activeTab}|${statusFilter}|${gudangFilter}|${searchQuery}`;
  const [pagination, setPagination] = useState({ page: 1, key: filterKey });
  const currentPage = pagination.key === filterKey ? pagination.page : 1;
  const setCurrentPage = (updater) => {
    setPagination((prev) => {
      const base = prev.key === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { page: next, key: filterKey };
    });
  };
  const [toastMsg, setToastMsg] = useState('');
  const [chartMounted, setChartMounted] = useState(false);

  const filterGroupRef = useRef(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  // Trigger animasi pertumbuhan batang & progress bar setelah render pertama
  useEffect(() => {
    const timer = setTimeout(() => setChartMounted(true), 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterGroupRef.current && !filterGroupRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const hideToast = () => {
    setToastVisible(false);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  };

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(msg);
    setToastVisible(true);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  };

  // Hitung KPI & data analitik otomatis dari sumber data
  const totalPalet = STOK_PER_PRODUK.reduce((sum, p) => sum + p.jumlah_palet, 0);
  const totalGudangA = STOK_PER_PRODUK.filter((p) => p.gudang === 'A').reduce((sum, p) => sum + p.jumlah_palet, 0);
  const totalGudangB = STOK_PER_PRODUK.filter((p) => p.gudang === 'B').reduce((sum, p) => sum + p.jumlah_palet, 0);

  const latestSession = INITIAL_LAPORAN[0];

  const getGudangStats = (gudang) => {
    const sessions = [...INITIAL_LAPORAN].filter((s) => s.gudang === gudang).sort((a, b) => b.nomor - a.nomor);

    const latest = sessions[0];
    const prev = sessions[1];
    if (!latest) return null;

    const deltaPrev = prev ? latest.akurasi - prev.akurasi : null;
    const deltaTarget = latest.akurasi - TARGET_AKURASI;

    return { latest, prev, deltaPrev, deltaTarget };
  };

  const statsA = getGudangStats('A');
  const statsB = getGudangStats('B');

  const handleFilterGudangFromChart = (gudang, label) => {
    const next = gudangFilter === gudang ? 'semua' : gudang;
    setGudangFilter(next);
    if (next === 'semua') {
      showToast('Filter gudang direset ke semua data.');
    } else {
      showToast(`Tabel disaring untuk ${label}.`);
    }
  };
  // 6 sesi terakhir diurutkan dari kiri ke kanan (#7 → #12)
  const chartSessions = [...INITIAL_LAPORAN].sort((a, b) => a.nomor - b.nomor).slice(-6);

  // Filter tabel Riwayat
  const filteredRiwayat = INITIAL_LAPORAN.filter((item) => {
    const matchStatus = statusFilter === 'semua' || item.status === statusFilter;
    const matchGudang = gudangFilter === 'semua' || item.gudang === gudangFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = item.sesi.toLowerCase().includes(q) || item.petugas.toLowerCase().includes(q) || item.tanggal.toLowerCase().includes(q);
    return matchStatus && matchGudang && matchSearch;
  });

  // Filter tabel Stok per Produk
  const filteredProduk = STOK_PER_PRODUK.filter((item) => {
    const matchGudang = gudangFilter === 'semua' || item.gudang === gudangFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = item.produk.toLowerCase().includes(q);
    return matchGudang && matchSearch;
  });

  const activeList = activeTab === 'riwayat' ? filteredRiwayat : filteredProduk;
  const totalPages = Math.max(1, Math.ceil(activeList.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedList = activeList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const showFrom = activeList.length === 0 ? 0 : startIndex + 1;
  const showTo = Math.min(startIndex + ITEMS_PER_PAGE, activeList.length);

  const activeStatusLabel = STATUS_FILTERS.find((opt) => opt.id === statusFilter)?.label ?? 'Semua';
  const activeGudangLabel = GUDANG_FILTERS.find((opt) => opt.id === gudangFilter)?.label ?? 'Semua';

  const handleExportAllCsv = () => {
    exportToCsv(filteredRiwayat, 'laporan-inventaris-opname.csv');
    showToast(`${filteredRiwayat.length} sesi berhasil diekspor ke CSV / Excel.`);
  };

  const handleExportAllPdf = () => {
    const ok = openPrintablePdf('Laporan Inventaris & Opname', filteredRiwayat);
    if (ok) {
      showToast('Pratinjau PDF dibuka — pilih "Save as PDF" untuk menyimpan.');
    } else {
      showToast('Izinkan pop-up browser agar pratinjau PDF dapat dibuka.');
    }
  };

  const handleRowPdf = (row) => {
    const ok = openPrintablePdf(`Laporan Stock Opname ${row.sesi}`, [row]);
    if (ok) {
      showToast(`Pratinjau PDF ${row.sesi} dibuka.`);
    } else {
      showToast('Izinkan pop-up browser agar pratinjau PDF dapat dibuka.');
    }
  };

  const kpiCards = [
    {
      title: 'Total Palet Terdaftar',
      value: totalPalet,
      digits: 0,
      suffix: '',
      sub: 'Gabungan Gudang A & B',
      cardBg: 'bg-brand border-brand text-white hover:shadow-emerald-900/30 dark:bg-emerald-950/55 dark:border-emerald-500/30 dark:text-emerald-50',
      iconWrap: 'bg-white/20 text-white dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-400/25',
      valueColor: 'text-white dark:text-emerald-50',
      titleColor: 'text-emerald-100 dark:text-emerald-300',
      subColor: 'text-emerald-100/80 dark:text-slate-400',
      icon: Boxes,
    },
    {
      title: `Akurasi ${latestSession.sesi}`,
      value: latestSession.akurasi,
      digits: 2,
      suffix: '%',
      sub: `${latestSession.terbaca} dari ${latestSession.total} palet`,
      cardBg: 'bg-emerald-50/90 border-emerald-200/80',
      iconWrap: 'bg-emerald-600 text-white shadow-emerald-600/25',
      valueColor: 'text-emerald-800',
      titleColor: 'text-emerald-800',
      subColor: 'text-ink-muted',
      icon: Target,
    },
    {
      title: 'Gudang A (Beku)',
      value: totalGudangA,
      digits: 0,
      suffix: '',
      sub: 'Palet terdaftar',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      subColor: 'text-ink-muted',
      icon: Snowflake,
    },
    {
      title: 'Gudang B (Segar)',
      value: totalGudangB,
      digits: 0,
      suffix: '',
      sub: 'Palet terdaftar',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-950',
      titleColor: 'text-amber-800',
      subColor: 'text-ink-muted',
      icon: Leaf,
    },
  ];

  return (
    <div className="space-y-4 pb-4">
      {/* Toast Sukses (Tengah Bawah • Transisi Halus) */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 pl-3 pr-2.5 py-2.5 rounded-2xl bg-gradient-to-r from-brand to-emerald-600 text-white border border-emerald-400/35 shadow-[0_18px_40px_-10px_rgba(15,81,50,0.5)] transition-all duration-300 ease-out ${
          toastVisible ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto' : 'opacity-0 translate-y-4 scale-95 pointer-events-none'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="w-7 h-7 rounded-xl bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/30 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <span className="text-xs font-bold whitespace-nowrap">{toastMsg}</span>
        <button type="button" onClick={hideToast} className="p-1 rounded-lg text-emerald-100 hover:text-white hover:bg-emerald-400/20 transition-colors cursor-pointer" aria-label="Tutup notifikasi">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Header Utama */}
      <div className="reveal-up flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Laporan Inventaris &amp; Opname</h1>
          <p className="text-sm text-ink-muted mt-1">
            Ringkasan stok, tren akurasi &amp; ekspor sesi <span className="text-slate-300 mx-1">•</span> Gudang A &amp; B
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportAllCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-50 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700/80 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Unduh Excel
          </button>
          <button
            type="button"
            onClick={handleExportAllPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30 dark:hover:bg-rose-500/20 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Unduh PDF
          </button>
        </div>
      </div>

      {/* 4 Kartu KPI dengan efek timbul hover */}
      <div className="reveal-up grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`group rounded-3xl p-4 border shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-bento-hover)] flex flex-col justify-between cursor-default ${card.cardBg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={`text-[11px] font-bold ${card.titleColor}`}>{card.title}</p>
                <div className={`w-8 h-8 rounded-xl shadow-md flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 ${card.iconWrap}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-4">
                <p className={`text-3xl font-extrabold tracking-tight tabular-nums leading-none ${card.valueColor}`}>
                  <AnimatedNumber value={card.value} duration={850} decimals={card.digits} suffix={card.suffix} />
                </p>
                <p className={`text-[11px] font-medium mt-1.5 ${card.subColor}`}>{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row Analitik: Diagram Batang Tren & Perbandingan Akurasi Gudang */}
      <div className="reveal-up grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Kiri: Diagram Batang Tren Akurasi Opname (Skala 80%–100%) */}
        <div className="lg:col-span-7 rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">Tren Akurasi Opname</h2>
              <div className="flex items-center gap-4 mt-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-700" />
                  Gudang A (Beku)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                  Gudang B (Segar)
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-ink-muted">6 Sesi Terakhir</p>
              <p className="text-[11px] text-slate-400">Skala 80%–100%</p>
            </div>
          </div>

          {/* Area Batang Beranimasi */}
          <div className="relative mt-6 pt-6 border-b border-slate-200/80">
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-400/70 flex justify-end" style={{ bottom: `${((98 - 80) / 20) * 140}px` }}>
              <span className="-mt-4 text-[10px] font-bold text-emerald-700 bg-surface px-1.5">Target 98%</span>
            </div>

            <div className="relative z-10 grid grid-cols-6 gap-3 items-end h-[140px] px-2">
              {chartSessions.map((s, idx) => {
                const clamped = Math.max(82, Math.min(100, s.akurasi));
                const heightPct = ((clamped - 80) / 20) * 100;
                const isGudangA = s.gudang === 'A';
                const isDimmed = gudangFilter !== 'semua' && gudangFilter !== s.gudang;
                const isHighlighted = gudangFilter === s.gudang;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleFilterGudangFromChart(s.gudang, `Gudang ${s.gudang} (${s.kategori})`)}
                    className={`group flex flex-col items-center justify-end h-full cursor-pointer transition-opacity duration-200 focus:outline-none ${isDimmed ? 'opacity-35 hover:opacity-80' : 'opacity-100'}`}
                    title={`Klik untuk filter Gudang ${s.gudang} • ${s.sesi}: ${formatAkurasi(s.akurasi, 1)}% (${s.terbaca}/${s.total})`}
                  >
                    <span
                      className={`text-[11px] font-bold text-ink tabular-nums mb-1.5 transition-all duration-500 group-hover:-translate-y-0.5 ${chartMounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                      style={{ transitionDelay: `${idx * 90 + 180}ms` }}
                    >
                      <AnimatedNumber value={s.akurasi} duration={850} decimals={1} suffix="%" />
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-xl transition-all duration-700 ease-out group-hover:brightness-110 ${
                        isGudangA ? 'bg-gradient-to-t from-amber-800 to-amber-600' : 'bg-gradient-to-t from-brand to-emerald-600'
                      } ${isHighlighted ? (isGudangA ? 'ring-2 ring-amber-400 ring-offset-2' : 'ring-2 ring-emerald-400 ring-offset-2') : ''}`}
                      style={{
                        height: chartMounted ? `${heightPct}%` : '4%',
                        transitionDelay: `${idx * 90}ms`,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Label Sumbu X */}
          <div className="grid grid-cols-6 gap-3 px-2 mt-2">
            {chartSessions.map((s) => (
              <p key={s.id} className="text-center font-mono text-[11px] font-semibold text-ink-muted">
                #{s.nomor}
              </p>
            ))}
          </div>
        </div>

        {/* Kanan: Perbandingan Akurasi Gudang */}
        <div className="lg:col-span-5 rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] p-6 flex flex-col justify-between gap-4">
          <h2 className="text-base font-bold text-ink">Perbandingan Akurasi Gudang</h2>

          <div className="space-y-3.5 flex-1 flex flex-col justify-center">
            {statsA && (
              <button
                type="button"
                onClick={() => handleFilterGudangFromChart('A', 'Gudang A (Beku)')}
                className={`w-full text-left rounded-2xl p-4 space-y-2.5 border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-[0.99] ${
                  gudangFilter === 'A' ? 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-400/40' : 'bg-slate-50/90 border-slate-200/70 hover:bg-amber-50/40 hover:border-amber-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">Gudang A (Beku)</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {statsA.latest.terbaca} dari {statsA.latest.total} palet • {statsA.latest.sesi}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-amber-700 tabular-nums">
                    <AnimatedNumber value={statsA.latest.akurasi} duration={850} decimals={2} suffix="%" />
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-amber-800 to-amber-600 transition-all duration-1000 ease-out" style={{ width: chartMounted ? `${statsA.latest.akurasi}%` : '0%' }} />
                </div>

                {/* Baris Delta */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                  {statsA.deltaPrev !== null && (
                    <span className={statsA.deltaPrev >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                      {statsA.deltaPrev >= 0 ? '▲' : '▼'} {statsA.deltaPrev >= 0 ? '+' : ''}
                      {formatAkurasi(statsA.deltaPrev, 2)}% dari {statsA.prev.sesi}
                    </span>
                  )}
                  <span className="text-amber-700">{statsA.deltaTarget >= 0 ? 'Sesuai target ≥ 98%' : `${formatAkurasi(statsA.deltaTarget, 2)}% dari target 98%`}</span>
                </div>
              </button>
            )}

            {statsB && (
              <button
                type="button"
                onClick={() => handleFilterGudangFromChart('B', 'Gudang B (Segar)')}
                className={`w-full text-left rounded-2xl p-4 space-y-2.5 border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 active:scale-[0.99] ${
                  gudangFilter === 'B' ? 'bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-400/40' : 'bg-slate-50/90 border-slate-200/70 hover:bg-emerald-50/40 hover:border-emerald-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">Gudang B (Segar)</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {statsB.latest.terbaca} dari {statsB.latest.total} palet • {statsB.latest.sesi}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-emerald-700 tabular-nums">
                    <AnimatedNumber value={statsB.latest.akurasi} duration={850} decimals={1} suffix="%" />
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand to-emerald-500 transition-all duration-1000 ease-out delay-150" style={{ width: chartMounted ? `${statsB.latest.akurasi}%` : '0%' }} />
                </div>

                {/* Baris Delta */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                  {statsB.deltaPrev !== null && (
                    <span className={statsB.deltaPrev >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                      {statsB.deltaPrev >= 0 ? '▲' : '▼'} {statsB.deltaPrev >= 0 ? '+' : ''}
                      {formatAkurasi(statsB.deltaPrev, 2)}% dari {statsB.prev.sesi}
                    </span>
                  )}
                  <span className={statsB.deltaTarget >= 0 ? 'text-emerald-700' : 'text-amber-700'}>{statsB.deltaTarget >= 0 ? 'Sesuai target ≥ 98%' : `${formatAkurasi(statsB.deltaTarget, 2)}% dari target 98%`}</span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Bawah dengan Smooth Tab Switcher */}
      <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-4 border-b border-slate-100 rounded-t-3xl">
          {/* Segmented Smooth Tabs */}
          <div className="relative inline-flex items-center p-1 mb-3 rounded-2xl bg-slate-100">
            <span
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-xl bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: activeTab === 'riwayat' ? 'translateX(0%)' : 'translateX(100%)',
              }}
            />
            <button
              type="button"
              onClick={() => setActiveTab('riwayat')}
              className={`relative z-10 w-44 py-2 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer ${activeTab === 'riwayat' ? 'text-brand' : 'text-ink-muted hover:text-ink'}`}
            >
              Riwayat Stock Opname
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('produk')}
              className={`relative z-10 w-44 py-2 text-xs font-bold rounded-xl transition-colors duration-200 cursor-pointer ${activeTab === 'produk' ? 'text-brand' : 'text-ink-muted hover:text-ink'}`}
            >
              Stok per Produk
            </button>
          </div>

          {/* Filter Dropdown di Kanan */}
          <div className="flex flex-wrap items-center gap-2 pb-3" ref={filterGroupRef}>
            {((activeTab === 'riwayat' && statusFilter !== 'semua') || gudangFilter !== 'semua') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('semua');
                  setGudangFilter('semua');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-semibold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            {activeTab === 'riwayat' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((prev) => (prev === 'status' ? null : 'status'))}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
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
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((prev) => (prev === 'gudang' ? null : 'gudang'))}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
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

        {/* Panel Tabel dengan key={activeTab} supaya transisi halus tiap ganti tab */}
        <div key={activeTab} className="tab-panel-animate overflow-x-auto">
          {activeTab === 'riwayat' ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">ID Sesi</th>
                  <th className="px-6 py-3.5">Gudang</th>
                  <th className="px-6 py-3.5">Tanggal</th>
                  <th className="px-6 py-3.5">Akurasi</th>
                  <th className="px-6 py-3.5">Selisih</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-center">Laporan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                          <SearchX className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-ink">Data tidak ditemukan</p>
                        <p className="text-xs text-ink-muted mt-1">Tidak ada sesi yang sesuai dengan pencarian atau filter.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((row) => {
                    const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.ditutup;
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-ink">{row.sesi}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold text-ink">Gudang {row.gudang}</td>
                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-ink-muted tabular-nums">{row.tanggal}</td>
                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-ink tabular-nums">{formatAkurasi(row.akurasi)}%</td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-ink-muted">{formatSelisih(row)}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleRowPdf(row)}
                              className="px-3 py-1 rounded-full border border-rose-200 bg-rose-50/80 text-[11px] font-bold text-rose-700 hover:bg-rose-100 active:scale-95 transition-all cursor-pointer"
                            >
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                exportToCsv([row], `laporan-${row.id}.csv`);
                                showToast(`Laporan ${row.sesi} (.csv) diunduh.`);
                              }}
                              className="px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50/80 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all cursor-pointer"
                            >
                              XLSX
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Produk</th>
                  <th className="px-6 py-3.5">Gudang</th>
                  <th className="px-6 py-3.5">Jumlah Palet</th>
                  <th className="px-6 py-3.5">Total Box</th>
                  <th className="px-6 py-3.5">Kedaluwarsa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-14 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                          <SearchX className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-ink">Produk tidak ditemukan</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((row) => {
                    const urgent = isNearExpiry(row.kedaluwarsa);
                    return (
                      <tr key={row.id} className={`transition-colors ${urgent ? 'bg-amber-50/45 hover:bg-amber-50/75' : 'hover:bg-slate-50/80'}`}>
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-bold text-ink">{row.produk}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-ink">Gudang {row.gudang}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold text-ink tabular-nums">{row.jumlah_palet} Palet</td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-bold text-ink tabular-nums">{row.total_box.toLocaleString('id-ID')} Box</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`text-xs tabular-nums ${urgent ? 'font-bold text-amber-800' : 'text-ink-muted'}`}>{formatTanggalIndo(row.kedaluwarsa)}</span>
                          {urgent && <span className="ml-2 inline-flex px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300/80 text-[10px] font-bold text-amber-800">Segera</span>}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Pills */}
        {activeList.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
            <p className="text-xs text-ink-muted">
              Menampilkan{' '}
              <span className="font-bold text-ink tabular-nums">
                {showFrom}–{showTo}
              </span>{' '}
              dari <span className="font-bold text-ink tabular-nums">{activeList.length}</span> {activeTab === 'riwayat' ? 'sesi' : 'produk'}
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

      <BackToTop />
    </div>
  );
}
