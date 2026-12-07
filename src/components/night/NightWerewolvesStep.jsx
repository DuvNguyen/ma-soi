import React from 'react';
import { Skull } from 'lucide-react';
import PlayerSeatPicker from '../PlayerSeatPicker';
import WolfIcon from '../ui/WolfIcon';
import { getPlayerOriginalRole } from '../../utils/roleUtils';

export default function NightWerewolvesStep({
  players,
  alivePlayers,
  nightState,
  wolfCanKillDouble,
  canWolvesKillTeammates,
  canCursedWolfInfect,
  wolfVictim,
  onSaveAction,
  isWolfPlayer
}) {
  const target1 = players.find(p => p.id === nightState.wolfTargetId);
  const target2 = players.find(p => p.id === nightState.wolfTargetId2);
  const hasTarget = (target1 || target2) && !nightState.wolfSkipped;
  const selectedWolfTargets = [nightState.wolfTargetId, nightState.wolfTargetId2].filter(Boolean);
  const livingWolves = players.filter(p => p.isAlive && isWolfPlayer(p));

  if (livingWolves.length === 0) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#240508] via-[#150204] to-[#240508] border border-rose-800/60 text-rose-200 text-center space-y-2 animate-fade-in">
        <div className="text-2xl">🐺💀</div>
        <div className="font-bold text-sm sm:text-base font-cinzel text-rose-300">Toàn Bộ Ma Sói Đã Bị Tiêu Diệt</div>
        <div className="text-xs text-slate-400">
          Không còn con Ma Sói nào sống sót để thực hiện cuộc săn đêm nay. Quản trò gọi có lệ theo kịch bản để bảo mật ván đấu.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-4 pt-1">
        <div className="flex items-center gap-2">
          <Skull className="w-5 h-5 text-[#a65349] drop-shadow-[0_0_4px_rgba(124,53,42,0.35)]" />
          <h4 className="font-bold text-sm text-[#c8a88c] font-cinzel">
            Mục tiêu bầy Sói cắn
          </h4>
        </div>

        {/* Summary Box of Wolf Hunt - Muted Blood Theme */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#2b1110] via-[#1c0c0b] to-[#120807] border border-[#75433a] shadow-[0_0_14px_rgba(106,51,43,0.2)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#c8a88c]">
              Con mồi đêm nay ({hasTarget ? `${selectedWolfTargets.length}/${wolfCanKillDouble ? 2 : 1}` : nightState.wolfSkipped ? 'Không cắn' : `0/${wolfCanKillDouble ? 2 : 1}`}):
            </span>
            {hasTarget ? (
              <span className="text-xs font-bold text-[#bd8d70] flex items-center gap-1">
                🩸 Đã chọn mục tiêu cắn
              </span>
            ) : nightState.wolfSkipped ? (
              <span className="text-xs font-bold text-amber-300">
                🚫 Bầy Sói không cắn ai
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Chưa chọn
              </span>
            )}
          </div>

          <div className={`grid gap-2 ${wolfCanKillDouble ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <div className="p-2.5 rounded-xl bg-[#100a09]/85 border border-[#704139]/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase font-bold text-[#b27f6b]">
                  {wolfCanKillDouble ? 'Mục tiêu 1' : 'Con mồi bị cắn'}
                </div>
                <div className="font-bold text-sm text-white">
                  {target1 && !nightState.wolfSkipped ? `${target1.name} (#${target1.id})` : nightState.wolfSkipped ? 'Bầy Sói không cắn ai' : 'Chưa chọn'}
                </div>
              </div>
              {target1 && !nightState.wolfSkipped && <Skull className="w-5 h-5 text-[#a65349] fill-[#a65349] drop-shadow-[0_0_4px_rgba(124,53,42,0.35)]" />}
            </div>

            {wolfCanKillDouble && (
              <div className="p-2.5 rounded-xl bg-[#100a09]/85 border border-[#704139]/80 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#b27f6b]">Mục tiêu 2 (Cuồng nộ)</div>
                  <div className="font-bold text-sm text-white">
                    {target2 && !nightState.wolfSkipped ? `${target2.name} (#${target2.id})` : 'Chưa chọn'}
                  </div>
                </div>
                {target2 && !nightState.wolfSkipped && <Skull className="w-5 h-5 text-[#a65349] fill-[#a65349] drop-shadow-[0_0_4px_rgba(124,53,42,0.35)]" />}
              </div>
            )}
          </div>

          {/* BÁN SÓI BỊ CẮN BANNER */}
          {target1 && (target1.currentRoleId === 'nua-nguoi-nua-soi' || target1.roleId === 'nua-nguoi-nua-soi') && !nightState.wolfSkipped && (
            <div className="mt-2.5 p-2.5 rounded-[3px] bg-[#2a2016] border border-[#c59b5f] text-xs text-[#e8cfa8] flex items-center gap-2 animate-fade-in">
              <span className="text-base shrink-0">🐺⚡</span>
              <span><strong>Bán Sói (Nửa Người Nửa Sói)</strong> bị cắn: Sẽ không chết sáng mai mà lập tức thức tỉnh gen Sói, trở thành Ma Sói! (Tiên Tri soi đêm nay sẽ ra Sói).</span>
            </div>
          )}
        </div>

        {/* SÓI CUỒNG NỘ (SÓI CON CHẾT) BANNER */}
        {wolfCanKillDouble && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-rose-950 via-red-900/60 to-rose-950 border border-rose-500 text-rose-200 shadow-[0_0_20px_rgba(225,29,72,0.35)] ring-1 ring-rose-500/50 flex items-center gap-2.5">
            <WolfIcon className="w-6 h-6 shrink-0 drop-shadow-[0_0_8px_rgba(225,29,72,0.8)]" />
            <div>
              <div className="font-bold text-xs uppercase tracking-wider text-rose-100 font-cinzel">BẦY SÓI CUỒNG NỘ: ĐƯỢC CẮN 2 NẠN NHÂN</div>
              <div className="text-[11px] text-rose-300">Do Sói Con đã tử trận, bầy Sói được chọn 2 con mồi khác nhau đêm nay.</div>
            </div>
          </div>
        )}

        {/* Banner when a player has been converted into a Werewolf via Sói Nguyền */}
        {nightState.lastCursedVictimId && (() => {
          const cursedP = players.find(p => p.id === nightState.lastCursedVictimId);
          const origRole = getPlayerOriginalRole(cursedP);
          return (
            <div className="p-3.5 rounded-[4px] bg-[#290b0f] border border-[#8c272e] text-xs text-[#f7d5d8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-fade-in">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[3px] bg-[#3d1115] border border-[#c59b5f]/60 flex items-center justify-center text-sm shrink-0">
                  🔮
                </div>
                <div>
                  <div className="font-bold text-[#efe2c9] flex items-center gap-1.5">
                    <span>Đã nguyền {cursedP?.name} thành Ma Sói</span>
                    <span className="text-[10px] text-[#f0d6ab] font-normal">({origRole?.name || 'Chưa lộ vai'})</span>
                  </div>
                  <div className="text-[11px] text-[#e5a9ad]">
                    Bầy Sói chọn tiếp 1 người bên dưới để cắn.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSaveAction('undo_curse_convert', nightState.lastCursedVictimId)}
                data-button-variant="secondary"
                className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-3"
                title="Hủy nguyền & phục hồi vai ban đầu"
              >
                ↩ Hoàn tác nguyền
              </button>
            </div>
          );
        })()}

        {/* HIỆP SĨ KIẾM GỈ NHIỄM ĐỘC BANNER */}
        {(() => {
          const poisonedWolf = players.find(p => p.isAlive && isWolfPlayer(p) && p.poisonedByRustySword);
          if (!poisonedWolf) return null;
          return (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-950/80 via-[#221005] to-[#120803] border border-amber-600/70 text-amber-200 text-xs flex items-center gap-2.5 shadow-sm">
              <span className="text-xl shrink-0">🗡️</span>
              <div>
                <div className="font-bold text-amber-100 uppercase tracking-wider text-[11px]">SÓI TRÚNG ĐỘC KIẾM GỈ: #{poisonedWolf.id} {poisonedWolf.name}</div>
                <div className="text-[10px] text-amber-300/80">Đã bị nhiễm gỉ sét từ Hiệp Sĩ Kiếm Gỉ và sẽ qua đời sau đêm nay.</div>
              </div>
            </div>
          );
        })()}

        {/* Seat Picker for Werewolves */}
        <PlayerSeatPicker
          players={alivePlayers}
          selectedIds={!nightState.wolfSkipped ? [nightState.wolfTargetId, nightState.wolfTargetId2].filter(Boolean) : []}
          disabledIds={canWolvesKillTeammates ? [] : alivePlayers.filter(isWolfPlayer).map(p => p.id)}
          onSelect={(id) => {
            const isWolf = isWolfPlayer(players.find(p => p.id === id));
            if (isWolf && !canWolvesKillTeammates) return;

            if (!wolfCanKillDouble) {
              if (nightState.wolfTargetId === id && !nightState.wolfSkipped) {
                onSaveAction('wolves', null, { wolfSkipped: false });
              } else {
                onSaveAction('wolves', id, { wolfSkipped: false });
              }
              return;
            }

            // Logic chọn 2 mục tiêu khi Sói Con chết
            if (nightState.wolfTargetId === id) {
              onSaveAction('wolves', null, { wolfTargetId2: nightState.wolfTargetId2, wolfSkipped: false });
            } else if (nightState.wolfTargetId2 === id) {
              onSaveAction('wolves_second', null);
            } else if (!nightState.wolfTargetId) {
              onSaveAction('wolves', id, { wolfTargetId2: nightState.wolfTargetId2, wolfSkipped: false });
            } else if (!nightState.wolfTargetId2) {
              onSaveAction('wolves_second', id);
            } else {
              onSaveAction('wolves', id, { wolfTargetId2: nightState.wolfTargetId2, wolfSkipped: false });
            }
          }}
          maxSelect={wolfCanKillDouble ? 2 : 1}
          variant="wolf"
          isWolfPlayer={isWolfPlayer}
        />

        {/* Action Buttons Footer */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => onSaveAction('wolves', null, { wolfSkipped: true })}
            className={`grimoire-picker text-xs px-3 py-1.5 rounded-xl border transition-all font-bold cursor-pointer ${
              nightState.wolfSkipped
                ? 'bg-[#332412] border-[#c59b5f] text-[#f0d6ab] shadow-sm'
                : 'bg-[#1a1410] hover:bg-[#2a2016] border-[#6b5335] text-[#d6c4a8]'
            }`}
          >
            🚫 Đêm Nay Không Cắn Ai
          </button>

          {(nightState.wolfTargetId || nightState.wolfTargetId2 || nightState.wolfSkipped) && (
            <button
              type="button"
              onClick={() => {
                onSaveAction('wolves', null, { wolfSkipped: false });
                onSaveAction('wolves_second', null);
              }}
              className="text-xs text-slate-400 hover:text-rose-300 flex items-center gap-1 font-medium cursor-pointer transition-colors"
            >
              ✕ Xóa chọn lại
            </button>
          )}
        </div>
      </div>

      {/* SÓI NGUYỀN LÂY NHIỄM PANEL */}
      {wolfVictim && !isWolfPlayer(wolfVictim) && !nightState.wolfSkipped && canCursedWolfInfect && (
        <div className="p-4 rounded-[4px] border-2 transition-all mt-3 bg-[#290b0f] border-[#8c272e] shadow-md animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[3px] flex items-center justify-center font-bold text-base shrink-0 border bg-[#3d1115] border-[#c59b5f]/70 text-[#f0d6ab] shadow-sm">
                🔮
              </div>
              <div>
                <div className="font-bold text-sm text-[#efe2c9] flex items-center gap-2">
                  <span>SÓI NGUYỀN (SÓI QUỶ)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-[2px] font-mono bg-[#1a1410] text-[#f0d6ab] border border-[#8a6d43]">
                    1 lần/ván
                  </span>
                </div>
                <p className="text-xs text-[#e5a9ad] mt-0.5">
                  Đồng hóa thành Ma Sói (giữ vai gốc). Bầy Sói được chọn cắn tiếp.
                </p>
              </div>
            </div>

            <div className="shrink-0 self-end sm:self-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSaveAction('curse_convert', wolfVictim.id)}
                data-button-variant="blood"
                className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-3"
              >
                <span>🔮 Nguyền thành Sói</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CÔ BÉ (LITTLE GIRL) BỊ PHÁT HIỆN PANEL */}
      {(() => {
        const littleGirl = players.find(p => p.isAlive && ((p.currentRoleId || p.roleId) === 'co-be' || p.originalRoleId === 'co-be'));
        if (!littleGirl) return null;
        const isCaught = nightState.littleGirlCaughtId === littleGirl.id;
        return (
          <div className="p-3 sm:p-3.5 rounded-2xl border transition-all mt-3 bg-gradient-to-r from-amber-950/40 via-[#180a04] to-slate-900/60 border-amber-600/70 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl shrink-0">👀</span>
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-200">
                  Cô Bé Nhìn Trộm: #{littleGirl.id} {littleGirl.name}
                </div>
                <div className="text-[10px] text-amber-400/80 truncate">
                  {isCaught ? 'Bị bầy Sói phát hiện nhìn trộm ➔ Sẽ bị xé xác trong đêm' : 'Bấm nếu Quản trò thấy Cô Bé bị bầy Sói bắt quả tang hé mắt'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSaveAction('little_girl_caught', isCaught ? null : littleGirl.id)}
              className={`grimoire-picker px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                isCaught
                  ? 'bg-rose-950 border-rose-500 text-rose-200 shadow-md'
                  : 'bg-black/60 hover:bg-black/80 border-slate-700 text-slate-300'
              }`}
            >
              {isCaught ? 'Đã bắt quả tang ✕' : 'Bắt quả tang 👀'}
            </button>
          </div>
        );
      })()}
    </div>
  );
}
