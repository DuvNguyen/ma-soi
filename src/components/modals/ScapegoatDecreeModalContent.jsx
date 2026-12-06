import React, { useState, useEffect } from 'react';
import { Scale } from 'lucide-react';
import GothicButton from '../ui/GothicButton';
import { getPlayerRole } from '../../utils/roleUtils';

export default function ScapegoatDecreeModalContent({
  alivePlayers = [],
  actionData,
  onSaveAction,
  onClose
}) {
  const [bannedVoterIds, setBannedVoterIds] = useState(() => {
    if (Array.isArray(actionData)) return actionData;
    if (actionData && Array.isArray(actionData.bannedVoterIds)) return actionData.bannedVoterIds;
    return [];
  });
  const [nominatedId, setNominatedId] = useState(() => {
    if (actionData && typeof actionData === 'object' && !Array.isArray(actionData)) return actionData.nominatedId || null;
    return null;
  });
  const [decreeVariant, setDecreeVariant] = useState('nomination');

  useEffect(() => {
    if (Array.isArray(actionData)) {
      setBannedVoterIds(actionData);
      if (actionData.length > 0) setDecreeVariant('voters');
    } else if (actionData && typeof actionData === 'object') {
      if (Array.isArray(actionData.bannedVoterIds)) setBannedVoterIds(actionData.bannedVoterIds);
      if (actionData.nominatedId) {
        setNominatedId(actionData.nominatedId);
        setDecreeVariant('nomination');
      } else if (actionData.bannedVoterIds && actionData.bannedVoterIds.length > 0) {
        setDecreeVariant('voters');
      }
    }
  }, [actionData]);

  const allAliveIds = alivePlayers.map(p => p.id);
  const togglePlayerBan = (id) => {
    setBannedVoterIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };
  const handleSetAllBanned = () => setBannedVoterIds(allAliveIds);
  const handleSetNoneBanned = () => setBannedVoterIds([]);
  const handleInvert = () => setBannedVoterIds(prev => allAliveIds.filter(id => !prev.includes(id)));

  const bannedCount = bannedVoterIds.length;
  const allowedCount = alivePlayers.length - bannedCount;
  const nominatedPlayer = alivePlayers.find(p => p.id === nominatedId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3.5 bg-gradient-to-r from-amber-950 via-[#261505] to-[#120a02] border border-amber-700/80 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.3)]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-600 flex items-center justify-center text-amber-400 shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-amber-200 text-sm font-cinzel">DI NGÔN OAN NHÂN</h4>
            <div className="text-[11px] text-amber-300/80 truncate">
              {decreeVariant === 'nomination'
                ? (nominatedPlayer ? `Đã chỉ định: #${nominatedPlayer.id} ${nominatedPlayer.name}` : 'Chỉ định 1 người lên giàn nghi vấn ngày mai')
                : `${bannedCount} Cấm • ${allowedCount} Được quyền vote`}
            </div>
          </div>
        </div>

        <div className="flex items-center rounded-xl bg-[#1a1410] p-0.5 border border-slate-700 shrink-0">
          <button
            type="button"
            onClick={() => setDecreeVariant('nomination')}
            className={`hit-44 text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              decreeVariant === 'nomination'
                ? 'bg-amber-950 text-amber-300 border border-amber-600 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Lên Giàn Treo
          </button>
          <button
            type="button"
            onClick={() => setDecreeVariant('voters')}
            className={`hit-44 text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              decreeVariant === 'voters'
                ? 'bg-amber-950 text-amber-300 border border-amber-600 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Biểu Quyết Riêng
          </button>
        </div>
      </div>

      {decreeVariant === 'voters' && (
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-[11px] text-slate-400 font-mono">
            {bannedCount === 0 ? 'Tất cả được bỏ phiếu' : `${bannedCount} người bị cấm`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSetNoneBanned}
              className="hit-44 text-[10px] px-2 py-0.5 rounded-lg bg-[#1a1410] border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              Cho phép hết
            </button>
            <button
              type="button"
              onClick={handleSetAllBanned}
              className="hit-44 text-[10px] px-2 py-0.5 rounded-lg bg-rose-950/60 border border-rose-700 text-rose-300 hover:text-white cursor-pointer"
            >
              Cấm hết
            </button>
            <button
              type="button"
              onClick={handleInvert}
              className="hit-44 text-[10px] px-2 py-0.5 rounded-lg bg-amber-950/60 border border-amber-700 text-amber-300 hover:text-white cursor-pointer"
            >
              Đảo
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1 custom-scrollbar">
        {alivePlayers.map(p => {
          const isBanned = bannedVoterIds.includes(p.id);
          const isNominated = nominatedId === p.id;

          if (decreeVariant === 'nomination') {
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setNominatedId(prev => (prev === p.id ? null : p.id))}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isNominated
                    ? 'bg-gradient-to-r from-rose-950 via-[#3a080c] to-rose-950 border-rose-500 text-white shadow-[0_0_15px_rgba(225,29,72,0.6)] ring-1 ring-rose-400'
                    : 'bg-[#161311] border-slate-800 hover:border-amber-600/60 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-cinzel border ${
                    isNominated ? 'bg-rose-900 border-rose-500 text-white' : 'bg-[#1a1410] border-slate-700 text-slate-300'
                  }`}>
                    #{p.id}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-white flex items-center gap-1.5">
                      <span>{p.name}</span>
                      {p.isSheriff && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-amber-950 border border-amber-600 text-amber-300 font-bold">
                          Trưởng Làng
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</div>
                  </div>
                </div>

                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                  isNominated
                    ? 'bg-rose-950 text-rose-300 border-rose-600'
                    : 'bg-[#1a1410] text-slate-400 border-slate-800'
                }`}>
                  {isNominated ? '⚖️ Lên Giàn Nghi Vấn' : 'Chỉ Định'}
                </span>
              </button>
            );
          }

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePlayerBan(p.id)}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                isBanned
                  ? 'bg-rose-950/60 border-rose-600 text-rose-100 shadow-[0_0_12px_rgba(225,29,72,0.3)]'
                  : 'bg-[#161311] border-slate-800 hover:border-amber-600/60 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-cinzel border ${
                  isBanned ? 'bg-rose-900 border-rose-500 text-white' : 'bg-[#1a1410] border-slate-700 text-slate-300'
                }`}>
                  #{p.id}
                </div>
                <div>
                  <div className="font-bold text-xs text-white flex items-center gap-1.5">
                    <span>{p.name}</span>
                    {p.isSheriff && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-amber-950 border border-amber-600 text-amber-300 font-bold">
                        Trưởng Làng
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</div>
                </div>
              </div>

              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                isBanned
                  ? 'bg-rose-950 text-rose-300 border-rose-600'
                  : 'bg-[#1a1410] text-amber-300 border-amber-800/60'
              }`}>
                {isBanned ? '🚫 Cấm Biểu Quyết' : '⚖️ Được Biểu Quyết'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (decreeVariant === 'nomination') setNominatedId(null);
            else setBannedVoterIds([]);
          }}
          className="text-xs text-slate-400 hover:text-white cursor-pointer px-2 py-1"
        >
          Xóa lựa chọn
        </button>
        <div className="flex items-center gap-2">
          <GothicButton variant="dark" size="sm" onClick={onClose}>
            Bỏ Qua
          </GothicButton>
          <GothicButton
            variant="gold"
            size="sm"
            onClick={() => {
              if (decreeVariant === 'nomination') {
                onSaveAction('scapegoat_decree', { nominatedId, bannedVoterIds: [] });
              } else {
                onSaveAction('scapegoat_decree', { nominatedId: null, bannedVoterIds });
              }
              onClose();
            }}
          >
            Xác Nhận Di Ngôn
          </GothicButton>
        </div>
      </div>
    </div>
  );
}
