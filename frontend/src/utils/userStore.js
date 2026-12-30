import { DEMO_USERS } from '../data/authData';

const USERS_STORAGE_KEY = 'taggiot_users';

const DEFAULT_LAST_LOGIN = {
  'usr-1': '21 Des 2026, 13:45',
  'usr-2': '21 Des 2026, 11:20',
  'usr-3': '20 Des 2026, 16:05',
  'usr-4': '20 Des 2026, 09:30',
  'usr-5': '29 Des 2026, 23:14',
  'usr-6': '15 Des 2026, 10:20',
};

const normalizeZone = (warehouse = '') => {
  if (warehouse.includes('A & B')) return 'Gudang A & B';
  if (warehouse.includes('Gudang A')) return 'Gudang A';
  if (warehouse.includes('Gudang B')) return 'Gudang B';
  return 'Semua Gudang';
};

const buildSeedUsers = () =>
  DEMO_USERS.map((u) => ({
    ...u,
    zone: u.zone || normalizeZone(u.warehouse),
    lastLogin: u.lastLogin || DEFAULT_LAST_LOGIN[u.id] || 'Belum pernah',
  }));

/**
 * Memuat daftar pengguna portal dari localStorage (seed awal dari DEMO_USERS).
 */
export const loadUsers = () => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia atau rusak
  }
  return buildSeedUsers();
};

/**
 * Menyimpan perubahan daftar pengguna ke localStorage.
 */
export const saveUsers = (users) => {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Abaikan jika kuota localStorage penuh atau tidak tersedia
  }
};

/**
 * Menghapus properti password sebelum data pengguna dipakai di UI atau sesi login.
 */
export const toSafeUser = (user) => {
  const safe = { ...user };
  delete safe.password;
  return safe;
};
