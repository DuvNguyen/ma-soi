import React from 'react';
import { ChevronLeft, ChevronRight, Check, AlertTriangle, Skull } from 'lucide-react';
import GothicButton from '../ui/GothicButton';

export default function NightStickyFooter({
  safeStepIdx,
  isWolfStep,
  stepValidation,
  onPrevStep,
  onNextStep
}) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 -mb-4 sm:-mx-6 sm:-mb-6 p-2.5 sm:p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-[#12100e]/95 backdrop-blur-md border-t-2 border-[#8a6d43]/70 shadow-[0_-6px_20px_rgba(0,0,0,0.85)] flex items-center justify-between gap-2">
      <GothicButton
        variant="secondary"
        size="md"
        disabled={safeStepIdx === 0}
        onClick={onPrevStep}
        icon={ChevronLeft}
        aria-label="Bước trước"
        className="h-11 px-3 text-caption shrink-0"
      >
        <span className="hidden sm:inline">Bước Trước</span>
      </GothicButton>

      {/* Validation Feedback in Middle */}
      <div className="flex-1 text-center truncate px-1 sm:px-2" aria-live="polite">
        {stepValidation.isDeadRole ? (
          <span className="text-[11px] text-rose-300 font-semibold flex items-center justify-center gap-1 truncate">
            <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0 inline" />
            <span className="truncate">{stepValidation.shortMessage || 'Người giữ vai đã chết'}</span>
          </span>
        ) : !stepValidation.isValid ? (
          <span className="text-[11px] text-amber-300 font-bold flex items-center justify-center gap-1 truncate" title={stepValidation.message}>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 inline" />
            <span className="truncate">{stepValidation.shortMessage || stepValidation.message}</span>
          </span>
        ) : (
          <span className="text-caption text-ink font-semibold flex items-center justify-center gap-1 truncate" title={stepValidation.message}>
            <Check className="w-3.5 h-3.5 text-village shrink-0 inline" />
            <span className="truncate">{stepValidation.shortMessage || stepValidation.message || 'Sẵn sàng tiếp tục'}</span>
          </span>
        )}
      </div>

      <GothicButton
        variant={isWolfStep ? 'blood' : 'primary'}
        size="md"
        disabled={!stepValidation.isValid}
        onClick={() => onNextStep(false)}
        aria-label="Đi ngủ (chuyển bước)"
        className="h-11 px-4 text-body font-black shrink-0 shadow-lg"
      >
        <span className="truncate">Đi Ngủ 💤</span>
        <ChevronRight className="w-4 h-4 ml-0.5 inline shrink-0" />
      </GothicButton>
    </div>
  );
}
