import React, { useEffect } from 'react';
import { X, Skull, Moon } from 'lucide-react';
import ClawMarks from './ClawMarks';
import WolfHead from './WolfHead';
import IconButton from './IconButton';

export default function GothicModalContainer({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon = null,
  iconColor = 'text-rose-500',
  useWolfHeadIcon = false,
  children,
  maxWidth = 'max-w-xl',
  showClawMarks = true,
  showWolfWatermark = true
}) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm animate-fade-in modal-safe-overlay">
      {/* Outer Glow & Shadow Container */}
      <div 
        className={`grimoire-book relative flex max-h-full w-full ${maxWidth} flex-col overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Chi tiết'}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Werewolf Head Ghost Watermark in Background */}
        {showWolfWatermark && (
          <div className="absolute -bottom-10 -right-8 opacity-[0.08] pointer-events-none select-none rotate-6">
            <WolfHead size={240} eyeGlow={false} />
          </div>
        )}

        {/* Top Header Bar */}
        <div className="relative z-10 px-5 pt-4 pb-3.5 border-b border-[#2d2629] flex shrink-0 items-start justify-between gap-3 bg-[#1a1512]/90">
          <div className="flex items-center gap-3">
            {useWolfHeadIcon ? (
              <div className="w-10 h-10 rounded-[6px] bg-[#241614] border border-[#8a6d43]/80 flex items-center justify-center shrink-0 p-1">
                <WolfHead size={30} eyeGlow={false} />
              </div>
            ) : Icon ? (
              <div className="w-10 h-10 rounded-[6px] bg-[#241614] border border-[#8a6d43]/80 flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${iconColor}`} />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-[6px] bg-[#241614] border border-[#8a6d43]/80 flex items-center justify-center shrink-0 p-1">
                <WolfHead size={30} eyeGlow={false} />
              </div>
            )}

            <div>
              <h3 className="font-cinzel font-bold text-lg sm:text-xl text-[#ebe4d8] tracking-wider">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[#c59b5f]/80 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {onClose && (
            <IconButton
              icon={X}
              onClick={onClose}
              label="Đóng"
              variant="solid"
              size="sm"
            />
          )}
        </div>

        {/* Body Content */}
        <div className="relative z-10 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 text-slate-200">
          {children}
        </div>
      </div>
    </div>
  );
}
