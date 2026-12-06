import React from 'react';

/**
 * Icon-only button with a 44px minimum touch target.
 */
export default function IconButton({
  icon: Icon,
  label, // Mandatory for accessibility (aria-label & title)
  variant = 'ghost', // 'ghost', 'solid', 'danger', 'gold'
  size = 'md', // 'sm', 'md', 'lg' set the icon scale
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  ...props
}) {
  if (!label) {
    console.warn('IconButton requires a descriptive "label" prop for accessibility.');
  }

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const iconSizeClass = iconSizes[size] || iconSizes.md;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      title={label}
      data-button-variant={variant}
      className={`grimoire-button inline-flex items-center justify-center min-w-11 min-h-11 shrink-0 touch-manipulation ${className}`}
      {...props}
    >
      {Icon && <Icon className={`${iconSizeClass} shrink-0`} aria-hidden="true" />}
    </button>
  );
}
