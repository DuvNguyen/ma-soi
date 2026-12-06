import React, { useState } from 'react';
import { Swords, Search, UserCheck, AlertTriangle } from 'lucide-react';
import GothicButton from '../ui/GothicButton';
import { getRole, getPlayerRole, matchesSearch, removeVietnameseTones } from '../../utils/roleUtils';

export default function DayKnightDuel({
  players,
  alivePlayers,
  hasLynchedToday,
  onKnightDuel,
  showConfirm,
  showAlert,
  rolesInGame = [],
  deckRoleIds = [],
  onAssignRole
}) {
  const [selectedKnightTargetId, setSelectedKnightTargetId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Kiểm tra Kị Sĩ có hiện diện trong ván chơi không
  const hasKnightInGame = rolesInGame?.some(r => r.id === 'ki-si') ||
    deckRoleIds?.includes('ki-si') ||
    players.some(p => (p.currentRoleId || p.roleId) === 'ki-si' || getPlayerRole(p)?.id === 'ki-si');

  if (!hasKnightInGame) return null;

  const knight = players.find(p => p.isAlive && ((p.currentRoleId || p.roleId) === 'ki-si' || getPlayerRole(p)?.id === 'ki-si'));

  // Nếu Kị Sĩ đã lật bài thách đấu rồi trong ván này
  if (knight && knight.hasUsedKnightDuel) {
    return (
      <div id="day-knight-duel-section" className="p-3.5 rounded-[4px] bg-[#161311] border border-[#6b5335]/60 text-[#a89070] text-xs flex items-center gap-3">
        <div className="w-8 h-8 rounded-[3px] bg-[#2a2016] border border-[#8a6d43]/60 flex items-center justify-center text-[#c59b5f] shrink-0">
          <Swords className="w-4 h-4" />
        </div>
        <span>Kị Sĩ (#{knight.id} {knight.name}) đã kích hoạt quyền lật bài quyết đấu trong ván này.</span>
      </div>
    );
  }

  // TRƯỜNG HỢP 1: Chưa gán Kị Sĩ cho người chơi nào -> Hỗ trợ lộ diện Kị Sĩ tại chỗ
  if (!knight) {
    return (
      <div id="day-knight-duel-section" className="p-4 rounded-[4px] bg-[#161311] border-2 border-[#8a6d43] shadow-lg space-y-3">
        <div className="flex items-center gap-3 border-b border-[#4a392a] pb-2.5">
          <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#e8cfa8] shrink-0">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-[#c59b5f]">
                Kỹ Năng Kị Sĩ Ban Ngày
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-[2px] bg-[#332412] border border-[#8a6d43] text-[#e8cfa8] font-bold">
                Chờ Lộ Diện
              </span>
            </div>
            <h4 className="font-cinzel font-black text-[#efe2c9] text-sm sm:text-base">
              KỊ SĨ LẬT BÀI THÁCH ĐẤU
            </h4>
          </div>
        </div>

        <p className="text-xs text-[#d6c4a8]">
          Chưa chỉ định người giữ vai Kị Sĩ. Chọn người chơi công khai lật thẻ Kị Sĩ để quyết đấu:
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {alivePlayers.map(p => {
            const pRole = getPlayerRole(p);
            const hasOtherRole = Boolean(pRole && pRole.id !== 'ki-si');
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (typeof onAssignRole === 'function') {
                    const knightRoleObj = getRole('ki-si');
                    onAssignRole(p.id, knightRoleObj);
                  }
                }}
                className={`grimoire-picker p-2.5 rounded-[3px] border text-left transition-all cursor-pointer flex items-center justify-between active:scale-95 ${
                  hasOtherRole
                    ? 'bg-[#14110f] border-[#3d2e20] text-[#8c785c] hover:border-[#8a6d43]'
                    : 'bg-[#1e1813] hover:bg-[#2a2016] border-[#6b5335] hover:border-[#c59b5f] text-[#efe2c9] shadow-sm'
                }`}
              >
                <div className="truncate">
                  <div className="font-bold text-xs truncate">#{p.id} {p.name}</div>
                  <div className="text-[10px] text-[#a89070] truncate">
                    {pRole ? pRole.name : 'Chưa có vai'}
                  </div>
                </div>
                <UserCheck className="w-4 h-4 text-[#c59b5f] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // TRƯỜNG HỢP 2: Đã có Kị Sĩ còn sống và chưa quyết đấu
  const validTargets = alivePlayers.filter(p => p.id !== knight.id);
  const filteredTargets = validTargets.filter(p => {
    if (!searchQuery) return true;
    const q = removeVietnameseTones(searchQuery);
    return matchesSearch(p.name, q) || String(p.id).includes(q);
  });

  const handleConfirmKnightDuel = () => {
    if (!selectedKnightTargetId) {
      showAlert({
        title: 'CHƯA CHỌN MỤC TIÊU!',
        message: 'Vui lòng chọn 1 người chơi để Kị Sĩ thách đấu.',
        variant: 'warning'
      });
      return;
    }
    const target = players.find(p => p.id === selectedKnightTargetId);
    showConfirm({
      title: '⚔️ KỊ SĨ QUYẾT ĐẤU?',
      message: `Kị Sĩ ${knight.name} (#${knight.id}) sẽ lật bài thách đấu ${target.name} (#${target.id})!\n\n• Nếu là MA SÓI: Sói chết ngay lập tức tại chỗ.\n• Nếu là DÂN LÀNG: Kị Sĩ tự sát tại chỗ vì thách đấu sai!\n\nBạn có chắc muốn tiến hành?`,
      variant: 'blood',
      confirmText: 'Lật Bài Quyết Đấu ⚔️',
      onConfirm: () => {
        if (onKnightDuel) {
          onKnightDuel(knight.id, selectedKnightTargetId);
          setSelectedKnightTargetId(null);
        }
      }
    });
  };

  return (
    <div id="day-knight-duel-section" className="p-4 rounded-[4px] bg-[#161311] border-2 border-[#8a6d43] shadow-lg space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#4a392a] pb-2.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#e8cfa8] shrink-0">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-widest text-[#c59b5f]">
                Kỹ Năng Đặc Biệt Ban Ngày
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-[2px] bg-[#2a2016] border border-[#8a6d43] text-[#e8cfa8] font-bold">
                1 lần duy nhất
              </span>
              {hasLynchedToday && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-[2px] bg-[#332412] border border-[#c59b5f]/70 text-[#f0d6ab] font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Đã vote treo cổ
                </span>
              )}
            </div>
            <h4 className="font-cinzel font-black text-[#efe2c9] text-sm sm:text-base">
              KỊ SĨ LẬT BÀI THÁCH ĐẤU: {knight.name} (#{knight.id})
            </h4>
          </div>
        </div>
        <GothicButton
          variant="blood"
          size="sm"
          disabled={!selectedKnightTargetId}
          onClick={handleConfirmKnightDuel}
          icon={Swords}
        >
          Quyết Đấu Ngay ⚔️
        </GothicButton>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[#d6c4a8]">
          Chọn 1 người chơi để Kị Sĩ lật bài chỉ mặt điểm tên:
        </p>

        {/* Compact search bar */}
        <div className="relative shrink-0">
          <Search className="w-3.5 h-3.5 text-[#a89070] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm tên / #ghế..."
            className="w-24 sm:w-32 text-xs py-0.5 pl-7 pr-2 rounded-[3px] bg-[#14110f] border border-[#6b5335]/70 text-[#efe2c9] placeholder-[#8c785c] focus:outline-none focus:border-[#c59b5f]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[42vh] overflow-y-auto pr-1">
        {filteredTargets.map(p => {
          const isSelected = selectedKnightTargetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedKnightTargetId(p.id)}
              className={`grimoire-picker p-2.5 rounded-[3px] border text-left transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? 'bg-[#3d1115] border-[#c59b5f] text-[#efe2c9] ring-1 ring-[#c59b5f]'
                  : 'bg-[#1e1813] hover:bg-[#2a2016] border-[#4a392a] text-[#d6c4a8]'
              }`}
            >
              <div className="truncate">
                <div className="font-bold text-xs truncate">#{p.id} {p.name}</div>
                <div className="text-[10px] text-[#a89070] truncate">
                  {getPlayerRole(p)?.name || 'Chưa lộ'}
                </div>
              </div>
              {isSelected && <span className="text-xs text-[#e8cfa8] font-bold">⚔️</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
