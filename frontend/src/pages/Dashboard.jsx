import { useState, useEffect } from 'react';
import { FileSpreadsheet, ArrowRight, ShieldCheck, Boxes, Target, AlertTriangle, CheckCircle2, X, SearchX } from 'lucide-react';
import BackToTop from '../components/BackToTop';
import AnimatedNumber from '../components/AnimatedNumber';
import { AKSI_BADGE, AUDIT_STATUS_BADGE, downloadCsv } from '../utils/uiHelpers';
import { getRoleConfig } from '../config/roleAccess';

const DISTRIBUSI_AKTIVITAS = [
  { key: 'Pairing Tag', label: 'Pairing Tag', count: 29, barCls: 'bg-gradient-to-r from-blue-600 to-blue-500' },
  { key: 'Penyesuaian', label: 'Penyesuaian', count: 25, barCls: 'bg-gradient-to-r from-indigo-500 to-sky-400' },
  { key: 'Persetujuan', label: 'Persetujuan', count: 24, barCls: 'bg-gradient-to-r from-brand to-emerald-500' },
  { key: 'Opname', label: 'Opname', count: 22, barCls: 'bg-gradient-to-r from-amber-700 to-amber-500' },
  { key: 'Unduh Laporan', label: 'Unduh Laporan', count: 18, barCls: 'bg-gradient-to-r from-slate-700 to-slate-500' },
  { key: 'Login', label: 'Login', count: 10, barCls: 'bg-gradient-to-r from-slate-500 to-slate-400' },
];

const AKURASI_GUDANG = [
  {
    id: 'A',
    nama: 'Gudang A (Beku)',
    sub: '137/150 palet • Sesi #12',
    akurasi: 91.33,
    digits: 2,
    statusLabel: 'Di bawah Target',
    delta: '▼ -6,67% dari target 98%',
    isOnTarget: false,
    barCls: 'bg-gradient-to-r from-amber-800 to-amber-500',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200/80',
    valueCls: 'text-amber-700',
    hoverCls: 'hover:bg-amber-50/40 hover:border-amber-200',
  },
  {
    id: 'B',
    nama: 'Gudang B (Segar)',
    sub: '147/150 palet • Sesi #11',
    akurasi: 98.0,
    digits: 2,
    statusLabel: 'Sesuai Target',
    delta: '✓ Memenuhi target ≥ 98%',
    isOnTarget: true,
    barCls: 'bg-gradient-to-r from-brand to-emerald-500',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    valueCls: 'text-emerald-700',
    hoverCls: 'hover:bg-emerald-50/40 hover:border-emerald-200',
  },
];

const LOG_AKTIVITAS_TERBARU = [
  {
    id: 'LOG-128',
    waktu: '2026-12-24 14:20',
    pengguna: 'Andika',
    peran: 'Auditor',
    aksi: 'Login',
    entitas: 'Sistem',
    detail: 'Masuk ke portal Audit Trail (read-only)',
    status: 'Berhasil',
  },
  {
    id: 'LOG-127',
    waktu: '2026-12-24 13:40',
    pengguna: 'Sari',
    peran: 'Supervisor',
    aksi: 'Persetujuan',
    entitas: 'E2801170 ... 3019',
    detail: 'Sesi #12 • Setujui pindah Udang Vaname Beku (Gudang B → A)',
    status: 'Berhasil',
  },
  {
    id: 'LOG-126',
    waktu: '2026-12-24 11:05',
    pengguna: 'Alief Kariel R',
    peran: 'Staf Gudang A',
    aksi: 'Penyesuaian',
    entitas: 'E2801170 ... 3019',
    detail: 'Sesi #12 • Ajukan pindah Udang Vaname Beku (Gudang B → A)',
    status: 'Berhasil',
  },
  {
    id: 'LOG-125',
    waktu: '2026-12-24 10:15',
    pengguna: 'Alief Kariel R',
    peran: 'Staf Gudang A',
    aksi: 'Opname',
    entitas: 'Sesi #12',
    detail: 'Scan RFID Gudang A: 137/150 palet ditemukan',
    status: 'Berhasil',
  },
  {
    id: 'LOG-124',
    waktu: '2026-12-24 09:42',
    pengguna: 'Alief Kariel R',
    peran: 'Staf Gudang A',
    aksi: 'Pairing Tag',
    entitas: 'PLT-A-0160',
    detail: 'Pairing tag EPC baru untuk Cumi Beku 1 kg (36 Box)',
    status: 'Berhasil',
  },
  {
    id: 'LOG-122',
    waktu: '2026-12-23 14:02',
    pengguna: 'Raka Pratama',
    peran: 'Staf Gudang A',
    aksi: 'Login',
    entitas: 'Sistem',
    detail: 'Percobaan login gagal (kata sandi salah)',
    status: 'Gagal',
  },
];

const exportLogsCsv = (rows) => {
  const header = ['Waktu', 'Pengguna', 'Peran', 'Aksi', 'Entitas', 'Detail Perubahan', 'Status'];
  const csvRows = rows.map((r) => [r.waktu, r.pengguna, r.peran, r.aksi, r.entitas, r.detail, r.status]);
  downloadCsv('ringkasan-audit-dashboard.csv', header, csvRows);
};

