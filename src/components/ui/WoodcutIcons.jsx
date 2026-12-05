import React from 'react';

/**
 * Matching set of Vintage Woodcut Engravings (consistent 1.75px ink line weight)
 * Matches docs/design/image-sourcing-checklist.md
 */
export function WoodcutSkull({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3c-4.4 0-7.5 3.1-7.5 7.2 0 2.3 1.1 4.2 2.8 5.4V18a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5v-2.4c1.7-1.2 2.8-3.1 2.8-5.4C19.5 6.1 16.4 3 12 3z" />
      <circle cx="9" cy="10.5" r="1.4" fill="currentColor" />
      <circle cx="15" cy="10.5" r="1.4" fill="currentColor" />
      <path d="M12 13l-1 2h2l-1-2z" fill="currentColor" />
      <path d="M9.5 19.5v-2M12 19.5v-2M14.5 19.5v-2" />
    </svg>
  );
}

export function WoodcutHourglass({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M6 3h12M6 21h12" />
      <path d="M7.5 3v4.2c0 1.9 1.6 3.5 4.5 4.8-2.9 1.3-4.5 2.9-4.5 4.8V21" />
      <path d="M16.5 3v4.2c0 1.9-1.6 3.5-4.5 4.8 2.9 1.3 4.5 2.9 4.5 4.8V21" />
      <path d="M9.5 19.5h5" strokeOpacity="0.65" />
    </svg>
  );
}

export function WoodcutScales({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3v17M8 20h8M5 7h14" />
      <path d="M5 7l-2.5 6.5a3 3 0 0 0 5 0L5 7z" />
      <path d="M19 7l-2.5 6.5a3 3 0 0 0 5 0L19 7z" />
    </svg>
  );
}

export function WoodcutWaxSeal({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3.5l1.9 1.3 2.3-.3 1.1 2 2.1 1-.1 2.3 1.5 1.8-1.5 1.8.1 2.3-2.1 1-1.1 2-2.3-.3L12 20.5l-1.9-1.3-2.3.3-1.1-2-2.1-1 .1-2.3L3.2 12l1.5-1.8-.1-2.3 2.1-1 1.1-2 2.3.3L12 3.5z" />
      <circle cx="12" cy="12" r="4.2" />
    </svg>
  );
}

export function WoodcutBlade({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M19.5 4.5L9 15M19.5 4.5l-2.5 6-5.5 5.5" />
      <path d="M7 13l4 4M5.5 18.5l2.5-2.5M4 20l1.5-1.5" />
    </svg>
  );
}

export function WoodcutLantern({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 4h6M10 4V2.5a2 2 0 0 1 4 0V4" />
      <path d="M7.5 8h9l-1 9.5h-7L7.5 8z" />
      <path d="M6.5 8h11M8 17.5h8l1 2.5H7l1-2.5z" />
      <path d="M12 10.5v3.5" />
    </svg>
  );
}
