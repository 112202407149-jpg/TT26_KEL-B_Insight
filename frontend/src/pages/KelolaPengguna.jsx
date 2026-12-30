import { useState, useMemo } from 'react';
import { UserPlus, Users, UserCheck, UserX, ShieldCheck, Pencil, Trash2, X, SearchX, CheckCircle2, AlertTriangle, Info, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import AnimatedNumber from '../components/AnimatedNumber';
import BackToTop from '../components/BackToTop';
import { loadUsers, saveUsers } from '../utils/userStore';

const ROLES = ['Admin', 'Staf Gudang', 'Supervisor', 'Manajer', 'Auditor'];
const ZONES = ['Semua Gudang', 'Gudang A', 'Gudang B', 'Gudang A & B'];
const ITEMS_PER_PAGE = 6;

const ROLE_STYLES = {
  Admin: {
    badge: 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-200/80 dark:border-teal-500/30',
    dot: 'bg-teal-500',
    avatar: 'bg-[#0f5132] text-white',
  },
  'Staf Gudang': {
    badge: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
    dot: 'bg-emerald-500',
    avatar: 'bg-emerald-700 text-white',
  },
  Supervisor: {
    badge: 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30',
    dot: 'bg-sky-500',
    avatar: 'bg-sky-600 text-white',
  },
  Manajer: {
    badge: 'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-500/30',
    dot: 'bg-violet-500',
    avatar: 'bg-violet-600 text-white',
  },
  Auditor: {
    badge: 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30',
    dot: 'bg-amber-500',
    avatar: 'bg-amber-500 text-white',
  },
};

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');

const EMPTY_FORM = {
  name: '',
  email: '',
  role: 'Staf Gudang',
  zone: 'Gudang A',
  password: '',
  status: 'aktif',
};

export default function KelolaPengguna({ searchQuery = '' }) {
  const [users, setUsers] = useState(loadUsers);
  const [roleFilter, setRoleFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const filterKey = `${searchQuery}|${roleFilter}|${statusFilter}`;
  const [pagination, setPagination] = useState({ page: 1, key: filterKey });
  const currentPage = pagination.key === filterKey ? pagination.page : 1;
  const setCurrentPage = (updater) => {
    setPagination((prev) => {
      const base = prev.key === filterKey ? prev.page : 1;
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { page: next, key: filterKey };
    });
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const stats = useMemo(() => {
    const total = users.length;
    const aktif = users.filter((u) => u.status === 'aktif').length;
    const nonaktif = total - aktif;
    return { total, aktif, nonaktif, roleCount: ROLES.length };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q) || u.zone.toLowerCase().includes(q);
      const matchRole = roleFilter === 'Semua' || u.role === roleFilter;
      const matchStatus = statusFilter === 'Semua' || u.status === statusFilter.toLowerCase();
      return matchSearch && matchRole && matchStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, safePage]);

  const startIndex = filteredUsers.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(safePage * ITEMS_PER_PAGE, filteredUsers.length);

  const handleBentoFilter = (targetStatus) => {
    setStatusFilter(targetStatus);
    if (targetStatus === 'Semua') {
      setRoleFilter('Semua');
    }
  };

  const openAddModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      zone: user.zone,
      password: '',
      status: user.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const nameTrim = form.name.trim();
    const emailTrim = form.email.trim().toLowerCase();

    if (!nameTrim || !emailTrim) {
      setFormError('Nama lengkap dan email perusahaan wajib diisi.');
      return;
    }

    if (!editingUser && form.password.trim().length < 6) {
      setFormError('Password sementara minimal 6 karakter.');
      return;
    }

    const isDuplicate = users.some((u) => u.email.toLowerCase() === emailTrim && u.id !== editingUser?.id);
    if (isDuplicate) {
      setFormError('Email perusahaan sudah terdaftar.');
      return;
    }

    if (editingUser) {
      const updated = users.map((u) =>
        u.id === editingUser.id
          ? {
              ...u,
              name: nameTrim,
              email: emailTrim,
              role: form.role,
              zone: form.zone,
              warehouse: form.zone,
              status: form.status,
            }
          : u,
      );
      setUsers(updated);
      saveUsers(updated);
      showToast(`Data pengguna ${nameTrim} berhasil diperbarui.`);
    } else {
      const newUser = {
        id: `usr-${Date.now()}`,
        username: emailTrim.split('@')[0],
        name: nameTrim,
        email: emailTrim,
        password: form.password.trim(),
        company: 'PT. Dingin Segar Logistik',
        role: form.role,
        zone: form.zone,
        warehouse: form.zone,
        lastLogin: 'Belum pernah',
        status: 'aktif',
      };
      const updated = [newUser, ...users];
      setUsers(updated);
      saveUsers(updated);
      showToast(`Akun ${nameTrim} berhasil ditambahkan.`);
      setCurrentPage(1);
    }

    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const updated = users.filter((u) => u.id !== deleteTarget.id);
    setUsers(updated);
    saveUsers(updated);
    showToast(`Akun ${deleteTarget.name} berhasil dihapus.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4 pb-4">
      {/* Header Halaman */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Kelola Pengguna &amp; Akses</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">Atur akun portal, penetapan role, dan status aktif sesuai aturan RBAC</p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand text-white text-xs font-bold shadow-sm hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* 4 Kartu KPI */}
      <div className="reveal-up grid grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[
          {
            title: 'Total Akun',
            value: stats.total,
            sub: 'Semua pengguna terdaftar',
            cardBg: 'bg-blue-50/80 border-blue-200/75',
            ringActive: 'ring-2 ring-blue-500 border-blue-400',
            iconWrap: 'bg-blue-600 text-white shadow-blue-600/25',
            valueColor: 'text-blue-950',
            titleColor: 'text-blue-800',
            icon: Users,
            statusKey: 'Semua',
          },
          {
            title: 'Akun Aktif',
            value: stats.aktif,
            sub: 'Dapat login ke portal',
            cardBg: 'bg-emerald-50/80 border-emerald-200/75',
            ringActive: 'ring-2 ring-emerald-500 border-emerald-400',
            iconWrap: 'bg-brand text-white shadow-emerald-900/20',
            valueColor: 'text-emerald-950',
            titleColor: 'text-emerald-800',
            icon: UserCheck,
            statusKey: 'Aktif',
          },
          {
            title: 'Role Sistem',
            value: stats.roleCount,
            sub: 'Admin s.d. Auditor',
            cardBg: 'bg-violet-50/80 border-violet-200/75',
            ringActive: 'ring-2 ring-violet-500 border-violet-400',
            iconWrap: 'bg-violet-600 text-white shadow-violet-600/25',
            valueColor: 'text-violet-950',
            titleColor: 'text-violet-800',
            icon: ShieldCheck,
            statusKey: null,
          },
          {
            title: 'Akun Nonaktif',
            value: stats.nonaktif,
            sub: 'Akses ditangguhkan',
            cardBg: 'bg-rose-50/80 border-rose-200/75',
            ringActive: 'ring-2 ring-rose-500 border-rose-400',
            iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
            valueColor: 'text-rose-950',
            titleColor: 'text-rose-800',
            icon: UserX,
            statusKey: 'Nonaktif',
          },
        ].map((card) => {
          const Icon = card.icon;
          const isFilterable = card.statusKey !== null;
          const isSelected = isFilterable && statusFilter === card.statusKey;

          return (
            <button
              key={card.title}
              type="button"
              onClick={() => {
                if (!isFilterable) return;
                handleBentoFilter(isSelected && card.statusKey !== 'Semua' ? 'Semua' : card.statusKey);
              }}
              className={`group text-left rounded-3xl p-4 border transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-bento-hover)] active:scale-[0.98] flex flex-col justify-between ${
                isFilterable ? 'cursor-pointer' : 'cursor-default'
              } ${card.cardBg} ${isSelected ? card.ringActive : 'shadow-[var(--shadow-bento)]'}`}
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

      {/* Tabel Daftar Pengguna */}
      <div className="rounded-3xl bg-surface border border-border-subtle shadow-[var(--shadow-bento)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-border-subtle rounded-t-3xl">
          <div>
            <h2 className="text-base font-bold text-ink">Daftar Pengguna Portal</h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 cursor-pointer"
              >
                <option value="Semua">Semua Role</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 cursor-pointer"
              >
                <option value="Semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Pengguna</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Zona Akses</th>
                <th className="px-6 py-3.5">Login Terakhir</th>
                <th className="px-6 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-xs">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center mb-3">
                        <SearchX className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-ink">Pengguna tidak ditemukan</p>
                      <p className="text-xs text-ink-muted mt-1 max-w-sm">{searchQuery ? `Tidak ada pengguna yang cocok dengan "${searchQuery}".` : 'Tidak ada data yang sesuai dengan filter yang dipilih.'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const style = ROLE_STYLES[u.role] || ROLE_STYLES['Staf Gudang'];
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-extrabold font-mono shrink-0 shadow-xs ${style.avatar}`}>{getInitials(u.name)}</div>
                          <div className="min-w-0">
                            <p className="font-bold text-ink truncate">{u.name}</p>
                            <p className="text-[11px] font-mono text-ink-muted mt-0.5 truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${style.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-medium text-ink whitespace-nowrap">{u.zone}</td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted tabular-nums">
                          <Clock className="w-3 h-3 opacity-70" />
                          {u.lastLogin}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {u.status === 'aktif' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200/80 dark:border-rose-500/30 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Nonaktif
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 text-ink text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 border border-rose-200/70 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        {filteredUsers.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-3.5 border-t border-border-subtle bg-slate-50/50 dark:bg-slate-800/30 rounded-b-3xl text-xs text-ink-muted">
            <p className="font-medium">
              Menampilkan{' '}
              <span className="font-mono font-bold text-ink tabular-nums">
                {startIndex}–{endIndex}
              </span>{' '}
              dari <span className="font-mono font-bold text-ink tabular-nums">{filteredUsers.length}</span> pengguna
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Halaman sebelumnya"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 px-0.5">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`min-w-[34px] h-[34px] px-3 rounded-full text-xs font-bold tabular-nums transition-all active:scale-95 cursor-pointer ${
                      page === safePage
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
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="w-[34px] h-[34px] rounded-full border border-slate-200 bg-white flex items-center justify-center text-ink hover:bg-emerald-50 hover:border-emerald-200 hover:text-brand disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Pengguna */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4">
          <div className="dropdown-pop w-full max-w-md rounded-3xl bg-white dark:bg-[#111a2b] border border-border-subtle shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-ink">{editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="w-8 h-8 rounded-xl text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    setFormError('');
                  }}
                  placeholder="Cth: Dimas Pratama"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">Email Perusahaan</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    setFormError('');
                  }}
                  placeholder="dimas@dinginsegar.co.id"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">Role Akses</label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">Zona Akses</label>
                  <select
                    value={form.zone}
                    onChange={(e) => setForm({ ...form, zone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {editingUser ? (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">Status Akun</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">Password Sementara</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      setFormError('');
                    }}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  />
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-[11px] text-ink-muted leading-relaxed">
                <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <span>{editingUser ? 'Perubahan role, zona akses, atau status akun akan tercatat otomatis di Audit Trail.' : 'Pengguna diminta mengganti password saat login pertama. Penambahan akun dicatat otomatis di Audit Trail.'}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-ink text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button type="submit" className="px-5 py-2 rounded-full bg-brand hover:bg-brand-hover text-white text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer">
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
          {/* Backdrop */}
          <div onClick={() => setDeleteTarget(null)} className="fixed inset-0 bg-slate-950/60 backdrop-blur-[4px] transition-opacity" />

          {/* Kartu Modal */}
          <div className="dropdown-pop relative z-10 w-full max-w-sm rounded-3xl bg-white dark:bg-[#111927] border border-rose-200/90 dark:border-rose-500/35 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.5)] p-6 text-center">
            {/* Tombol Close X */}
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              aria-label="Tutup dialog"
              className="absolute top-4 right-4 w-8 h-8 rounded-xl text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-300 hover:ring-1 hover:ring-rose-200/70 dark:hover:ring-rose-500/30 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={2.25} />
            </button>

            {/* Ikon Trash */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(244,63,94,0.6)] mb-4">
              <Trash2 className="w-7 h-7" strokeWidth={2.3} />
            </div>

            {/* Konten Teks */}
            <h3 id="delete-modal-title" className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Hapus Akun?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed max-w-[280px] mx-auto">
              Akun <span className="font-bold text-slate-900 dark:text-white">{deleteTarget.name}</span> (<span className="font-mono text-xs">{deleteTarget.email}</span>) akan dihapus dari portal.
            </p>

            {/* Tombol Aksi */}
            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 h-10 px-4 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-white/10 hover:bg-slate-200/80 dark:hover:bg-white/15 transition-colors cursor-pointer active:scale-[0.98]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 h-10 px-4 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-500 shadow-[0_8px_20px_-6px_rgba(225,29,72,0.55)] transition-all cursor-pointer active:scale-[0.98]"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast sukses (seragam dengan halaman lain) */}
      {toast && (
        <div className="dropdown-pop fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 pl-3.5 pr-2.5 py-2.5 rounded-2xl bg-gradient-to-r from-brand to-emerald-600 text-white border border-emerald-400/30 shadow-[0_18px_40px_-10px_rgba(15,81,50,0.45)]">
          <div className="w-7 h-7 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <span className="text-xs font-bold whitespace-nowrap">{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="p-1 rounded-lg text-emerald-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer" aria-label="Tutup notifikasi">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <BackToTop />
    </div>
  );
}
