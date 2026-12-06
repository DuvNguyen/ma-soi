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
  const baseStyles = 'grimoire-button inline-flex items-center justify-center font-semibold select-none touch-manipulation';

  const sizeStyles = {
    sm: 'text-caption py-1.5 px-3 gap-1.5 min-h-11',
    md: 'text-body py-2.5 px-4 gap-2 min-h-11',
    lg: 'text-body md:text-title py-3 px-6 gap-2.5 min-h-[52px] uppercase font-display font-black tracking-widest'
  };

  const selectedSize = sizeStyles[size] || sizeStyles.md;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      data-button-variant={variant}
      data-wolf={isWolf || undefined}
      className={`${baseStyles} ${selectedSize} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
      {children && <span className="min-w-0">{children}</span>}
    </button>
  );
}
