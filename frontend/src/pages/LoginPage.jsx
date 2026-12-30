import { useState } from 'react';
import { AlertCircle, X, Mail, ShieldAlert, Eye, EyeOff, Loader2, ArrowRight, ArrowLeft, UserCheck } from 'lucide-react';
import { loadUsers, toSafeUser } from '../utils/userStore';
import BrandLogo from '../components/BrandLogo';

const QUICK_ACCOUNTS = [
  { label: 'Staf Gudang', username: 'staf', dot: 'bg-emerald-500', text: 'text-emerald-700' },
  { label: 'Supervisor', username: 'supervisor', dot: 'bg-sky-500', text: 'text-sky-700' },
  { label: 'Manajer', username: 'manajer', dot: 'bg-violet-500', text: 'text-violet-700' },
  { label: 'Auditor', username: 'auditor', dot: 'bg-amber-500', text: 'text-amber-700' },
  { label: 'Admin', username: 'admin', dot: 'bg-teal-500', text: 'text-teal-700' },
  { label: 'Nonaktif', username: 'nonaktif', dot: 'bg-rose-500', text: 'text-rose-600' },
];

export default function LoginPage({ onLoginSuccess, onBackToHome }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const hasError = Boolean(errorMsg);

  const fillDemo = (username) => {
    setIdentifier(username);
    setPassword('password123');
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const idTrimmed = identifier.trim().toLowerCase();
    const pwTrimmed = password.trim();

    if (!idTrimmed || !pwTrimmed) {
      setErrorMsg('Email/username dan password wajib diisi.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    setTimeout(() => {
      const users = loadUsers();
      const matchedUser = users.find((u) => u.email.toLowerCase() === idTrimmed || (u.username || '').toLowerCase() === idTrimmed);

      if (!matchedUser || matchedUser.password !== pwTrimmed) {
        setIsLoading(false);
        setErrorMsg('Email/username atau password salah. Silakan coba lagi.');
        return;
      }

      if (matchedUser.status !== 'aktif') {
        setIsLoading(false);
        setErrorMsg('Akun Anda dinonaktifkan. Hubungi Admin sistem.');
        return;
      }

      setIsLoading(false);
      onLoginSuccess(toSafeUser(matchedUser), rememberMe);
    }, 450);
  };

  return (
    <div className="relative min-h-screen flex flex-col lg:grid lg:grid-cols-2 bg-[#071411] text-ink overflow-x-hidden">
      {/* Background Grid & Glow full 1 layar */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'linear-gradient(to right, #34d399 1px, transparent 1px), linear-gradient(to bottom, #34d399 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div className="pointer-events-none fixed -top-24 -left-24 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-24 right-0 w-80 h-80 rounded-full bg-emerald-400/10 blur-3xl" />

      {/* Header ringkas mobile & tablet */}
      <div className="relative z-10 lg:hidden flex flex-col items-center justify-center gap-3 pt-6 pb-5 shrink-0">
        {onBackToHome && (
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-emerald-200/90 hover:text-white border border-emerald-400/25 hover:border-emerald-300/50 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </button>
        )}
        <BrandLogo variant="dark" size="sm" subtitle="RFID Telemetry" />
      </div>

      {/* Panel kiri desktop: obsidian pine split */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 xl:p-14 text-white">
        {/* Logo Header */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <BrandLogo variant="dark" size="md" subtitle="RFID Telemetry" />
          {onBackToHome && (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-emerald-200/90 hover:text-white border border-emerald-400/25 hover:border-emerald-300/50 bg-emerald-950/30 hover:bg-emerald-900/40 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
          )}
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-lg">
          <span
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-emerald-300 text-[11px] font-mono font-semibold tracking-wider mb-6"
            style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(52, 211, 153, 0.25)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            MONITORING STOK REAL-TIME
          </span>

          <h1 className="text-4xl xl:text-[42px] font-extrabold tracking-tight leading-[1.15] text-white">Portal Inventaris &amp; Stock Opname RFID</h1>

          <p className="text-sm text-emerald-50/65 leading-relaxed mt-4 max-w-md">Kelola registrasi palet, rekonsiliasi hasil pindaian handheld, persetujuan penyesuaian, dan audit trail dalam satu portal.</p>
        </div>

        {/* Bottom 3 Stat Pills */}
        <div className="relative z-10 grid grid-cols-3 gap-3.5 max-w-xl">
          <div className="rounded-2xl px-4 py-3.5 backdrop-blur-sm" style={{ backgroundColor: 'rgba(10, 31, 25, 0.72)', border: '1px solid rgba(52, 211, 153, 0.18)' }}>
            <p className="text-lg font-extrabold font-mono text-emerald-400 tabular-nums">LIVE</p>
            <p className="text-[10px] font-mono tracking-wider text-emerald-100/50 mt-1 uppercase">DATA TERPANTAU</p>
          </div>
          <div className="rounded-2xl px-4 py-3.5 backdrop-blur-sm" style={{ backgroundColor: 'rgba(10, 31, 25, 0.72)', border: '1px solid rgba(52, 211, 153, 0.18)' }}>
            <p className="text-lg font-extrabold font-mono text-white">A & B</p>
            <p className="text-[10px] font-mono tracking-wider text-emerald-100/50 mt-1 uppercase">GUDANG BEKU &amp; SEGAR</p>
          </div>
          <div className="rounded-2xl px-4 py-3.5 backdrop-blur-sm" style={{ backgroundColor: 'rgba(10, 31, 25, 0.72)', border: '1px solid rgba(52, 211, 153, 0.18)' }}>
            <p className="text-lg font-extrabold font-mono text-white">LOGGED</p>
            <p className="text-[10px] font-mono tracking-wider text-emerald-100/50 mt-1 uppercase">AUDIT READ-ONLY</p>
          </div>
        </div>
      </div>

      {/* Panel kanan: form login */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-8 pt-1 lg:p-10">
        {/* Kartu Login dengan stroke emerald glowing */}
        <div
          className="reveal-up w-full max-w-[430px] rounded-3xl border border-emerald-400/60 lg:border-emerald-500/35 p-6 sm:p-8 shadow-[0_0_32px_-8px_rgba(16,185,129,0.45),0_24px_60px_-20px_rgba(0,0,0,0.5)] lg:shadow-[0_0_28px_-12px_rgba(16,185,129,0.22),0_20px_50px_-20px_rgba(15,23,42,0.12)] ring-1 ring-emerald-300/30"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <div className="text-center">
            <h2 className="text-[22px] sm:text-2xl font-extrabold tracking-tight text-slate-900 mt-1.5">Selamat Datang</h2>
            <p className="text-xs text-slate-500 mt-1">Silakan masuk untuk mengakses portal inventaris.</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {/* Input Email / Username */}
            <div>
              <label htmlFor="login-identifier" className="block text-xs font-bold text-slate-800 mb-1.5">
                Email/Username
              </label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="contoh@dinginsegar.co.id"
                autoComplete="username"
                disabled={isLoading}
                className={`w-full px-4 py-2.5 rounded-xl text-sm border text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all disabled:opacity-60 ${
                  hasError ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500' : 'border-slate-200 focus:ring-emerald-700/20 focus:border-emerald-700'
                }`}
                style={{ backgroundColor: '#ffffff' }}
              />
            </div>

            {/* Input Password */}
            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  disabled={isLoading}
                  className={`w-full pl-4 pr-24 py-2.5 rounded-xl text-sm border text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all disabled:opacity-60 ${
                    hasError ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500' : 'border-slate-200 focus:ring-emerald-700/20 focus:border-emerald-700'
                  }`}
                  style={{ backgroundColor: '#ffffff' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:opacity-80 transition-opacity cursor-pointer"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Tutup</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Lihat</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Alert Error */}
            {hasError && (
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="font-medium">{errorMsg}</span>
              </div>
            )}

            {/* Remember Me & Lupa Password */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 accent-emerald-700 cursor-pointer" />
                <span>Ingat sesi ini</span>
              </label>

              <button type="button" onClick={() => setShowForgotModal(true)} className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer">
                Lupa password?
              </button>
            </div>

            {/* Tombol Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-[#0f5132] hover:bg-[#0c4228] text-white text-sm font-bold shadow-[0_10px_20px_-8px_rgba(15,81,50,0.45)] active:scale-[0.98] transition-all cursor-pointer mt-1 inline-flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider Demo Accounts */}
          <div className="mt-6 pt-5 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                <UserCheck className="w-3 h-3 text-emerald-600" />
                Akses Cepat Demo
              </span>
              <span className="text-[10px] font-mono text-slate-400">pw: password123</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {QUICK_ACCOUNTS.map((acc) => {
                const isSelected = identifier.trim().toLowerCase() === acc.username;
                return (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => fillDemo(acc.username)}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-all active:scale-95 cursor-pointer ${
                      isSelected ? 'bg-emerald-50 border-emerald-400/80' : 'bg-slate-50 border-slate-200/80 hover:border-emerald-400/60'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${acc.dot}`} />
                    <span className={`truncate ${acc.text}`}>{acc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-[10px] font-mono tracking-[0.18em] text-emerald-200/50 lg:text-slate-400 text-center mt-5 uppercase">© 2026 TaggIoT • PT. Dingin Segar Logistik.</p>
      </div>

      {/* Modal Lupa Password */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4">
          <div className="dropdown-pop relative w-full max-w-sm rounded-3xl border border-emerald-200/80 p-6 text-center shadow-[0_24px_60px_-20px_rgba(16,185,129,0.25)]" style={{ backgroundColor: '#ffffff', color: '#0f172a' }}>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              aria-label="Tutup modal"
              className="absolute top-4 right-4 w-8 h-8 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center mx-auto mb-3.5">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-extrabold text-slate-900">Lupa Password?</h3>
            <p className="text-xs text-slate-500 mt-1">Hubungi Admin sistem untuk reset akses.</p>

            <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 leading-relaxed">
              Demi keamanan operasional gudang, reset password hanya dilakukan oleh Admin TI. Kirim permintaan dengan menyertakan <strong className="text-slate-900">Nama &amp; Role</strong> ke:
              <div className="inline-flex items-center justify-center gap-2 mt-2.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 font-mono font-semibold text-slate-900">
                <Mail className="w-3.5 h-3.5 text-emerald-700" />
                admin-it@dinginsegar.co.id
              </div>
            </div>

            <button type="button" onClick={() => setShowForgotModal(false)} className="w-full mt-5 py-2.5 rounded-full bg-[#0f5132] text-white text-xs font-bold hover:bg-[#0c4228] active:scale-[0.98] transition-all cursor-pointer">
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
