import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardList, Boxes, ClipboardCheck, FileText, LayoutGrid, History, Power, PanelLeftClose, PanelLeftOpen, X, Users } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { getRoleConfig } from '../config/roleAccess';

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'stock-opname', label: 'Stock Opname', icon: ClipboardList },
  { id: 'palet-tag', label: 'Palet & Tag', icon: Boxes },
  { id: 'persetujuan', label: 'Persetujuan', icon: ClipboardCheck },
  { id: 'laporan', label: 'Laporan', icon: FileText },
  { id: 'audit-trail', label: 'Audit Trail', icon: History },
  { id: 'kelola-pengguna', label: 'Kelola Pengguna', icon: Users },
];

export default function Sidebar({ activeMenu, userRole, onSelectMenu, isCollapsed = false, onToggleCollapse, isDark = false, onLogout }) {
  const [isModalMounted, setIsModalMounted] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const { allowedMenus } = getRoleConfig(userRole);
  const visibleMenus = MENU_ITEMS.filter((item) => allowedMenus.includes(item.id));
  const openLogoutModal = () => {
    setIsModalMounted(true);
    // Delay 1 frame agar browser sempat memicu transisi CSS
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsModalVisible(true));
    });
  };

  const closeLogoutModal = useCallback(() => {
    setIsModalVisible(false);
    setTimeout(() => setIsModalMounted(false), 220);
  }, []);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!isModalMounted) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLogoutModal();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalMounted, closeLogoutModal]);

  const handleConfirmLogout = () => {
    setIsModalVisible(false);
    setTimeout(() => {
      setIsModalMounted(false);
      if (onLogout) onLogout();
    }, 200);
  };

  return (
    <>
      <aside
        className={`sticky top-4 h-[calc(100vh-2rem)] shrink-0 rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] flex flex-col justify-between px-3.5 py-5 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-30 ${
          isCollapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Tombol Toggle Bulat di Sisi Kanan Sidebar */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          title={isCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          className="absolute -right-3.5 top-7 w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-500 dark:text-slate-300 hover:text-brand dark:hover:text-emerald-300 hover:border-emerald-200 dark:hover:border-emerald-500/40 hover:bg-emerald-50 dark:hover:bg-slate-700 flex items-center justify-center transition-all active:scale-90 cursor-pointer z-40"
        >
          {isCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
        </button>

        {/* Bagian Atas: Logo & Navigasi */}
        <div>
          {/* Brand Logo */}
          <div className="flex items-center mb-6 pl-0.5 overflow-hidden">
            <BrandLogo variant={isDark ? 'dark' : 'light'} collapsed={isCollapsed} subtitle="RFID Inventory" size="sm" />
          </div>

          {/* Label Section */}
          <div className="relative h-5 mb-2 flex items-center overflow-hidden">
            <p className={`px-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase whitespace-nowrap transition-opacity duration-200 ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>Navigasi</p>
            <span className={`absolute left-1/2 -translate-x-1/2 w-7 h-px bg-slate-200 dark:bg-slate-700 transition-opacity duration-200 ${isCollapsed ? 'opacity-100' : 'opacity-0'}`} />
          </div>

          {/* Daftar Menu */}
          <nav className="space-y-1.5">
            {visibleMenus.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectMenu(item.id)}
                  className={`group relative w-full h-11 flex items-center rounded-2xl text-sm font-semibold transition-all duration-200 cursor-pointer active:scale-[0.98] px-3.5 ${
                    isActive ? 'bg-brand text-white shadow-[0_10px_20px_-8px_rgba(15,81,50,0.5)]' : 'text-ink-muted hover:bg-emerald-50/70 hover:text-brand dark:hover:bg-slate-800/80 dark:hover:text-emerald-300'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${isActive ? 'text-white' : 'group-hover:scale-105'}`} />

                  <span
                    className={`overflow-hidden whitespace-nowrap text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isCollapsed ? 'max-w-0 opacity-0 ml-0 -translate-x-2' : 'max-w-[150px] opacity-100 ml-3 translate-x-0'
                    }`}
                  >
                    {item.label}
                  </span>

                  {/* Titik Indikator Aktif */}
                  {isActive && <span className={`ml-auto w-1.5 h-1.5 rounded-full bg-emerald-200 shrink-0 transition-opacity duration-200 ${isCollapsed ? 'opacity-0' : 'opacity-100'}`} />}

                  {/* Tooltip Otomatis saat Collapsed */}
                  {isCollapsed && (
                    <span className="pointer-events-none opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 absolute left-[calc(100%+14px)] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg z-50">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tombol Logout */}
        <div className="pt-3 mt-auto border-t border-border-subtle">
          <button
            type="button"
            onClick={openLogoutModal}
            className="group relative w-full h-11 flex items-center rounded-2xl text-sm font-semibold px-3.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-all duration-200 cursor-pointer active:scale-[0.98]"
          >
            <Power className="w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={2.2} />

            <span
              className={`overflow-hidden whitespace-nowrap text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCollapsed ? 'max-w-0 opacity-0 ml-0 -translate-x-2' : 'max-w-[150px] opacity-100 ml-3 translate-x-0'}`}
            >
              Keluar
            </span>

            {/* Tooltip Otomatis saat Collapsed */}
            {isCollapsed && (
              <span className="pointer-events-none opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 absolute left-[calc(100%+14px)] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg z-50">
                Keluar
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Modal Konfirmasi Logout */}
      {isModalMounted &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title">
            {/* Backdrop dengan transisi fade */}
            <div onClick={closeLogoutModal} className={`fixed inset-0 bg-slate-950/60 backdrop-blur-[4px] transition-opacity duration-200 ease-out ${isModalVisible ? 'opacity-100' : 'opacity-0'}`} />

            {/* Kartu modal konfirmasi keluar */}
            <div
              className={`relative z-10 w-full max-w-sm rounded-3xl bg-white dark:bg-[#111927] border border-rose-200/90 dark:border-rose-500/35 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.5)] p-6 text-center transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isModalVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-3'
              }`}
            >
              {/* Tombol Close X */}
              <button
                type="button"
                onClick={closeLogoutModal}
                aria-label="Tutup dialog"
                className="absolute top-4 right-4 w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.25} />
              </button>

              {/* Ikon power */}
              <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(244,63,94,0.6)] mb-4">
                <Power className="w-7 h-7" strokeWidth={2.3} />
              </div>

              {/* Konten teks */}
              <h3 id="logout-modal-title" className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Konfirmasi Keluar
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed max-w-[280px] mx-auto">Apakah Anda yakin ingin keluar dari sesi TaggIoT? Anda perlu masuk kembali untuk mengakses data gudang.</p>

              {/* Tombol Aksi */}
              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeLogoutModal}
                  className="flex-1 h-10 px-4 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/10 hover:bg-slate-200/80 dark:hover:bg-white/15 transition-colors cursor-pointer active:scale-[0.98]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="flex-1 h-10 px-4 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 shadow-[0_8px_20px_-6px_rgba(225,29,72,0.55)] transition-all cursor-pointer active:scale-[0.98]"
                >
                  Ya, Keluar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
