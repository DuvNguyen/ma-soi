import React from 'react';
import { Heart } from 'lucide-react';
import PlayerSeatPicker from '../PlayerSeatPicker';
import { getPlayerRole } from '../../utils/roleUtils';

export default function NightCupidStep({
  players,
  nightState,
  onSaveAction,
  isWolfPlayer
}) {
  const chosen = nightState.cupidChosenIds || [];
  const p1 = players.find(x => x.id === chosen[0]);
  const p2 = players.find(x => x.id === chosen[1]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-pink-400 fill-pink-500/40" />
          <h4 className="font-bold text-sm text-pink-200 font-cinzel">
            Ghép đôi Cupid
          </h4>
        </div>
        {chosen.length > 0 && (
          <button
            type="button"
            onClick={() => onSaveAction('cupid', [])}
            className="text-xs text-pink-300 hover:text-pink-100 px-2.5 py-1 rounded-lg bg-pink-950/60 border border-pink-700/60 flex items-center gap-1 font-bold cursor-pointer transition-colors shadow-sm"
          >
            ✕ Xóa chọn lại
          </button>
        )}
      </div>

      {/* SUMMARY COUPLE BOX */}
      <div className="p-3.5 rounded-[4px] bg-[#161311] border border-[#8a6d43] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#d6c4a8]">Cặp đôi ghép nối ({chosen.length}/2):</span>
          <span className="text-[#e5a9ad] font-bold">
            {chosen.length === 2 ? (
              <span className="text-[#f0b9bd] font-bold">❤️ Đã chọn đủ 2 người</span>
            ) : (
              <span className="text-[#a89070] font-normal">Chọn thêm {2 - chosen.length} người</span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <div className={`p-2.5 rounded-[3px] border text-center transition-colors ${
            p1 ? 'bg-[#3d1115] border-[#8c272e] text-[#f7d5d8]' : 'bg-[#1a1410] border-[#4a392a] text-[#8c785c]'
          }`}>
            <div className="text-[10px] uppercase font-bold text-[#a89070]">Người Yêu 1</div>
            <div className="text-sm font-bold truncate mt-0.5">{p1 ? p1.name : '--- Chưa chọn ---'}</div>
            {p1 && (
              <div className="text-[10px] text-[#e5a9ad]">
                {getPlayerRole(p1)?.name ? `(${getPlayerRole(p1).name})` : '(Chưa lộ vai)'}
              </div>
            )}
          </div>

          <div className={`p-2.5 rounded-[3px] border text-center transition-colors ${
            p2 ? 'bg-[#3d1115] border-[#8c272e] text-[#f7d5d8]' : 'bg-[#1a1410] border-[#4a392a] text-[#8c785c]'
          }`}>
            <div className="text-[10px] uppercase font-bold text-[#a89070]">Người Yêu 2</div>
            <div className="text-sm font-bold truncate mt-0.5">{p2 ? p2.name : '--- Chưa chọn ---'}</div>
            {p2 && (
              <div className="text-[10px] text-[#e5a9ad]">
                {getPlayerRole(p2)?.name ? `(${getPlayerRole(p2).name})` : '(Chưa lộ vai)'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SEAT MATRIX FOR CUPID */}
      <PlayerSeatPicker
        players={players}
        selectedIds={chosen}
        onSelect={(id) => {
          let next = [];
          if (chosen.includes(id)) {
            next = chosen.filter(x => x !== id);
          } else if (chosen.length < 2) {
            next = [...chosen, id];
          } else {
            next = [chosen[1], id];
          }
          onSaveAction('cupid', next);
        }}
        maxSelect={2}
        variant="cupid"
        isWolfPlayer={isWolfPlayer}
      />

      {chosen.length > 0 && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => onSaveAction('cupid', [])}
            className="text-xs text-slate-400 hover:text-pink-300 flex items-center gap-1 font-medium cursor-pointer transition-colors"
          >
            ✕ Xóa chọn lại
          </button>
        </div>
      )}
    </div>
  );
}
