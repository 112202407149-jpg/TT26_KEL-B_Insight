import { useState, useEffect, useRef } from 'react';
import { Search, Bell, Calendar, Menu, CheckCheck, AlertTriangle, Clock, ShieldAlert, Package, User, ChevronDown, Check, Ban, X, Sun, Moon } from 'lucide-react';
import { getRoleConfig } from '../config/roleAccess';

const SEARCH_PLACEHOLDER = {
  'stock-opname': 'Cari EPC, ID palet, atau produk...',
  'palet-tag': 'Cari ID palet, kode EPC, atau produk...',
  persetujuan: 'Cari ID pengajuan, sesi, atau pengaju...',
  laporan: 'Cari nomor sesi atau nama produk...',
  dashboard: 'Cari gudang, produk, atau aktivitas...',
  'audit-trail': 'Cari ID log, pengguna, atau entitas...',
  'kelola-pengguna': 'Cari nama, email, atau role...',
};

const ROLE_ACCESS = {
  'Staf Gudang': {
    summary: 'Akses: Palet & Tag serta Stock Opname. Tidak dapat menyetujui penyesuaian sendiri.',
    allowed: ['Registrasi palet & pairing tag RFID', 'Membuat sesi & unggah hasil opname (.csv)', 'Mengajukan penyesuaian stok'],
    denied: ['Menyetujui penyesuaian stok sendiri', 'Mengakses Audit Trail atau Kelola Pengguna'],
  },
  Supervisor: {
    summary: 'Akses: Persetujuan penyesuaian stok dan Laporan inventaris.',
    allowed: ['Menyetujui atau menolak pengajuan penyesuaian stok', 'Melihat dan mengunduh laporan inventaris (PDF & CSV)'],
    denied: ['Melakukan registrasi palet atau opname staf', 'Mengelola akun pengguna atau mengubah Audit Trail'],
  },
  Manajer: {
    summary: 'Akses: Laporan inventaris, stok per produk, dan tren akurasi opname.',
    allowed: ['Melihat dan mengunduh laporan inventaris (PDF & CSV)', 'Memantau tren akurasi per sesi dan per gudang'],
    denied: ['Melakukan opname atau pairing tag RFID', 'Menyetujui penyesuaian atau mengelola akun pengguna'],
  },
  Auditor: {
    summary: 'Akses: Read-only pada Dashboard monitoring dan Audit Trail.',
    allowed: ['Memantau ringkasan kepatuhan di Dashboard', 'Meninjau & mengekspor Audit Trail (read-only)'],
    denied: ['Mengubah data stok atau menyetujui penyesuaian', 'Mengubah atau menghapus riwayat Audit Trail'],
  },
  Admin: {
    summary: 'Akses: Pengelolaan akun pengguna, penetapan role, dan status aktif.',
    allowed: ['Menambah, mengedit, dan menghapus akun pengguna', 'Mengatur role akses serta status aktif/nonaktif akun'],
    denied: ['Menyetujui penyesuaian stok gudang', 'Mengubah atau menghapus riwayat Audit Trail'],
  },
};

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Penyesuaian Sesi #12 Menunggu',
    desc: 'Diajukan oleh Alief Kariel R • Gudang A (Beku)',
    time: '5 mnt lalu',
    unread: true,
    target: 'persetujuan',
    icon: Clock,
    iconCls: 'bg-amber-50 text-amber-600',
  },
  {
    id: 'n2',
    title: 'Palet Mendekati Kedaluwarsa',
    desc: 'PLT-B-0064 (Sayur Brokoli Segar) tersisa 2 hari lagi.',
    time: '32 mnt lalu',
    unread: true,
    target: 'palet-tag',
    icon: Package,
    iconCls: 'bg-rose-50 text-rose-600',
  },
  {
    id: 'n3',
    title: 'Revisi Sesi #9 Diperlukan',
    desc: 'Ditolak Supervisor: rak 7 belum dipindai ulang.',
    time: '2 jam lalu',
    unread: true,
    target: 'stock-opname',
    icon: AlertTriangle,
    iconCls: 'bg-rose-50 text-rose-600',
  },
  {
    id: 'n4',
    title: 'Anomali Log Terdeteksi',
    desc: '1 pembacaan gagal tercatat di Audit Trail.',
    time: 'Kemarin',
    unread: false,
    target: 'audit-trail',
    icon: ShieldAlert,
    iconCls: 'bg-sky-50 text-sky-600',
  },
];

