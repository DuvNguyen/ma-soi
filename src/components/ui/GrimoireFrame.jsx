import React from 'react';

/**
 * Vintage Woodcut Grimoire Frame
 * Khung trang sách ma thuật cổ: nền giấy da ngà vàng + viền kép mực đen khắc gỗ + hoa văn góc
 */
export function GrimoireCorner({ className = '' }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`w-5 h-5 text-[#1a1410] pointer-events-none select-none ${className}`}
    >
      <path
        d="M2 26V6C2 3.8 3.8 2 6 2H26"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M6 22V8C6 6.9 6.9 6 8 6H22"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.7"
      />
      <circle cx="6" cy="6" r="1.8" fill="currentColor" />
      <path
        d="M10 2.5C12.5 5 12.5 7.5 10 9.5M2.5 10C5 12.5 7.5 12.5 9.5 10"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

export function GrimoireRibbon({ children, className = '' }) {
  return (
    <div className={`relative inline-flex items-center justify-center px-6 py-1.5 ${className}`}>
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-[#1a1410]/40 pointer-events-none" />
      <div className="relative bg-[#efe2c9] border-2 border-[#1a1410] px-4 py-1 shadow-[0_2px_0_#1a1410]">
        <div className="border border-[#1a1410]/40 px-2 py-0.5 font-display font-bold tracking-[0.14em] uppercase text-[#1a1410] text-xs sm:text-sm">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function GrimoireFrame({
  children,
  className = '',
  innerClassName = '',
  variant = 'parchment' // 'parchment' | 'crimson'
}) {
  const isCrimson = variant === 'crimson';

  return (
    <div
      className={`grimoire-paper relative p-1 rounded-[4px] border-2 ${className}`}
      data-ink={isCrimson ? 'crimson' : 'black'}
    >
      {/* Inner woodcut hairline frame */}
      <div
        className={`relative border rounded-[2px] p-3 sm:p-4 text-[#1a1410] ${
          isCrimson ? 'border-[#5c1218]/65' : 'border-[#1a1410]/65'
        } ${innerClassName}`}
      >
        <GrimoireCorner className="absolute -top-0.5 -left-0.5" />
        <GrimoireCorner className="absolute -top-0.5 -right-0.5 rotate-90" />
        <GrimoireCorner className="absolute -bottom-0.5 -left-0.5 -rotate-90" />
        <GrimoireCorner className="absolute -bottom-0.5 -right-0.5 rotate-180" />
        {children}
      </div>
    </div>
  );
}
