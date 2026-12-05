import React from 'react';
import { Skull, Crosshair, Swords } from 'lucide-react';
import { getPlayerRole, isWolfPlayer } from '../../utils/roleUtils';
import GrimoireFrame, { GrimoireRibbon } from '../ui/GrimoireFrame';

export default function DayCasualtyAnnouncement({
  players,
  roundNumber,
  nightLogs,
  isVillageCursed = false,
  onOpenRustySwordModal
}) {
  const deadTonight = players.filter(p => !p.isAlive && p.deathPhase === `Đêm ${roundNumber}`);
  const deadFromHunter = players.filter(
    p => !p.isAlive &&
    p.deathReason?.toLowerCase().includes('thợ săn') &&
    (p.deathPhase === `Đêm ${roundNumber}` || p.deathPhase === `Ngày ${roundNumber}`)
  );
  const deadRustyKnight = !isVillageCursed
    ? deadTonight.find(p =>
        (getPlayerRole(p)?.id === 'hiep-si-kiem-gi' || p.currentRoleId === 'hiep-si-kiem-gi' || p.roleId === 'hiep-si-kiem-gi') &&
        (p.deathReason?.includes('Sói') || p.deathReason?.includes('Thầy Thôi Miên'))
      )
    : null;
  const poisonedWolf = players.find(p => p.isAlive && isWolfPlayer(p) && p.poisonedByRustySword && p.rustySwordPoisonRound === roundNumber + 1);
  const detailLogs = (nightLogs || []).filter(log => !log.startsWith('Đêm qua có ') && !log.startsWith('Đêm qua bình yên'));

  return (
    <div className="space-y-3">
      {/* BẢN TIN BÌNH MINH — TRANG GIẤY DA KHẮC GỖ */}
      <GrimoireFrame variant={deadTonight.length > 0 ? 'crimson' : 'parchment'}>
        <div className="text-center mb-3">
          <GrimoireRibbon>Bản Tin Bình Minh</GrimoireRibbon>
        </div>

        <div className="flex items-center justify-center gap-2.5 font-cinzel text-sm sm:text-base font-black text-center py-1">
          <Skull className={`w-5 h-5 shrink-0 ${deadTonight.length > 0 ? 'text-[#7c1d23]' : 'text-[#3a2e22]'}`} />
          <div>
            {deadTonight.length > 0 ? (
              <span className="text-[#1a1410]">
                Đêm qua có <span className="text-[#7c1d23] underline underline-offset-4">{deadTonight.length} người chết</span>: {deadTonight.map(p => `${p.name} (#${p.id})`).join(', ')}.
              </span>
            ) : (
              <span className="text-[#1a1410]">
                Đêm qua bình yên, không có ai chết.
              </span>
            )}
          </div>
        </div>

        {/* NẠN NHÂN TỪ PHÁT SÚNG THỢ SĂN */}
        {deadFromHunter.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-[#1a1410]/30 flex items-center justify-center gap-2 font-cinzel text-xs sm:text-sm font-bold text-[#5c1218]">
            <Crosshair className="w-4 h-4 shrink-0 text-[#7c1d23]" />
            <span>
              Thợ Săn bắn hạ: {deadFromHunter.map(p => `${p.name} (#${p.id})`).join(', ')}.
            </span>
          </div>
        )}

        {/* CHI TIẾT SỰ KIỆN ĐÊM */}
        {detailLogs.length > 0 && (
          <ul className="mt-3 pt-3 border-t border-[#1a1410]/30 space-y-1.5 text-xs sm:text-sm text-[#2c2219]">
            {detailLogs.map((log, index) => (
              <li key={index} className="flex items-start gap-2 leading-relaxed">
                <span className="text-[#7c1d23] mt-0.5 shrink-0 font-bold">✦</span>
                <span>{log}</span>
              </li>
            ))}
          </ul>
        )}
      </GrimoireFrame>

      {/* HIỆP SĨ KIẾM GỈ — CHỌN SÓI NHIỄM ĐỘC THỦ CÔNG */}
      {(deadRustyKnight || poisonedWolf) && onOpenRustySwordModal && (
        <GrimoireFrame variant="crimson">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Swords className="w-5 h-5 shrink-0 text-[#7c1d23]" />
              <div className="min-w-0">
                <div className="font-cinzel font-black text-sm text-[#1a1410] truncate">
                  {poisonedWolf
                    ? `Kiếm Gỉ: #${poisonedWolf.id} ${poisonedWolf.name} trúng độc`
                    : `Kiếm Gỉ (${deadRustyKnight?.name}) bị Sói cắn`}
                </div>
                <div className="text-xs text-[#4a392a] truncate">
                  {poisonedWolf
                    ? 'Con Sói này sẽ chết vào đêm kế tiếp'
                    : 'Chọn con Sói gần nhất bên trái để nhiễm độc'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenRustySwordModal(deadRustyKnight)}
              className="px-3 py-1.5 rounded-[4px] bg-[#1a1410] hover:bg-[#33271f] border border-[#1a1410] text-[#efe2c9] font-bold text-xs shrink-0 cursor-pointer active:scale-95 transition-all"
            >
              {poisonedWolf ? 'Đổi Sói' : 'Chọn Sói'}
            </button>
          </div>
        </GrimoireFrame>
      )}
    </div>
  );
}
