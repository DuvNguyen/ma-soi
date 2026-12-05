import React, { useState } from 'react';
import { Heart, Skull, Shield, Eye, UserCheck, AlertCircle, Sparkles, Star, Edit3, Users, Scale, History } from 'lucide-react';
import GothicBadge from './ui/GothicBadge';
import GrimoireFrame, { GrimoireRibbon } from './ui/GrimoireFrame';
import PlayerSeatCard from './ui/PlayerSeatCard';
import WolfIcon from './ui/WolfIcon';
import { isWolfPlayer, getPlayerRole, getPlayerOriginalRole, isHostileThirdParty } from '../utils/roleUtils';
import PlayerJourneyModal from './PlayerJourneyModal';

export default function PlayersGridView({ players, onOpenAssignRole, onOpenRosters, scapegoatBannedVoterIds = [], scapegoatNominatedId = null, nightState = {} }) {
  const [journeyPlayer, setJourneyPlayer] = useState(null);
  const aliveCount = players.filter(p => p.isAlive).length;
  const wolfCount = players.filter(p => p.isAlive && isWolfPlayer(p)).length;
  const villagerCount = players.filter(p => p.isAlive && !isWolfPlayer(p) && !isHostileThirdParty(p)).length;
  const thirdPartyCount = players.filter(p => p.isAlive && isHostileThirdParty(p)).length;
  const transformedPlayers = players.filter(p => p.roleHistory && p.roleHistory.length > 0);
  const transformedCount = transformedPlayers.length;

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
      {/* Overview Stat Badges - Vintage Grimoire */}
      <div className={`grid gap-2 sm:gap-3 ${thirdPartyCount > 0 ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
        <div className="p-2.5 sm:p-3 rounded-[4px] bg-[#161311] border border-[#6b5335]/60 flex items-center gap-2.5 shadow-sm">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[3px] bg-[#1f2618] border border-[#6d8252] flex items-center justify-center text-[#d4e0c5] shrink-0">
            <Heart className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#a89070]">Còn sống</div>
            <div className="text-xs sm:text-sm font-black text-[#efe2c9] truncate">{aliveCount} người</div>
          </div>
        </div>

        {/* Werewolves Alive Badge */}
        <div className="p-2.5 sm:p-3 rounded-[4px] bg-[#290b0f] border border-[#7c1d23] flex items-center gap-2.5 shadow-sm">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[3px] bg-[#3d1115] border border-[#8c272e] flex items-center justify-center text-[#f0b9bd] shrink-0">
            <WolfIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#f0b9bd]" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#e5a9ad]">Phe Sói</div>
            <div className="text-xs sm:text-sm font-black text-[#f7d5d8] truncate">{wolfCount} con sống</div>
          </div>
        </div>

        <div className="p-2.5 sm:p-3 rounded-[4px] bg-[#1e1813] border border-[#8a6d43] flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[3px] bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#e8cfa8] text-base sm:text-lg shrink-0 select-none">
            👨‍🌾
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#c59b5f]">Phe Dân</div>
            <div className="text-xs sm:text-sm font-black text-[#efe2c9] truncate">{villagerCount} người sống</div>
          </div>
        </div>

        {thirdPartyCount > 0 && (
          <div className="p-2.5 sm:p-3 rounded-[4px] bg-[#241a12] border border-[#c59b5f] flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[3px] bg-[#332412] border border-[#c59b5f] flex items-center justify-center text-[#f0d6ab] text-base sm:text-lg shrink-0 select-none">
              ⚔️
            </div>
            <div className="min-w-0">
              <div className="text-[10px] uppercase font-bold tracking-wider text-[#c59b5f]">Phe Thứ 3</div>
              <div className="text-xs sm:text-sm font-black text-[#f0d6ab] truncate">{thirdPartyCount} người sống</div>
            </div>
          </div>
        )}

        <div className="p-2.5 sm:p-3 rounded-[4px] bg-[#14110f] border border-[#4a392a] flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[3px] bg-[#1a1410] border border-[#6b5335] flex items-center justify-center text-[#a89070] shrink-0">
            <Skull className="w-4 h-4 text-[#a89070]" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-bold tracking-wider text-[#8c785c]">Hy sinh</div>
            <div className="text-xs sm:text-sm font-black text-[#d6c4a8] truncate">{players.length - aliveCount} người</div>
          </div>
        </div>
      </div>

      {/* THEATRE / CINEMA SEATS MATRIX CONTAINER */}
      <GrimoireFrame>
        {/* Theatre Stage Arc Indicator & Action Header */}
        <div className="relative mb-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 pb-3 border-b border-[#1a1410]/30">
          <div className="flex items-center gap-2">
            <GrimoireRibbon>Vòng Tròn Làng</GrimoireRibbon>
          </div>

          <div className="flex items-center gap-2">
            {transformedCount > 0 && (
              <button
                type="button"
                onClick={() => setJourneyPlayer(transformedPlayers[0])}
                className="px-3 py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 border border-amber-600/80 hover:border-amber-400 text-amber-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md hover:scale-105 active:scale-95"
                title="Xem sơ đồ chuỗi biến đổi của các nhân vật"
              >
                <History className="w-3.5 h-3.5 text-amber-300" />
                <span>Chuỗi Biến Đổi ({transformedCount})</span>
              </button>
            )}
            {onOpenRosters && (
              <button
                type="button"
                onClick={onOpenRosters}
                className="px-3 py-1.5 rounded-xl bg-[#2a2016] hover:bg-[#332412] border border-[#c59b5f] hover:border-[#c59b5f] text-[#efe2c9] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md hover:scale-105 active:scale-95"
                title="Mở danh sách nhóm người chơi để đổi hoặc sửa tên"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#c59b5f]" />
                <span>Sửa Nhóm Người</span>
              </button>
            )}
          </div>
        </div>

        {/* Theatre Matrix Seats Grid */}
        <div className="grimoire-seat-grid grid gap-2 sm:gap-3">
          {players.map(p => {
            const partner = p.loverId ? players.find(x => x.id === p.loverId) : null;
            const isWolf = isWolfPlayer(p);
            const pRole = getPlayerRole(p);
            const origRole = getPlayerOriginalRole(p);
            const hasRole = Boolean(pRole || p.currentRoleId || p.roleId);
            const isSilenced = nightState?.silencedPlayerId === p.id && !nightState?.moonPriestessSkipped;
            const isServant = p.isAlive && ((p.currentRoleId || p.roleId) === 'nguoi-day-to-tan-tuy' || pRole?.id === 'nguoi-day-to-tan-tuy');

            const badges = (
              <div className="flex items-center gap-1">
                {p.poisonedByRustySword && <span className="text-[10px] select-none" title="Nhiễm gỉ sét từ Hiệp Sĩ Kiếm Gỉ">🗡️</span>}
                {isSilenced && <span className="text-[10px] select-none" title="Bị Nguyệt Nữ cấm lặng hôm nay">🔇</span>}
                {p.id === scapegoatNominatedId && (
                  <Scale className="w-3 h-3 text-rose-500 fill-rose-500 shrink-0 animate-pulse" title="Bị Oan Nhân chỉ định lên giàn nghi vấn" />
                )}
                {scapegoatBannedVoterIds?.includes(p.id) && (
                  <Scale className="w-3 h-3 text-amber-400 shrink-0" title="Bị cấm biểu quyết (Di ngôn Oan Nhân)" />
                )}
                {p.roleHistory && p.roleHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setJourneyPlayer(p);
                    }}
                    className="hit-44 px-1 py-0.2 rounded bg-[#2a2016] hover:bg-[#332412] border border-[#c59b5f] text-[#efe2c9] text-caption flex items-center gap-0.5 cursor-pointer shadow-sm ml-0.5"
                    title="Xem nhật ký các lần biến đổi vai trò của người chơi này"
                  >
                    <History className="w-2.5 h-2.5 text-[#c59b5f]" />
                    <span>{p.roleHistory.length}</span>
                  </button>
                )}
              </div>
            );

            const renderSubtext = () => {
              if (!hasRole) {
                return !p.isAlive
                  ? <span className="text-rose-400/90 font-medium">Tử trận</span>
                  : <span className="text-[#655341] italic">Chưa gán</span>;
              }
              if (p.isCursedWolf && origRole) {
                return (
                  <div className="space-y-0.5">
                    <span className="text-caption font-bold px-1 py-0.5 rounded flex items-center justify-center gap-1 truncate bg-rose-950 text-rose-200 border border-rose-600 shadow-sm" title={pRole?.name}>
                      <WolfIcon className="w-2.5 h-2.5 shrink-0" /> {pRole?.name}
                    </span>
                    <span className="text-[10px] text-[#c59b5f] font-medium block truncate" title={`Vai ban đầu: ${origRole.name}`}>
                      🔮 Trúng nguyền
                    </span>
                  </div>
                );
              }
              return (
                <div className="space-y-0.5">
                  <span className={`text-caption font-bold px-1.5 py-0.2 rounded block truncate ${
                    isWolf
                      ? 'bg-rose-950 text-rose-300 border border-rose-800'
                      : isServant
                      ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                      : 'bg-[#2a2016] text-[#c59b5f] border border-[#8a6d43]'
                  }`}>
                    {pRole?.name || 'Đã gán vai'}
                  </span>
                  {isServant && (
                    <span className="text-[10px] text-cyan-300 font-semibold block truncate" title="Người Hầu: Chờ đổi thẻ sau khi có người bị treo cổ">
                      🗝️ Chờ kế thừa
                    </span>
                  )}
                  {p.isAlive && (p.currentRoleId === 'dua-tre-hoang-da' || p.roleId === 'dua-tre-hoang-da' || pRole?.id === 'dua-tre-hoang-da') && !p.isCursedWolf && (
                    p.idolId ? (
                      <span className="text-[10px] text-amber-300 font-medium block truncate bg-amber-950/50 border border-amber-800/60 rounded px-1 py-0.5 mt-0.5" title={`Mẹ (Thần tượng): Ghế #${p.idolId}`}>
                        ★ Mẹ: #{p.idolId}
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-400 font-semibold block truncate bg-amber-950/50 border border-amber-800/60 rounded px-1 py-0.5 mt-0.5" title="Chưa chọn Mẹ">
                        ★ Chưa gán Mẹ
                      </span>
                    )
                  )}
                  {p.isAlive && p.isCursedWolf && p.originalRoleId === 'dua-tre-hoang-da' && (
                    <span className="text-[10px] text-rose-300 font-bold block truncate" title={`Con Hoang đã hóa Sói (Mẹ #${p.idolId} đã chết)`}>
                      🐺 Con Hoang Hóa Sói
                    </span>
                  )}
                  {p.isAlive && (p.currentRoleId === 'anh-tu' || p.roleId === 'anh-tu' || pRole?.id === 'anh-tu') && (
                    p.shadowHostId ? (
                      <span className="text-[10px] text-[#c59b5f] font-medium block truncate bg-[#2a2016] border border-[#6b5335] rounded px-1 py-0.5 mt-0.5" title={`Bản thể: Ghế #${p.shadowHostId}`}>
                        👻 Bản thể: #{p.shadowHostId}
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-300 font-semibold block truncate bg-amber-950/50 border border-amber-800/60 rounded px-1 py-0.5 mt-0.5" title="Chưa liên kết bản thể">
                        👻 Chưa gán bản thể
                      </span>
                    )
                  )}
                </div>
              );
            };

            return (
              <PlayerSeatCard
                key={p.id}
                player={p}
                role={pRole}
                partner={partner}
                mode="view"
                showAvatar
                badges={badges}
                subtext={renderSubtext()}
                onClick={() => onOpenAssignRole(p)}
              />
            );
          })}
        </div>

        {/* Theatre Seat Legend */}
        <div className="mt-5 pt-3 border-t border-[#8a6d43]/40 flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[10px] sm:text-xs text-[#4a392a]">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#7c1d23] border border-[#3d0c10]"></span>
            <span>Ghế Ma Sói</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#efe2c9] border border-[#8a6d43]"></span>
            <span>Ghế Dân Làng</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#d6c19e] border border-[#6b5335]"></span>
            <span>Người Hầu</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-[2px] bg-[#1a1410] border border-[#4a392a]"></span>
            <span>Ghế Đã Hy Sinh</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-[#7c1d23] fill-[#7c1d23]" />
            <span>Cặp Đôi Yêu Nhau</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs">🎵</span>
            <span>Bị Thôi Miên</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs">🔇</span>
            <span>Bị Câm Lặng</span>
          </div>
        </div>
      </GrimoireFrame>

      {/* Player Transformation Journey Modal */}
      <PlayerJourneyModal
        isOpen={Boolean(journeyPlayer)}
        onClose={() => setJourneyPlayer(null)}
        player={journeyPlayer}
        players={players}
      />
    </div>
  );
}
