import React from 'react';
import { Clock, Play, Pause, Bell, Volume2 } from 'lucide-react';
import GothicButton from '../ui/GothicButton';
import GrimoireFrame from '../ui/GrimoireFrame';
import triggerHaptic from '../../utils/haptics';
import { isWolfPlayer, getPlayerRole, isHostileThirdParty } from '../../utils/roleUtils';

export default function DayDiscussionTimer({
  timeLeft,
  setTimeLeft,
  isTimerRunning,
  setIsTimerRunning,
  formatTime,
  alivePlayers,
  players,
  nightState = {},
  isVillageCursed = false
}) {
  const silencedPlayer = nightState?.silencedPlayerId && !nightState?.moonPriestessSkipped
    ? players.find(p => p.id === nightState.silencedPlayerId)
    : null;

  const apothecarySleepPlayer = nightState?.apothecarySleepTargetId && !nightState?.apothecarySkipped
    ? players.find(p => p.id === nightState.apothecarySleepTargetId)
    : players.find(p => p.isAsleepByApothecary);

  const soothsayerPlayer = nightState?.soothsayerTargetId && !nightState?.soothsayerSkipped
    ? players.find(p => p.id === nightState.soothsayerTargetId)
    : null;

  // Bear Tamer logic
  const bearTamer = players.find(p => p.isAlive && ((p.currentRoleId || p.roleId) === 'nguoi-thuan-phuc-gau' || getPlayerRole(p)?.id === 'nguoi-thuan-phuc-gau' || (p.currentRoleId || p.roleId) === 'than-gau'));
  let bearData = null;

  // Transformed Wild Child (Con Hoang hóa Sói do Mẹ chết)
  const transformedWildChildren = players.filter(p => p.isAlive && p.isCursedWolf && p.originalRoleId === 'dua-tre-hoang-da');

  // Living Devoted Servant (Người Đầy Tớ Tận Tụy) - bị khóa nếu Già Làng đã nguyền phe Dân
  const livingServants = !isVillageCursed
    ? players.filter(p => p.isAlive && ((p.currentRoleId || p.roleId) === 'nguoi-day-to-tan-tuy' || getPlayerRole(p)?.id === 'nguoi-day-to-tan-tuy'))
    : [];

  const aliveWolvesCount = players.filter(p => p.isAlive && isWolfPlayer(p)).length;
  const aliveThirdPartyCount = players.filter(p => p.isAlive && isHostileThirdParty(p)).length;

  if (bearTamer && !isVillageCursed && alivePlayers.length > 2) {
    const sortedAlive = [...alivePlayers].sort((a, b) => a.id - b.id);
    const idx = sortedAlive.findIndex(p => p.id === bearTamer.id);
    if (idx !== -1) {
      const leftNeighbor = sortedAlive[(idx - 1 + sortedAlive.length) % sortedAlive.length];
      const rightNeighbor = sortedAlive[(idx + 1) % sortedAlive.length];
      const isSelfWolf = isWolfPlayer(bearTamer);
      const bearHasWolf = isSelfWolf || isWolfPlayer(leftNeighbor) || isWolfPlayer(rightNeighbor);
      bearData = { bearTamer, leftNeighbor, rightNeighbor, bearHasWolf, isSelfWolf };
    }
  }

  return (
    <div className="space-y-4">
      {/* Cảnh báo Sói đã chết sạch nhưng còn Phe Thứ 3 */}
      {aliveWolvesCount === 0 && aliveThirdPartyCount > 0 && (
        <div className="p-3.5 rounded-[4px] bg-[#1e1813] border-2 border-[#c59b5f] text-[#efe2c9] flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[3px] bg-[#332412] border border-[#c59b5f] flex items-center justify-center text-[#f0d6ab] text-lg shrink-0">
              ⚔️
            </div>
            <div>
              <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">
                Ma Sói Đã Chết Hết — Chưa Thể Tuyên Bố Chiến Thắng
              </h4>
              <p className="text-xs text-[#d6c4a8] mt-0.5">
                Vẫn còn thế lực Phe Thứ 3 độc lập đang ẩn náu. Dân Làng phải tìm ra và biểu quyết loại bỏ Phe Thứ 3 để giành chiến thắng chung cuộc.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px] bg-[#332412] text-[#f0d6ab] border border-[#8a6d43] shrink-0">
            Còn Phe Thứ 3
          </span>
        </div>
      )}

      {/* Silenced Player Warning Banner (Nguyệt Nữ) */}
      {silencedPlayer && silencedPlayer.isAlive && (
        <div className="p-3.5 rounded-[4px] bg-[#161311] border border-[#8a6d43] text-[#e6d5b8] flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#8a6d43] flex items-center justify-center text-[#e8cfa8] text-lg shrink-0">
              🔇
            </div>
            <div>
              <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">
                Bị Câm Lặng: #{silencedPlayer.id} {silencedPlayer.name}
              </h4>
              <p className="text-xs text-[#c5b396] mt-0.5">
                Bị Nguyệt Nữ khóa phép trong đêm qua. Toàn bộ năng lực ban đêm của người chơi này đã bị vô hiệu hóa!
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px] bg-[#2a2016] text-[#e8cfa8] border border-[#8a6d43] shrink-0">
            Nguyệt Nữ
          </span>
        </div>
      )}

      {/* Apothecary Sleep Banner (Dược Sĩ - Thuốc Mê) */}
      {apothecarySleepPlayer && apothecarySleepPlayer.isAlive && (
        <div className="p-3.5 rounded-[4px] bg-[#161311] border border-[#8a6d43] text-[#e6d5b8] flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#8a6d43] flex items-center justify-center text-[#e8cfa8] text-lg shrink-0">
              💤
            </div>
            <div>
              <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">
                Thuốc Mê: #{apothecarySleepPlayer.id} {apothecarySleepPlayer.name}
              </h4>
              <p className="text-xs text-[#c5b396] mt-0.5">
                Bị Dược Sĩ gây mê. Người chơi này bị cấm phát biểu và cấm biểu quyết trong ngày hôm nay!
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px] bg-[#2a2016] text-[#e8cfa8] border border-[#8a6d43] shrink-0">
            Dược Sĩ
          </span>
        </div>
      )}

      {/* Soothsayer Spiritual Inquiry Banner (Bà Đồng) */}
      {soothsayerPlayer && soothsayerPlayer.isAlive && (
        <div className="p-3.5 rounded-[4px] bg-[#161311] border border-[#8a6d43] text-[#e6d5b8] flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#8a6d43] flex items-center justify-center text-[#e8cfa8] text-lg shrink-0">
              🔮
            </div>
            <div>
              <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">
                Linh Cảm Bà Đồng: #{soothsayerPlayer.id} {soothsayerPlayer.name}
              </h4>
              <p className="text-xs text-[#c5b396] mt-0.5">
                {nightState?.soothsayerQuestion ? `Câu hỏi: "${nightState.soothsayerQuestion}" — Phải trả lời trước làng hôm nay.` : 'Bà Đồng chỉ định trả lời câu hỏi tâm linh trước làng.'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px] bg-[#2a2016] text-[#e8cfa8] border border-[#8a6d43] shrink-0">
            Bà Đồng
          </span>
        </div>
      )}

      {/* Spiritualist Ghost Suspicion Banner (Người Gọi Hồn) */}
      {nightState?.spiritualistSuspectId && !nightState?.spiritualistSkipped && (() => {
        const suspect = players.find(p => p.id === nightState.spiritualistSuspectId);
        if (!suspect) return null;
        return (
          <div className="p-3.5 rounded-[4px] bg-[#161311] border border-[#8a6d43] text-[#e6d5b8] flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[3px] bg-[#2a2016] border border-[#8a6d43] flex items-center justify-center text-[#e8cfa8] text-lg shrink-0">
                👻
              </div>
              <div>
                <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">
                  Hồn Ma Chỉ Điểm: #{suspect.id} {suspect.name}
                </h4>
                <p className="text-xs text-[#c5b396] mt-0.5">
                  Linh hồn người vừa chết trong làng đã bí mật chỉ tay vào người này trước sự chứng kiến của Người Gọi Hồn.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-[2px] bg-[#2a2016] text-[#e8cfa8] border border-[#8a6d43] shrink-0">
              Người Gọi Hồn
            </span>
          </div>
        );
      })()}

      {/* Transformed Wild Child (Con Hoang hóa Sói) Notification Banner */}
      {transformedWildChildren.map(wc => {
        const idol = players.find(p => p.id === wc.idolId || p.id === nightState?.wildChildIdolId);
        return (
          <div key={wc.id} className="p-3.5 rounded-[4px] bg-[#290b0f] border-2 border-[#7c1d23] text-[#f7d5d8] flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[3px] bg-[#3d1115] border border-[#8c272e] flex items-center justify-center text-[#f0b9bd] text-lg shrink-0">
                🐺
              </div>
              <div>
                <h4 className="font-bold text-[#f7d5d8] text-sm font-cinzel flex items-center gap-2">
                  <span>Con Hoang Hóa Sói: #{wc.id} {wc.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-[2px] bg-[#3d1115] border border-[#8c272e] text-[#f0b9bd] font-bold">
                    Phe Sói 🐺
                  </span>
                </h4>
                <p className="text-xs text-[#e5a9ad] mt-0.5">
                  {idol ? `Mẹ / Thần tượng (${idol.name} #${idol.id}) đã qua đời ➔ Con Hoang đã thức tỉnh bản năng Ma Sói.` : 'Thần tượng đã qua đời ➔ Con Hoang đã thức tỉnh bản năng Ma Sói.'}
                </p>
              </div>
            </div>
            <div className="text-[11px] font-bold text-[#f0d6ab] bg-[#1a1410] border border-[#8a6d43] px-2.5 py-1 rounded-[3px] shrink-0 hidden sm:block">
              Chạm vai bí mật
            </div>
          </div>
        );
      })}

      {/* Devoted Servant Banner (Người Đầy Tớ Tận Tụy) */}
      {livingServants.map(servant => (
        <GrimoireFrame key={servant.id}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-lg shrink-0">🗝️</span>
              <div className="min-w-0">
                <div className="font-cinzel font-bold text-sm text-[#1a1410] truncate">
                  Người Hầu: #{servant.id} {servant.name}
                </div>
                <div className="text-xs text-[#4a392a]">
                  Có quyền lấy lá khi có người bị treo cổ
                </div>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-[3px] bg-[#1a1410] text-[#efe2c9] font-bold shrink-0">
              Sẵn sàng
            </span>
          </div>
        </GrimoireFrame>
      ))}

      {/* Discussion Timer Card */}
      <GrimoireFrame>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-7 h-7 text-[#1a1410]" />
            <div>
              <div className="text-[10px] uppercase tracking-[0.15em] text-[#5c4938] font-bold">
                Thời Gian Thảo Luận
              </div>
              <div className="text-3xl font-black font-cinzel text-[#1a1410]">
                {formatTime(timeLeft)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-center">
            <GothicButton
              variant={isTimerRunning ? 'blood' : 'primary'}
              size="sm"
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              icon={isTimerRunning ? Pause : Play}
            >
              {isTimerRunning ? 'Tạm Dừng' : 'Bắt Đầu'}
            </GothicButton>
            <GothicButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsTimerRunning(false);
                setTimeLeft(60);
              }}
            >
              1p
            </GothicButton>
            <GothicButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsTimerRunning(false);
                setTimeLeft(180);
              }}
            >
              3p
            </GothicButton>
            <GothicButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsTimerRunning(false);
                setTimeLeft(300);
              }}
            >
              5p
            </GothicButton>
          </div>
        </div>
      </GrimoireFrame>

      {/* Timer Expired Alarm Banner */}
      {timeLeft === 0 && (
        <GrimoireFrame variant="crimson">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-[#7c1d23] shrink-0" />
              <div>
                <h4 className="font-bold text-[#1a1410] text-sm font-cinzel">Hết giờ thảo luận</h4>
                <p className="text-xs text-[#5c1218]">Chuyển sang biểu quyết giơ tay</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerHaptic('timer-end')}
              data-button-variant="secondary"
              className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-3"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Báo Lại
            </button>
          </div>
        </GrimoireFrame>
      )}

      {/* BEAR TAMER: NGƯỜI THUẦN PHỤC GẤU */}
      {bearData && (
        <GrimoireFrame variant={bearData.bearHasWolf ? 'crimson' : 'parchment'}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl shrink-0">🐻</span>
              <div className="font-cinzel font-bold text-sm text-[#1a1410] truncate">
                Thần Gấu: #{bearData.bearTamer.id} {bearData.bearTamer.name}
              </div>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-[3px] border shrink-0 ${
              bearData.bearHasWolf
                ? 'bg-[#7c1d23] border-[#1a1410] text-[#efe2c9]'
                : 'bg-[#d6c7aa] border-[#1a1410]/40 text-[#3a2e22]'
            }`}>
              {bearData.bearHasWolf ? 'Gấu gầm' : 'Gấu im'}
            </span>
          </div>
        </GrimoireFrame>
      )}
    </div>
  );
}
