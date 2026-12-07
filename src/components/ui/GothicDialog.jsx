import React from 'react';
import { Skull, AlertTriangle, AlertCircle, HeartCrack, Flame, Check, X, ShieldAlert } from 'lucide-react';
import GothicModalContainer from './GothicModalContainer';
import GothicButton from './GothicButton';
import WolfHead from './WolfHead';

/**
 * Gothic Alert & Confirm Dialog Component
 * Thay thế hoàn toàn alert() và confirm() mặc định của browser
 * Giao diện Dark Horror Werewolf với biểu tượng Đầu Chó Sói và vết móng vuốt cào rách đỏ máu
 */
export default function GothicDialog({
  isOpen,
  onClose,
  type = 'confirm', // 'confirm' | 'alert'
  variant = 'blood', // 'blood' | 'warning' | 'tragedy' | 'info'
  title = 'XÁC NHẬN HÀNH ĐỘNG',
  message = '',
  confirmText = 'Xác Nhận 🩸',
  cancelText = 'Hủy Bỏ / Quay Lại',
  useWolfHeadIcon = true,
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

  const handleConfirm = () => {
    if (onClose) onClose();
    if (onConfirm) onConfirm();
  };

  const handleCancel = () => {
    if (onClose) onClose();
    if (onCancel) onCancel();
  };

  // Determine icon & header style based on variant
  const getVariantConfig = () => {
    switch (variant) {
      case 'tragedy':
        return {
          icon: HeartCrack,
          iconColor: 'text-pink-400',
          titleColor: 'text-pink-200'
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          iconColor: 'text-amber-400',
          titleColor: 'text-amber-200'
        };
      case 'info':
        return {
          icon: ShieldAlert,
          iconColor: 'text-[#c59b5f]',
          titleColor: 'text-[#e8cfa8]'
        };
      case 'cyan':
        return {
          icon: ShieldAlert,
          iconColor: 'text-[#c59b5f]',
          titleColor: 'text-[#e8cfa8]'
        };
      case 'blood':
      default:
        return {
          icon: Skull,
          iconColor: 'text-rose-500',
          titleColor: 'text-rose-100'
        };
    }
  };

  const config = getVariantConfig();

  return (
    <GothicModalContainer
      isOpen={isOpen}
      onClose={handleCancel}
      title={title}
      icon={useWolfHeadIcon ? null : config.icon}
      useWolfHeadIcon={useWolfHeadIcon}
      iconColor={config.iconColor}
      maxWidth="max-w-md"
      showClawMarks={true}
      showWolfWatermark={true}
    >
      <div className="space-y-5 relative">
        {/* Message Content with Internal Wolf Glow */}
        <div className="gothic-dialog-message relative p-4 rounded-[3px] border text-sm leading-relaxed text-[#e6d5b8] whitespace-pre-line overflow-hidden">
          {/* Subtle Wolf Head Watermark behind text */}
          <div className="absolute -bottom-6 -right-6 opacity-[0.12] pointer-events-none select-none">
            <WolfHead size={140} eyeGlow={true} />
          </div>

          <div className="relative z-10 font-medium">
            {message}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="gothic-dialog-actions grid grid-cols-2 items-stretch gap-3 pt-2">
          {type === 'confirm' && (
            <GothicButton
              variant="dark"
              size="md"
              onClick={handleCancel}
              className="gothic-dialog-action gothic-dialog-action--cancel"
            >
              <X className="w-4 h-4 mr-1 inline" />
              <span>{cancelText}</span>
            </GothicButton>
          )}

          <GothicButton
            variant={variant === 'blood' ? 'blood' : variant === 'tragedy' ? 'blood' : variant === 'cyan' ? 'cyan' : 'witch'}
            size="md"
            onClick={handleConfirm}
            className="gothic-dialog-action gothic-dialog-action--confirm"
          >
            <Check className="w-4 h-4 mr-1 inline" />
            <span>{confirmText}</span>
          </GothicButton>
        </div>
      </div>
    </GothicModalContainer>
  );
}
