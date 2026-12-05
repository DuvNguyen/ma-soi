import React from 'react';
import { Search, X } from 'lucide-react';

/**
 * Standardized Compact Search Input
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm...',
  className = '',
  onClear = null,
  autoFocus = false
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="w-3.5 h-3.5 text-[#a89070] absolute left-2.5 pointer-events-none shrink-0" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="w-full text-body py-1.5 pl-8 pr-7 rounded-[3px] bg-[#14110f] border border-[#6b5335]/70 text-[#efe2c9] placeholder:text-[#8c785c] focus:outline-none focus:border-[#c59b5f] transition-all min-h-9"
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Xóa tìm kiếm"
          className="absolute right-2 text-[#a89070] hover:text-[#efe2c9] cursor-pointer hit-44"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
