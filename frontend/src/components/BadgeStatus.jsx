const STATUS_CONFIG = {
  ditemukan: {
    label: 'Ditemukan',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
    dot: 'bg-emerald-500',
  },
  ditemukan_kembali: {
    label: 'Ditemukan Kembali',
    className: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/80',
    dot: 'bg-violet-500',
  },
  hilang: {
    label: 'Hilang',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',
    dot: 'bg-rose-500',
  },
  tidak_terduga: {
    label: 'Tidak Terduga',
    className: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80',
    dot: 'bg-sky-500',
  },
  salah_lokasi: {
    label: 'Salah Lokasi',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80',
    dot: 'bg-amber-500',
  },
};

export default function BadgeStatus({ status }) {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    className: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${config.className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
