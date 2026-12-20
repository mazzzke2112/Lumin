import React from 'react';
import { Globe } from 'lucide-react';

interface Props {
  code?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const CountryFlag: React.FC<Props> = ({ code, size = 'md' }) => {
  const c = (code || '').toUpperCase();
  const dims =
    size === 'sm'
      ? 'w-6 h-4 rounded-[3px]'
      : size === 'lg'
      ? 'w-9 h-6 rounded-[5px]'
      : 'w-7 h-5 rounded-[4px]';

  const renderSvg = () => {
    switch (c) {
      case 'DE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#18181b" />
            <rect width="30" height="6.67" y="6.67" fill="#dc2626" />
            <rect width="30" height="6.67" y="13.33" fill="#facc15" />
          </svg>
        );
      case 'NL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#b91c1c" />
            <rect width="30" height="6.67" y="6.67" fill="#f8fafc" />
            <rect width="30" height="6.67" y="13.33" fill="#1d4ed8" />
          </svg>
        );
      case 'SE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0284c7" />
            <rect x="8.5" y="0" width="4" height="20" fill="#facc15" />
            <rect x="0" y="8" width="30" height="4" fill="#facc15" />
          </svg>
        );
      case 'FI':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#f8fafc" />
            <rect x="8.5" y="0" width="4.5" height="20" fill="#1d4ed8" />
            <rect x="0" y="7.75" width="30" height="4.5" fill="#1d4ed8" />
          </svg>
        );
      case 'EE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#2563eb" />
            <rect width="30" height="6.67" y="6.67" fill="#18181b" />
            <rect width="30" height="6.67" y="13.33" fill="#f8fafc" />
          </svg>
        );
      case 'LV':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#991b1b" />
            <rect width="30" height="4" y="8" fill="#f8fafc" />
          </svg>
        );
      case 'LT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#eab308" />
            <rect width="30" height="6.67" y="6.67" fill="#15803d" />
            <rect width="30" height="6.67" y="13.33" fill="#b91c1c" />
          </svg>
        );
      case 'GB':
      case 'UK':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#1e3a8a" />
            <path d="M0,0 L30,20 M30,0 L0,20" stroke="#ffffff" strokeWidth="4" />
            <path d="M0,0 L30,20 M30,0 L0,20" stroke="#dc2626" strokeWidth="1.8" />
            <path d="M15,0 V20 M0,10 H30" stroke="#ffffff" strokeWidth="6" />
            <path d="M15,0 V20 M0,10 H30" stroke="#dc2626" strokeWidth="3.5" />
          </svg>
        );
      case 'US':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#f8fafc" />
            <rect width="30" height="2.2" y="0" fill="#dc2626" />
            <rect width="30" height="2.2" y="4.4" fill="#dc2626" />
            <rect width="30" height="2.2" y="8.8" fill="#dc2626" />
            <rect width="30" height="2.2" y="13.2" fill="#dc2626" />
            <rect width="30" height="2.4" y="17.6" fill="#dc2626" />
            <rect width="13" height="11" fill="#1e3a8a" />
          </svg>
        );
      case 'FR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" x="0" fill="#1d4ed8" />
            <rect width="10" height="20" x="10" fill="#f8fafc" />
            <rect width="10" height="20" x="20" fill="#dc2626" />
          </svg>
        );
      case 'IT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="10" height="20" x="0" fill="#16a34a" />
            <rect width="10" height="20" x="10" fill="#f8fafc" />
            <rect width="10" height="20" x="20" fill="#dc2626" />
          </svg>
        );
      case 'PL':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" y="0" fill="#f8fafc" />
            <rect width="30" height="10" y="10" fill="#dc2626" />
          </svg>
        );
      case 'RU':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#f8fafc" />
            <rect width="30" height="6.67" y="6.67" fill="#1d4ed8" />
            <rect width="30" height="6.67" y="13.33" fill="#dc2626" />
          </svg>
        );
      case 'UA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" y="0" fill="#2563eb" />
            <rect width="30" height="10" y="10" fill="#facc15" />
          </svg>
        );
      case 'TR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#dc2626" />
            <circle cx="12" cy="10" r="5" fill="#ffffff" />
            <circle cx="13.4" cy="10" r="4" fill="#dc2626" />
            <circle cx="17.5" cy="10" r="1.4" fill="#ffffff" />
          </svg>
        );
      case 'CH':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#dc2626" />
            <rect x="13" y="4" width="4" height="12" fill="#ffffff" />
            <rect x="9" y="8" width="12" height="4" fill="#ffffff" />
          </svg>
        );
      case 'AT':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#dc2626" />
            <rect width="30" height="6.67" y="6.67" fill="#f8fafc" />
            <rect width="30" height="6.67" y="13.33" fill="#dc2626" />
          </svg>
        );
      case 'CZ':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" y="0" fill="#f8fafc" />
            <rect width="30" height="10" y="10" fill="#dc2626" />
            <polygon points="0,0 14,10 0,20" fill="#1d4ed8" />
          </svg>
        );
      case 'JP':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#f8fafc" />
            <circle cx="15" cy="10" r="5.5" fill="#dc2626" />
          </svg>
        );
      case 'SG':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="10" y="0" fill="#dc2626" />
            <rect width="30" height="10" y="10" fill="#f8fafc" />
            <circle cx="8" cy="5" r="3" fill="#ffffff" />
            <circle cx="9.2" cy="5" r="2.5" fill="#dc2626" />
          </svg>
        );
      case 'KZ':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#0ea5e9" />
            <circle cx="15" cy="10" r="4" fill="#facc15" />
          </svg>
        );
      case 'CA':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="7.5" height="20" x="0" fill="#dc2626" />
            <rect width="15" height="20" x="7.5" fill="#f8fafc" />
            <rect width="7.5" height="20" x="22.5" fill="#dc2626" />
            <circle cx="15" cy="10" r="3.2" fill="#dc2626" />
          </svg>
        );
      case 'ES':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="5" y="0" fill="#dc2626" />
            <rect width="30" height="10" y="5" fill="#facc15" />
            <rect width="30" height="5" y="15" fill="#dc2626" />
          </svg>
        );
      case 'AE':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="6.67" y="0" fill="#16a34a" />
            <rect width="30" height="6.67" y="6.67" fill="#f8fafc" />
            <rect width="30" height="6.67" y="13.33" fill="#18181b" />
            <rect width="8" height="20" x="0" fill="#dc2626" />
          </svg>
        );
      case 'HK':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#dc2626" />
            <circle cx="15" cy="10" r="4" fill="#ffffff" />
          </svg>
        );
      case 'KR':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#f8fafc" />
            <circle cx="15" cy="10" r="4.5" fill="#dc2626" />
            <path d="M15,10 A4.5,4.5 0 0,1 15,14.5 A4.5,4.5 0 0,1 10.5,10 Z" fill="#1d4ed8" />
          </svg>
        );
      case 'EU':
        return (
          <svg viewBox="0 0 30 20" className="w-full h-full">
            <rect width="30" height="20" fill="#1d4ed8" />
            <circle cx="15" cy="10" r="5.5" fill="none" stroke="#facc15" strokeWidth="1.5" strokeDasharray="1.8 2.2" />
          </svg>
        );
      default:
        return null;
    }
  };

  const svg = renderSvg();
  if (!svg) {
    return (
      <div
        className={`${dims} bg-zinc-800 border border-zinc-700/60 flex items-center justify-center shrink-0 text-zinc-400`}
      >
        {c ? <span className="text-[9px] font-bold">{c}</span> : <Globe className="w-3.5 h-3.5" />}
      </div>
    );
  }

  return (
    <div className={`${dims} overflow-hidden border border-white/10 shrink-0 bg-zinc-900`}>
      {svg}
    </div>
  );
};
