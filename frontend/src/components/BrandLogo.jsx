import logoIcon from '../assets/logo.png';
import logoText from '../assets/Tulisan Logo.png';

export default function BrandLogo({ variant = 'dark', collapsed = false, subtitle = 'RFID Telemetry', size = 'md' }) {
  const isDarkBg = variant === 'dark';
  const boxSize = size === 'sm' ? 'w-11 h-11 rounded-2xl' : 'w-12 h-12 rounded-2xl';
  const iconSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textHeight = size === 'sm' ? 'h-[22px]' : 'h-7';

  return (
    <div className="flex items-center gap-3 shrink-0">
      {/* Ikon terpisah */}
      <div className={`${boxSize} p-1 flex items-center justify-center shrink-0 border transition-all ${isDarkBg ? 'bg-white/95 border-emerald-400/40 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]' : 'bg-white border-slate-200 shadow-sm'}`}>
        <img src={logoIcon} alt="Ikon TaggIoT" className={`${iconSize} object-contain scale-110`} />
      </div>

      {/* Tulisan terpisah (hilang otomatis saat Sidebar di-collapse) */}
      {!collapsed && (
        <div className="min-w-0 flex flex-col justify-center">
          <img src={logoText} alt="TaggIoT" className={`${textHeight} w-auto object-contain object-left`} />
          <p className={`font-sans font-semibold tracking-[0.12em] mt-0.5 uppercase leading-none ${size === 'sm' ? 'text-[10px]' : 'text-[11px]'} ${isDarkBg ? 'text-emerald-200/80' : 'text-slate-500'}`}>{subtitle}</p>
        </div>
      )}
    </div>
  );
}
