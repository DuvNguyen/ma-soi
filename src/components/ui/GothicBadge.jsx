import React from 'react';

/**
 * Standardized Gothic Status Badge
 * Replaces ad-hoc badges across screens with WCAG compliant colors & 12px min text size
 */
export default function GothicBadge({
  children,
  tone = 'neutral', // 'neutral', 'wolf', 'village', 'lover', 'success', 'warning', 'danger'
  variant,          // Backwards compatibility with 'witch', 'blood', 'wolf', 'villager', 'dark', 'gold'
  size = 'md',      // 'sm', 'md'
  className = '',
  icon: Icon = null,
  ...props
}) {
  const baseStyles = 'inline-flex items-center font-semibold rounded-full border select-none tracking-wide';

  const sizeStyles = {
    sm: 'text-caption px-2 py-0.5 gap-1',
    md: 'text-caption px-2.5 py-0.5 gap-1.5'
  };

  const toneMap = {
    neutral: 'bg-[#1a1410] border-[#6b5335] text-[#d6c4a8]',
    dark: 'bg-[#14110f] border-[#4a392a] text-[#d6c4a8]',
    wolf: 'bg-[#3d1115] border-[#8c272e] text-[#f0b9bd]',
    blood: 'bg-[#3d1115] border-[#8c272e] text-[#f0b9bd]',
    village: 'bg-[#2a2016] border-[#8a6d43] text-[#e8cfa8]',
    witch: 'bg-[#2a2016] border-[#8a6d43] text-[#e8cfa8]',
    villager: 'bg-[#231c15] border-[#6b5335] text-[#e6d5b8]',
    lover: 'bg-[#421520] border-[#96364c] text-[#f2c4ce]',
    gold: 'bg-[#332412] border-[#c59b5f] text-[#f0d6ab]',
    warning: 'bg-[#332412] border-[#c59b5f] text-[#f0d6ab]',
    success: 'bg-[#1f2618] border-[#6d8252] text-[#d4e0c5]',
    danger: 'bg-[#4a1216] border-[#a8323a] text-[#f7c8cb]'
  };

  const activeKey = variant || tone;
  const toneClass = toneMap[activeKey] || toneMap.neutral;
  const sizeClass = sizeStyles[size] || sizeStyles.md;

  return (
    <span className={`${baseStyles} ${sizeClass} ${toneClass} ${className}`} {...props}>
      {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
