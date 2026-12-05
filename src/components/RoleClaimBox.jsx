import React, { useState, useEffect, useRef } from 'react';
import { UserCheck, Sparkles, Skull, Check, AlertCircle, HelpCircle, SkipForward, Lock, ChevronLeft, ChevronRight } from 'lucide-react';
import GothicButton from './ui/GothicButton';
import WolfIcon from './ui/WolfIcon';
import { getPlayerRole, isWolfPlayer as checkWolfPlayer, WOLF_ROLE_IDS } from '../utils/roleUtils';

export default function RoleClaimBox({
  currentRole,
  players,
  deckRoleIds = [],
  onAssignRole,
  onAssignRoleToMultiple,
  onSkipRole,
  isWolfStep,
  isWolfPlayer
}) {
  const [selectedWolfIds, setSelectedWolfIds] = useState([]);
  const [viewMode, setViewMode] = useState('matrix'); // 'matrix' | 'slider'
  const [slidePage, setSlidePage] = useState(0);

  const isSisters = currentRole?.id === 'hai-chi-em';
  const isBrothers = currentRole?.id === 'ba-anh-em';
  const isWolfBrothers = currentRole?.id === 'anh-em-soi';
  const isMultiAssign = isWolfStep || isSisters || isBrothers || isWolfBrothers;

  // Calculate capacity: Wolves configured by deck; Hai Chị Em is 2; Ba Anh Em is 3; Anh Em Sói is 2
  const targetCapacity = isWolfStep
    ? (deckRoleIds.filter(id => WOLF_ROLE_IDS.includes(id)).length || 2)
    : isSisters
    ? 2
    : isBrothers
    ? 3
    : isWolfBrothers
    ? 2
    : 1;

  const hasCursedInDeck = deckRoleIds.some(id => ['soi-quy', 'nguoi-cha-cua-soi', 'soi-nguyen'].includes(id));

  const pageSize = 6;
  const totalPages = Math.ceil(players.length / pageSize);

  const scrollSlider = (direction) => {
    if (direction === 'prev') {
      setSlidePage(prev => Math.max(0, prev - 1));
    } else {
      setSlidePage(prev => Math.min(totalPages - 1, prev + 1));
    }
  };

  // Initialize selected players from already assigned players if any
  useEffect(() => {
    if (isMultiAssign) {
      const existingHolders = isWolfStep
        ? players.filter(p => isWolfPlayer(p)).map(p => p.id)
        : players.filter(p => (p.currentRoleId || p.roleId) === currentRole?.id).map(p => p.id);
      if (existingHolders.length > 0 && selectedWolfIds.length === 0) {
        setSelectedWolfIds(existingHolders);
      }
    }
  }, [isWolfStep, currentRole?.id]);

  if (!currentRole) return null;

  // Handles single tap assignment (for single-seat roles)
  const handleSingleAssign = (playerId) => {
    onAssignRole(playerId, currentRole);
  };

  // Toggle player selection with strict rules
  const toggleMultiSelection = (playerId) => {
    const target = players.find(p => p.id === playerId);
    if (!target) return;

    const targetCurrentId = target.currentRoleId || target.roleId;
    const isTargetAlreadyThisRole = isWolfStep
      ? isWolfPlayer(target)
      : targetCurrentId === currentRole.id;

    // Strict Rule: Players who already have other roles CANNOT be selected
    if (targetCurrentId && !isTargetAlreadyThisRole) {
      return;
    }

    setSelectedWolfIds(prev => {
      if (prev.includes(playerId)) {
        return prev.filter(id => id !== playerId);
      }
      // Strict limit: Cannot select more than targetCapacity
      if (prev.length >= targetCapacity) {
        return prev;
      }
      return [...prev, playerId];
    });
  };

  // Confirm multiple assignment
  const handleConfirmMulti = () => {
    if (selectedWolfIds.length === 0 || selectedWolfIds.length > targetCapacity) return;
    if (onAssignRoleToMultiple) {
      onAssignRoleToMultiple(selectedWolfIds, currentRole);
    } else {
      selectedWolfIds.forEach(id => onAssignRole(id, currentRole));
    }
  };

  const renderSeatCard = (p) => {
    const pCurrentId = p.currentRoleId || p.roleId;
    const hasRole = Boolean(pCurrentId);
    const isWolf = isWolfPlayer(p);
    const isCurrentSelected = selectedWolfIds.includes(p.id);
    const isAlreadyAssignedRole = isWolfStep ? isWolf : pCurrentId === currentRole.id;
    const hasOtherRole = hasRole && !isAlreadyAssignedRole;
    const isMaxReached = selectedWolfIds.length >= targetCapacity;
    const isSlotLocked = isMaxReached && !isCurrentSelected && !isAlreadyAssignedRole;
    const isFirstSelectedWolf = isWolfStep && isCurrentSelected && selectedWolfIds[0] === p.id && hasCursedInDeck;

    if (isMultiAssign) {
      const isDisabled = hasOtherRole || isSlotLocked;

      return (
        <button
          key={p.id}
          type="button"
          disabled={isDisabled && !isCurrentSelected && !isAlreadyAssignedRole}
          onClick={() => toggleMultiSelection(p.id)}
          className={`p-2 rounded-[3px] border text-left transition-all duration-75 select-none touch-manipulation active:scale-95 cursor-pointer flex flex-col justify-between min-h-[64px] sm:min-h-[72px] relative overflow-hidden ${
            isCurrentSelected || isAlreadyAssignedRole
              ? isWolfStep
                ? isFirstSelectedWolf
                  ? 'bg-[#3d1115] border-[#c59b5f] text-[#efe2c9] ring-1 ring-[#c59b5f]'
                  : 'bg-[#3d1115] border-[#8c272e] text-[#f7d5d8] ring-1 ring-[#8c272e]'
                : 'bg-[#2a2016] border-[#c59b5f] text-[#efe2c9] ring-1 ring-[#c59b5f]'
              : hasOtherRole
              ? 'opacity-30 cursor-not-allowed bg-[#14110f] border-[#2c2218] text-[#6b5335]'
              : isSlotLocked
              ? 'opacity-50 cursor-not-allowed bg-[#14110f] border-[#3d2e20] text-[#8c785c]'
              : 'bg-[#1a1410] hover:bg-[#2a2016] border-[#4a392a] hover:border-[#c59b5f] text-[#e6d5b8] shadow-sm'
          }`}
        >
          {/* Top seat bar indicator */}
          <div className={`w-6 h-0.5 rounded-full mb-1 ${
            isCurrentSelected || isAlreadyAssignedRole
              ? isWolfStep
                ? isFirstSelectedWolf ? 'bg-[#c59b5f]' : 'bg-[#e5a9ad]'
                : 'bg-[#c59b5f]'
              : 'bg-[#4a392a]'
          }`}></div>

          {/* Seat Header: Seat Number + Status Icon */}
          <div className="flex items-center justify-between w-full">
            <span className={`font-mono font-black text-xs sm:text-sm ${
              isCurrentSelected || isAlreadyAssignedRole
                ? 'text-white'
                : hasOtherRole
                ? 'text-slate-600'
                : 'text-slate-300'
            }`}>
              #{p.id}
            </span>

            {(isCurrentSelected || isAlreadyAssignedRole) ? (
              isWolfStep ? (
                isFirstSelectedWolf ? (
                  <span className="text-xs">🔮</span>
                ) : (
                  <Skull className="w-3.5 h-3.5 text-rose-400 fill-rose-500 animate-pulse" />
                )
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#c59b5f]" />
              )
            ) : hasOtherRole ? (
              <Lock className="w-3 h-3 text-slate-600" />
            ) : null}
          </div>

          {/* Player Name */}
          <div className="font-bold text-xs truncate w-full mt-0.5">
            <span className={
              isCurrentSelected || isAlreadyAssignedRole
                ? 'text-white font-black'
                : hasOtherRole
                ? 'text-slate-500'
                : 'text-slate-200'
            }>
              {p.name}
            </span>
          </div>

          {/* Role or Action hint */}
          <div className="text-[9px] truncate w-full mt-0.5">
            {hasOtherRole ? (
              <span className="text-slate-500">Đã có vai</span>
            ) : (isCurrentSelected || isAlreadyAssignedRole) ? (
              isWolfStep ? (
                isFirstSelectedWolf ? (
                  <span className="text-[#f0d6ab] font-bold">🔮 Sói Nguyền</span>
                ) : (
                  <span className="text-[#e5a9ad] font-bold flex items-center gap-0.5"><WolfIcon className="w-2.5 h-2.5 inline" /> Sói Thường</span>
                )
              ) : isSisters ? (
                <span className="text-[#e8cfa8] font-bold">👭 Chị Em</span>
              ) : (
                <span className="text-[#e8cfa8] font-bold">👬 Anh Em</span>
              )
            ) : isSlotLocked ? (
              <span className="text-slate-500">Đã đủ {targetCapacity}</span>
            ) : (
              <span className="text-slate-500">Chưa có vai</span>
            )}
          </div>
        </button>
      );
    }

    // Single role assignment
    const isHoldingCurrent = pCurrentId === currentRole.id;
    const isHoldingOther = hasRole && !isHoldingCurrent;

    return (
      <button
        key={p.id}
        type="button"
        disabled={isHoldingOther}
        onClick={() => handleSingleAssign(p.id)}
        className={`p-2 rounded-[3px] border text-left transition-all duration-75 select-none touch-manipulation active:scale-95 cursor-pointer flex flex-col justify-between min-h-[64px] sm:min-h-[72px] relative overflow-hidden ${
          isHoldingCurrent
            ? 'bg-[#2a2016] border-[#c59b5f] text-[#efe2c9] ring-1 ring-[#c59b5f]'
            : isHoldingOther
            ? 'opacity-30 cursor-not-allowed bg-[#14110f] border-[#2c2218] text-[#6b5335]'
            : 'bg-[#1a1410] hover:bg-[#2a2016] border-[#4a392a] hover:border-[#c59b5f] text-[#e6d5b8] shadow-sm'
        }`}
      >
        <div className={`w-6 h-0.5 rounded-full mb-1 ${
          isHoldingCurrent ? 'bg-[#c59b5f]' : 'bg-[#4a392a]'
        }`}></div>

        <div className="flex items-center justify-between w-full">
          <span className={`font-mono font-black text-xs sm:text-sm ${
            isHoldingCurrent ? 'text-[#efe2c9]' : isHoldingOther ? 'text-[#6b5335]' : 'text-[#d6c4a8]'
          }`}>
            #{p.id}
          </span>
          {isHoldingCurrent ? (
            <Check className="w-3.5 h-3.5 text-[#c59b5f]" />
          ) : isHoldingOther ? (
            <Lock className="w-3 h-3 text-[#6b5335]" />
          ) : null}
        </div>

        <div className="font-bold text-xs truncate w-full mt-0.5">
          <span className={isHoldingCurrent ? 'text-[#efe2c9] font-black' : isHoldingOther ? 'text-[#8c785c]' : 'text-[#e6d5b8]'}>
            {p.name}
          </span>
        </div>

        <div className="text-[9px] truncate w-full mt-0.5">
          {isHoldingCurrent ? (
            <span className="text-[#c59b5f] font-bold">✓ Giữ vai này</span>
          ) : isHoldingOther ? (
            <span className="text-[#8c785c]">Đã có vai</span>
          ) : (
            <span className="text-[#8c785c]">Chưa có vai</span>
          )}
        </div>
      </button>
    );
  };

  return (
    <div className={`p-4 sm:p-5 rounded-[4px] border-2 shadow-xl animate-fade-in mb-4 ${
      isWolfStep
        ? 'bg-[#290b0f] border-[#7c1d23]'
        : 'bg-[#161311] border-[#8a6d43]'
    }`}>
      {/* Header Prompt */}
      <div className="space-y-2 mb-3 text-center sm:text-left">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-[3px] flex items-center justify-center font-bold text-sm border ${
              isWolfStep
                ? 'bg-[#3d1115] border-[#8c272e] text-[#f0b9bd]'
                : 'bg-[#2a2016] border-[#c59b5f] text-[#e8cfa8]'
            }`}>
              {isWolfStep ? <Skull className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            </div>
            <div>
              <span className={`text-[10px] uppercase font-black tracking-widest ${
                isWolfStep ? 'text-[#e5a9ad]' : 'text-[#c59b5f]'
              }`}>
                Bước Nhận Diện Danh Tính (Lần Đầu Gọi)
              </span>
              <h3 className="text-base sm:text-xl font-black font-cinzel text-[#efe2c9]">
                {isWolfStep 
                  ? 'CHỌN NHỮNG NGƯỜI MỞ MẮT NHẬN MA SÓI' 
                  : `AI TRONG VÒNG TRÒN LÀ ${currentRole.name.toUpperCase()}?`}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isWolfStep && onSkipRole && (
              <button
                type="button"
                onClick={() => onSkipRole(currentRole.id)}
                className="text-xs px-2.5 py-1 rounded-[3px] border border-[#6b5335] bg-[#1a1410] hover:bg-[#2a2016] text-[#d6c4a8] hover:text-[#efe2c9] transition-all flex items-center gap-1 cursor-pointer"
                title="Bỏ qua nếu vai này không có trong làng hoặc không ai giơ tay"
              >
                <SkipForward className="w-3 h-3" />
                <span>Bỏ qua vai</span>
              </button>
            )}

            {isMultiAssign ? (
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                isWolfStep 
                  ? 'bg-[#3d1115] border-[#8c272e] text-[#f0b9bd]' 
                  : 'bg-[#2a2016] border-[#c59b5f] text-[#e8cfa8]'
              }`}>
                Đã chọn: <strong className="text-[#efe2c9] text-xs">{selectedWolfIds.length}</strong> / {targetCapacity} {isWolfStep ? 'Sói' : 'Người'}
              </span>
            ) : null}
          </div>
        </div>

        {/* Tip for Cursed Wolf */}
        {isWolfStep && hasCursedInDeck && (
          <div className="text-[11px] text-[#e8cfa8] font-medium bg-[#2a2016] border border-[#8a6d43] rounded-[3px] px-2.5 py-1.5 flex items-center gap-1.5 shadow-sm">
            <span className="text-sm">🔮</span>
            <span>Bộ bài có Sói Nguyền: <strong>Người được chọn đầu tiên (#1)</strong> sẽ giữ vai <strong>Sói Nguyền</strong>.</span>
          </div>
        )}
      </div>

      {/* TOP SUMMARY BOX: CHOSEN PLAYERS HIGHLIGHT (FOR MULTI-ASSIGN ROLES) */}
      {isMultiAssign && (
        <div className={`p-3 sm:p-4 rounded-[4px] border shadow-md mb-3.5 space-y-2 ${
          isWolfStep
            ? 'bg-[#1f080b] border-[#8c272e]'
            : 'bg-[#1a1410] border-[#8a6d43]'
        }`}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={`uppercase tracking-wider flex items-center gap-1.5 font-cinzel ${
              isWolfStep ? 'text-[#f0b9bd]' : 'text-[#e8cfa8]'
            }`}>
              {isWolfStep ? <Skull className="w-3.5 h-3.5 text-[#e5a9ad]" /> : <Sparkles className="w-3.5 h-3.5 text-[#c59b5f]" />}
              <span>
                {isWolfStep
                  ? `Danh Sách Ma Sói Đã Chọn (${selectedWolfIds.length}/${targetCapacity}):`
                  : isSisters
                  ? `Danh Sách Hai Chị Em Đã Chọn (${selectedWolfIds.length}/${targetCapacity}):`
                  : `Danh Sách Ba Anh Em Đã Chọn (${selectedWolfIds.length}/${targetCapacity}):`}
              </span>
            </span>
            {selectedWolfIds.length === targetCapacity && (
              <span className="text-emerald-400 font-bold flex items-center gap-1 animate-pulse">
                ✓ Đã chọn đủ {targetCapacity} người
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {Array.from({ length: targetCapacity }).map((_, idx) => {
              const targetId = selectedWolfIds[idx];
              const targetPlayer = targetId ? players.find(p => p.id === targetId) : null;
              const isCursedSlot = isWolfStep && idx === 0 && hasCursedInDeck;

              return (
                <div
                  key={idx}
                  className={`p-2 sm:p-2.5 rounded-[3px] border text-center transition-all ${
                    targetPlayer
                      ? isWolfStep
                        ? isCursedSlot
                          ? 'bg-[#2a2016] border-[#c59b5f] text-[#efe2c9]'
                          : 'bg-[#3d1115] border-[#8c272e] text-[#f7d5d8]'
                        : 'bg-[#2a2016] border-[#c59b5f] text-[#efe2c9]'
                      : 'bg-[#14110f] border-dashed border-[#4a392a] text-[#8c785c]'
                  }`}
                >
                  <div className={`text-[10px] uppercase font-bold tracking-wider ${
                    isWolfStep 
                      ? (isCursedSlot ? 'text-[#f0d6ab]' : 'text-[#e5a9ad]')
                      : 'text-[#c59b5f]'
                  }`}>
                    {isWolfStep 
                      ? (isCursedSlot ? '🔮 Sói Nguyền' : `🐺 Sói ${idx + 1}`)
                      : isSisters
                      ? `👭 Chị Em ${idx + 1}`
                      : `👬 Anh Em ${idx + 1}`}
                  </div>
                  <div className="font-black text-sm truncate mt-0.5">
                    {targetPlayer ? targetPlayer.name : '— Chưa chọn —'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {targetPlayer ? `Ghế #${targetPlayer.id}` : `Trống`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Control Switcher Bar: Theatre Matrix vs Slider */}
      <div className="flex items-center justify-between gap-2 text-xs mb-2.5">
        <span className="text-[11px] text-slate-400 uppercase font-black tracking-wider flex items-center gap-1.5">
          <span>Ghế Ngồi: {isMultiAssign ? `${selectedWolfIds.length}/${targetCapacity}` : '1'} đã chọn</span>
        </span>

        <div className="flex items-center gap-1 bg-black/60 p-0.5 rounded-lg border border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('matrix')}
            className={`hit-44 px-2.5 py-1 rounded text-caption font-bold transition-all cursor-pointer ${
              viewMode === 'matrix'
                ? isWolfStep ? 'bg-[#7c1d23] border border-[#c59b5f] text-[#efe2c9]' : 'bg-[#2a2016] border border-[#c59b5f] text-[#efe2c9]'
                : 'text-[#a89070] hover:text-[#efe2c9]'
            }`}
          >
            Ma Trận Ghế
          </button>
          <button
            type="button"
            onClick={() => setViewMode('slider')}
            className={`hit-44 px-2.5 py-1 rounded text-caption font-bold transition-all cursor-pointer ${
              viewMode === 'slider'
                ? isWolfStep ? 'bg-[#7c1d23] border border-[#c59b5f] text-[#efe2c9]' : 'bg-[#2a2016] border border-[#c59b5f] text-[#efe2c9]'
                : 'text-[#a89070] hover:text-[#efe2c9]'
            }`}
          >
            Thanh Trượt (Slider)
          </button>
        </div>
      </div>

      {/* MODE 1: THEATRE SEAT MATRIX */}
      {viewMode === 'matrix' && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2 animate-fade-in">
          {players.map(p => renderSeatCard(p))}
        </div>
      )}

      {/* MODE 2: HORIZONTAL SLIDER */}
      {viewMode === 'slider' && (
        <div className="space-y-2 animate-fade-in">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {players
              .slice(slidePage * pageSize, (slidePage + 1) * pageSize)
              .map(p => renderSeatCard(p))}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              disabled={slidePage === 0}
              onClick={() => scrollSlider('prev')}
              className="hit-44 px-3 py-1.5 rounded-lg bg-black/50 border border-slate-800 disabled:opacity-30 text-slate-300 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Trước
            </button>
            <span className="text-[11px] text-slate-400 font-mono">
              Trang {slidePage + 1}/{totalPages} ({players.length} ghế)
            </span>
            <button
              type="button"
              disabled={slidePage >= totalPages - 1}
              onClick={() => scrollSlider('next')}
              className="hit-44 px-3 py-1.5 rounded-lg bg-black/50 border border-slate-800 disabled:opacity-30 text-slate-300 flex items-center gap-1 cursor-pointer"
            >
              Sau <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Confirm Action Footer for Multi-assign (Wolves, Hai Chị Em, Ba Anh Em) */}
      {isMultiAssign && (
        <div className={`mt-3.5 pt-3 border-t flex items-center justify-between gap-2 ${
          isWolfStep ? 'border-[#7c1d23]' : 'border-[#4a392a]'
        }`}>
          {selectedWolfIds.length > 0 ? (
            <button
              type="button"
              onClick={() => setSelectedWolfIds([])}
              className={`hit-44 text-caption underline font-medium cursor-pointer ${
                isWolfStep ? 'text-[#a89070] hover:text-[#f0b9bd]' : 'text-[#a89070] hover:text-[#c59b5f]'
              }`}
            >
              ✕ Xóa chọn lại
            </button>
          ) : (
            <div className="text-xs text-slate-500">
              {isWolfStep ? 'Chưa chọn Ma Sói' : isSisters ? 'Chưa chọn 2 Chị Em' : isWolfBrothers ? 'Chưa chọn 2 Anh Em Sói' : 'Chưa chọn 3 Anh Em'}
            </div>
          )}

          <GothicButton
            variant={isWolfStep || isWolfBrothers ? 'blood' : 'witch'}
            size="md"
            disabled={selectedWolfIds.length !== targetCapacity}
            onClick={handleConfirmMulti}
            className="shadow-xl"
          >
            <Check className="w-4 h-4 mr-1 inline" />
            <span>
              {isWolfStep
                ? `Xác Nhận (${selectedWolfIds.length}/${targetCapacity}) Sói ✓`
                : isSisters
                ? `Xác Nhận (${selectedWolfIds.length}/2) Hai Chị Em ✓`
                : isWolfBrothers
                ? `Xác Nhận (${selectedWolfIds.length}/2) Anh Em Sói ✓`
                : `Xác Nhận (${selectedWolfIds.length}/3) Ba Anh Em ✓`}
            </span>
          </GothicButton>
        </div>
      )}
    </div>
  );
}