const formatLiveDate = (date) => {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

const formatLiveTime = (date) => {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export default function Topbar({ user, activeMenu = 'stock-opname', searchQuery = '', onSearchChange, onNavigate, onOpenMobileMenu, isDark = false, onToggleTheme }) {
  const [now, setNow] = useState(() => new Date());
  const [openMenu, setOpenMenu] = useState(null); // 'notif' | 'profile' | null
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const actionsRef = useRef(null);
  const [showAccountModal, setShowAccountModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const { allowedMenus } = getRoleConfig(user?.role);
  const visibleNotifications = notifications.filter((n) => !n.target || allowedMenus.includes(n.target));
  const unreadCount = visibleNotifications.filter((n) => n.unread).length;
  const initials = (user?.name ?? 'AK')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const placeholder = SEARCH_PLACEHOLDER[activeMenu] ?? 'Cari data di halaman ini...';
  const roleAccess = ROLE_ACCESS[user?.role] ?? ROLE_ACCESS['Staf Gudang'];

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleNotifClick = (notif) => {
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n)));
    setOpenMenu(null);
    if (onNavigate && notif.target) onNavigate(notif.target);
  };

  return (
    <div className="sticky top-0 z-20 pt-3 -mt-3">
      <div className="pointer-events-none absolute -inset-x-2 -top-2 h-[calc(100%+16px)] bg-gradient-to-b from-canvas via-canvas/90 to-transparent" />
      <header className="relative rounded-2xl lg:rounded-3xl bg-surface/90 backdrop-blur-md border border-border-subtle shadow-[var(--shadow-bento)] px-3.5 sm:px-5 py-2.5 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5" ref={actionsRef}>
          {/* Kiri: Tombol Menu Mobile + Profil Trigger */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Buka navigasi"
              className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 bg-white text-ink flex items-center justify-center hover:bg-slate-50 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((prev) => (prev === 'profile' ? null : 'profile'))}
                className="flex items-center gap-2.5 pr-2 rounded-2xl hover:bg-slate-50/90 dark:hover:bg-slate-800/60 transition-colors cursor-pointer text-left"
              >
                <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand text-white font-bold text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-sm">
                  {initials}
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />
                </div>

                <div className="hidden sm:block min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-ink truncate leading-tight">{user?.name}</p>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-emerald-700 whitespace-nowrap">{user?.role}</span>
                  </div>
                  <p className="text-[11px] text-ink-muted truncate mt-0.5">{user?.company}</p>
                </div>
                <ChevronDown className={`hidden sm:block w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${openMenu === 'profile' ? 'rotate-180' : ''}`} />
              </button>

              {openMenu === 'profile' && (
                <div className="dropdown-pop absolute left-0 mt-2.5 w-72 rounded-2xl bg-white dark:bg-[#111a2b] border border-slate-200/80 dark:border-slate-700/70 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] overflow-hidden z-50">
                  <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink truncate">{user?.name}</p>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 dark:bg-emerald-500/15 dark:border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                        {user?.role}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">{user?.company}</p>
                    <p className="text-[11px] leading-relaxed text-ink-muted mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">{roleAccess.summary}</p>
                  </div>

                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        setShowAccountModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-ink hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                    >
                      <User className="w-4 h-4 text-ink-muted" />
                      <span>Informasi Akun</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Kanan: Tanggal + Search + Theme + Notifikasi */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="hidden xl:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <Calendar className="w-3.5 h-3.5 text-brand shrink-0" />
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink tabular-nums whitespace-nowrap">
                <span>{formatLiveDate(now)}</span>
                <span className="text-slate-300">•</span>
                <span className="text-ink-muted font-mono text-[11px]">{formatLiveTime(now)} WIB</span>
              </div>
            </div>

            <div className="relative flex-1 sm:flex-initial sm:w-60 md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-9 pr-3.5 py-2 rounded-full bg-slate-50 border border-slate-200/80 text-xs text-ink placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-all"
              />
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode malam'}
              title={isDark ? 'Mode Terang' : 'Mode Malam'}
              className="w-9 h-9 rounded-full border border-slate-200 bg-white dark:bg-slate-800 dark:border-slate-700 text-ink flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((prev) => (prev === 'notif' ? null : 'notif'))}
                aria-label="Notifikasi"
                className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0 ${
                  openMenu === 'notif' ? 'bg-emerald-50 border-emerald-200 text-brand' : 'bg-white border-slate-200 text-ink hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center border-2 border-white">{unreadCount}</span>
                )}
              </button>

              {openMenu === 'notif' && (
                <div className="dropdown-pop absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.18)] overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-ink">Notifikasi</p>
                      {unreadCount > 0 && <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">{unreadCount} baru</span>}
                    </div>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline cursor-pointer">
                        <CheckCheck className="w-3.5 h-3.5" />
                        Tandai dibaca
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {visibleNotifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-xs font-semibold text-ink">Tidak ada notifikasi</p>
                        <p className="text-[11px] text-ink-muted mt-1">Belum ada pembaruan untuk menu role {user?.role}.</p>
                      </div>
                    ) : (
                      visibleNotifications.map((n) => {
                        const Icon = n.icon;
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotifClick(n)}
                            className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                              n.unread ? 'bg-emerald-50/35 dark:bg-emerald-500/10 hover:bg-emerald-50/70 dark:hover:bg-emerald-500/18' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${n.iconCls}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-ink leading-snug">{n.title}</p>
                                {n.unread && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-1" />}
                              </div>
                              <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">{n.desc}</p>
                              <p className="text-[10px] font-medium text-slate-400 mt-1">{n.time}</p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Modal Informasi Akun (Read-Only) */}
      {showAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4">
          <div className="dropdown-pop w-full max-w-md rounded-3xl bg-white border border-border-subtle shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-ink">Informasi Akun</h3>
                <p className="text-xs text-ink-muted mt-0.5">Detail identitas &amp; hak akses sesuai role aktif</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountModal(false)}
                className="w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" strokeWidth={2.25} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="w-12 h-12 rounded-2xl bg-brand text-white font-bold text-base flex items-center justify-center shrink-0 shadow-sm">{initials}</div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink truncate">{user?.name}</p>
                  <p className="text-xs text-ink-muted truncate">{user?.email || 'staf@dinginsegar.co.id'}</p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">{user?.company}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3">
                  <p className="text-[11px] text-ink-muted">Role Aktif</p>
                  <p className="font-bold text-ink mt-0.5">{user?.role}</p>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3">
                  <p className="text-[11px] text-ink-muted">Cakupan Gudang</p>
                  <p className="font-bold text-ink mt-0.5">{user?.warehouse || 'Gudang A (Beku)'}</p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-4">
                <p className="text-[11px] font-bold text-ink uppercase tracking-wider mb-3">Ringkasan Hak Akses</p>
                <ul className="space-y-2.5 text-xs">
                  {roleAccess.allowed.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-ink">
                      <span className="w-5 h-5 rounded-full bg-emerald-100/80 text-emerald-700 ring-1 ring-emerald-200/70 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" strokeWidth={2.5} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}

                  {roleAccess.denied.map((item, idx) => (
                    <li key={item} className={`flex items-center gap-2.5 text-ink-muted ${idx === 0 ? 'pt-2.5 border-t border-slate-200/70' : ''}`}>
                      <span className="w-5 h-5 rounded-full bg-rose-100/80 text-rose-600 ring-1 ring-rose-200/70 flex items-center justify-center shrink-0">
                        <Ban className="w-3 h-3" strokeWidth={2.5} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end px-6 py-4 border-t border-slate-100 bg-slate-50/50">
              <button type="button" onClick={() => setShowAccountModal(false)} className="px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand-hover active:scale-95 transition-all cursor-pointer">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
