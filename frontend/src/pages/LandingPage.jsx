import { useState, useMemo, useEffect } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, ShieldCheck, Clock, Layers, Radar, Calculator, Send, CheckCircle2, Menu, X, FileSpreadsheet, Activity } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';

const DEMO_REQUESTS_KEY = 'taggiot_demo_requests';

// Konten sementara — mudah diganti saat draft final dari tim BD siap
const PACKAGES = [
  {
    id: 'starter',
    name: 'Starter',
    desc: 'Esensial untuk digitalisasi satu gudang skala kecil–menengah.',
    price: '~Rp 4,5 jt',
    unit: '/ bulan',
    note: 'Estimasi awal: 1 Handheld Reader & tag EPC standar',
    cta: 'Pilih Starter',
    featured: false,
    features: ['Hingga 150 palet & tag RFID aktif', 'Registrasi palet & validasi anti-duplikat EPC', 'Stock opname via unggah CSV & rekonsiliasi', 'Laporan inventaris PDF & Excel', 'Hingga 5 akun pengguna'],
  },
  {
    id: 'pro',
    name: 'Cold Storage Pro',
    desc: 'Untuk operasi multi-zona (ruang beku & segar) dengan kontrol penuh.',
    price: '~Rp 8,5 jt',
    unit: '/ bulan',
    note: 'Estimasi awal: 2 Handheld Reader & tag cold-grade',
    cta: 'Mulai dengan Pro',
    featured: true,
    features: [
      'Hingga 1.000 palet & tag RFID aktif',
      'Multi-gudang (Gudang A Beku & B Segar)',
      'Alur persetujuan penyesuaian Supervisor',
      'RBAC lengkap & Audit Trail read-only',
      'Laporan akurasi inventaris tanpa batas',
      'Onboarding & pendampingan UAT',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    desc: 'Solusi kustom untuk jaringan distribusi dan integrasi ERP/WMS.',
    price: 'Kustom',
    unit: '',
    note: 'Bundle reader, printer label QR/EPC & tag sesuai volume',
    cta: 'Hubungi Tim',
    featured: false,
    features: ['Kapasitas palet, gudang & pengguna tanpa batas', 'Integrasi API ke sistem internal perusahaan', 'Kustomisasi kebijakan kontrol & SLA', 'Pelatihan staf gudang & auditor di lokasi', 'Dukungan teknis prioritas'],
  },
];

const HIGHLIGHTS = [
  {
    index: '01',
    icon: Clock,
    title: 'Opname dalam hitungan jam',
    desc: 'Ganti pencatatan manual yang memakan ~2 hari dengan pemindaian RFID terstruktur dan rekonsiliasi otomatis.',
  },
  {
    index: '02',
    icon: Layers,
    title: 'Akurasi per kategori selisih',
    desc: 'Klasifikasi otomatis untuk palet ditemukan, hilang, salah lokasi, dan tidak terduga beserta persentase akurasi.',
  },
  {
    index: '03',
    icon: ShieldCheck,
    title: 'Kontrol & audit siap pakai',
    desc: 'Pemisahan tugas antara pelaksana opname dan penyetuju, didukung akses berbasis role serta audit trail read-only.',
  },
];

const FAQS = [
  {
    q: 'Apakah uji coba harus menggunakan handheld reader fisik?',
    a: 'Tidak wajib. Selama masa demo, sistem dapat dijalankan menggunakan file hasil pindaian CSV sehingga tim Anda bisa menilai alur rekonsiliasi dan laporan terlebih dahulu.',
  },
  {
    q: 'Apakah tag RFID aman untuk suhu ruang dingin?',
    a: 'Untuk zona beku seperti Gudang A, disarankan memakai tag EPC tipe cold-grade yang dirancang tahan suhu rendah dan kelembapan.',
  },
  {
    q: 'Bagaimana keamanan proses penyesuaian stok dijaga?',
    a: 'Sistem menerapkan pemisahan tugas: staf yang mengajukan penyesuaian tidak dapat menyetujuinya sendiri. Setiap persetujuan wajib melalui Supervisor dan terekam di audit trail.',
  },
  {
    q: 'Berapa lama estimasi waktu implementasi?',
    a: 'Umumnya berkisar 2–4 minggu, mencakup pemetaan data palet, pairing tag EPC, pelatihan staf, hingga uji coba internal.',
  },
];

const TEAM_MEMBERS = [
  { name: 'Nur Syifa Hayati', role: 'System Analyst & PO' },
  { name: 'Arya Winata', role: 'Backend & Rekonsiliasi' },
  { name: 'Alief Kariel Ramadhan', role: 'UI/UX & Frontend' },
  { name: 'Pramitha Witawacita A.', role: 'Business Development' },
  { name: 'Andika Dwi Putra', role: 'Auditor & Kepatuhan' },
];

export default function LandingPage({ onOpenLogin }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Kalkulator ROI (placeholder interaktif)
  const [palletCount, setPalletCount] = useState(300);
  const [opnamePerMonth, setOpnamePerMonth] = useState(4);

  // FAQ
  const [openFaq, setOpenFaq] = useState(0);

  // Form Pengajuan Demo
  const [form, setForm] = useState({
    nama: '',
    perusahaan: '',
    email: '',
    whatsapp: '',
    paket: 'Cold Storage Pro',
    catatan: '',
  });
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const roi = useMemo(() => {
    const manualHours = (palletCount / 300) * 16; // asumsi 300 palet ≈ 16 jam manual
    const rfidHours = Math.max(1.5, (palletCount / 300) * 2.5);
    const savedHoursPerMonth = Math.round((manualHours - rfidHours) * opnamePerMonth);
    const reduction = Math.round(((manualHours - rfidHours) / manualHours) * 100);
    const rfidWidthPct = Math.max(10, Math.round((rfidHours / manualHours) * 100));

    return {
      manualHours: manualHours.toFixed(1),
      rfidHours: rfidHours.toFixed(1),
      savedHoursPerMonth,
      reduction,
      rfidWidthPct,
    };
  }, [palletCount, opnamePerMonth]);

  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleChoosePackage = (name) => {
    setForm((prev) => ({ ...prev, paket: name }));
    scrollTo('ajukan-demo');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.perusahaan.trim() || !form.email.trim()) {
      setFormError('Nama lengkap, perusahaan, dan email bisnis wajib diisi.');
      return;
    }

    const payload = {
      id: `DEMO-${Date.now()}`,
      ...form,
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem(DEMO_REQUESTS_KEY) || '[]');
      localStorage.setItem(DEMO_REQUESTS_KEY, JSON.stringify([payload, ...existing]));
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }

    setFormError('');
    setSubmitted(payload);
    setForm({
      nama: '',
      perusahaan: '',
      email: '',
      whatsapp: '',
      paket: 'Cold Storage Pro',
      catatan: '',
    });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-emerald-100 selection:text-[#0f5132] overflow-x-clip relative">
      {/* Latar Grid Tipis & Wash Hijau Halus */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(to right, rgba(15,81,50,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,81,50,0.055) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 85% 65% at 50% 0%, #000 35%, transparent 100%)',
        }}
      />
      <div className="fixed -top-48 left-1/2 -translate-x-1/2 w-[900px] h-[460px] rounded-full bg-emerald-500/[0.08] blur-[120px] pointer-events-none" />

      {/* 1. NAVBAR — Clean Full-Width Minimalis */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${
          isScrolled ? 'bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]' : 'bg-white/80 backdrop-blur-md border-b border-slate-200/60'
        }`}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="shrink-0 cursor-pointer">
            <BrandLogo variant="light" subtitle="RFID Inventory" size="sm" />
          </button>

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-slate-600">
            {[
              { label: 'Solusi', id: 'solusi' },
              { label: 'Simulasi ROI', id: 'roi' },
              { label: 'Paket', id: 'paket' },
              { label: 'FAQ', id: 'faq' },
            ].map((item) => (
              <button key={item.id} type="button" onClick={() => scrollTo(item.id)} className="hover:text-[#0f5132] transition-colors cursor-pointer">
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-emerald-50/60 hover:border-emerald-200 text-slate-700 hover:text-[#0f5132] text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer"
            >
              Masuk Portal
            </button>
            <button
              type="button"
              onClick={() => scrollTo('ajukan-demo')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0f5132] hover:bg-[#0b3d26] text-white text-[13px] font-semibold shadow-sm transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>Ajukan Demo</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button type="button" onClick={() => setMobileMenuOpen((v) => !v)} aria-label="Toggle menu" className="md:hidden w-9 h-9 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-700 cursor-pointer">
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200/70 bg-white/95 backdrop-blur-lg px-5 py-4 space-y-3">
            <div className="flex flex-col space-y-1 text-sm font-medium text-slate-700">
              <button type="button" onClick={() => scrollTo('solusi')} className="text-left py-2 rounded-lg hover:bg-slate-50 px-2 cursor-pointer">
                Solusi
              </button>
              <button type="button" onClick={() => scrollTo('roi')} className="text-left py-2 rounded-lg hover:bg-slate-50 px-2 cursor-pointer">
                Simulasi ROI
              </button>
              <button type="button" onClick={() => scrollTo('paket')} className="text-left py-2 rounded-lg hover:bg-slate-50 px-2 cursor-pointer">
                Paket
              </button>
              <button type="button" onClick={() => scrollTo('faq')} className="text-left py-2 rounded-lg hover:bg-slate-50 px-2 cursor-pointer">
                FAQ
              </button>
            </div>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button type="button" onClick={onOpenLogin} className="w-full py-2.5 rounded-full border border-slate-200 bg-white text-slate-800 text-xs font-semibold cursor-pointer">
                Masuk Portal
              </button>
              <button type="button" onClick={() => scrollTo('ajukan-demo')} className="w-full py-2.5 rounded-full bg-[#0f5132] text-white text-xs font-semibold cursor-pointer">
                Ajukan Demo
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION — Clean White Grid */}
      <section className="relative pt-14 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-5xl mx-auto px-5 sm:px-6 text-center relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-[#0f5132] mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0f5132]" />
            </span>
            Platform Inventaris RFID untuk Cold Storage &amp; Logistik
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold tracking-[-0.035em] text-slate-950 leading-[1.06] max-w-4xl mx-auto">
            Kendalikan Akurasi Stok Gudang dalam <span className="text-[#0f5132]">Hitungan Jam.</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Satu portal terpadu untuk registrasi palet &amp; tag EPC, rekonsiliasi stock opname RFID, persetujuan penyesuaian, hingga laporan audit yang siap diunduh.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo('ajukan-demo')}
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#0f5132] hover:bg-[#0b3d26] text-white text-sm font-bold shadow-[0_12px_28px_-10px_rgba(15,81,50,0.45)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Jadwalkan Demo Gratis</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo('paket')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-200 text-slate-800 hover:text-[#0f5132] text-sm font-semibold transition-all cursor-pointer"
            >
              Lihat Paket Layanan
            </button>
          </div>

          {/* Visual Showcase — White App Console */}
          <div className="mt-16 max-w-4xl mx-auto rounded-[28px] p-2 bg-slate-100/80 border border-slate-200/80 shadow-[0_28px_70px_-30px_rgba(15,23,42,0.16)]">
            <div className="rounded-[22px] bg-white border border-slate-200/70 overflow-hidden text-left">
              {/* Console Top Bar */}
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                </div>
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-2">
                  <Radar className="w-3.5 h-3.5 text-[#0f5132]" />
                  <span>Sesi Opname #12 · Gudang A (Beku)</span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-bold text-[#0f5132]">
                  <Activity className="w-3 h-3" />
                  Simulasi
                </span>
              </div>

              {/* KPI Grid */}
              <div className="p-5 sm:p-7 grid sm:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-[#0f5132] text-white p-4.5 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/85">Akurasi</p>
                  <p className="text-3xl font-extrabold tracking-tight tabular-nums mt-2">91,3%</p>
                  <div className="mt-3 h-1.5 rounded-full bg-white/20 overflow-hidden">
                    <div className="h-full w-[91.3%] rounded-full bg-emerald-300" />
                  </div>
                  <p className="text-[10px] font-mono text-emerald-100/80 mt-2">137 / 150 palet</p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-4.5 hover:border-emerald-200 transition-colors">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Ditemukan</p>
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums mt-2">137</p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Sesuai sistem
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-4.5 hover:border-rose-200 transition-colors">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Hilang</p>
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums mt-2">13</p>
                  <p className="text-[11px] text-rose-600 font-semibold mt-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    Perlu tinjauan
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/75 p-4.5 hover:border-amber-200 transition-colors">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Salah Lokasi</p>
                  <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums mt-2">4</p>
                  <p className="text-[11px] text-amber-600 font-semibold mt-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Lintas zona
                  </p>
                </div>
              </div>

              {/* Strip Footer Mockup */}
              <div className="px-5 sm:px-7 py-3 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0f5132]" />
                  RBAC aktif · Audit trail tercatat otomatis
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0f5132]">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Ekspor: PDF / XLSX
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SOLUSI RINGKAS — Clean Cards dengan Indeks 01–03 */}
      <section id="solusi" className="max-w-6xl mx-auto px-5 sm:px-6 py-20 border-t border-slate-200/70 relative">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f5132]">Keunggulan Utama</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 mt-2.5 leading-tight">Dibangun untuk operasional gudang yang rapi dan terukur.</h2>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">Mengurangi kesalahan pencatatan sekaligus mempercepat siklus evaluasi stok di setiap zona gudang.</p>
          </div>

          <div className="lg:col-span-8 grid sm:grid-cols-3 gap-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="group rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-200 p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_-18px_rgba(15,81,50,0.2)]">
                  <div className="flex items-start justify-between mb-5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#0f5132] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                      <Icon className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <span className="font-mono text-[11px] font-bold text-slate-300 group-hover:text-[#0f5132] transition-colors">{item.index}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-950">{item.title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SIMULASI ROI — Clean Soft Emerald Panel */}
      <section id="roi" className="max-w-6xl mx-auto px-5 sm:px-6 py-10 relative">
        <div className="rounded-[28px] bg-[#f4f8f6] border border-emerald-200/75 p-7 sm:p-11 grid lg:grid-cols-12 gap-9 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-emerald-200/80 text-xs font-semibold text-[#0f5132]">
              <Calculator className="w-3.5 h-3.5" />
              Estimasi Efisiensi Waktu
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 leading-tight">Lihat seberapa banyak jam kerja yang bisa dihemat.</h2>

            <div className="space-y-5 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-medium text-slate-600">Jumlah Palet Aktif</span>
                  <span className="font-mono font-bold text-[#0f5132] tabular-nums">{palletCount} palet</span>
                </div>
                <input type="range" min={100} max={1500} step={50} value={palletCount} onChange={(e) => setPalletCount(Number(e.target.value))} className="w-full h-1.5 rounded-full bg-emerald-200/70 accent-[#0f5132] cursor-pointer" />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-medium text-slate-600">Frekuensi Opname per Bulan</span>
                  <span className="font-mono font-bold text-[#0f5132] tabular-nums">{opnamePerMonth}× sesi</span>
                </div>
                <input type="range" min={1} max={12} step={1} value={opnamePerMonth} onChange={(e) => setOpnamePerMonth(Number(e.target.value))} className="w-full h-1.5 rounded-full bg-emerald-200/70 accent-[#0f5132] cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Penghematan Durasi</p>
                <p className="text-4xl font-extrabold tracking-tight text-[#0f5132] tabular-nums mt-2">~{roi.reduction}%</p>
                <p className="text-xs font-mono text-slate-500 mt-1.5">
                  {roi.manualHours}j → {roi.rfidHours}j / sesi
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Jam Dihemat</p>
                <p className="text-4xl font-extrabold tracking-tight text-slate-950 tabular-nums mt-2">~{roi.savedHoursPerMonth}</p>
                <p className="text-xs font-mono text-slate-500 mt-1.5">jam / bulan (estimasi)</p>
              </div>
            </div>

            {/* Perbandingan visual Manual vs RFID */}
            <div className="rounded-2xl bg-white border border-emerald-100 p-5 space-y-3.5 shadow-xs">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Metode Manual</span>
                  <span className="font-mono font-semibold text-slate-600 tabular-nums">{roi.manualHours} jam</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-slate-300" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#0f5132] font-semibold">Dengan TaggIoT RFID</span>
                  <span className="font-mono font-bold text-[#0f5132] tabular-nums">{roi.rfidHours} jam</span>
                </div>
                <div className="h-2 rounded-full bg-emerald-50 overflow-hidden">
                  <div className="h-full rounded-full bg-[#0f5132] transition-all duration-300" style={{ width: `${roi.rfidWidthPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PRICING CARDS — Clean & Balanced */}
      <section id="paket" className="max-w-6xl mx-auto px-5 sm:px-6 py-24 relative">
        <div className="text-center max-w-xl mx-auto mb-14">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f5132]">Paket Layanan</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 mt-2.5">Pilihan sederhana sesuai skala gudang.</h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">Angka berikut merupakan estimasi awal dan dapat disesuaikan dengan kebutuhan perangkat serta jumlah tag.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 items-stretch">
          {PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className={`rounded-3xl p-7 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 ${
                pkg.featured ? 'bg-white border-2 border-[#0f5132] shadow-[0_24px_55px_-26px_rgba(15,81,50,0.28)]' : 'bg-white border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-slate-950">{pkg.name}</h3>
                  {pkg.featured && <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/90 text-[10px] font-bold text-[#0f5132] uppercase tracking-wider">Populer</span>}
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{pkg.desc}</p>

                <div className="mt-6 pb-6 border-b border-slate-100">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-950 tabular-nums">{pkg.price}</span>
                    {pkg.unit && <span className="text-xs font-medium text-slate-500">{pkg.unit}</span>}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">{pkg.note}</p>
                </div>

                <ul className="mt-6 space-y-3 text-[13px] text-slate-700">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <span className={`w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${pkg.featured ? 'bg-emerald-50 text-[#0f5132]' : 'bg-slate-100 text-slate-700'}`}>
                        <Check className="w-3 h-3" strokeWidth={2.8} />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleChoosePackage(pkg.name)}
                className={`mt-8 w-full py-3 rounded-full text-xs font-bold transition-all active:scale-[0.98] cursor-pointer ${
                  pkg.featured ? 'bg-[#0f5132] hover:bg-[#0b3d26] text-white shadow-sm' : 'bg-white hover:bg-slate-900 border border-slate-200 hover:border-slate-900 text-slate-900 hover:text-white'
                }`}
              >
                {pkg.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 6. FAQ & FORM PENGAJUAN DEMO */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-24 grid lg:grid-cols-12 gap-10 items-start relative">
        <div id="faq" className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#0f5132]">FAQ</p>
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-950 mt-2">Pertanyaan yang sering diajukan.</h2>
          </div>

          <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 text-[13px] font-semibold text-slate-900 hover:text-[#0f5132] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0f5132]' : ''}`} />
                  </button>
                  {isOpen && <p className="pb-4 text-xs sm:text-[13px] text-slate-600 leading-relaxed pr-6">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>

        <div id="ajukan-demo" className="lg:col-span-7">
          <div className="rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_-30px_rgba(15,23,42,0.12)] p-7 sm:p-9">
            <h2 className="text-xl font-extrabold text-slate-950">Ajukan Demo Solusi RFID</h2>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-1">Isi detail singkat berikut agar tim kami dapat menjadwalkan sesi demo sesuai kebutuhan gudang Anda.</p>

            {submitted ? (
              <div className="mt-6 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 p-7 text-center space-y-2.5">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0f5132] text-white flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-emerald-950">Permintaan Demo Terkirim</h3>
                <p className="text-xs text-emerald-800 max-w-md mx-auto leading-relaxed">
                  Terima kasih, <strong>{submitted.nama}</strong> ({submitted.perusahaan}). Pengajuan untuk paket <strong>{submitted.paket}</strong> tercatat dengan kode{' '}
                  <span className="font-mono font-bold text-[#0f5132]">{submitted.id}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="mt-3 inline-flex px-4 py-2 rounded-full bg-white border border-emerald-300 text-[#0f5132] text-xs font-semibold hover:bg-emerald-50 cursor-pointer transition-colors"
                >
                  Kirim Pengajuan Baru
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Lengkap *</label>
                    <input
                      type="text"
                      value={form.nama}
                      onChange={(e) => setForm({ ...form, nama: e.target.value })}
                      placeholder="Budi Santoso"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Perusahaan *</label>
                    <input
                      type="text"
                      value={form.perusahaan}
                      onChange={(e) => setForm({ ...form, perusahaan: e.target.value })}
                      placeholder="PT Dingin Segar Logistik"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Bisnis *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="nama@perusahaan.co.id"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Paket Diminati</label>
                    <select
                      value={form.paket}
                      onChange={(e) => setForm({ ...form, paket: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors cursor-pointer"
                    >
                      {PACKAGES.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">No. WhatsApp (Opsional)</label>
                  <input
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catatan Singkat</label>
                  <textarea
                    rows={3}
                    value={form.catatan}
                    onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                    placeholder="Jumlah gudang, jenis penyimpanan, atau waktu demo yang diinginkan..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50/70 focus:bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-[#0f5132] transition-colors resize-none"
                  />
                </div>

                {formError && <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">{formError}</p>}

                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <button type="submit" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0f5132] hover:bg-[#0b3d26] text-white text-xs font-bold shadow-sm active:scale-[0.98] transition-all cursor-pointer">
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Pengajuan</span>
                  </button>
                  <p className="text-[11px] text-slate-400">Respons umumnya dalam 1 hari kerja.</p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 7. FOOTER — Premium Deep Emerald */}
      <footer className="relative bg-gradient-to-br from-[#0a2a1b] via-[#071e13] to-[#04110b] text-white border-t border-emerald-400/15">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-14 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
            {/* Kolom Kiri: Brand & Deskripsi */}
            <div className="md:col-span-4 space-y-4">
              <BrandLogo variant="dark" subtitle="RFID Inventory" size="sm" />
              <p className="text-[13px] text-emerald-50/80 leading-relaxed max-w-xs">Portal manajemen inventaris palet dan stock opname RFID terpadu untuk operasional Gudang A &amp; B yang akurat, cepat, dan teraudit.</p>
              <p className="text-xs font-medium text-emerald-100/70 pt-1">PT Dingin Segar Logistik · Gudang A &amp; B.</p>
            </div>

            {/* Kolom Tengah: Navigasi Utama */}
            <div className="md:col-span-3 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-100/90">Navigasi Utama</p>
              <ul className="space-y-2.5 text-[13px] text-emerald-50/85">
                <li>
                  <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-emerald-200 transition-colors cursor-pointer">
                    Beranda
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('solusi')} className="hover:text-emerald-200 transition-colors cursor-pointer">
                    Solusi
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('roi')} className="hover:text-emerald-200 transition-colors cursor-pointer">
                    Simulasi ROI
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('paket')} className="hover:text-emerald-200 transition-colors cursor-pointer">
                    Paket Layanan
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('faq')} className="hover:text-emerald-200 transition-colors cursor-pointer">
                    FAQ
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenLogin} className="hover:text-white font-semibold text-emerald-200 transition-colors cursor-pointer">
                    Masuk Portal
                  </button>
                </li>
              </ul>
            </div>

            {/* Kolom Kanan: Tim Pengembangan */}
            <div className="md:col-span-5 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-100/90">Tim Pengembangan (Tim Insight)</p>

              <div className="rounded-xl border border-emerald-300/15 bg-black/30 px-5 py-4 space-y-2.5">
                {TEAM_MEMBERS.map((member) => (
                  <div key={member.name} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-white/95 truncate">{member.name}</span>
                    <span className="font-mono text-[11px] text-emerald-200/85 shrink-0">{member.role}</span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-emerald-100/70">Program Magang TaggIoT 2026 · Kelompok B (Tim Insight).</p>
            </div>
          </div>

          {/* Garis Pemisah & Copyright */}
          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-50/80">
            <p>© 2026 TaggIoT · PT Dingin Segar Logistik. All rights reserved.</p>
            <p className="text-[11px] text-emerald-200/80">Built with ♥ by Tim Insight.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
