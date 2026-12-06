import React from 'react';
import { Search, X } from 'lucide-react';
import IconButton from './IconButton';

/**
 * Standardized Compact Search Input
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = 'Tìm kiếm…',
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
        aria-label={placeholder}
        autoFocus={autoFocus}
        className={`w-full min-h-11 text-body py-1.5 pl-8 rounded-control bg-bg border border-line text-ink placeholder:text-ink-muted transition-colors ${onClear ? 'pr-12' : 'pr-3'}`}
      />
      {value && onClear && (
        <IconButton
          icon={X}
          onClick={onClear}
          label="Xóa tìm kiếm"
          size="sm"
          className="absolute right-0"
        />
      )}
    </div>
  );
}