export default function Dashboard({ onNavigate, searchQuery = '', userRole }) {
  const [selectedAksi, setSelectedAksi] = useState('semua');
  const [mounted, setMounted] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const { allowedMenus } = getRoleConfig(userRole);

  const navigateIfAllowed = (menuId, label) => {
    if (allowedMenus.includes(menuId)) {
      onNavigate?.(menuId);
    } else {
      showToast(`Menu ${label} dibatasi untuk role ${userRole || 'Anda'}.`);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(timer);
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const maxDistribusi = Math.max(...DISTRIBUSI_AKTIVITAS.map((d) => d.count));
  const totalEntri = DISTRIBUSI_AKTIVITAS.reduce((sum, d) => sum + d.count, 0);

  const filteredLogs = LOG_AKTIVITAS_TERBARU.filter((row) => {
    const matchAksi = selectedAksi === 'semua' || row.aksi === selectedAksi;
    const q = searchQuery.toLowerCase();
    const matchSearch = row.pengguna.toLowerCase().includes(q) || row.entitas.toLowerCase().includes(q) || row.detail.toLowerCase().includes(q) || row.aksi.toLowerCase().includes(q);
    return matchAksi && matchSearch;
  });

  const visibleLogs = filteredLogs.slice(0, 3);

  const handleToggleAksi = (aksi) => {
    const next = selectedAksi === aksi ? 'semua' : aksi;
    setSelectedAksi(next);
    if (next === 'semua') {
      showToast('Filter log aktivitas direset.');
    } else {
      showToast(`Menampilkan log kategori "${next}".`);
    }
  };

  const handleExportCsv = () => {
    exportLogsCsv(filteredLogs);
    showToast(`${filteredLogs.length} log aktivitas diekspor ke CSV.`);
  };

  const kpiCards = [
    {
      title: 'Total Log Audit',
      value: totalEntri,
      digits: 0,
      suffix: '',
      sub: '5 kategori wajib + login',
      cardBg: 'bg-brand border-brand text-white hover:shadow-emerald-900/30 dark:bg-emerald-950/55 dark:border-emerald-500/30 dark:text-emerald-50',
      iconWrap: 'bg-white/20 text-white dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-400/25',
      valueColor: 'text-white',
      titleColor: 'text-emerald-100',
      subColor: 'text-emerald-100/80',
      icon: ShieldCheck,
      onClick: () => navigateIfAllowed('audit-trail', 'Audit Trail'),
    },
    {
      title: 'Total Palet Terdaftar',
      value: 300,
      digits: 0,
      suffix: '',
      sub: 'Gudang A (150) • Gudang B (150)',
      cardBg: 'bg-sky-50/80 border-sky-200/75',
      iconWrap: 'bg-sky-600 text-white shadow-sky-600/25',
      valueColor: 'text-sky-950',
      titleColor: 'text-sky-800',
      subColor: 'text-ink-muted',
      icon: Boxes,
      onClick: () => navigateIfAllowed('palet-tag', 'Palet & Tag'),
    },
    {
      title: 'Akurasi Sesi #12',
      value: 91.33,
      digits: 2,
      suffix: '%',
      sub: '137/150 palet • Gudang A',
      cardBg: 'bg-amber-50/85 border-amber-200/80',
      iconWrap: 'bg-amber-500 text-white shadow-amber-500/25',
      valueColor: 'text-amber-800',
      titleColor: 'text-amber-800',
      subColor: 'text-ink-muted',
      icon: Target,
      onClick: () => navigateIfAllowed('laporan', 'Laporan'),
    },
    {
      title: 'Selisih Sesi #12',
      value: 17,
      digits: 0,
      suffix: '',
      sub: '13 Hilang • 4 Salah Lokasi',
      cardBg: 'bg-rose-50/80 border-rose-200/75',
      iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
      valueColor: 'text-rose-950',
      titleColor: 'text-rose-800',
      subColor: 'text-ink-muted',
      icon: AlertTriangle,
      onClick: () => navigateIfAllowed('stock-opname', 'Stock Opname'),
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
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Dashboard</h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Portal Monitoring
            </span>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Ringkasan aktivitas audit &amp; kepatuhan opname <span className="text-slate-300 mx-1">•</span> Gudang A &amp; B
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 text-ink text-xs font-bold hover:bg-slate-50 hover:-translate-y-0.5 active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('audit-trail')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand text-white text-xs font-bold shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
          >
            Buka Audit Trail
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Kartu KPI dengan efek timbul & klik navigasi */}
      <div className="reveal-up grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={card.onClick}
              className={`group text-left rounded-3xl p-4 border shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-bento-hover)] active:scale-[0.98] flex flex-col justify-between cursor-pointer ${card.cardBg}`}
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
            </button>
          );
        })}
      </div>

      {/* Row Analitik: Distribusi Aktivitas Audit & Akurasi per Gudang */}
      <div className="reveal-up grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Kiri: Distribusi Aktivitas Audit */}
        <div className="lg:col-span-7 rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-bold text-ink">Distribusi Aktivitas Audit</h2>
              <p className="text-[11px] text-ink-muted mt-0.5">Klik kategori untuk menyaring log aktivitas terbaru di bawah</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-bold text-ink-muted tabular-nums">{totalEntri} entri • Des 2026</span>
          </div>

          <div className="space-y-3">
            {DISTRIBUSI_AKTIVITAS.map((item, idx) => {
              const widthPct = (item.count / maxDistribusi) * 100;
              const isSelected = selectedAksi === item.key;
              const isDimmed = selectedAksi !== 'semua' && !isSelected;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleToggleAksi(item.key)}
                  className={`w-full group flex items-center gap-4 px-2 py-1 rounded-xl transition-all cursor-pointer ${
                    isSelected ? 'bg-emerald-50/70 dark:bg-emerald-500/15 ring-1 ring-emerald-200 dark:ring-emerald-500/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  } ${isDimmed ? 'opacity-45 hover:opacity-85' : 'opacity-100'}`}
                >
                  <span className="w-28 text-left text-xs font-semibold text-ink-muted group-hover:text-ink transition-colors shrink-0">{item.label}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${item.barCls}`}
                      style={{
                        width: mounted ? `${widthPct}%` : '0%',
                        transitionDelay: `${idx * 70}ms`,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono text-xs font-bold text-ink tabular-nums shrink-0">
                    <AnimatedNumber value={item.count} duration={850} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Kanan: Akurasi per Gudang */}
        <div className="lg:col-span-5 rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-bento-hover)] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">Akurasi per Gudang</h2>
            <span className="text-xs font-semibold text-ink-muted">Target ≥ 98%</span>
          </div>

          <div className="space-y-3.5 flex-1 flex flex-col justify-center">
            {AKURASI_GUDANG.map((g, idx) => (
              <button
                key={g.id}
                type="button"
                onClick={() => navigateIfAllowed('laporan', 'Laporan')}
                className={`w-full text-left rounded-2xl bg-slate-50/90 border border-slate-200/70 p-4 space-y-2.5 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${g.hoverCls}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">{g.nama}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">{g.sub}</p>
                  </div>
                  <span className={`text-sm font-extrabold tabular-nums ${g.valueCls}`}>
                    <AnimatedNumber value={g.akurasi} duration={850} decimals={g.digits} suffix="%" />
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${g.barCls}`}
                      style={{
                        width: mounted ? `${g.akurasi}%` : '0%',
                        transitionDelay: `${idx * 140}ms`,
                      }}
                    />
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${g.badgeCls}`}>{g.statusLabel}</span>
                </div>

                <p className={`text-[11px] font-semibold ${g.valueCls}`}>{g.delta}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel Log Aktivitas Terbaru */}
      <div className="reveal-up rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 rounded-t-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <h2 className="text-base font-bold text-ink">Log Aktivitas Terbaru</h2>
            </div>
            {selectedAksi !== 'semua' && (
              <button
                type="button"
                onClick={() => setSelectedAksi('semua')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                Filter: {selectedAksi}
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.('audit-trail')}
            className="group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-50/80 border border-emerald-200/80 text-xs font-bold text-brand dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 hover:border-emerald-300 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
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
                <th className="px-6 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                        <SearchX className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-ink">Log tidak ditemukan</p>
                      <p className="text-xs text-ink-muted mt-1">Tidak ada aktivitas yang cocok dengan filter atau pencarian saat ini.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                visibleLogs.map((row) => {
                  const st = AUDIT_STATUS_BADGE[row.status] ?? AUDIT_STATUS_BADGE.Berhasil;
                  return (
                    <tr key={row.id} className={`transition-colors ${row.status === 'Gagal' ? 'bg-rose-50/35 hover:bg-rose-50/65' : 'hover:bg-slate-50/80'}`}>
                      <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-ink-muted tabular-nums">{row.waktu}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-xs font-bold text-ink">{row.pengguna}</p>
                        <p className="text-[11px] text-ink-muted">{row.peran}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${AKSI_BADGE[row.aksi] ?? AKSI_BADGE.Login}`}>{row.aksi}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-semibold text-ink">{row.entitas}</td>
                      <td className="px-6 py-4 text-xs text-ink-muted min-w-[260px]">{row.detail}</td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${st.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filteredLogs.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-6 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl rounded-b-3xl text-xs text-ink-muted">
            <p className="font-medium">
              Menampilkan <span className="font-mono font-bold text-ink tabular-nums">{visibleLogs.length}</span> dari <span className="font-mono font-bold text-ink tabular-nums">{filteredLogs.length}</span> aktivitas terbaru
            </p>

            <p className="text-[11px] text-ink-muted/80">Seluruh aktivitas tercatat otomatis di sistem</p>
          </div>
        )}
      </div>

      <BackToTop />
    </div>
  );
}
