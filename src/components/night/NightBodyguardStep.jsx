import React from 'react';
import { Shield } from 'lucide-react';
import PlayerSeatPicker from '../PlayerSeatPicker';
import { getPlayerRole, isWolfPlayer } from '../../utils/roleUtils';

export default function NightBodyguardStep({
  players,
  alivePlayers,
  nightState,
  onSaveAction
}) {
  const protectedP = players.find(x => x.id === nightState.protectedPlayerId);
  const lastNightP = players.find(x => x.id === nightState.lastNightProtectedId);
  const isProtected = nightState.protectedPlayerId && !nightState.protectSkipped;

  // Người giữ vai Bảo Vệ được ưu tiên đứng ở vị trí đầu tiên (#1) trong ma trận ghế
  const bodyguardPlayers = alivePlayers.filter(p => (p.currentRoleId || p.roleId) === 'bao-ve' || getPlayerRole(p)?.id === 'bao-ve');
  const otherPlayers = alivePlayers.filter(p => !bodyguardPlayers.some(bg => bg.id === p.id));
  const sortedProtectPlayers = [...bodyguardPlayers, ...otherPlayers];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="w-5 h-5 text-[#c59b5f]" />
        <h4 className="font-bold text-sm text-[#ead6b2] font-cinzel">
          Mục tiêu bảo vệ đêm nay
        </h4>
      </div>

      {/* Summary Box of Protection */}
      <div className="relative overflow-hidden p-3.5 rounded-[4px] bg-[linear-gradient(145deg,#251b13ed,#120e0bf5),url('/grimoire-leather.jpg')] bg-cover bg-center border border-[#8a6842] shadow-[inset_0_0_0_2px_#100b08,inset_0_0_20px_#080503a6,0_6px_18px_#08050380]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#d9bd88]">
            Mục tiêu bảo vệ ({isProtected ? '1/1' : nightState.protectSkipped ? 'Bỏ qua' : '0/1'}):
          </span>
          {isProtected ? (
            <span className="text-xs font-bold text-[#e5cc98] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Đã chọn người bảo vệ
            </span>
          ) : nightState.protectSkipped ? (
              <span className="text-xs font-bold text-[#d6b77d]">
              🚫 Đêm nay không bảo vệ ai
            </span>
          ) : (
            <span className="text-xs text-[#a9977e]">
              Chưa chọn
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="p-2.5 rounded-[4px] bg-[#100c09]/90 border border-[#795b3b] flex items-center justify-between shadow-[inset_0_0_12px_#080503a6]">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-[#c59b5f]">Đêm nay bảo vệ</div>
              <div className="font-bold text-sm text-[#f0e2c8]">
                {isProtected ? `${protectedP?.name} (#${protectedP?.id})` : nightState.protectSkipped ? 'Không bảo vệ ai' : 'Chưa chọn'}
              </div>
            </div>
            {isProtected && <Shield className="w-5 h-5 text-[#d0aa6c] fill-[#8b642f] drop-shadow-[0_1px_5px_rgba(197,155,95,0.28)]" />}
          </div>

          <div className="p-2.5 rounded-[4px] bg-[#170f0d]/90 border border-[#694139] flex items-center justify-between shadow-[inset_0_0_12px_#080503a6]">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-[#b99483]">Đêm trước đã bảo vệ</div>
              <div className="font-bold text-xs text-[#dfcfc0]">
                {lastNightP ? `${lastNightP.name} (#${lastNightP.id})` : 'Chưa có'}
              </div>
            </div>
            {lastNightP && <span className="text-[10px] text-[#e3aaa0] bg-[#321416] px-2 py-1 rounded-[3px] border border-[#824548]">Bị cấm</span>}
          </div>
        </div>
      </div>

      {/* Seat Picker for Bodyguard (Bodyguard player placed first) */}
      <PlayerSeatPicker
        players={sortedProtectPlayers}
        selectedIds={isProtected ? [nightState.protectedPlayerId] : []}
        disabledIds={nightState.lastNightProtectedId ? [nightState.lastNightProtectedId] : []}
        onSelect={(id) => {
          if (nightState.protectedPlayerId === id && !nightState.protectSkipped) {
            onSaveAction('protect', null, { protectSkipped: false });
          } else {
            onSaveAction('protect', id, { protectSkipped: false });
          }
        }}
        maxSelect={1}
        variant="protect"
        isWolfPlayer={isWolfPlayer}
      />

      {/* Action Buttons Footer */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => onSaveAction('protect', null, { protectSkipped: true })}
          aria-pressed={Boolean(nightState.protectSkipped)}
          data-button-variant={nightState.protectSkipped ? 'gold' : 'secondary'}
          className={`grimoire-button inline-flex items-center gap-1.5 text-caption px-3 ${
            nightState.protectSkipped
              ? 'border-[#d0aa6c] text-[#f0d6ab] shadow-[0_0_10px_#c59b5f25]'
              : 'text-[#d6c4a8]'
          }`}
        >
          🚫 Đêm Nay Không Bảo Vệ Ai
        </button>

        {(nightState.protectedPlayerId || nightState.protectSkipped) && (
          <button
            type="button"
            onClick={() => onSaveAction('protect', null, { protectSkipped: false })}
            data-button-variant="ghost"
            className="grimoire-button inline-flex items-center gap-1 text-caption px-2.5 text-[#bba98e]"
          >
            ✕ Xóa chọn lại
          </button>
        )}
      </div>
    </div>
  );
}
