import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import StockOpname from './pages/StockOpname';
import PersetujuanSupervisor from './pages/PersetujuanSupervisor';
import Dashboard from './pages/Dashboard';
import AuditTrail from './pages/AuditTrail';
import PaletTag from './pages/PaletTag';
import Laporan from './pages/Laporan';
import LoginPage from './pages/LoginPage';
import KelolaPengguna from './pages/KelolaPengguna';
import { getRoleConfig } from './config/roleAccess';
import LandingPage from './pages/LandingPage';

const AUTH_KEY = 'taggiot_user';
const SIDEBAR_COLLAPSED_KEY = 'taggiot_sidebar_collapsed';
const THEME_KEY = 'taggiot_theme';

const loadSavedUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(loadSavedUser);
  const [showLogin, setShowLogin] = useState(false);
  // Menu awal mengikuti role pengguna yang tersimpan
  const [activeMenu, setActiveMenu] = useState(() => {
    const saved = loadSavedUser();
    return saved ? getRoleConfig(saved.role).defaultMenu : 'stock-opname';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem(THEME_KEY) === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(currentUser) && isDark);
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  }, [isDark, currentUser]);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  // Saat login berhasil, arahkan ke menu default sesuai role
  const handleLoginSuccess = (user, rememberMe) => {
    const { defaultMenu } = getRoleConfig(user.role);
    setCurrentUser(user);
    setActiveMenu(defaultMenu);
    setSearchQuery('');
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(AUTH_KEY, JSON.stringify(user));
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
    setCurrentUser(null);
    setSearchQuery('');
    setIsMobileMenuOpen(false);
  };

  if (!currentUser) {
    if (showLogin) {
      return <LoginPage onLoginSuccess={handleLoginSuccess} onBackToHome={() => setShowLogin(false)} />;
    }
    return <LandingPage onOpenLogin={() => setShowLogin(true)} />;
  }

  // Proteksi agar pengguna tidak membuka menu di luar hak akses role
  const { defaultMenu, allowedMenus } = getRoleConfig(currentUser.role);
  const effectiveMenu = allowedMenus.includes(activeMenu) ? activeMenu : defaultMenu;

  const renderPage = () => {
    switch (effectiveMenu) {
      case 'stock-opname':
        return <StockOpname searchQuery={searchQuery} />;
      case 'palet-tag':
        return <PaletTag searchQuery={searchQuery} />;
      case 'persetujuan':
        return <PersetujuanSupervisor searchQuery={searchQuery} />;
      case 'laporan':
        return <Laporan searchQuery={searchQuery} />;
      case 'dashboard':
        return <Dashboard onNavigate={setActiveMenu} searchQuery={searchQuery} userRole={currentUser.role} />;
      case 'audit-trail':
        return <AuditTrail searchQuery={searchQuery} />;
      case 'kelola-pengguna':
        return <KelolaPengguna searchQuery={searchQuery} />;
      default:
        return (
          <div>
            <p className="text-xs font-medium text-brand-text bg-brand-soft inline-block px-2.5 py-1 rounded-full mb-3">Menu Aktif: {effectiveMenu}</p>
            <h1 className="text-xl font-bold text-ink">Akses Dibatasi</h1>
            <p className="text-sm text-ink-muted mt-1">Role Anda tidak memiliki akses ke halaman ini.</p>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex items-start bg-canvas px-3 lg:px-4 gap-0 lg:gap-4">
      {isMobileMenuOpen && <div onClick={() => setIsMobileMenuOpen(false)} className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] z-40 lg:hidden" />}

      {/* Sidebar: drawer di layar kecil, sticky di desktop */}
      <div className={`fixed inset-y-0 left-0 z-50 lg:z-10 p-3 transition-transform duration-300 lg:sticky lg:top-4 lg:self-start lg:p-0 lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar
          activeMenu={effectiveMenu}
          userRole={currentUser.role}
          onSelectMenu={(menu) => {
            setActiveMenu(menu);
            setIsMobileMenuOpen(false);
          }}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebar}
          isDark={isDark}
          onLogout={handleLogout}
        />
      </div>

      <div className="flex-1 min-w-0 py-3 sm:py-4 flex flex-col gap-4">
        <Topbar
          user={currentUser}
          activeMenu={effectiveMenu}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onNavigate={setActiveMenu}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />

        <main className="flex-1 min-w-0">{renderPage()}</main>
      </div>
    </div>
  );
}
