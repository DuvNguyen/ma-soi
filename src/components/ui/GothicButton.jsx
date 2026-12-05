import React from 'react';

export default function GothicButton({
  children,
  variant = 'witch', // 'primary', 'secondary', 'danger', 'ghost', 'witch', 'blood', 'dark', 'gold', 'cyan'
  size = 'md',       // 'sm', 'md', 'lg'
  isWolf = false,
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  icon: Icon = null,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-semibold tracking-wider rounded-control transition-all duration-75 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 active:scale-95 touch-manipulation focus-visible:ring-2 focus-visible:ring-[var(--color-village)] focus-visible:outline-none';

  const sizeStyles = {
    sm: 'text-body py-1.5 px-3 gap-1.5 min-h-9 hit-44',
    md: 'text-body py-2.5 px-4 gap-2 min-h-11',
    lg: 'text-body md:text-title py-3 px-6 gap-2.5 min-h-[52px] uppercase font-display font-black tracking-widest'
  };

  const variantStyles = {
    // Primary / Đồng Cổ Nghi Lễ (Antique Brass Grimoire)
    primary: 'bg-gradient-to-b from-[#2c2218] to-[#1a140e] hover:from-[#382b1e] hover:to-[#221911] text-[#f3e7d3] border border-[#8a6d43]/80 hover:border-[#c59b5f] shadow-[0_2px_10px_rgba(0,0,0,0.5)]',
    witch: 'bg-gradient-to-b from-[#251f23] to-[#161215] hover:from-[#30282d] hover:to-[#1d171b] text-[#e8dfd5] border border-[#52454c] hover:border-[#c59b5f]/70 shadow-[0_2px_10px_rgba(0,0,0,0.5)]',
    
    // Danger / Đỏ Máu Khô (Dried Crimson Blood)
    danger: 'bg-gradient-to-b from-[#4a1016] to-[#24070a] hover:from-[#5e141c] hover:to-[#2e090d] text-[#f5c2c7] border border-[#8b1e24]/85 hover:border-[#b91c1c] shadow-[0_2px_12px_rgba(0,0,0,0.55)]',
    blood: 'bg-gradient-to-b from-[#4a1016] to-[#24070a] hover:from-[#5e141c] hover:to-[#2e090d] text-[#f5c2c7] border border-[#8b1e24]/85 hover:border-[#b91c1c] shadow-[0_2px_12px_rgba(0,0,0,0.55)]',
    
    // Secondary / Đen Than Lì (Obsidian Charcoal)
    secondary: 'bg-gradient-to-b from-[#1b181b] to-[#110f12] hover:from-[#242024] hover:to-[#171418] text-[#cfc6ba] hover:text-[#ebe4d8] border border-[#2d2629] hover:border-[#4a3f44] shadow-[0_2px_8px_rgba(0,0,0,0.5)]',
    dark: 'bg-gradient-to-b from-[#1b181b] to-[#110f12] hover:from-[#242024] hover:to-[#171418] text-[#cfc6ba] hover:text-[#ebe4d8] border border-[#2d2629] hover:border-[#4a3f44] shadow-[0_2px_8px_rgba(0,0,0,0.5)]',
    
    // Ghost
    ghost: 'bg-transparent hover:bg-[#1c181c] text-[#9e9389] hover:text-[#ebe4d8] border border-transparent hover:border-[#2d2629]',

    // Vàng Cổ Điển (Sacred Brass)
    gold: 'bg-gradient-to-b from-[#4a3519] to-[#271b0c] hover:from-[#5e4420] hover:to-[#33230f] text-[#f5deb3] border border-[#b0884c]/75 hover:border-[#c59b5f] shadow-[0_2px_10px_rgba(0,0,0,0.5)]',

    // Lam Trầm (Muted Slate-Teal)
    cyan: 'bg-gradient-to-b from-[#15282e] to-[#0c181c] hover:from-[#1c353d] hover:to-[#102026] text-[#bae6fd] border border-[#2d5461] hover:border-[#38bdf8]/60 shadow-[0_2px_10px_rgba(0,0,0,0.5)]'
  };

  const selectedVariant = variantStyles[variant] || variantStyles.witch;
  const selectedSize = sizeStyles[size] || sizeStyles.md;

  // Wolf border override
  const wolfGlow = isWolf ? 'border-[#9f1d28] ring-1 ring-[#9f1d28]/40' : '';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      data-button-variant={variant}
      className={`${baseStyles} ${selectedSize} ${selectedVariant} ${wolfGlow} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" />}
      {children && <span>{children}</span>}
    </button>
  );
}
