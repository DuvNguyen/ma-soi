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
      <div className="relative bg-gradient-to-b from-[#180407]/95 via-[#0d0204]/90 to-[#070102]/95 backdrop-blur-md border-2 border-purple-600/90 rounded-3xl w-full max-w-xl max-h-[88dvh] flex flex-col shadow-[0_0_60px_rgba(168,85,247,0.4)] ring-1 ring-purple-500/50 overflow-hidden my-auto">
        {/* Werewolf Claw Marks */}
        <div className="absolute -top-6 -right-6 rotate-12 opacity-80 pointer-events-none">
          <ClawMarks size={120} color="#a855f7" />
        </div>

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-purple-950/80 flex items-center justify-between bg-gradient-to-r from-purple-950/40 via-transparent to-transparent shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-900/60 border border-purple-500 flex items-center justify-center text-purple-200 shadow-md">
              <Settings className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <h3 className="font-cinzel font-black text-base sm:text-xl text-slate-100">
                CÀI ĐẶT LUẬT CHƠI & HỆ THỐNG
              </h3>
              <p className="text-xs text-purple-300/80">
                Tùy chỉnh quy tắc ván đấu và lưu giữ trạng thái
              </p>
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
          <div className="p-4 rounded-2xl bg-[#141624] border border-purple-900/70 shadow-lg space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-950 border border-rose-500 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                  <WolfIcon className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                    <span>Ma Sói Có Thể Cắn Đồng Loại</span>
                    {canWolvesKillTeammates ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500 text-emerald-300">
                        Đang Bật
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-400">
                        Đang Tắt
                      </span>
                    )}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Cho phép bầy Ma Sói thống nhất cắn chính đồng bọn trong đêm để lừa Tiên Tri, hoặc loại bỏ đồng bọn khi bị nghi ngờ.
                  </p>
                </div>
              </div>

              {/* iOS-style toggle switch */}
              <button
                type="button"
                onClick={handleToggle}
                className={`hit-44 relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  canWolvesKillTeammates ? 'bg-rose-600 shadow-[0_0_12px_rgba(225,29,72,0.6)]' : 'bg-slate-800'
                }`}
                title="Bấm để bật/tắt luật này"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    canWolvesKillTeammates ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-900/60 text-amber-300/90 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Lưu ý: Mỗi lần bật/tắt luật này sẽ đặt lại bàn và bắt đầu một ván chơi mới.</span>
            </div>
          </div>

          {/* RULE TOGGLE: WOLVES WIN BY ELIMINATING ALL VILLAGERS */}
          {onToggleWolvesWinMode && (
            <div className="p-4 rounded-2xl bg-[#141624] border border-purple-900/70 shadow-lg flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-950 border border-rose-500/80 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                  <Skull className="w-4 h-4 text-rose-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2 flex-wrap">
                    <span>Sói Thắng Khi Loại Hết Dân (Luật Gốc)</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      wolvesWinByEliminatingAllVillagers
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}>
                      {wolvesWinByEliminatingAllVillagers ? 'Loại hết Dân' : 'Sói >= Dân'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Bật để chỉ kết thúc khi không còn Dân/Phe 3 nào sống sót. Tắt để Sói thắng ngay khi số Sói bằng hoặc hơn phe đối địch.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleWolvesWinMode(!wolvesWinByEliminatingAllVillagers)}
                className={`hit-44 relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  wolvesWinByEliminatingAllVillagers ? 'bg-rose-600 shadow-[0_0_12px_rgba(225,29,72,0.6)]' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    wolvesWinByEliminatingAllVillagers ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          {/* RULE TOGGLE: HUNTER SHOOTS ON LOVER HEARTBREAK */}
          {onToggleHunterShootOnLoverDeath && (
            <div className="p-4 rounded-2xl bg-[#141624] border border-purple-900/70 shadow-lg flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-950 border border-amber-500/80 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Shield className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2 flex-wrap">
                    <span>Thợ Săn Bắn Khi Chết Theo Người Yêu</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      hunterShootOnLoverDeath
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400'
                    }`}>
                      {hunterShootOnLoverDeath ? 'Được Bắn' : 'Không Bắn'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Tắt nếu bàn chơi chỉ cho Thợ Săn nổ súng khi bị Sói cắn hoặc bị treo cổ (chết theo cặp đôi Cupid sẽ không bắn).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleHunterShootOnLoverDeath(!hunterShootOnLoverDeath)}
                className={`hit-44 relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  hunterShootOnLoverDeath ? 'bg-amber-600 shadow-[0_0_12px_rgba(245,158,11,0.6)]' : 'bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    hunterShootOnLoverDeath ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}

          {/* TOGGLE TEST MODE (KHÔNG LƯU LỊCH SỬ ĐẤU) */}
          <div className="p-4 rounded-2xl bg-[#141624] border border-amber-900/60 shadow-lg space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-950 border border-amber-500/80 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <FlaskConical className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                    <span title="Chế Độ Thử Nghiệm (Test Mode)">Chế Độ Thử Nghiệm</span>
                    {isTestMode ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 border border-amber-500 text-amber-300">
                        Đang Bật
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-400">
                        Đang Tắt
                      </span>
                    )}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Dành cho Quản trò thử nghiệm tương tác role hoặc test ván đấu. Khi bật, ván chơi diễn ra bình thường nhưng kết quả sẽ không lưu vào Lịch sử Đấu.
                  </p>
                </div>
              </div>

              {/* Toggle Switch */}
              <button
                type="button"
                onClick={() => onToggleTestMode && onToggleTestMode(!isTestMode)}
                className={`hit-44 relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isTestMode ? 'bg-amber-600 shadow-[0_0_12px_rgba(217,119,6,0.6)]' : 'bg-slate-800'
                }`}
                title="Bật/tắt chế độ thử nghiệm"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    isTestMode ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {isTestMode && (
              <div className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-700/80 text-amber-200 text-[11px] flex items-center gap-2">
                <span className="font-bold">🧪 ĐANG BẬT:</span>
                <span>Ván đấu này sẽ KHÔNG ghi vào lịch sử lưu trữ.</span>
              </div>
            )}
          </div>

          {/* SYSTEM AUTO SAVE STATE STATUS CARD */}
          <div className="p-4 rounded-2xl bg-[#141624] border border-purple-900/70 shadow-lg space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-950 border border-purple-500 flex items-center justify-center text-purple-300 shrink-0">
                  <Database className="w-4 h-4 text-purple-300" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-100">
                    Tự Động Lưu Ván
                  </h4>
                  <p className="text-xs text-slate-400">
                    Bảo toàn 100% dữ liệu ván đấu khi tải lại trang
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500 text-emerald-300 text-xs font-bold shadow-sm">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hoạt Động</span>
              </div>
            </div>

            <div className="pl-12 flex items-center justify-between gap-2 flex-wrap">
              <p className="text-[11px] text-slate-400">
                Bộ bài & nhóm người chơi được cache 7 ngày (tự xóa khi lưu/sửa/xóa).
              </p>
              <button
                type="button"
                disabled={isRefreshingCache}
                onClick={async () => {
                  setIsRefreshingCache(true);
                  try {
                    clearCloudDataCache();
                    await Promise.all([
                      fetchTemplates({ forceRefresh: true }),
                      fetchRosters({ forceRefresh: true })
                    ]);
                    showAlert({
                      title: 'ĐÃ LÀM MỚI CACHE',
                      message: 'Đã xóa cache cũ và tải lại danh sách bộ bài & nhóm người chơi mới nhất từ Neon DB.',
                      variant: 'cyan'
                    });
                  } finally {
                    setIsRefreshingCache(false);
                  }
                }}
                className="text-xs font-bold px-2.5 py-1 rounded-xl border border-purple-700/80 bg-purple-950/70 hover:bg-purple-900 text-purple-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingCache ? 'animate-spin' : ''}`} />
                <span>{isRefreshingCache ? 'Đang tải...' : 'Làm mới cache'}</span>
              </button>
            </div>
          </div>

          {/* IPHONE PWA APP INSTALLATION CARD */}
          <div className="p-4 rounded-2xl bg-[#141624] border border-purple-900/70 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-950 border border-purple-500 flex items-center justify-center text-purple-300 shrink-0">
                  <Smartphone className="w-4 h-4 text-purple-300" />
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
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500 text-emerald-300 text-xs font-bold shadow-sm">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã Cài Đặt</span>
                </div>
              ) : (
                <GothicButton
                  type="button"
                  size="sm"
                  variant="witch"
                  onClick={() => setShowIosGuide(!showIosGuide)}
                >
                  {showIosGuide ? 'Thu Gọn ▲' : 'Xem Hướng Dẫn ▼'}
                </GothicButton>
              )}
            </div>

            {showIosGuide && (
              <div className="pt-2 border-t border-purple-950/60 space-y-2 text-xs text-slate-300 animate-fade-in">
                <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-900/50 space-y-2">
                  <div className="font-bold text-purple-200 flex items-center gap-1.5">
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
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-purple-300 text-[11px] font-bold"><PlusSquare className="w-3 h-3 inline mr-1 text-purple-400" /> Thêm vào MH chính</span>
                      <span>(Add to Home Screen).</span>
                    </li>
                  </ol>
                  <p className="text-[11px] text-emerald-400/90 italic pt-1">
                    ✓ Sau khi thêm, icon Ma Sói sẽ xuất hiện ngoài màn hình iPhone. Mở lên sẽ chạy toàn màn hình, không có thanh URL Safari, chạy mượt mà offline!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer - Fixed & Visible on Mobile */}
        <div className="p-3 sm:p-4 border-t border-purple-950 bg-[#0d0e19] flex items-center justify-end shrink-0">
          <GothicButton variant="witch" size="sm" onClick={onClose} className="w-full sm:w-auto h-9">
            Đóng Cài Đặt
          </GothicButton>
        </div>
      </div>
    </div>
  );
}
