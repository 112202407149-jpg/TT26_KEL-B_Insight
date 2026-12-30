export const ROLE_ACCESS = {
  Admin: {
    defaultMenu: 'kelola-pengguna',
    allowedMenus: ['kelola-pengguna'],
  },
  'Staf Gudang': {
    defaultMenu: 'stock-opname',
    allowedMenus: ['palet-tag', 'stock-opname'],
  },
  Supervisor: {
    defaultMenu: 'persetujuan',
    allowedMenus: ['persetujuan', 'laporan'],
  },
  Manajer: {
    defaultMenu: 'laporan',
    allowedMenus: ['laporan'],
  },
  Auditor: {
    defaultMenu: 'dashboard',
    allowedMenus: ['dashboard', 'audit-trail'],
  },
};

export const getRoleConfig = (role) => ROLE_ACCESS[role] || { defaultMenu: 'dashboard', allowedMenus: [] };
