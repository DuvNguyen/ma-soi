import React, { useState, useEffect } from 'react';
import { Shield, Eye, Skull, Sparkles, Heart, Crosshair, AlertTriangle, Check, X, User, Scale, Swords, Search, History, Ghost, Flame, Star, HeartPulse, UserX } from 'lucide-react';
import GothicButton from './ui/GothicButton';
import GothicBadge from './ui/GothicBadge';
import IconButton from './ui/IconButton';
import WolfIcon from './ui/WolfIcon';
import { isWolfPlayer, getPlayerRole, matchesSearch, removeVietnameseTones } from '../utils/roleUtils';
import { ROLES } from '../data/roles';
import PlayerJourneyModal from './PlayerJourneyModal';
import { useGothicDialog } from '../context/GothicDialogContext';

export default function ActionModal({
  isOpen,
  onClose,
  actionType,
  role,
  player,
  players = [],
  deckRoleIds = [],
  rolesInGame = [],
  nightState,
  actionData,
  onSaveAction,
  onAssignRole,
  onRevivePlayer,
  onManualKillPlayer,
  onToggleHypnotized,
  onToggleSheriff
}) {
  if (!isOpen) return null;

  const { showConfirm, showAlert } = useGothicDialog();
  const alivePlayers = players.filter(p => p.isAlive);
  const [selectedPair, setSelectedPair] = useState(nightState?.cupidChosenIds || []);
  const [seerResult, setSeerResult] = useState(null);
  const [witchSaved, setWitchSaved] = useState(nightState?.witchSaved || false);
  const [witchPoisonId, setWitchPoisonId] = useState(nightState?.witchPoisonTargetId || null);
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
  const [hunterSearchQuery, setHunterSearchQuery] = useState('');

  useEffect(() => {
    if (actionType === 'scapegoat_decree') {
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
    }
  }, [actionType, actionData]);
  const [journeyPlayer, setJourneyPlayer] = useState(null);
  const [shadowHostSearch, setShadowHostSearch] = useState('');
  const [wildChildSearch, setWildChildSearch] = useState('');
  const [cupidSearch, setCupidSearch] = useState('');

  const wolfVictim = players.find(p => p.id === nightState?.wolfTargetId);

  const renderContent = () => {
    switch (actionType) {
      // ================= BẢO VỆ =================
      case 'protect': {
        const lastProtectedId = nightState?.lastNightProtectedId;
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-teal-950/60 to-purple-950/40 border border-teal-800/70 rounded-2xl">
              <div className="w-10 h-10 rounded-xl bg-teal-950 border border-teal-600 flex items-center justify-center text-teal-400 shrink-0 shadow-[0_0_15px_rgba(20,184,166,0.3)]">
                <Shield className="w-5 h-5 fill-teal-400" />
              </div>
              <div>
                <h4 className="font-bold text-teal-200 text-sm font-cinzel">BẢO VỆ</h4>
              </div>
            </div>

            <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
              {alivePlayers.map(p => {
                const isLastNight = p.id === lastProtectedId;
                const isCurrentProtected = nightState?.protectedPlayerId === p.id;
                const isWolf = isWolfPlayer(p);

                return (
                  <button
                    key={p.id}
                    disabled={isLastNight}
                    onClick={() => {
                      onSaveAction('protect', p.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all duration-200 ${
                      isLastNight
                        ? 'opacity-30 cursor-not-allowed bg-black/40 border-slate-900 text-slate-600'
                        : isCurrentProtected
                        ? 'bg-teal-950/90 border-teal-400 text-teal-100 shadow-[0_0_20px_rgba(20,184,166,0.4)]'
                        : isWolf
                        ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#111320] hover:bg-[#181a2e] border-slate-800 hover:border-purple-600/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span className={isWolf ? 'text-rose-200 font-black' : 'text-slate-100'}>{p.name}</span>
                          {isWolf && (
                            <span className="text-[10px] px-2 py-0.2 rounded-md font-bold uppercase bg-rose-950 text-rose-300 border border-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.6)] flex items-center gap-1">
                              <WolfIcon className="w-3 h-3" /> Phe Sói
                            </span>
                          )}
                          {isCurrentProtected && (
                            <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.2 rounded-full border border-teal-400">
                              Đang bảo vệ
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Vai: <span className="text-slate-300 font-medium">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      {isLastNight ? (
                        <span className="text-[11px] text-rose-400/90 bg-rose-950/80 px-2.5 py-1 rounded-lg border border-rose-900">
                          Đã bảo vệ đêm trước
                        </span>
                      ) : (
                        <span className="text-xs text-teal-300 font-semibold px-3 py-1.5 rounded-xl bg-teal-950/60 border border-teal-800/60 hover:bg-teal-700 hover:text-white transition-colors">
                          Bảo vệ ✓
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      // ================= TIÊN TRI =================
      case 'seer': {
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-purple-950/80 via-[#1c0836] to-slate-950 border border-purple-800/80 rounded-2xl shadow-[0_0_20px_rgba(147,51,234,0.3)]">
              <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500 flex items-center justify-center text-purple-300 shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.4)]">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-purple-200 text-sm font-cinzel">TIÊN TRI</h4>
              </div>
            </div>

            {seerResult && (
              <div className={`p-5 rounded-2xl border text-center animate-fade-in shadow-2xl ${
                seerResult.isWolf
                  ? 'bg-gradient-to-b from-[#3b080c] to-[#1c0205] border-rose-600 shadow-[0_0_30px_rgba(225,29,72,0.6)] text-rose-100'
                  : 'bg-gradient-to-b from-[#091b36] to-[#040d1c] border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.5)] text-blue-100'
              }`}>
                <div className="text-xs uppercase tracking-widest font-black opacity-80 mb-1">
                  KẾT QUẢ SOI
                </div>
                <div className="text-3xl font-black font-cinzel tracking-wider flex items-center justify-center gap-2">
                  {seerResult.isWolf ? (
                    <>
                      <WolfIcon className="w-8 h-8" />
                      <span>LÀ MA SÓI !</span>
                    </>
                  ) : (
                    <span>👨‍🌾 LÀ DÂN LÀNG (Lương thiện)</span>
                  )}
                </div>
                
              </div>
            )}

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {alivePlayers.map(p => {
                const isWolf = isWolfPlayer(p);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSeerResult({ player: p, isWolf });
                      onSaveAction('seer', p.id);
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                      isWolf
                        ? 'bg-[#18080a] border-rose-700/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#111320] hover:bg-[#181a2e] border-slate-800 hover:border-purple-600/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span className={isWolf ? 'text-rose-200 font-bold' : 'text-slate-100'}>{p.name}</span>
                          {isWolf && (
                            <span className="text-[10px] px-2 py-0.2 rounded-md font-bold uppercase bg-rose-950 text-rose-300 border border-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.6)] flex items-center gap-1">
                              <WolfIcon className="w-3 h-3" /> Phe Sói
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Vai trò thực: <span className="text-slate-300 font-medium">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-purple-300 font-bold px-3 py-1.5 rounded-xl bg-purple-950/70 border border-purple-800/80 hover:bg-purple-700 hover:text-white transition-colors">
                      Soi người này
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      // ================= MA SÓI CẮN =================
      case 'wolves': {
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-rose-950 via-[#260508] to-black border border-rose-700 rounded-2xl shadow-[0_0_25px_rgba(225,29,72,0.4)]">
              <div className="w-10 h-10 rounded-xl bg-rose-950 border border-rose-500 flex items-center justify-center text-rose-300 shrink-0 shadow-[0_0_15px_rgba(225,29,72,0.6)]">
                <Skull className="w-5 h-5 fill-rose-500 text-rose-300" />
              </div>
              <div>
                <h4 className="font-bold text-rose-200 text-sm font-cinzel">BẦY MA SÓI</h4>
              </div>
            </div>

            <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
              {alivePlayers.map(p => {
                const isSelected = nightState?.wolfTargetId === p.id;
                const isWolf = isWolfPlayer(p);

                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      onSaveAction('wolves', p.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-rose-950 to-black border-rose-500 shadow-[0_0_25px_rgba(225,29,72,0.7)] text-white'
                        : isWolf
                        ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#111320] hover:bg-slate-900 border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950 text-rose-300 border-rose-700' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span className={isWolf ? 'text-rose-200 font-black' : 'text-slate-100'}>{p.name}</span>
                          {isWolf && (
                            <span className="text-[10px] px-2 py-0.2 rounded-md font-bold uppercase bg-rose-950 text-rose-300 border border-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.6)] flex items-center gap-1">
                              <WolfIcon className="w-3 h-3" /> Đồng bọn
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Vai: <span className="text-slate-300 font-medium">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>

                    <span className="text-xs text-rose-400 font-bold px-3 py-1.5 rounded-xl bg-rose-950/80 border border-rose-800 hover:bg-rose-600 hover:text-white transition-colors">
                      {isSelected ? 'Đang chọn cắn ✓' : 'Chọn cắn 🩸'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      // ================= PHÙ THỦY =================
      case 'witch': {
        const hasHeal = nightState?.witchHasHeal !== false;
        const hasPoison = nightState?.witchHasPoison !== false;

        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-purple-950/80 via-[#250938] to-slate-950 border border-purple-800/80 rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.3)]">
              <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500 flex items-center justify-center text-purple-300 shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.4)]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-purple-200 text-sm font-cinzel">PHÙ THỦY</h4>
              </div>
            </div>

            {/* Victim Status */}
            <div className="p-4 rounded-2xl bg-[#0d0f1a] border border-slate-800 space-y-2">
              <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                Tình hình nạn nhân bị Sói cắn đêm nay:
              </div>
              {wolfVictim ? (
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-base text-rose-400">{wolfVictim.name}</span>
                    <span className="text-xs text-slate-400 ml-2">({getPlayerRole(wolfVictim)?.name || 'Chưa lộ vai'})</span>
                    <div className="text-xs text-rose-300/80">Sẽ chết vào sáng mai nếu không được cứu!</div>
                  </div>
                  {hasHeal ? (
                    <GothicButton
                      variant={witchSaved ? 'blood' : 'witch'}
                      size="sm"
                      onClick={() => setWitchSaved(!witchSaved)}
                    >
                      {witchSaved ? '✓ Đang dùng bình cứu' : 'Dùng bình cứu'}
                    </GothicButton>
                  ) : (
                    <span className="text-xs text-slate-600 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                      Hết bình cứu
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-400 italic">
                  Đêm nay không ai bị Sói cắn.
                </div>
              )}
            </div>

            {/* Poison Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  Bình Thuốc Độc (Giết 1 người):
                </span>
                <span className="text-[11px] text-purple-400 font-semibold">
                  {hasPoison ? 'Còn 1 lần dùng' : 'Đã dùng hết'}
                </span>
              </div>

              {hasPoison ? (
                <div className="space-y-1.5 max-h-[35vh] overflow-y-auto pr-1">
                  <button
                    onClick={() => setWitchPoisonId(null)}
                    className={`w-full p-2.5 text-xs rounded-xl border text-left font-bold transition-colors ${
                      witchPoisonId === null
                        ? 'bg-purple-950/80 border-purple-500 text-purple-200'
                        : 'bg-[#10121d] border-slate-800 text-slate-400'
                    }`}
                  >
                    🚫 Không dùng bình độc đêm nay
                  </button>

                  {alivePlayers.map(p => {
                    const isWolf = isWolfPlayer(p);
                    const isSelected = witchPoisonId === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setWitchPoisonId(p.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all ${
                          isSelected
                            ? 'bg-rose-950 border-rose-500 text-rose-100 shadow-[0_0_15px_rgba(225,29,72,0.6)]'
                            : isWolf
                            ? 'bg-[#18080a] border-rose-800/80 text-slate-200'
                            : 'bg-[#10121d] hover:bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span className="font-bold flex items-center gap-1.5">
                          {p.name} <span className="text-slate-500 font-normal">({getPlayerRole(p)?.name || 'Chưa lộ vai'})</span>
                          {isWolf && <span className="text-[9px] text-rose-400 font-bold">[SÓI]</span>}
                        </span>
                        {isSelected && <span className="text-rose-400 font-bold">☠️ Đầu độc</span>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 text-xs text-slate-500 text-center rounded-xl bg-[#10121d] border border-slate-800">
                  Đã hết thuốc độc
                </div>
              )}
            </div>

            <div className="pt-2">
              <GothicButton
                variant="witch"
                size="lg"
                className="w-full"
                onClick={() => {
                  onSaveAction('witch', { saved: witchSaved, poisonTargetId: witchPoisonId });
                  onClose();
                }}
              >
                Xác Nhận
              </GothicButton>
            </div>
          </div>
        );
      }

      // ================= CUPID GHÉP ĐÔI (CỐT LÕI ĐƯỢC CHĂM CHÚT NHƯ USER ĐƯA ẢNH) =================
      case 'cupid': {
        const togglePair = (id) => {
          if (selectedPair.includes(id)) {
            setSelectedPair(selectedPair.filter(x => x !== id));
          } else {
            if (selectedPair.length < 2) {
              setSelectedPair([...selectedPair, id]);
            } else {
              setSelectedPair([selectedPair[1], id]);
            }
          }
        };

        const p1 = players.find(x => x.id === selectedPair[0]);
        const p2 = players.find(x => x.id === selectedPair[1]);
        const isCrossTeam = p1 && p2 && (
          (isWolfPlayer(p1) && !isWolfPlayer(p2)) ||
          (!isWolfPlayer(p1) && isWolfPlayer(p2))
        );

        return (
          <div className="space-y-4">
            {/* Header with Dark Witch / Occult Heart theme */}
            <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-purple-950/80 via-[#26092d] to-slate-950 border border-purple-800/80 rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.3)]">
              <div className="w-10 h-10 rounded-xl bg-purple-950 border border-purple-500 flex items-center justify-center text-pink-400 shrink-0 shadow-[0_0_15px_rgba(244,63,94,0.4)]">
                <Heart className="w-5 h-5 fill-pink-500 text-pink-400 animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-pink-200 text-sm font-cinzel">CUPID GHÉP ĐÔI</h4>
              </div>
            </div>

            {/* Custom Dark Grid with HIGHLIGHT RED BORDER for Wolves */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[48vh] overflow-y-auto pr-1">
              {players.map(p => {
                const isSelected = selectedPair.includes(p.id);
                const isWolf = isWolfPlayer(p);

                return (
                  <button
                    key={p.id}
                    onClick={() => togglePair(p.id)}
                    className={`p-3 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-950 via-[#3b124d] to-pink-950/80 border-pink-500 text-white shadow-[0_0_20px_rgba(236,72,153,0.5)] ring-1 ring-pink-400'
                        : isWolf
                        ? 'bg-gradient-to-r from-[#22070a] to-[#120305] border-rose-600/90 hover:border-rose-400 shadow-[0_0_16px_rgba(225,29,72,0.45)] ring-1 ring-rose-500/50 text-slate-200'
                        : 'bg-[#101322] hover:bg-[#161a30] border-slate-800 hover:border-purple-600/80 text-slate-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate pr-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isSelected
                          ? 'bg-pink-600 text-white border-pink-400'
                          : isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-600'
                          : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>

                      <div className="truncate">
                        <div className="font-bold text-sm truncate flex items-center gap-1.5">
                          <span className={isWolf ? 'text-rose-200 font-black' : isSelected ? 'text-white' : 'text-slate-100'}>
                            {p.name}
                          </span>
                          {isWolf && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded font-black uppercase bg-rose-950 text-rose-300 border border-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.5)] flex items-center gap-1">
                              <WolfIcon className="w-2.5 h-2.5" /> Sói
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          Vai: <span className="font-medium text-slate-300">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <Heart className="w-5 h-5 text-pink-400 fill-pink-500 shrink-0 animate-bounce" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Confirm Button */}
            <div className="pt-2">
              <GothicButton
                variant="witch"
                size="lg"
                disabled={selectedPair.length !== 2}
                className="w-full"
                onClick={() => {
                  onSaveAction('cupid', selectedPair);
                  onClose();
                }}
              >
                Xác Nhận Ghép Đôi ❤️
              </GothicButton>
            </div>
          </div>
        );
      }

      // ================= THỢ SĂN BẮN =================
      case 'hunter': {
        const hunterPlayer = player || players.find(p => p.currentRoleId === 'tho-san' || p.roleId === 'tho-san' || p.originalRoleId === 'tho-san');
        const validTargets = alivePlayers.filter(p => !hunterPlayer || p.id !== hunterPlayer.id);
        const filteredTargets = validTargets.filter(p => {
          if (!hunterSearchQuery) return true;
          const q = removeVietnameseTones(hunterSearchQuery);
          return matchesSearch(p.name, q) || String(p.id).includes(q);
        });

        return (
          <div className="space-y-4">
            {/* Header Card với thông tin người nổ súng */}
            <div className="flex items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-amber-950 via-[#2a1306] to-black border border-amber-700/80 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.35)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-950/90 border border-amber-600/60 flex items-center justify-center text-amber-400 shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.4)]">
                  <Crosshair className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-black tracking-widest text-amber-400/80">
                    Phát Súng Hấp Hối
                  </div>
                  <h4 className="font-bold text-amber-100 text-sm sm:text-base font-cinzel truncate">
                    PHÁT SÚNG THỢ SĂN
                  </h4>
                </div>
              </div>

              {hunterPlayer && (
                <div className="shrink-0 text-right">
                  <span className="text-[10px] text-amber-400/80 uppercase font-bold block mb-0.5">
                    Thợ Săn nổ súng
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-amber-200 px-2.5 py-1 rounded-xl bg-black/60 border border-amber-600/70 inline-flex items-center gap-1.5 shadow-sm">
                    <span className="font-mono text-amber-400">#{hunterPlayer.id}</span>
                    <span className="truncate max-w-[120px]">{hunterPlayer.name}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Sub-header & Compact Search Bar */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-amber-200/80">
                Chọn 1 người chơi để Thợ Săn bắn hạ:
              </span>
              <div className="relative shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={hunterSearchQuery}
                  onChange={e => setHunterSearchQuery(e.target.value)}
                  placeholder="Tìm tên / #ghế..."
                  className="w-24 sm:w-32 text-xs py-0.5 pl-7 pr-2 rounded-lg bg-black/60 border border-slate-700/80 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Target List */}
            <div className="space-y-2 max-h-[48vh] overflow-y-auto pr-1">
              {filteredTargets.map(p => {
                const isWolf = isWolfPlayer(p);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      onSaveAction('hunter', p.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
                      isWolf
                        ? 'bg-[#18080a] border-rose-700/90 hover:border-rose-500 shadow-[0_0_14px_rgba(225,29,72,0.4)] text-slate-200'
                        : 'bg-[#111320] hover:bg-[#181a2e] border-slate-800 hover:border-amber-600 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        #{p.id}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span className={isWolf ? 'text-rose-100 font-black' : 'text-slate-100'}>{p.name}</span>
                          {isWolf && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold uppercase bg-rose-950 text-rose-300 border border-rose-600 shadow-[0_0_8px_rgba(225,29,72,0.5)] flex items-center gap-1">
                              <WolfIcon className="w-2.5 h-2.5 shrink-0" /> Phe Sói
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Vai: <span className="font-medium text-slate-300">{getPlayerRole(p)?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>

                    <span className="text-xs text-amber-300 font-bold px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-800 hover:bg-amber-600 hover:text-white transition-colors shrink-0">
                      Nổ súng tiêu diệt 🎯
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <GothicButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onSaveAction('skip_hunter');
                  onClose();
                }}
              >
                Bỏ qua
              </GothicButton>
            </div>
          </div>
        );
      }

      // ================= HIỆP SĨ KIẾM GỈ — CHỌN SÓI NHIỄM ĐỘC =================
      case 'rusty_sword': {
        const aliveWolves = alivePlayers.filter(isWolfPlayer);
        const filteredWolves = aliveWolves.filter(p => {
          if (!hunterSearchQuery) return true;
          const q = removeVietnameseTones(hunterSearchQuery);
          return matchesSearch(p.name, q) || String(p.id).includes(q);
        });

        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-amber-950/90 via-[#221005] to-black border border-amber-600/70 rounded-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-500/60 flex items-center justify-center text-amber-300 shrink-0">
                  <Swords className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-cinzel font-black text-amber-100 text-sm sm:text-base">
                    Hiệp Sĩ Kiếm Gỉ {player ? `(${player.name})` : ''}
                  </h4>
                  <p className="text-xs text-amber-300/80">
                    Chọn con Sói ngồi gần nhất bên trái (chết đêm kế tiếp)
                  </p>
                </div>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={hunterSearchQuery}
                onChange={(e) => setHunterSearchQuery(e.target.value)}
                placeholder="Tìm tên hoặc số ghế Sói..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
              {filteredWolves.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400">
                  Không còn Ma Sói nào còn sống
                </div>
              ) : filteredWolves.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSaveAction('rusty_sword', p.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
                    p.poisonedByRustySword
                      ? 'bg-amber-950/80 border-amber-400 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.35)]'
                      : 'bg-[#18080a] border-rose-800/80 hover:border-amber-500 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs border bg-rose-950 border-rose-700 text-rose-200 shrink-0">
                      #{p.id}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-rose-100 truncate">{p.name}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {getPlayerRole(p)?.name || 'Ma Sói'}
                      </div>
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border shrink-0 ${
                    p.poisonedByRustySword
                      ? 'bg-amber-600 text-white border-amber-400'
                      : 'bg-amber-950/80 text-amber-300 border-amber-700'
                  }`}>
                    {p.poisonedByRustySword ? 'Đã chọn 🗡️' : 'Nhiễm độc 🗡️'}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end gap-2">
              <GothicButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onSaveAction('rusty_sword', null);
                  onClose();
                }}
              >
                Bỏ chọn
              </GothicButton>
            </div>
          </div>
        );
      }

      // ================= KẺ BÁO THÙ TRẢ THÙ =================
      case 'avenger': {
        const avengerPlayer = player || players.find(p => p.currentRoleId === 'ke-bao-thu' || p.roleId === 'ke-bao-thu' || p.originalRoleId === 'ke-bao-thu');
        const validTargets = alivePlayers.filter(p => !avengerPlayer || p.id !== avengerPlayer.id);
        const filteredTargets = validTargets.filter(p => {
          if (!hunterSearchQuery) return true;
          const q = removeVietnameseTones(hunterSearchQuery);
          return matchesSearch(p.name, q) || String(p.id).includes(q);
        });
        const factionLabel = avengerPlayer?.avengerFaction === 'V' ? 'Phe Dân Làng' : avengerPlayer?.avengerFaction === 'W' ? 'Phe Ma Sói' : 'Chưa rõ';

        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 p-3.5 bg-gradient-to-r from-rose-950 via-[#26050a] to-black border border-rose-700/80 rounded-2xl shadow-[0_0_20px_rgba(244,63,94,0.35)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-rose-950/90 border border-rose-600/60 flex items-center justify-center text-rose-400 shrink-0">
                  <Swords className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-black tracking-widest text-rose-400/80">
                    Báo Thù Hấp Hối
                  </div>
                  <h4 className="font-bold text-rose-100 text-sm sm:text-base font-cinzel truncate">
                    KẺ BÁO THÙ CHỈ ĐIỂM
                  </h4>
                </div>
              </div>

              {avengerPlayer && (
                <div className="shrink-0 text-right">
                  <span className="text-[10px] text-rose-400/80 uppercase font-bold block mb-0.5">
                    Tôn thờ: {factionLabel}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-rose-200 px-2.5 py-1 rounded-xl bg-black/60 border border-rose-600/70 inline-flex items-center gap-1.5 shadow-sm">
                    <span className="font-mono text-rose-400">#{avengerPlayer.id}</span>
                    <span className="truncate max-w-[120px]">{avengerPlayer.name}</span>
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-rose-200/80">
                Chỉ định 1 người chơi để trả thù (chỉ chết nếu thuộc phe đối lập):
              </span>
              <div className="relative w-36">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={hunterSearchQuery}
                  onChange={(e) => setHunterSearchQuery(e.target.value)}
                  placeholder="Tìm người..."
                  className="w-full text-xs py-1 pl-8 pr-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
              {filteredTargets.map(p => {
                const isWolf = isWolfPlayer(p);
                const pRole = getPlayerRole(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSaveAction('avenger_retaliate', p.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all duration-200 bg-[#111320] hover:bg-[#1f0b12] border-slate-800 hover:border-rose-600/70 text-slate-300 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-slate-900 text-slate-300 border-slate-800'
                      }`}>
                        {p.id}
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-2">
                          <span className={isWolf ? 'text-rose-200 font-black' : 'text-slate-100'}>{p.name}</span>
                          {isWolf && (
                            <span className="text-[10px] px-2 py-0.2 rounded-md font-bold uppercase bg-rose-950 text-rose-300 border border-rose-600 flex items-center gap-1">
                              <WolfIcon className="w-3 h-3" /> Phe Sói
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Vai: <span className="text-slate-300 font-medium">{pRole?.name || 'Chưa lộ vai'}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-rose-300 font-bold px-3 py-1.5 rounded-xl bg-rose-950/80 border border-rose-800 hover:bg-rose-600 hover:text-white transition-colors shrink-0">
                      Báo thù 🗡️
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-end">
              <GothicButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onSaveAction('skip_avenger');
                  onClose();
                }}
              >
                Bỏ qua
              </GothicButton>
            </div>
          </div>
        );
      }

      // ================= DI NGÔN OAN NHÂN (SCAPEGOAT) =================
      case 'scapegoat_decree': {
        const allAliveIds = alivePlayers.map(p => p.id);

        const togglePlayerBan = (id) => {
          setBannedVoterIds(prev => 
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
          );
        };

        const handleSetAllBanned = () => {
          setBannedVoterIds(allAliveIds);
        };

        const handleSetNoneBanned = () => {
          setBannedVoterIds([]);
        };

        const handleInvert = () => {
          setBannedVoterIds(prev => allAliveIds.filter(id => !prev.includes(id)));
        };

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
                      : `${bannedCount} Cấm • ${allowedCount} Được quyền vote`
                    }
                  </div>
                </div>
              </div>

              {/* VARIANT TOGGLE */}
              <div className="flex items-center rounded-xl bg-slate-900/90 p-0.5 border border-slate-700 shrink-0">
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
                    className="hit-44 text-[10px] px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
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
                      onClick={() => setNominatedId(prev => prev === p.id ? null : p.id)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isNominated
                          ? 'bg-gradient-to-r from-rose-950 via-[#3a080c] to-rose-950 border-rose-500 text-white shadow-[0_0_15px_rgba(225,29,72,0.6)] ring-1 ring-rose-400'
                          : 'bg-[#121422] border-slate-800 hover:border-amber-600/60 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-cinzel border ${
                          isNominated ? 'bg-rose-900 border-rose-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'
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
                          : 'bg-slate-900 text-slate-400 border-slate-800'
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
                        : 'bg-[#121422] border-slate-800 hover:border-amber-600/60 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-cinzel border ${
                        isBanned ? 'bg-rose-900 border-rose-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-300'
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
                        : 'bg-slate-900 text-amber-300 border-amber-800/60'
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
                  if (decreeVariant === 'nomination') {
                    setNominatedId(null);
                  } else {
                    setBannedVoterIds([]);
                  }
                }}
                className="text-xs text-slate-400 hover:text-white cursor-pointer px-2 py-1"
              >
                Xóa lựa chọn
              </button>
              <div className="flex items-center gap-2">
                <GothicButton
                  variant="dark"
                  size="sm"
                  onClick={onClose}
                >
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

      // ================= GÁN / LỘ VAI TRÒ CHO NGƯỜI CHƠI =================
      case 'assign_role': {
        const targetPlayer = players.find(p => p.id === player?.id) || player;
        const targetCurrentRoleId = targetPlayer?.originalRoleId || targetPlayer?.currentRoleId || targetPlayer?.roleId;
        const targetCurrentRole = targetPlayer ? getPlayerRole(targetPlayer) : null;

        // Fallback: nếu gọi không kèm player mà chỉ có role
        if (!targetPlayer && role) {
          return (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-purple-950/80 to-slate-950 border border-purple-800/80 rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                <User className="w-5 h-5 text-purple-300" />
                <div>
                  <h4 className="font-bold text-purple-200 text-sm font-cinzel">GÁN VAI TRÒ CHO NGƯỜI CHƠI</h4>
                  
                </div>
              </div>

              <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
                {players.map(p => {
                  const pCurrentId = p.currentRoleId || p.roleId;
                  const isAssigned = pCurrentId === role?.id;
                  const hasOtherRole = Boolean(pCurrentId && !isAssigned);
                  const isWolf = isWolfPlayer(p);

                  return (
                    <button
                      key={p.id}
                      disabled={hasOtherRole}
                      onClick={() => {
                        const willTriggerHunter = role?.id === 'tho-san' && !p.isAlive;
                        onAssignRole(p.id, role);
                        if (role?.id !== 'hai-chi-em' && role?.id !== 'ba-anh-em' && !willTriggerHunter) {
                          onClose();
                        }
                      }}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                        isAssigned
                          ? 'bg-purple-950 border-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)] cursor-pointer'
                          : hasOtherRole
                          ? 'bg-[#0a0c16] border-slate-900/90 text-slate-500 opacity-40 cursor-not-allowed select-none'
                          : isWolf
                          ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200 cursor-pointer'
                          : 'bg-[#111320] hover:bg-slate-900 border-slate-800 text-slate-200 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 flex items-center justify-center font-bold text-xs">
                          {p.id}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-slate-100">{p.name}</div>
                          <div className="text-xs text-slate-400">
                            Đang giữ: {hasOtherRole ? `🔒 ${getPlayerRole(p)?.name || pCurrentId}` : isAssigned ? `✓ ${role?.name}` : 'Chưa có vai'}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold px-3 py-1 rounded-lg border text-purple-300 bg-purple-950/60 border-purple-800/60">
                        Chọn người này
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        // CHẾ ĐỘ CHÍNH: FETCH CÁC VAI TRÒ CHƯA GÁN TẠI STATE HIỆN TẠI CỦA TRẬN ĐẤU
        const totalCardsInDeck = deckRoleIds?.length || players.length;

        // Đếm số lượng từng lá bài trong bộ bài ván đấu
        const deckCounts = {};
        (deckRoleIds || []).forEach(id => {
          deckCounts[id] = (deckCounts[id] || 0) + 1;
        });

        // Đếm số lượng vai đã được gán cho các người chơi KHÁC (loại trừ targetPlayer)
        const assignedToOthersCounts = {};
        (players || []).forEach(p => {
          if (!targetPlayer || p.id !== targetPlayer.id) {
            // Lá bài thực tế trong kho bài mà người chơi này sở hữu:
            // Nếu người chơi có vai gốc (originalRoleId) do bị cắn/nguyền/thức tỉnh (như Nửa Người Nửa Sói bị cắn thành Sói,
            // Sói Nguyền lây nhiễm, Đứa Trẻ Hoang Dã biến sói, v.v.), lá bài gốc đó vẫn thuộc về họ vĩnh viễn và không thể gán lại!
            const physicalCardId = p.originalRoleId || p.currentRoleId || p.roleId;
            if (physicalCardId) {
              assignedToOthersCounts[physicalCardId] = (assignedToOthersCounts[physicalCardId] || 0) + 1;
            }
          }
        });

        // Danh sách các vai trò còn lại trong kho bài chưa có chủ
        const uniqueDeckRoleIds = Array.from(new Set(deckRoleIds || []));
        const availableRoleEntries = [];

        uniqueDeckRoleIds.forEach(roleId => {
          const totalInDeck = deckCounts[roleId] || 0;
          const takenByOthers = assignedToOthersCounts[roleId] || 0;
          const remainingCount = Math.max(0, totalInDeck - takenByOthers);

          const roleObj = ROLES.find(r => r.id === roleId) || {
            id: roleId,
            name: roleId === 'dan-lang' ? 'Dân Làng' : roleId,
            teamCode: 'V',
            team: 'Phe Dân Làng'
          };

          const isCurrent = targetCurrentRoleId === roleId;
          const isFunctional = roleId !== 'dan-lang' && roleId !== 'dan-thuong';

          if (remainingCount > 0 || isCurrent) {
            availableRoleEntries.push({
              role: roleObj,
              totalInDeck,
              remainingCount,
              isCurrent,
              isFunctional
            });
          }
        });

        // Sắp xếp: vai chức năng (Già Làng, Thợ Săn, Bảo Vệ, Tiên Tri, Sói...) trước, Dân Làng sau
        availableRoleEntries.sort((a, b) => {
          if (a.isFunctional && !b.isFunctional) return -1;
          if (!a.isFunctional && b.isFunctional) return 1;
          return a.role.name.localeCompare(b.role.name);
        });

        const remainingFunctionalCount = availableRoleEntries
          .filter(e => e.isFunctional && !e.isCurrent)
          .reduce((sum, e) => sum + e.remainingCount, 0);

        const villagerEntry = availableRoleEntries.find(e => !e.isFunctional);
        const remainingVillagersCount = villagerEntry ? villagerEntry.remainingCount : 0;

        const isShadow = targetPlayer && (targetCurrentRoleId === 'anh-tu' || targetCurrentRole?.id === 'anh-tu' || targetPlayer.originalRoleId === 'anh-tu');
        const currentShadowHostId = targetPlayer?.shadowHostId || nightState?.shadowHostId;
        const currentShadowHost = players.find(p => p.id === currentShadowHostId);

        const isWildChild = targetPlayer && (targetCurrentRoleId === 'dua-tre-hoang-da' || targetCurrentRole?.id === 'dua-tre-hoang-da' || targetPlayer.originalRoleId === 'dua-tre-hoang-da');
        const currentIdolId = targetPlayer?.idolId || nightState?.wildChildIdolId;
        const currentIdol = players.find(p => p.id === currentIdolId);

        const loverPartner = targetPlayer?.loverId ? players.find(p => p.id === targetPlayer.loverId) : null;
        const isCupid = targetPlayer && (targetCurrentRoleId === 'cupid' || targetCurrentRole?.id === 'cupid' || targetPlayer.originalRoleId === 'cupid');
        const cupidChosenLovers = (nightState?.cupidChosenIds || []).map(id => players.find(p => p.id === id)).filter(Boolean);

        return (
          <div className="space-y-4">
            {/* Header: Thông tin người chơi được gán */}
            <div className="p-3.5 bg-gradient-to-r from-purple-950/90 via-[#1d0d2a] to-slate-950 border border-purple-700/80 rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.25)] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-900/80 border border-purple-500 text-purple-200 flex items-center justify-center font-bold text-sm shrink-0">
                    #{targetPlayer?.id}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base font-cinzel flex items-center gap-2">
                      <span>{targetPlayer?.name}</span>
                      {!targetPlayer?.isAlive && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-700 text-rose-300 font-sans font-bold">
                          💀 Đã chết
                        </span>
                      )}
                      {targetPlayer?.isSheriff && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-600 text-amber-300 font-sans font-bold flex items-center gap-0.5">
                          ⭐ CST
                        </span>
                      )}
                      {targetPlayer?.isHypnotized && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-600 text-indigo-300 font-sans font-bold">
                          🎵 Thôi miên
                        </span>
                      )}
                    </h4>
                    <div className="text-xs text-slate-400 font-sans">
                      {targetCurrentRole ? targetCurrentRole.name : 'Chưa có vai trò'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  {/* Hồi sinh nếu đã chết */}
                  {typeof onRevivePlayer === 'function' && !targetPlayer?.isAlive && (
                    <button
                      type="button"
                      onClick={() => {
                        showConfirm({
                          title: 'HỒI SINH NGƯỜI CHƠI?',
                          message: `Khôi phục #${targetPlayer.id} ${targetPlayer.name} về trạng thái CÒN SỐNG?\n\n(Dùng khi quản trò lỡ tay thao tác nhầm hoặc xử lý nhầm đêm/ngày).`,
                          variant: 'default',
                          confirmText: 'Hồi Sinh ✓',
                          cancelText: 'Hủy',
                          onConfirm: () => onRevivePlayer(targetPlayer.id)
                        });
                      }}
                      title="Hồi sinh người chơi này"
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-600 text-emerald-200 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                    >
                      <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Hồi sinh</span>
                    </button>
                  )}

                  {/* Báo tử thủ công nếu còn sống */}
                  {typeof onManualKillPlayer === 'function' && targetPlayer?.isAlive && (
                    <button
                      type="button"
                      onClick={() => {
                        showConfirm({
                          title: 'ĐÁNH DẤU HY SINH?',
                          message: `Đánh dấu #${targetPlayer.id} ${targetPlayer.name} TỬ TRẬN?\n\n(Nếu người chơi có người yêu, người yêu cũng sẽ chết theo).`,
                          variant: 'blood',
                          confirmText: 'Xác Nhận Tử Trận 💀',
                          cancelText: 'Hủy',
                          onConfirm: () => onManualKillPlayer(targetPlayer.id)
                        });
                      }}
                      title="Đánh dấu hy sinh thủ công"
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/80 text-rose-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>Báo tử</span>
                    </button>
                  )}

                  {/* Trao / Bỏ Cảnh Sát Trưởng */}
                  {typeof onToggleSheriff === 'function' && targetPlayer?.isAlive && (
                    <button
                      type="button"
                      onClick={() => onToggleSheriff(targetPlayer.id)}
                      title={targetPlayer.isSheriff ? 'Bỏ chức Cảnh Sát Trưởng' : 'Trao chức Cảnh Sát Trưởng'}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 ${
                        targetPlayer.isSheriff
                          ? 'bg-amber-950 border-amber-500 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                          : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${targetPlayer.isSheriff ? 'text-amber-400 fill-amber-400' : 'text-slate-400'}`} />
                      <span>{targetPlayer.isSheriff ? 'CST ✓' : 'Trao CST'}</span>
                    </button>
                  )}

                  {/* Hủy thôi miên nếu đang bị thôi miên */}
                  {typeof onToggleHypnotized === 'function' && targetPlayer?.isAlive && targetPlayer.isHypnotized && (
                    <button
                      type="button"
                      onClick={() => onToggleHypnotized(targetPlayer.id)}
                      title="Hủy trạng thái bị thôi miên"
                      className="px-2.5 py-1 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-600 text-indigo-200 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    >
                      <span>🎵 Bỏ thôi miên</span>
                    </button>
                  )}

                  {targetPlayer?.roleHistory && targetPlayer.roleHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setJourneyPlayer(targetPlayer)}
                      title="Xem nhật ký biến đổi vai trò của người chơi này"
                      className="px-2.5 py-1 rounded-lg bg-purple-950/90 hover:bg-purple-900 border border-purple-600 text-purple-200 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 shadow-[0_0_10px_rgba(168,85,247,0.4)]"
                    >
                      <History className="w-3.5 h-3.5 text-purple-300" />
                      <span>Nhật ký ({targetPlayer.roleHistory.length})</span>
                    </button>
                  )}

                  {targetCurrentRoleId === 'ki-si' && targetPlayer?.isAlive && !targetPlayer?.hasUsedKnightDuel && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        const el = document.getElementById('day-knight-duel-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      title="Lật bài quyết đấu"
                      className="px-2.5 py-1 rounded-lg bg-blue-950/80 hover:bg-blue-900 border border-blue-600 text-blue-200 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 shadow-[0_0_10px_rgba(59,130,246,0.4)]"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>Quyết Đấu ⚔️</span>
                    </button>
                  )}

                  {targetCurrentRoleId && (
                    <button
                      type="button"
                      onClick={() => {
                        onAssignRole(targetPlayer.id, null);
                        if (targetCurrentRoleId !== 'hai-chi-em' && targetCurrentRoleId !== 'ba-anh-em') {
                          onClose();
                        }
                      }}
                      title="Gỡ vai trò này"
                      className="px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/80 text-rose-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Gỡ vai</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Hint */}
              <div className="pt-1.5 border-t border-purple-900/50 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-300">
                <span>Kho bài: <strong>{totalCardsInDeck} lá</strong></span>
                {remainingFunctionalCount > 0 ? (
                  <span className="text-amber-300 font-medium">
                    Còn <strong>{remainingFunctionalCount}</strong> vai chức năng chưa gán
                  </span>
                ) : (
                  <span className="text-emerald-400 font-semibold">
                    ✓ Đã gán hết chức năng! Còn lại là Dân Làng ({remainingVillagersCount} lá)
                  </span>
                )}
              </div>
            </div>

            {/* THÔNG TIN CẶP ĐÔI TÌNH NHÂN CỦA NGƯỜI NÀY */}
            {loverPartner && (
              <div className="p-3 rounded-2xl bg-pink-950/60 border border-pink-700/60 flex items-center justify-between text-xs text-pink-200 shadow-md">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-pink-400 fill-pink-400 shrink-0" />
                  <span>
                    Đang ghép đôi với: <strong className="text-white">#{loverPartner.id} {loverPartner.name}</strong> ({getPlayerRole(loverPartner)?.name || 'Chưa lộ vai'})
                  </span>
                </div>
                {typeof onSaveAction === 'function' && (
                  <button
                    type="button"
                    onClick={() => {
                      showConfirm({
                        title: 'HỦY CẶP ĐÔI YÊU NHAU?',
                        message: `Hủy liên kết tình nhân giữa #${targetPlayer.id} ${targetPlayer.name} và #${loverPartner.id} ${loverPartner.name}?`,
                        variant: 'warning',
                        confirmText: 'Hủy Ghép Đôi',
                        cancelText: 'Giữ Lại',
                        onConfirm: () => onSaveAction('cupid', [])
                      });
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-pink-900/80 hover:bg-pink-800 border border-pink-500 text-pink-100 font-bold transition-all cursor-pointer shrink-0"
                  >
                    Hủy ghép đôi
                  </button>
                )}
              </div>
            )}

            {/* CẶP ĐÔI YÊU NHAU CHO VAI CUPID */}
            {isCupid && (
              <div className="p-3.5 rounded-2xl bg-[#1c0e1e] border border-pink-800/80 shadow-[0_0_20px_rgba(244,114,182,0.25)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-pink-900/60">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-400 fill-pink-400 shrink-0" />
                    <div>
                      <h5 className="font-bold text-sm text-pink-200 font-cinzel">
                        CẶP ĐÔI TÌNH NHÂN (CUPID)
                      </h5>
                      <div className="text-[11px] text-slate-400">
                        {cupidChosenLovers.length === 2 ? (
                          <span>
                            Cặp đôi: <strong className="text-pink-300">#{cupidChosenLovers[0].id} {cupidChosenLovers[0].name}</strong> & <strong className="text-pink-300">#{cupidChosenLovers[1].id} {cupidChosenLovers[1].name}</strong>
                          </span>
                        ) : cupidChosenLovers.length === 1 ? (
                          <span className="text-amber-400 font-semibold">
                            Đã chọn 1 người: #{cupidChosenLovers[0].id} {cupidChosenLovers[0].name} (Cần chọn thêm 1 người)
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Chưa ghép đôi cặp nào
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <div className="relative">
                      <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={cupidSearch}
                        onChange={(e) => setCupidSearch(e.target.value)}
                        placeholder="Tìm tên..."
                        className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-pink-500"
                      />
                    </div>

                    {cupidChosenLovers.length > 0 && typeof onSaveAction === 'function' && (
                      <button
                        type="button"
                        onClick={() => onSaveAction('cupid', [])}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                        title="Hủy cặp đôi hiện tại"
                      >
                        Hủy cặp đôi
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {alivePlayers
                    .filter(p => {
                      if (!cupidSearch) return true;
                      const q = removeVietnameseTones(cupidSearch);
                      return matchesSearch(p.name, q) || String(p.id).includes(q);
                    })
                    .map(p => {
                      const currentCupidIds = nightState?.cupidChosenIds || [];
                      const isSelected = currentCupidIds.includes(p.id);
                      const isWolf = isWolfPlayer(p);
                      const pRole = getPlayerRole(p);

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (typeof onSaveAction === 'function') {
                              let next;
                              if (isSelected) {
                                next = currentCupidIds.filter(id => id !== p.id);
                              } else if (currentCupidIds.length >= 2) {
                                next = [currentCupidIds[1], p.id];
                              } else {
                                next = [...currentCupidIds, p.id];
                              }
                              onSaveAction('cupid', next);
                            }
                          }}
                          className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-pink-950/90 border-pink-400 text-pink-100 shadow-[0_0_15px_rgba(244,114,182,0.4)] ring-1 ring-pink-400'
                              : isWolf
                              ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                              : 'bg-[#0f111d] hover:bg-[#181a2e] border-slate-800 hover:border-pink-600/70 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isSelected
                                ? 'bg-pink-900 text-pink-200 border-pink-500'
                                : isWolf
                                ? 'bg-rose-950 text-rose-300 border-rose-700'
                                : 'bg-slate-900 text-slate-300 border-slate-800'
                            }`}>
                              {p.id}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-xs truncate">
                                {p.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {pRole?.name || '❓ Chưa lộ'}
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <span className="text-[10px] font-bold text-pink-300 shrink-0">
                              ❤️ Cặp đôi
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* BẢN THỂ LIÊN KẾT CHO ẢNH TỬ (DOPPELGANGER) */}
            {isShadow && targetPlayer?.isAlive && (
              <div className="p-3.5 rounded-2xl bg-[#141026] border border-purple-800/80 shadow-[0_0_20px_rgba(147,51,234,0.25)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-purple-900/60">
                  <div className="flex items-center gap-2">
                    <Ghost className="w-5 h-5 text-purple-400 shrink-0" />
                    <div>
                      <h5 className="font-bold text-sm text-purple-200 font-cinzel">
                        BẢN THỂ LIÊN KẾT (ẢNH TỬ)
                      </h5>
                      <div className="text-[11px] text-slate-400">
                        {currentShadowHost ? (
                          <span>
                            Đang liên kết: <strong className="text-purple-300">#{currentShadowHost.id} {currentShadowHost.name}</strong> ({getPlayerRole(currentShadowHost)?.name || 'Chưa lộ vai'})
                          </span>
                        ) : (
                          <span className="text-amber-400 font-semibold">
                            Chưa chọn bản thể
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <div className="relative">
                      <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={shadowHostSearch}
                        onChange={(e) => setShadowHostSearch(e.target.value)}
                        placeholder="Tìm tên..."
                        className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    {currentShadowHost && typeof onSaveAction === 'function' && (
                      <button
                        type="button"
                        onClick={() => onSaveAction('shadowHost', null)}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                        title="Hủy liên kết bản thể hiện tại"
                      >
                        Hủy liên kết
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {alivePlayers
                    .filter(p => p.id !== targetPlayer.id)
                    .filter(p => {
                      if (!shadowHostSearch) return true;
                      const q = removeVietnameseTones(shadowHostSearch);
                      return matchesSearch(p.name, q) || String(p.id).includes(q);
                    })
                    .map(p => {
                      const isSelected = currentShadowHostId === p.id;
                      const isWolf = isWolfPlayer(p);
                      const pRole = getPlayerRole(p);

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (typeof onSaveAction === 'function') {
                              onSaveAction('shadowHost', isSelected ? null : p.id);
                            }
                          }}
                          className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-purple-950/90 border-purple-400 text-purple-100 shadow-[0_0_15px_rgba(168,85,247,0.4)] ring-1 ring-purple-400'
                              : isWolf
                              ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                              : 'bg-[#0f111d] hover:bg-[#181a2e] border-slate-800 hover:border-purple-600/70 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isSelected
                                ? 'bg-purple-900 text-purple-200 border-purple-500'
                                : isWolf
                                ? 'bg-rose-950 text-rose-300 border-rose-700'
                                : 'bg-slate-900 text-slate-300 border-slate-800'
                            }`}>
                              {p.id}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-xs truncate">
                                {p.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {pRole?.name || '❓ Chưa lộ'}
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <span className="text-[10px] font-bold text-purple-300 shrink-0">
                              👻 Bản thể
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* MẸ / THẦN TƯỢNG CHO ĐỨA TRẺ HOANG DÃ */}
            {isWildChild && targetPlayer?.isAlive && (
              <div className="p-3.5 rounded-2xl bg-[#181309] border border-amber-800/80 shadow-[0_0_20px_rgba(245,158,11,0.25)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-amber-900/60">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <h5 className="font-bold text-sm text-amber-200 font-cinzel">
                        MẸ / THẦN TƯỢNG (ĐỨA TRẺ HOANG DÃ)
                      </h5>
                      <div className="text-[11px] text-slate-400">
                        {currentIdol ? (
                          <span>
                            Đang chọn: <strong className="text-amber-300">#{currentIdol.id} {currentIdol.name}</strong> ({getPlayerRole(currentIdol)?.name || 'Chưa lộ vai'})
                          </span>
                        ) : (
                          <span className="text-amber-400 font-semibold">
                            Chưa chọn Mẹ
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <div className="relative">
                      <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={wildChildSearch}
                        onChange={(e) => setWildChildSearch(e.target.value)}
                        placeholder="Tìm tên..."
                        className="w-24 sm:w-28 text-xs py-0.5 pl-6 pr-2 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    {currentIdol && typeof onSaveAction === 'function' && (
                      <button
                        type="button"
                        onClick={() => onSaveAction('wildChild', null)}
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-300 font-semibold transition-all cursor-pointer"
                        title="Hủy liên kết Mẹ hiện tại"
                      >
                        Hủy liên kết
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {alivePlayers
                    .filter(p => p.id !== targetPlayer.id)
                    .filter(p => {
                      if (!wildChildSearch) return true;
                      const q = removeVietnameseTones(wildChildSearch);
                      return matchesSearch(p.name, q) || String(p.id).includes(q);
                    })
                    .map(p => {
                      const isSelected = currentIdolId === p.id;
                      const isWolf = isWolfPlayer(p);
                      const pRole = getPlayerRole(p);

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            if (typeof onSaveAction === 'function') {
                              onSaveAction('wildChild', isSelected ? null : p.id);
                            }
                          }}
                          className={`p-2 rounded-xl border text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'bg-amber-950/90 border-amber-400 text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.4)] ring-1 ring-amber-400'
                              : isWolf
                              ? 'bg-[#1a080c] border-rose-900/70 hover:border-rose-500 text-slate-200'
                              : 'bg-[#0f111d] hover:bg-[#181a2e] border-slate-800 hover:border-amber-600/70 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isSelected
                                ? 'bg-amber-900 text-amber-200 border-amber-500'
                                : isWolf
                                ? 'bg-rose-950 text-rose-300 border-rose-700'
                                : 'bg-slate-900 text-slate-300 border-slate-800'
                            }`}>
                              {p.id}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-xs truncate">
                                {p.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {pRole?.name || '❓ Chưa lộ'}
                              </div>
                            </div>
                          </div>

                          {isSelected && (
                            <span className="text-[10px] font-bold text-amber-300 shrink-0">
                              ★ Mẹ
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Thông báo nếu đã hết vai chức năng */}
            {remainingFunctionalCount === 0 && (
              <div className="p-2.5 rounded-xl bg-blue-950/50 border border-blue-800/60 text-blue-200 text-xs flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  Các vai chức năng trong bộ bài đã có chủ. Tất cả slot còn lại đều là <strong>Dân Làng</strong>.
                </span>
              </div>
            )}

            {/* Danh sách các vai trò còn khả dụng trong kho bài */}
            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {availableRoleEntries.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  Toàn bộ lá bài trong bộ bài ván đấu đã được gán đầy đủ.
                </div>
              ) : (
                availableRoleEntries.map(({ role: r, remainingCount, isCurrent, isFunctional }) => {
                  const isWolf = r.teamCode === 'W';
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        const willTriggerHunter = r.id === 'tho-san' && !targetPlayer.isAlive;
                        onAssignRole(targetPlayer.id, r);
                        if (r.id !== 'hai-chi-em' && r.id !== 'ba-anh-em' && !willTriggerHunter) {
                          onClose();
                        }
                      }}
                      className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-amber-950/60 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]'
                          : isWolf
                          ? 'bg-[#18080a] hover:bg-[#250c10] border-rose-900/80 hover:border-rose-500 text-slate-200'
                          : isFunctional
                          ? 'bg-[#111320] hover:bg-[#1a1e35] border-purple-900/80 hover:border-purple-500 text-slate-200'
                          : 'bg-[#0f111a] hover:bg-[#151928] border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 mr-2 flex-1">
                        {/* HÌNH ẢNH LÁ BÀI MINI Ở AVATAR */}
                        <div className={`w-11 h-14 sm:w-12 sm:h-16 rounded-xl overflow-hidden flex items-center justify-center font-bold text-sm shrink-0 border relative shadow-md ${
                          isWolf
                            ? 'bg-rose-950 border-rose-700/80'
                            : isFunctional
                            ? 'bg-purple-950 border-purple-700/80'
                            : 'bg-slate-900 border-slate-700/80'
                        }`}>
                          {r.image ? (
                            <img
                              src={r.image}
                              alt={r.name}
                              width="40"
                              height="48"
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            isWolf ? <WolfIcon className="w-5 h-5 text-rose-400" /> : isFunctional ? <Sparkles className="w-5 h-5 text-purple-400" /> : <span className="text-xl">👨‍🌾</span>
                          )}
                          <div className={`absolute bottom-0 inset-x-0 text-[9px] font-black font-mono text-center py-0.5 uppercase ${
                            isWolf ? 'bg-rose-950/90 text-rose-300' : 'bg-purple-950/90 text-purple-300'
                          }`}>
                            {r.teamCode}
                          </div>
                        </div>

                        {/* TÊN VAI TRÒ & MÔ TẢ */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-sm sm:text-base text-white font-cinzel leading-tight">
                              {r.name}
                            </span>
                            <span className={`text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded font-bold uppercase shrink-0 border ${
                              isWolf
                                ? 'bg-rose-950/80 text-rose-300 border-rose-800'
                                : 'bg-purple-950/80 text-purple-300 border-purple-800'
                            }`}>
                              [{r.teamCode}] {isWolf ? 'Phe Sói' : r.teamCode === '3' ? 'Phe 3' : 'Dân Làng'}
                            </span>
                          </div>

                          <div className="text-[11px] sm:text-xs text-slate-400 mt-1 line-clamp-1">
                            {r.shortDesc || (isFunctional ? 'Vai trò có kỹ năng đặc biệt' : 'Dân thường không có kỹ năng đặc biệt')}
                          </div>
                        </div>
                      </div>

                      {/* NÚT THAO TÁC BÊN PHẢI */}
                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                        <span className={`text-[10px] sm:text-[11px] font-mono px-2 py-0.5 rounded-md border shrink-0 ${
                          isCurrent
                            ? 'bg-amber-950 border-amber-700 text-amber-300 font-bold'
                            : remainingCount > 0
                            ? 'bg-slate-900 border-slate-800 text-slate-300'
                            : 'bg-slate-950 border-slate-900 text-slate-600'
                        }`}>
                          {isCurrent ? 'Đang giữ' : `Còn ${remainingCount} lá`}
                        </span>

                        <span className={`text-xs font-bold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border transition-all shrink-0 ${
                          isCurrent
                            ? 'bg-amber-500 text-black border-amber-400 font-black'
                            : 'bg-purple-950/80 hover:bg-purple-600 text-purple-200 hover:text-white border-purple-800'
                        }`}>
                          {isCurrent ? '✓ Đang chọn' : 'Gán vai ➔'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4 bg-black/65 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0b0c14]/90 border border-purple-900/60 rounded-3xl w-full max-w-lg overflow-hidden shadow-[0_0_60px_rgba(46,16,101,0.5)] backdrop-blur-md flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-purple-900/40 bg-[#0d0e1a]">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)] animate-pulse"></div>
            <h3 className="font-cinzel font-black text-sm md:text-base text-slate-100 uppercase tracking-wider">
              QUẢN TRÒ THAO TÁC BÍ MẬT
            </h3>
          </div>
          <IconButton
            icon={X}
            label="Đóng cửa sổ thao tác bí mật"
            onClick={onClose}
          />
        </div>

        {/* Body */}
        <div className="p-4 md:p-5 overflow-y-auto pb-24 sm:pb-8">
          {renderContent()}
        </div>
      </div>

      {/* Nhật ký biến đổi vai trò */}
      <PlayerJourneyModal
        isOpen={Boolean(journeyPlayer)}
        onClose={() => setJourneyPlayer(null)}
        player={journeyPlayer}
      />
    </div>
  );
}
