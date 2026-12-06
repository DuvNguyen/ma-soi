import React, { useState } from 'react';
import {
  Sparkles, Heart, X, User, Swords, Search, History, Ghost, Flame, Star, HeartPulse, UserX
} from 'lucide-react';
import WolfIcon from '../ui/WolfIcon';
import { isWolfPlayer, getPlayerRole, matchesSearch, removeVietnameseTones } from '../../utils/roleUtils';
import { ROLES } from '../../data/roles';
import { useGothicDialog } from '../../context/GothicDialogContext';

export default function AssignRoleModalContent({
  player,
  role,
  players = [],
  alivePlayers = [],
  deckRoleIds = [],
  nightState,
  onClose,
  onSaveAction,
  onAssignRole,
  onRevivePlayer,
  onManualKillPlayer,
  onToggleHypnotized,
  onToggleSheriff,
  onOpenJourney
}) {
  const { showConfirm } = useGothicDialog();
  const [shadowHostSearch, setShadowHostSearch] = useState('');
  const [wildChildSearch, setWildChildSearch] = useState('');
  const [cupidSearch, setCupidSearch] = useState('');

  const targetPlayer = players.find(p => p.id === player?.id) || player;
  const targetCurrentRoleId = targetPlayer?.currentRoleId || targetPlayer?.roleId;
  const targetCurrentRole = targetPlayer ? getPlayerRole(targetPlayer) : null;

  // Fallback: nếu gọi không kèm player mà chỉ có role
  if (!targetPlayer && role) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3.5 bg-[#1e1813] border border-[#6b5335] rounded-2xl shadow-md">
          <User className="w-5 h-5 text-[#c59b5f]" />
          <div>
            <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">GÁN VAI TRÒ CHO NGƯỜI CHƠI</h4>
          </div>
        </div>

        <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
          {players.map(p => {
            const pCurrentId = p.currentRoleId || p.roleId;
            const isAssigned = pCurrentId === role?.id;
            const hasOtherRole = Boolean(pCurrentId && !isAssigned);
            const isWolf = isWolfPlayer(p);

            return (
              <button
                key={p.id}
                disabled={hasOtherRole}
                onClick={() => {
                  const willTriggerHunter = role?.id === 'tho-san' && !p.isAlive;
                  onAssignRole(p.id, role);
                  if (role?.id !== 'hai-chi-em' && role?.id !== 'ba-anh-em' && !willTriggerHunter) {
                    onClose();
                  }
                }}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                  isAssigned
                    ? 'bg-[#2a2016] border-[#c59b5f] text-white shadow-md cursor-pointer'
                    : hasOtherRole
                    ? 'bg-[#161311] border-slate-900/90 text-slate-500 opacity-40 cursor-not-allowed select-none'
                    : isWolf
                    ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200 cursor-pointer'
                    : 'bg-[#161311] hover:bg-[#1a1410] border-slate-800 text-slate-200 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#1a1410] border border-slate-800 text-slate-300 flex items-center justify-center font-bold text-xs">
                    {p.id}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-100">{p.name}</div>
                    <div className="text-xs text-slate-400">
                      Đang giữ: {hasOtherRole ? `🔒 ${getPlayerRole(p)?.name || pCurrentId}` : isAssigned ? `✓ ${role?.name}` : 'Chưa có vai'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-lg border text-[#c59b5f] bg-[#2a2016] border-[#6b5335]">
                  Chọn người này
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const totalCardsInDeck = deckRoleIds?.length || players.length;

  const deckCounts = {};
  (deckRoleIds || []).forEach(id => {
    deckCounts[id] = (deckCounts[id] || 0) + 1;
  });

  const assignedToOthersCounts = {};
  (players || []).forEach(p => {
    if (!targetPlayer || p.id !== targetPlayer.id) {
      const physicalCardId = p.originalRoleId || p.currentRoleId || p.roleId;
      if (physicalCardId) {
        assignedToOthersCounts[physicalCardId] = (assignedToOthersCounts[physicalCardId] || 0) + 1;
      }
    }
  });

  const uniqueDeckRoleIds = Array.from(new Set(deckRoleIds || []));
  const availableRoleEntries = uniqueDeckRoleIds.map(roleId => {
    const totalInDeck = deckCounts[roleId] || 0;
    const takenByOthers = assignedToOthersCounts[roleId] || 0;
    const remainingCount = Math.max(0, totalInDeck - takenByOthers);

    const roleObj = ROLES.find(r => r.id === roleId) || {
      id: roleId,
      name: roleId === 'dan-lang' ? 'Dân Làng' : roleId,
      teamCode: 'V',
      team: 'Phe Dân Làng'
    };

    const isCurrent = targetCurrentRoleId === roleId;
    const isFunctional = roleId !== 'dan-lang' && roleId !== 'dan-thuong';
    const otherHolders = (players || []).filter(p =>
      (!targetPlayer || p.id !== targetPlayer.id) &&
      ((p.currentRoleId || p.roleId) === roleId || p.originalRoleId === roleId)
    );

    return {
      role: roleObj,
      totalInDeck,
      remainingCount,
      isCurrent,
      isFunctional,
      otherHolders
    };
  });

  availableRoleEntries.sort((a, b) => {
    if (a.isFunctional && !b.isFunctional) return -1;
    if (!a.isFunctional && b.isFunctional) return 1;
    return a.role.name.localeCompare(b.role.name);
  });

  const remainingFunctionalCount = availableRoleEntries
    .filter(e => e.isFunctional && !e.isCurrent)
    .reduce((sum, e) => sum + e.remainingCount, 0);

  const villagerEntry = availableRoleEntries.find(e => !e.isFunctional);
  const remainingVillagersCount = villagerEntry ? villagerEntry.remainingCount : 0;

  const isShadow = targetPlayer && (targetCurrentRoleId === 'anh-tu' || targetCurrentRole?.id === 'anh-tu');
  const currentShadowHostId = targetPlayer?.shadowHostId ?? (!targetPlayer?.originalRoleId ? nightState?.shadowHostId : null);
  const currentShadowHost = players.find(p => p.id === currentShadowHostId);

  const isWildChild = targetPlayer && (targetCurrentRoleId === 'dua-tre-hoang-da' || targetCurrentRole?.id === 'dua-tre-hoang-da');
  const currentIdolId = targetPlayer?.idolId ?? (!targetPlayer?.originalRoleId ? nightState?.wildChildIdolId : null);
  const currentIdol = players.find(p => p.id === currentIdolId);

  const loverPartner = targetPlayer?.loverId ? players.find(p => p.id === targetPlayer.loverId) : null;
  const isCupid = targetPlayer && (targetCurrentRoleId === 'cupid' || targetCurrentRole?.id === 'cupid');
  const cupidChosenLovers = (nightState?.cupidChosenIds || []).map(id => players.find(p => p.id === id)).filter(Boolean);

  return (
    <div className="space-y-4">
      {/* Header: Thông tin người chơi được gán */}
      <div className="p-3.5 bg-[#1e1813] border border-[#8a6d43]/80 rounded-2xl shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#332412] border border-[#c59b5f] text-[#efe2c9] flex items-center justify-center font-bold text-sm shrink-0">
              #{targetPlayer?.id}
            </div>
            <div>
              <h4 className="font-bold text-white text-sm sm:text-base font-cinzel flex items-center gap-2">
                <span>{targetPlayer?.name}</span>
                {!targetPlayer?.isAlive && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-700 text-rose-300 font-sans font-bold">
                    💀 Đã chết
                  </span>
                )}
                {targetPlayer?.isSheriff && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-600 text-amber-300 font-sans font-bold flex items-center gap-0.5">
                    ⭐ CST
                  </span>
                )}
                {targetPlayer?.isHypnotized && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2a2016] border border-[#c59b5f] text-[#c59b5f] font-sans font-bold">
                    🎵 Thôi miên
                  </span>
                )}
              </h4>
              <div className="text-xs text-slate-400 font-sans">
                {targetCurrentRole ? targetCurrentRole.name : 'Chưa có vai trò'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
            {typeof onRevivePlayer === 'function' && !targetPlayer?.isAlive && (
              <button
                type="button"
                onClick={() => {
                  showConfirm({
                    title: 'HỒI SINH NGƯỜI CHƠI?',
                    message: `Khôi phục #${targetPlayer.id} ${targetPlayer.name} về trạng thái CÒN SỐNG?\n\n(Dùng khi quản trò lỡ tay thao tác nhầm hoặc xử lý nhầm đêm/ngày).`,
                    variant: 'default',
                    confirmText: 'Hồi Sinh ✓',
                    cancelText: 'Hủy',
                    onConfirm: () => onRevivePlayer(targetPlayer.id)
                  });
                }}
                title="Hồi sinh người chơi này"
                className="px-2.5 py-1 rounded-lg bg-[#1f2618] hover:bg-[#2a3420] border border-[#6d8252] text-[#d4e0c5] text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
              >
                <HeartPulse className="w-3.5 h-3.5 text-[#9bb878]" />
                <span>Hồi sinh</span>
              </button>
            )}

            {typeof onManualKillPlayer === 'function' && targetPlayer?.isAlive && (
              <button
                type="button"
                onClick={() => {
                  showConfirm({
                    title: 'ĐÁNH DẤU HY SINH?',
                    message: `Đánh dấu #${targetPlayer.id} ${targetPlayer.name} TỬ TRẬN?\n\n(Nếu người chơi có người yêu, người yêu cũng sẽ chết theo).`,
                    variant: 'blood',
                    confirmText: 'Xác Nhận Tử Trận 💀',
                    cancelText: 'Hủy',
                    onConfirm: () => onManualKillPlayer(targetPlayer.id)
                  });
                }}
                title="Đánh dấu hy sinh thủ công"
                className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/80 text-rose-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Báo tử</span>
              </button>
            )}

            {typeof onToggleSheriff === 'function' && targetPlayer?.isAlive && (
              <button
                type="button"
                onClick={() => onToggleSheriff(targetPlayer.id)}
                title={targetPlayer.isSheriff ? 'Bỏ chức Cảnh Sát Trưởng' : 'Trao chức Cảnh Sát Trưởng'}
                className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 ${
                  targetPlayer.isSheriff
                    ? 'bg-amber-950 border-amber-500 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                    : 'bg-[#1a1410] hover:bg-[#2a2016] border-slate-700 text-slate-300'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${targetPlayer.isSheriff ? 'text-amber-400 fill-amber-400' : 'text-slate-400'}`} />
                <span>{targetPlayer.isSheriff ? 'CST ✓' : 'Trao CST'}</span>
              </button>
            )}

            {typeof onToggleHypnotized === 'function' && targetPlayer?.isAlive && targetPlayer.isHypnotized && (
              <button
                type="button"
                onClick={() => onToggleHypnotized(targetPlayer.id)}
                title="Hủy trạng thái bị thôi miên"
                className="px-2.5 py-1 rounded-lg bg-[#2a2016] hover:bg-[#332412] border border-[#c59b5f] text-[#efe2c9] text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
              >
                <span>🎵 Bỏ thôi miên</span>
              </button>
            )}

            {targetPlayer?.roleHistory && targetPlayer.roleHistory.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenJourney(targetPlayer)}
                title="Xem nhật ký biến đổi vai trò của người chơi này"
                className="px-2.5 py-1 rounded-lg bg-[#2a2016] hover:bg-[#332412] border border-[#c59b5f] text-[#efe2c9] text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 shadow-md"
              >
                <History className="w-3.5 h-3.5 text-[#c59b5f]" />
                <span>Nhật ký ({targetPlayer.roleHistory.length})</span>
              </button>
            )}

            {targetCurrentRoleId === 'ki-si' && targetPlayer?.isAlive && !targetPlayer?.hasUsedKnightDuel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const el = document.getElementById('day-knight-duel-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                title="Lật bài quyết đấu"
                className="px-2.5 py-1 rounded-lg bg-blue-950/80 hover:bg-blue-900 border border-blue-600 text-blue-200 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 shadow-md"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Quyết Đấu ⚔️</span>
              </button>
            )}

            {targetCurrentRoleId && (
              <button
                type="button"
                onClick={() => {
                  onAssignRole(targetPlayer.id, null);
                  if (targetCurrentRoleId !== 'hai-chi-em' && targetCurrentRoleId !== 'ba-anh-em') {
                    onClose();
                  }
                }}
                title="Gỡ vai trò này"
                className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/80 text-rose-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
              >
                <X className="w-3.5 h-3.5" />
                <span>Gỡ vai</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Hint */}
        <div className="pt-1.5 border-t border-[#6b5335] flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-300">
          <span>Kho bài: <strong>{totalCardsInDeck} lá</strong></span>
          {remainingFunctionalCount > 0 ? (
            <span className="text-amber-300 font-medium">
              Còn <strong>{remainingFunctionalCount}</strong> vai chức năng chưa gán
            </span>
          ) : (
            <span className="text-emerald-400 font-semibold">
              ✓ Đã gán hết chức năng! Còn lại là Dân Làng ({remainingVillagersCount} lá)
            </span>
          )}
        </div>
      </div>

      {/* THÔNG TIN CẶP ĐÔI TÌNH NHÂN CỦA NGƯỜI NÀY */}
      {loverPartner && (
        <div className="p-3 rounded-2xl bg-pink-950/60 border border-pink-700/60 flex items-center justify-between text-xs text-pink-200 shadow-md">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-pink-400 fill-pink-400 shrink-0" />
            <span>
              Đang ghép đôi với: <strong className="text-white">#{loverPartner.id} {loverPartner.name}</strong> ({getPlayerRole(loverPartner)?.name || 'Chưa lộ vai'})
            </span>
          </div>
          {typeof onSaveAction === 'function' && (
            <button
              type="button"
              onClick={() => {
                showConfirm({
                  title: 'HỦY CẶP ĐÔI YÊU NHAU?',
                  message: `Hủy liên kết tình nhân giữa #${targetPlayer.id} ${targetPlayer.name} và #${loverPartner.id} ${loverPartner.name}?`,
                  variant: 'warning',
                  confirmText: 'Hủy Ghép Đôi',
                  cancelText: 'Giữ Lại',
                  onConfirm: () => onSaveAction('cupid', [])
                });
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-pink-900/80 hover:bg-pink-800 border border-pink-500 text-pink-100 font-bold transition-all cursor-pointer shrink-0"
            >
              Hủy ghép đôi
            </button>
          )}
        </div>
      )}

      {/* CẶP ĐÔI YÊU NHAU CHO VAI CUPID */}
      {isCupid && (
        <div className="p-3.5 rounded-2xl bg-[#1c0e1e] border border-pink-800/80 shadow-[0_0_20px_rgba(244,114,182,0.25)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-pink-900/60">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-pink-400 fill-pink-400 shrink-0" />
              <div>
                <h5 className="font-bold text-sm text-pink-200 font-cinzel">
                  CẶP ĐÔI TÌNH NHÂN (CUPID)
                </h5>
                <div className="text-[11px] text-slate-400">
                  {cupidChosenLovers.length === 2 ? (
                    <span>
                      Cặp đôi: <strong className="text-pink-300">#{cupidChosenLovers[0].id} {cupidChosenLovers[0].name}</strong> & <strong className="text-pink-300">#{cupidChosenLovers[1].id} {cupidChosenLovers[1].name}</strong>
                    </span>
                  ) : cupidChosenLovers.length === 1 ? (
                    <span className="text-amber-400 font-semibold">
                      Đã chọn 1 người: #{cupidChosenLovers[0].id} {cupidChosenLovers[0].name} (Cần chọn thêm 1 người)
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      Chưa ghép đôi cặp nào
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={cupidSearch}
                  onChange={(e) => setCupidSearch(e.target.value)}
                  placeholder="Tìm tên..."
                  className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-[#1a1410] border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-pink-500"
                />
              </div>

              {cupidChosenLovers.length > 0 && typeof onSaveAction === 'function' && (
                <button
                  type="button"
                  onClick={() => onSaveAction('cupid', [])}
                  className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                  title="Hủy cặp đôi hiện tại"
                >
                  Hủy cặp đôi
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
            {alivePlayers
              .filter(p => {
                if (!cupidSearch) return true;
                const q = removeVietnameseTones(cupidSearch);
                return matchesSearch(p.name, q) || String(p.id).includes(q);
              })
              .map(p => {
                const currentCupidIds = nightState?.cupidChosenIds || [];
                const isSelected = currentCupidIds.includes(p.id);
                const isWolf = isWolfPlayer(p);
                const pRole = getPlayerRole(p);

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (typeof onSaveAction === 'function') {
                        let next;
                        if (isSelected) {
                          next = currentCupidIds.filter(id => id !== p.id);
                        } else if (currentCupidIds.length >= 2) {
                          next = [currentCupidIds[1], p.id];
                        } else {
                          next = [...currentCupidIds, p.id];
                        }
                        onSaveAction('cupid', next);
                      }
                    }}
                    className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-pink-950/90 border-pink-400 text-pink-100 shadow-[0_0_15px_rgba(244,114,182,0.4)] ring-1 ring-pink-400'
                        : isWolf
                        ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                        : 'bg-[#161311] hover:bg-[#181a2e] border-slate-800 hover:border-pink-600/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isSelected
                          ? 'bg-pink-900 text-pink-200 border-pink-500'
                          : isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-700'
                          : 'bg-[#1a1410] text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {pRole?.name || '❓ Chưa lộ'}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] font-bold text-pink-300 shrink-0">
                        ❤️ Cặp đôi
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* BẢN THỂ LIÊN KẾT CHO ẢNH TỬ (DOPPELGANGER) */}
      {isShadow && targetPlayer?.isAlive && (
        <div className="p-3.5 rounded-2xl bg-[#161311] border border-[#6b5335] shadow-md space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#6b5335]">
            <div className="flex items-center gap-2">
              <Ghost className="w-5 h-5 text-[#c59b5f] shrink-0" />
              <div>
                <h5 className="font-bold text-sm text-[#efe2c9] font-cinzel">
                  BẢN THỂ LIÊN KẾT (ẢNH TỬ)
                </h5>
                <div className="text-[11px] text-slate-400">
                  {currentShadowHost ? (
                    <span>
                      Đang liên kết: <strong className="text-[#c59b5f]">#{currentShadowHost.id} {currentShadowHost.name}</strong> ({getPlayerRole(currentShadowHost)?.name || 'Chưa lộ vai'})
                    </span>
                  ) : (
                    <span className="text-amber-400 font-semibold">
                      Chưa chọn bản thể
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={shadowHostSearch}
                  onChange={(e) => setShadowHostSearch(e.target.value)}
                  placeholder="Tìm tên..."
                  className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-[#1a1410] border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#c59b5f]"
                />
              </div>

              {currentShadowHost && typeof onSaveAction === 'function' && (
                <button
                  type="button"
                  onClick={() => onSaveAction('shadowHost', null)}
                  className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                  title="Hủy liên kết bản thể hiện tại"
                >
                  Hủy liên kết
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
            {alivePlayers
              .filter(p => p.id !== targetPlayer.id)
              .filter(p => {
                if (!shadowHostSearch) return true;
                const q = removeVietnameseTones(shadowHostSearch);
                return matchesSearch(p.name, q) || String(p.id).includes(q);
              })
              .map(p => {
                const isSelected = currentShadowHostId === p.id;
                const isWolf = isWolfPlayer(p);
                const pRole = getPlayerRole(p);

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (typeof onSaveAction === 'function') {
                        onSaveAction('shadowHost', isSelected ? null : p.id);
                      }
                    }}
                    className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#2a2016] border-[#c59b5f] text-white shadow-md ring-1 ring-[#c59b5f]'
                        : isWolf
                        ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                        : 'bg-[#161311] hover:bg-[#1a1410] border-slate-800 hover:border-[#c59b5f] text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isSelected
                          ? 'bg-[#332412] text-[#efe2c9] border-[#c59b5f]'
                          : isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-700'
                          : 'bg-[#1a1410] text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {pRole?.name || '❓ Chưa lộ'}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] font-bold text-[#c59b5f] shrink-0">
                        👻 Bản thể
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* MẸ / THẦN TƯỢNG CHO ĐỨA TRẺ HOANG DÃ */}
      {isWildChild && targetPlayer?.isAlive && (
        <div className="p-3.5 rounded-2xl bg-[#181309] border border-amber-800/80 shadow-[0_0_20px_rgba(245,158,11,0.25)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-amber-900/60">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <h5 className="font-bold text-sm text-amber-200 font-cinzel">
                  MẸ / THẦN TƯỢNG (ĐỨA TRẺ HOANG DÃ)
                </h5>
                <div className="text-[11px] text-slate-400">
                  {currentIdol ? (
                    <span>
                      Đang chọn: <strong className="text-amber-300">#{currentIdol.id} {currentIdol.name}</strong> ({getPlayerRole(currentIdol)?.name || 'Chưa lộ vai'})
                    </span>
                  ) : (
                    <span className="text-amber-400 font-semibold">
                      Chưa chọn Mẹ
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <div className="relative">
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={wildChildSearch}
                  onChange={(e) => setWildChildSearch(e.target.value)}
                  placeholder="Tìm tên..."
                  className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-[#1a1410] border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              {currentIdol && typeof onSaveAction === 'function' && (
                <button
                  type="button"
                  onClick={() => onSaveAction('wildChild', null)}
                  className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                  title="Hủy liên kết Mẹ hiện tại"
                >
                  Hủy liên kết
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
            {alivePlayers
              .filter(p => p.id !== targetPlayer.id)
              .filter(p => {
                if (!wildChildSearch) return true;
                const q = removeVietnameseTones(wildChildSearch);
                return matchesSearch(p.name, q) || String(p.id).includes(q);
              })
              .map(p => {
                const isSelected = currentIdolId === p.id;
                const isWolf = isWolfPlayer(p);
                const pRole = getPlayerRole(p);

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      if (typeof onSaveAction === 'function') {
                        onSaveAction('wildChild', isSelected ? null : p.id);
                      }
                    }}
                    className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-amber-950/90 border-amber-400 text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.4)] ring-1 ring-amber-400'
                        : isWolf
                        ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                        : 'bg-[#161311] hover:bg-[#181a2e] border-slate-800 hover:border-amber-600/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isSelected
                          ? 'bg-amber-900 text-amber-200 border-amber-500'
                          : isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-700'
                          : 'bg-[#1a1410] text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-xs truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {pRole?.name || '❓ Chưa lộ'}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <span className="text-[10px] font-bold text-amber-300 shrink-0">
                        ★ Mẹ
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Thông báo nếu đã hết vai chức năng */}
      {remainingFunctionalCount === 0 && (
        <div className="p-2.5 rounded-xl bg-blue-950/50 border border-blue-800/60 text-blue-200 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
          <span>
            Các vai chức năng trong bộ bài đã có chủ. Tất cả slot còn lại đều là <strong>Dân Làng</strong>.
          </span>
        </div>
      )}

      {/* Danh sách các vai trò trong bộ bài */}
      <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
        {availableRoleEntries.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Toàn bộ lá bài trong bộ bài ván đấu đã được gán đầy đủ.
          </div>
        ) : (
          availableRoleEntries.map(({ role: r, remainingCount, isCurrent, isFunctional, otherHolders = [] }) => {
            const isWolf = r.teamCode === 'W';
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  const willTriggerHunter = r.id === 'tho-san' && !targetPlayer.isAlive;
                  onAssignRole(targetPlayer.id, r, { forceOverride: true });
                  if (r.id !== 'hai-chi-em' && r.id !== 'ba-anh-em' && !willTriggerHunter) {
                    onClose();
                  }
                }}
                className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-950/60 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                    : isWolf
                    ? 'bg-[#18080a] hover:bg-[#250c10] border-rose-900/80 hover:border-rose-500 text-slate-200'
                    : isFunctional
                    ? 'bg-[#161311] hover:bg-[#1a1e35] border-[#6b5335] hover:border-[#c59b5f] text-slate-200'
                    : 'bg-[#161311] hover:bg-[#151928] border-slate-800 hover:border-slate-600 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 mr-2 flex-1">
                  <div className={`w-11 h-14 sm:w-12 sm:h-16 rounded-xl overflow-hidden flex items-center justify-center font-bold text-sm shrink-0 border relative shadow-md ${
                    isWolf
                      ? 'bg-rose-950 border-rose-700/80'
                      : isFunctional
                      ? 'bg-[#2a2016] border-[#8a6d43]/80'
                      : 'bg-[#1a1410] border-slate-700/80'
                  }`}>
                    {r.image ? (
                      <img
                        src={r.image}
                        alt={r.name}
                        width="40"
                        height="48"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      isWolf ? <WolfIcon className="w-5 h-5 text-rose-400" /> : isFunctional ? <Sparkles className="w-5 h-5 text-[#c59b5f]" /> : <span className="text-xl">👨‍🌾</span>
                    )}
                    <div className={`absolute bottom-0 inset-x-0 text-[9px] font-black font-mono text-center py-0.5 uppercase ${
                      isWolf ? 'bg-rose-950/90 text-rose-300' : 'bg-[#2a2016] text-[#c59b5f]'
                    }`}>
                      {r.teamCode}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-sm sm:text-base text-white font-cinzel leading-tight">
                        {r.name}
                      </span>
                      <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 border ${
                        isWolf
                          ? 'bg-rose-950/80 text-rose-300 border-rose-800'
                          : 'bg-[#2a2016] text-[#c59b5f] border-[#8a6d43]'
                      }`}>
                        [{r.teamCode}] {isWolf ? 'Phe Sói' : r.teamCode === '3' ? 'Phe 3' : 'Dân Làng'}
                      </span>
                    </div>

                    <div className="text-[11px] sm:text-xs text-slate-400 mt-1 line-clamp-1">
                      {r.shortDesc || (isFunctional ? 'Vai trò có kỹ năng đặc biệt' : 'Dân thường không có kỹ năng đặc biệt')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                  <span className={`text-[10px] sm:text-[11px] font-mono px-2 py-0.5 rounded-md border shrink-0 ${
                    isCurrent
                      ? 'bg-amber-950 border-amber-700 text-amber-300 font-bold'
                      : remainingCount > 0
                      ? 'bg-[#1a1410] border-slate-800 text-slate-300'
                      : 'bg-[#2a2016] border-[#6b5335] text-[#c59b5f]'
                  }`}>
                    {isCurrent
                      ? 'Đang giữ'
                      : remainingCount > 0
                      ? `Còn ${remainingCount} lá`
                      : otherHolders.length > 0
                      ? `Đang gán: #${otherHolders[0].id}`
                      : 'Hết lá'}
                  </span>

                  <span className={`text-xs font-bold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border transition-all shrink-0 ${
                    isCurrent
                      ? 'bg-amber-500 text-black border-amber-400 font-black'
                      : 'bg-[#2a2016] hover:bg-[#332412] text-[#efe2c9] hover:text-white border-[#8a6d43]'
                  }`}>
                    {isCurrent ? '✓ Đang chọn' : remainingCount > 0 ? 'Gán vai ➔' : 'Chuyển vai ➔'}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
