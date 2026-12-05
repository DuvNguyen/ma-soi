import React, { useState, useEffect } from 'react';
import { UserCheck, AlertTriangle, AlertCircle, RefreshCw, ChevronDown, ChevronUp, Skull, ShieldCheck, X, SkipForward } from 'lucide-react';
import { getRoleCapacity } from '../utils/deckUtils';
import { getPlayerRole, WOLF_ROLE_IDS, matchesSearch, removeVietnameseTones } from '../utils/roleUtils';
import SearchInput from './ui/SearchInput';
import { useGothicDialog } from '../context/GothicDialogContext';

export default function RoleHolderBanner({
  currentRole,
  players,
  deckRoleIds = [],
  onAssignRole,
  onSkipRole,
  isWolfStep,
  isWolfPlayer
}) {
  const { showConfirm } = useGothicDialog();
  // Check if someone was cursed into a werewolf from this role
  const cursedHolder = !isWolfStep && players.find(p => p.isCursedWolf && p.originalRoleId === currentRole?.id);

  // For wolf pack step: show all living wolves
  const holders = isWolfStep 
    ? players.filter(p => isWolfPlayer(p))
    : players.filter(p => (p.currentRoleId || p.roleId) === currentRole?.id);

  const hasHolders = holders.length > 0;
  const isRoleCursedOut = Boolean(cursedHolder) && !hasHolders;
  
  // MẶC ĐỊNH: Nếu chưa có ai giữ vai và vai chưa bị loại do nguyền thì TỰ ĐỘNG MỞ SẴN lưới gán vai
  const [showAssignDropdown, setShowAssignDropdown] = useState(!hasHolders && !isRoleCursedOut);
  const [searchQuery, setSearchQuery] = useState('');

  // Khi chuyển sang vai mới, tự động mở nếu chưa có ai giữ vai và chưa bị loại
  useEffect(() => {
    setShowAssignDropdown(!hasHolders && !isRoleCursedOut);
    setSearchQuery('');
  }, [currentRole?.id, isRoleCursedOut]);

  if (!currentRole) return null;

  const capacity = isWolfStep 
    ? (deckRoleIds.filter(id => WOLF_ROLE_IDS.includes(id)).length || 2)
    : getRoleCapacity(currentRole.id, deckRoleIds);

  const aliveHolders = holders.filter(p => p.isAlive);
  const allDead = hasHolders && aliveHolders.length === 0;
  const isOverCapacity = !isWolfStep && holders.length > capacity;

  return (
    <div className={`p-2 sm:p-2.5 rounded-[6px] border transition-all mb-2.5 sm:mb-3 ${
      isRoleCursedOut
        ? 'bg-[#240a0d] border-[#8b1e24] text-[#f5c2c7]'
        : isOverCapacity
        ? 'bg-[#240a0d] border-[#9f1d28] text-[#f5c2c7]'
        : allDead
        ? 'bg-[#1c0c0e] border-[#7c1d23] text-[#f3b5bc]'
        : !hasHolders && !isWolfStep
        ? 'bg-[#1a140e] border-[#8a6d43] text-[#e8d8be]'
        : 'bg-[#161311] border-[#5c4938] text-[#ebe4d8]'
    }`}>
      {/* Compact 1-Row Responsive Bar */}
      <div className="flex items-center justify-between gap-2">
        {/* Left: Role identification info */}
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-[4px] flex items-center justify-center font-bold text-xs shrink-0 border ${
            isRoleCursedOut || isOverCapacity || allDead
              ? 'bg-[#4a1016] border-[#8b1e24] text-[#f5c2c7]'
              : !hasHolders && !isWolfStep
              ? 'bg-[#2c2218] border-[#8a6d43] text-[#c59b5f]'
              : 'bg-[#2c2218] border-[#8a6d43] text-[#e8d8be]'
          }`}>
            {isRoleCursedOut ? <span>🔮</span> : allDead ? <Skull className="w-4 h-4 text-[#f3b5bc]" /> : isOverCapacity ? <AlertTriangle className="w-4 h-4 text-[#f5c2c7]" /> : <UserCheck className="w-4 h-4 text-[#c59b5f]" />}
          </div>

          <div className="min-w-0 flex items-center flex-wrap gap-1.5">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 shrink-0">
              {isWolfStep ? 'Bầy Sói:' : isRoleCursedOut ? 'Vai bị loại:' : 'Giữ vai:'}
            </span>

            {isRoleCursedOut ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-lg border bg-[#332412] text-[#efe2c9] border-[#c59b5f] shadow-sm">
                <span>{cursedHolder.name} (#{cursedHolder.id})</span>
                <span className="text-[10px] text-rose-300 font-semibold shrink-0">
                  ● {cursedHolder.isAlive ? 'Đã hóa Sói 🐺🔮' : 'Hóa Sói & Đã chết ✕'}
                </span>
              </span>
            ) : hasHolders ? (
              holders.map(p => (
                <span
                  key={p.id}
                  className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-lg border truncate ${
                    p.isAlive
                      ? isWolfStep || isWolfPlayer(p)
                        ? 'bg-[#4a1016] text-[#f5c2c7] border-[#8b1e24]'
                        : 'bg-[#2c2218] text-[#f3e7d3] border-[#c59b5f]'
                      : 'bg-[#1a1614] text-[#9e9389] border-[#2d2629] line-through'
                  }`}
                >
                  <span className="truncate">{p.name} (#{p.id})</span>
                  {p.isAlive ? (
                    <span className="text-[9px] text-emerald-400 font-normal shrink-0">● Sống</span>
                  ) : (
                    <span className="text-[9px] text-rose-400 font-normal shrink-0">✕ Chết</span>
                  )}
                </span>
              ))
            ) : (
              <span className="text-xs font-medium text-amber-400 italic">
                Chưa xác định
              </span>
            )}

            {/* Capacity Pill */}
            {!isRoleCursedOut && (
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border shrink-0 ${
                isOverCapacity
                  ? 'bg-rose-950 border-rose-500 text-rose-300 font-bold'
                  : 'bg-black/40 border-slate-800 text-slate-400'
              }`} title="Số người giữ vai / Tối đa theo bộ bài">
                {holders.length - aliveHolders.length > 0
                  ? `${holders.length}/${capacity} (${aliveHolders.length} sống, ${holders.length - aliveHolders.length} đã chết)`
                  : `${holders.length}/${capacity}`}
              </span>
            )}
          </div>
        </div>

        {/* Right: Quick action buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!isWolfStep && isRoleCursedOut && (
            <span className="text-[10px] font-bold text-[#c59b5f] bg-[#2a2016] px-2 py-0.5 rounded border border-[#8a6d43] shadow-sm shrink-0">
              Trúng Lời Nguyền
            </span>
          )}

          {!isWolfStep && !hasHolders && !isRoleCursedOut && onSkipRole && (
            <button
              type="button"
              onClick={() => {
                showConfirm({
                  title: 'BỎ QUA VAI CHƯA GÁN?',
                  message: `Vai trò "${currentRole.name}" chưa được gán cho bất kỳ người chơi nào trong làng.\n\nBạn có chắc chắn muốn bỏ qua bước này không?`,
                  variant: 'warning',
                  confirmText: 'Bỏ Qua Vai Này',
                  cancelText: 'Quay Lại Gán Vai',
                  onConfirm: () => onSkipRole(currentRole.id)
                });
              }}
              className="text-xs px-2 py-1 rounded-xl border border-slate-700 bg-[#1a1410] hover:bg-[#2a2016] text-slate-400 hover:text-slate-200 transition-all flex items-center gap-1 cursor-pointer"
              title="Bỏ qua nếu vai này không có trong làng hoặc không ai giơ tay"
            >
              <SkipForward className="w-3 h-3" />
              <span className="hidden sm:inline">Bỏ qua</span>
            </button>
          )}

          {!isWolfStep && !isRoleCursedOut && !allDead && (
            <button
              type="button"
              onClick={() => setShowAssignDropdown(!showAssignDropdown)}
              className="text-xs font-bold px-2.5 py-1 rounded-[4px] border border-[#8a6d43] bg-[#2c2218] hover:bg-[#382b1e] text-[#f3e7d3] transition-all flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{hasHolders ? 'Đổi vai' : 'Gán vai'}</span>
              {showAssignDropdown ? <ChevronUp className="w-3 h-3 ml-0.5" /> : <ChevronDown className="w-3 h-3 ml-0.5" />}
            </button>
          )}

          {allDead && !isRoleCursedOut && (
            <span className="text-[10px] font-bold text-rose-300 bg-rose-950 px-2 py-0.5 rounded border border-rose-800 shrink-0">
              Đã chết
            </span>
          )}
        </div>
      </div>

      {isOverCapacity && (
        <div className="text-[11px] text-rose-300 font-bold mt-1.5 pt-1.5 border-t border-rose-900/60">
          ⚠️ Vượt giới hạn: Tối đa {capacity} người
        </div>
      )}

      {/* Quick Assign Dropdown Drawer */}
      {showAssignDropdown && !isWolfStep && (
        <div className="mt-3 pt-3 border-t border-slate-800 animate-fade-in space-y-2">
          <div className="text-xs text-slate-300 flex items-center justify-between gap-2">
            <span className="truncate">Người giữ vai <strong>{currentRole.name}</strong> ({holders.length}/{capacity}):</span>
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Tìm tên..."
              className="w-32 sm:w-44 shrink-0"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
            {players
              .filter(p => {
                if (!searchQuery) return true;
                const q = removeVietnameseTones(searchQuery);
                return matchesSearch(p.name, q) || String(p.id).includes(q);
              })
              .map(p => {
              const pCurrentId = p.currentRoleId || p.roleId;
              const isCursed = Boolean(p.isCursedWolf || pCurrentId === 'soi-bi-nguyen');
              const isCurrent = isCursed 
                ? p.originalRoleId === currentRole.id 
                : pCurrentId === currentRole.id;

              // Người bị Sói Nguyền lây nhiễm nhưng chưa gán vai gốc chức năng thì VẪN ĐƯỢC PHÉP gán vai chức năng này!
              const hasAssignedFunctionalOrig = isCursed && Boolean(
                p.originalRoleId && 
                p.originalRoleId !== 'dan-lang' && 
                p.originalRoleId !== 'dan-thuong' && 
                p.originalRoleId !== 'soi-bi-nguyen' && 
                p.originalRoleId !== 'soi-thuong'
              );
              const isCursedUnassigned = isCursed && !hasAssignedFunctionalOrig;
              const hasOtherRole = Boolean(!isCurrent && (isCursed ? !isCursedUnassigned : pCurrentId));
              const isWolf = isWolfPlayer(p);

              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={hasOtherRole}
                  onClick={() => {
                    onAssignRole(p.id, currentRole);
                    setSearchQuery('');
                    if (currentRole.id !== 'hai-chi-em' && currentRole.id !== 'ba-anh-em') {
                      setShowAssignDropdown(false);
                    }
                  }}
                  className={`p-2 rounded-[4px] text-xs font-semibold text-left border transition-all flex items-center justify-between gap-1.5 ${
                    isCurrent
                      ? 'bg-[#2c2218] text-[#f3e7d3] border-[#c59b5f] ring-1 ring-[#c59b5f]/60 cursor-pointer'
                      : hasOtherRole
                      ? 'bg-[#100e0c] border-[#241f1c] text-[#6e635a] opacity-45 cursor-not-allowed select-none'
                      : isCursedUnassigned
                      ? 'bg-[#240a0d] hover:bg-[#330e12] text-[#f5c2c7] border-[#8b1e24] cursor-pointer'
                      : isWolf
                      ? 'bg-[#1c090b] hover:bg-[#2a0d10] text-[#f3b5bc] border-[#6b1b22] cursor-pointer'
                      : 'bg-[#1a1613] hover:bg-[#26201b] text-[#e8d8be] border-[#3a2e22] hover:border-[#8a6d43] cursor-pointer'
                  }`}
                >
                  <div className="truncate min-w-0 flex-1">
                    <div className="font-bold truncate">{p.name}</div>
                    <div className="text-[10px] text-[#9e9389] truncate">
                      {isCurrent ? (
                        <span className="text-[#c59b5f] font-medium">
                          {p.isCursedWolf ? '🔮 Bị nguyền (vai gốc)' : '✓ Đang giữ vai này'}
                        </span>
                      ) : isCursedUnassigned ? (
                        <span className="text-[#f3b5bc] font-medium">🔮 Đã hóa Sói (chưa gán vai gốc)</span>
                      ) : hasOtherRole ? (
                        <span className="text-[#9e9389] font-medium">🔒 Đã là {getPlayerRole(p)?.name || pCurrentId}</span>
                      ) : (
                        <span className="text-[#8a7d70]">Chưa có vai</span>
                      )}
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="text-[10px] text-[#f3e7d3] bg-[#4a3519] px-1.5 py-0.5 rounded-[3px] border border-[#c59b5f] font-bold shrink-0">
                      Bỏ gán
                    </span>
                  ) : hasOtherRole ? (
                    <span className="text-[9px] text-[#6e635a] bg-[#14110f] px-1 py-0.5 rounded-[3px] border border-[#2d2629] shrink-0">
                      Đã có vai
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#f3e7d3] bg-[#2c2218] px-1.5 py-0.5 rounded-[3px] border border-[#8a6d43] shrink-0 font-bold">
                      Gán +
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
