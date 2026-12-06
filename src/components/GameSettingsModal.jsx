import React, { useState, useEffect } from 'react';
import { Settings, Shield, Skull, Check, X, AlertTriangle, RefreshCw, Database, Smartphone, Share2, PlusSquare, FlaskConical } from 'lucide-react';
import GothicButton from './ui/GothicButton';
import IconButton from './ui/IconButton';
import ClawMarks from './ui/ClawMarks';
import WolfIcon from './ui/WolfIcon';
import { useGothicDialog } from '../context/GothicDialogContext';
import { clearCloudDataCache, fetchTemplates, fetchRosters } from '../services/api';

export default function GameSettingsModal({
  isOpen,
  onClose,
  canWolvesKillTeammates,
  onToggleWolvesKillTeammates,
  wolvesWinByEliminatingAllVillagers = false,
  onToggleWolvesWinMode,
  hunterShootOnLoverDeath = true,
  onToggleHunterShootOnLoverDeath,
  isTestMode = false,
  onToggleTestMode
}) {
  const { showConfirm, showAlert } = useGothicDialog();
  const [isRefreshingCache, setIsRefreshingCache] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Check if running as iOS Standalone PWA
    const isRunningStandalone = 
      window.navigator.standalone === true || 
      window.matchMedia('(display-mode: standalone)').matches;
    setIsStandalone(Boolean(isRunningStandalone));
  }, []);

  if (!isOpen) return null;

  const handleToggle = () => {
    const nextState = !canWolvesKillTeammates;
    showConfirm({
      title: 'THIẾT LẬP VÁN CHƠI MỚI?',
      message: `Bạn đang ${nextState ? 'BẬT' : 'TẮT'} luật:\n"Ma Sói Có Thể Cắn Đồng Loại".\n\n⚠️ Theo quy định, mỗi lần thay đổi luật này hệ thống sẽ đặt lại bàn và bắt đầu ván chơi mới từ Đêm 1.\nBạn có chắc chắn muốn áp dụng và bắt đầu game mới?`,
      variant: 'warning',
      confirmText: nextState ? 'Bật Luật & Chơi Game Mới 🐺' : 'Tắt Luật & Chơi Game Mới',
      cancelText: 'Hủy Bỏ',
      onConfirm: () => {
        onToggleWolvesKillTeammates(nextState);
        onClose();
      }
    });
  };

  return (
    <div 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div className="grimoire-book relative w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden my-auto" role="dialog" aria-modal="true" aria-label="Cài đặt luật chơi và hệ thống">
        {/* Werewolf Claw Marks */}
        <div className="absolute -top-6 -right-6 rotate-12 opacity-20 pointer-events-none">
          <ClawMarks size={120} color="#8b4b35" />
        </div>

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#4a392a] flex items-center justify-between bg-[#1e1813] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#332412] border border-[#c59b5f] flex items-center justify-center text-[#efe2c9] shadow-md">
              <Settings className="w-5 h-5 text-[#c59b5f]" />
            </div>
            <div>
              <h3 className="font-cinzel font-black text-base sm:text-xl text-slate-100">
                Cài Đặt Luật Chơi & Hệ Thống
              </h3>
            </div>
          </div>

          <IconButton
            icon={X}
            label="Đóng cài đặt"
            onClick={onClose}
          />
        </div>

        {/* Modal Content - Scrollable */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 overscroll-contain pr-2 sm:pr-4">
          {/* RULE TOGGLE: WEREWOLVES CAN BITE TEAMMATES */}
          <div className="p-4 rounded-card bg-surface-1 border border-line space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-950 border border-rose-500 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                  <WolfIcon className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex flex-wrap items-center gap-2">
                    <span>Ma Sói Có Thể Cắn Đồng Loại</span>
                    {canWolvesKillTeammates ? (
                      <span className="text-caption font-bold px-2 py-0.5 rounded-full bg-surface-2 border border-village/60 text-ink">
                        Đang Bật
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1a1410] border border-slate-700 text-slate-400">
                        Đang Tắt
                      </span>
                    )}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Bầy Sói có thể chọn Sói khác làm mục tiêu trong đêm.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-label="Ma Sói có thể cắn đồng loại"
                aria-checked={canWolvesKillTeammates}
                onClick={handleToggle}
                className="grimoire-switch"
              />
            </div>

            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-900/60 text-amber-300/90 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Lưu ý: Mỗi lần bật/tắt luật này sẽ đặt lại bàn và bắt đầu một ván chơi mới.</span>
            </div>
          </div>

          {/* RULE TOGGLE: WOLVES WIN BY ELIMINATING ALL VILLAGERS */}
          {onToggleWolvesWinMode && (
            <div className="p-4 rounded-card bg-surface-1 border border-line flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-950 border border-rose-500/80 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                  <Skull className="w-4 h-4 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2 flex-wrap">
                    <span>Sói Thắng Khi Loại Hết Dân (Luật Gốc)</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      wolvesWinByEliminatingAllVillagers
                        ? 'bg-surface-2 border-village/60 text-ink'
                        : 'bg-[#1a1410] border-slate-700 text-slate-400'
                    }`}>
                      {wolvesWinByEliminatingAllVillagers ? 'Loại hết Dân' : 'Sói ≥ Dân'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Sói thắng khi loại hết Dân và phe thứ ba, hoặc khi quân số bằng hay vượt phe đối địch, tùy chế độ.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Sói thắng khi loại hết Dân"
                aria-checked={wolvesWinByEliminatingAllVillagers}
                onClick={() => onToggleWolvesWinMode(!wolvesWinByEliminatingAllVillagers)}
                className="grimoire-switch"
              />
            </div>
          )}

          {/* RULE TOGGLE: HUNTER SHOOTS ON LOVER HEARTBREAK */}
          {onToggleHunterShootOnLoverDeath && (
            <div className="p-4 rounded-card bg-surface-1 border border-line flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-950 border border-amber-500/80 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Shield className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2 flex-wrap">
                    <span>Thợ Săn Bắn Khi Chết Theo Người Yêu</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      hunterShootOnLoverDeath
                        ? 'bg-surface-2 border-village/60 text-ink'
                        : 'bg-[#1a1410] border-slate-700 text-slate-400'
                    }`}>
                      {hunterShootOnLoverDeath ? 'Được Bắn' : 'Không Bắn'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Phát súng cuối khi Thợ Săn chết theo cặp đôi Cupid.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Thợ Săn bắn khi chết theo người yêu"
                aria-checked={hunterShootOnLoverDeath}
                onClick={() => onToggleHunterShootOnLoverDeath(!hunterShootOnLoverDeath)}
                className="grimoire-switch"
              />
            </div>
          )}

          {/* TOGGLE TEST MODE (KHÔNG LƯU LỊCH SỬ ĐẤU) */}
          <div className="p-4 rounded-card bg-surface-1 border border-line space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-950 border border-amber-500/80 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <FlaskConical className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex flex-wrap items-center gap-2">
                    <span title="Chế Độ Thử Nghiệm (Test Mode)">Chế Độ Thử Nghiệm</span>
                    {isTestMode ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 border border-amber-500 text-amber-300">
                        Đang Bật
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1a1410] border border-slate-700 text-slate-400">
                        Đang Tắt
                      </span>
                    )}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Ván thử không xuất hiện trong lịch sử đấu.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                role="switch"
                aria-label="Chế độ thử nghiệm"
                aria-checked={isTestMode}
                onClick={() => onToggleTestMode && onToggleTestMode(!isTestMode)}
                className="grimoire-switch"
              />
            </div>

            {isTestMode && (
              <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-700/80 text-amber-200 text-[11px] flex items-center gap-2">
                <span className="font-bold">🧪 Đang bật</span>
                <span>Ván đấu này sẽ KHÔNG ghi vào lịch sử lưu trữ.</span>
              </div>
            )}
          </div>

          {/* SYSTEM AUTO SAVE STATE STATUS CARD */}
          <div className="p-4 rounded-card bg-surface-1 border border-line space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#c59b5f] shrink-0">
                  <Database className="w-4 h-4 text-[#c59b5f]" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100">
                    Tự Động Lưu Ván
                  </h4>
                  <p className="text-xs text-slate-400">
                    Lưu tiến độ khi tải lại trang
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 border border-village/60 text-ink text-xs font-bold shadow-sm">
                <Check className="w-3.5 h-3.5 text-village" />
                <span>Hoạt Động</span>
              </div>
            </div>

            <div className="pl-12 flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] text-slate-400">
                Bộ bài và nhóm người chơi
              </p>
              <GothicButton
                type="button"
                size="sm"
                variant="secondary"
                disabled={isRefreshingCache}
                aria-busy={isRefreshingCache}
                onClick={async () => {
                  setIsRefreshingCache(true);
                  try {
                    clearCloudDataCache();
                    await Promise.all([
                      fetchTemplates({ forceRefresh: true }),
                      fetchRosters({ forceRefresh: true })
                    ]);
                    showAlert({
                      title: 'Đã cập nhật dữ liệu',
                      message: 'Bộ bài và nhóm người chơi đã được tải lại.',
                      variant: 'cyan'
                    });
                  } finally {
                    setIsRefreshingCache(false);
                  }
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCache ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {isRefreshingCache ? 'Đang tải…' : 'Tải lại dữ liệu'}
                </span>
              </GothicButton>
            </div>
          </div>

          {/* IPHONE PWA APP INSTALLATION CARD */}
          <div className="p-4 rounded-card bg-surface-1 border border-line space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#c59b5f] shrink-0">
                  <Smartphone className="w-4 h-4 text-[#c59b5f]" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                    <span>Cài Lên Màn Hình iPhone</span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Cài vào màn hình chính để dùng toàn màn hình, mượt mà như App Store
                  </p>
                </div>
              </div>

              {isStandalone ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 border border-village/60 text-ink text-xs font-bold shadow-sm">
                  <Check className="w-3.5 h-3.5 text-village" />
                  <span>Đã Cài Đặt</span>
                </div>
              ) : (
                <GothicButton
                  type="button"
                  size="sm"
                  variant="witch"
                  aria-expanded={showIosGuide}
                  onClick={() => setShowIosGuide(!showIosGuide)}
                >
                  {showIosGuide ? 'Thu Gọn ▲' : 'Xem Hướng Dẫn ▼'}
                </GothicButton>
              )}
            </div>

            {showIosGuide && (
              <div className="pt-2 border-t border-[#4a392a] space-y-2 text-xs text-slate-300 animate-fade-in">
                <div className="p-3 rounded-xl bg-[#2a2016] border border-[#6b5335] space-y-2">
                  <div className="font-bold text-[#efe2c9] flex items-center gap-1.5">
                    <span>Cách thêm vào màn hình chính iPhone (3 bước):</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-300 pl-1">
                    <li>
                      Mở trang web này bằng trình duyệt <strong>Safari</strong> trên iPhone.
                    </li>
                    <li className="flex items-center gap-1.5 flex-wrap">
                      <span>Bấm nút <strong>Chia sẻ</strong> (biểu tượng</span>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-mono"><Share2 className="w-3 h-3 inline mr-1" /> Share</span>
                      <span>ở thanh công cụ Safari dưới cùng).</span>
                    </li>
                    <li className="flex items-center gap-1.5 flex-wrap">
                      <span>Cuộn xuống và chọn</span>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[#c59b5f] text-[11px] font-bold"><PlusSquare className="w-3 h-3 inline mr-1 text-[#c59b5f]" /> Thêm vào MH chính</span>
                      <span>(Add to Home Screen).</span>
                    </li>
                  </ol>
                  <p className="text-[11px] text-village/90 italic pt-1">
                    ✓ Sau khi thêm, icon Ma Sói sẽ xuất hiện ngoài màn hình iPhone. Mở lên sẽ chạy toàn màn hình, không có thanh URL Safari, chạy mượt mà offline!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer - Fixed & Visible on Mobile */}
        <div className="p-3 sm:p-4 border-t border-[#4a392a] bg-[#161311] flex items-center justify-end shrink-0">
          <GothicButton variant="witch" size="sm" onClick={onClose} className="w-full sm:w-auto h-9">
            Đóng Cài Đặt
          </GothicButton>
        </div>
      </div>
    </div>
  );
}
