import React, { useState } from 'react';
import { Shield, Eye, Skull, Sparkles, Heart, Crosshair, AlertTriangle, Check, X, User, Scale, Swords, Search } from 'lucide-react';
import GothicButton from './ui/GothicButton';
import GothicBadge from './ui/GothicBadge';
import IconButton from './ui/IconButton';
import WolfIcon from './ui/WolfIcon';
import { isWolfPlayer, getPlayerRole, matchesSearch, removeVietnameseTones } from '../utils/roleUtils';
import PlayerJourneyModal from './PlayerJourneyModal';
import AssignRoleModalContent from './modals/AssignRoleModalContent';
import ScapegoatDecreeModalContent from './modals/ScapegoatDecreeModalContent';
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
  const [hunterSearchQuery, setHunterSearchQuery] = useState('');
  const [journeyPlayer, setJourneyPlayer] = useState(null);

  const wolfVictim = players.find(p => p.id === nightState?.wolfTargetId);

  const renderContent = () => {
    switch (actionType) {
      // ================= BẢO VỆ =================
      case 'protect': {
        const lastProtectedId = nightState?.lastNightProtectedId;
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 bg-[#1e1813] border border-teal-800/70 rounded-2xl">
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
                    className={`grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all duration-200 ${
                      isLastNight
                        ? 'opacity-30 cursor-not-allowed bg-black/40 border-slate-900 text-slate-600'
                        : isCurrentProtected
                        ? 'bg-teal-950/90 border-teal-400 text-teal-100 shadow-[0_0_20px_rgba(20,184,166,0.4)]'
                        : isWolf
                        ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#161311] hover:bg-[#181a2e] border-slate-800 hover:border-[#8a6d43] text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
            <div className="flex items-center gap-3 p-3.5 bg-[#1e1813] border border-[#6b5335] rounded-2xl shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#c59b5f] shrink-0 shadow-md">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">TIÊN TRI</h4>
              </div>
            </div>

            {seerResult && (
              <div className={`p-5 rounded-2xl border text-center animate-fade-in shadow-2xl ${
                seerResult.isWolf
                  ? 'bg-gradient-to-b from-[#3b080c] to-[#1c0205] border-rose-600 shadow-[0_0_30px_rgba(225,29,72,0.6)] text-rose-100'
                  : 'bg-gradient-to-b from-[#091b36] to-[#040d1c] border-blue-500 shadow-md text-blue-100'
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
                    className={`grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                      isWolf
                        ? 'bg-[#18080a] border-rose-700/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#161311] hover:bg-[#181a2e] border-slate-800 hover:border-[#8a6d43] text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
                    <span className="text-xs text-[#c59b5f] font-bold px-3 py-1.5 rounded-xl bg-[#2a2016] border border-[#6b5335] hover:bg-[#332412] hover:text-white transition-colors">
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
                    className={`grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-gradient-to-r from-rose-950 to-black border-rose-500 shadow-[0_0_25px_rgba(225,29,72,0.7)] text-white'
                        : isWolf
                        ? 'bg-[#18080a] border-rose-800/80 hover:border-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.35)] text-slate-200'
                        : 'bg-[#161311] hover:bg-[#1a1410] border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950 text-rose-300 border-rose-700' : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
            <div className="flex items-center gap-3 p-3.5 bg-[#1e1813] border border-[#6b5335] rounded-2xl shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-[#c59b5f] shrink-0 shadow-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-[#efe2c9] text-sm font-cinzel">PHÙ THỦY</h4>
              </div>
            </div>

            {/* Victim Status */}
            <div className="p-4 rounded-2xl bg-[#161311] border border-slate-800 space-y-2">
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
                    <span className="text-xs text-slate-600 bg-[#1a1410] px-2 py-1 rounded border border-slate-800">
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
                <span className="text-xs font-bold uppercase tracking-wider text-[#c59b5f]">
                  Bình Thuốc Độc (Giết 1 người):
                </span>
                <span className="text-[11px] text-[#c59b5f] font-semibold">
                  {hasPoison ? 'Còn 1 lần dùng' : 'Đã dùng hết'}
                </span>
              </div>

              {hasPoison ? (
                <div className="space-y-1.5 max-h-[35vh] overflow-y-auto pr-1">
                  <button
                    onClick={() => setWitchPoisonId(null)}
                    className={`grimoire-picker w-full p-2.5 text-xs rounded-xl border text-left font-bold transition-colors ${
                      witchPoisonId === null
                        ? 'bg-[#2a2016] border-[#c59b5f] text-[#efe2c9]'
                        : 'bg-[#161311] border-slate-800 text-slate-400'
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
                        className={`grimoire-picker w-full flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all ${
                          isSelected
                            ? 'bg-rose-950 border-rose-500 text-rose-100 shadow-[0_0_15px_rgba(225,29,72,0.6)]'
                            : isWolf
                            ? 'bg-[#18080a] border-rose-800/80 text-slate-200'
                            : 'bg-[#161311] hover:bg-[#1a1410] border-slate-800 text-slate-300'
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
                <div className="p-3 text-xs text-slate-500 text-center rounded-xl bg-[#161311] border border-slate-800">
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
            <div className="flex items-center gap-3 p-3.5 bg-[#1e1813] border border-[#6b5335] rounded-2xl shadow-md">
              <div className="w-10 h-10 rounded-xl bg-[#2a2016] border border-[#c59b5f] flex items-center justify-center text-pink-400 shrink-0 shadow-[0_0_15px_rgba(244,63,94,0.4)]">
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
                    className={`grimoire-picker p-3 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between ${
                      isSelected
                        ? 'bg-[#1e1813] border-pink-500 text-white shadow-md ring-1 ring-pink-400'
                        : isWolf
                        ? 'bg-gradient-to-r from-[#22070a] to-[#120305] border-rose-600/90 hover:border-rose-400 shadow-[0_0_16px_rgba(225,29,72,0.45)] ring-1 ring-rose-500/50 text-slate-200'
                        : 'bg-[#161311] hover:bg-[#161a30] border-slate-800 hover:border-[#8a6d43] text-slate-300 shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate pr-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                        isSelected
                          ? 'bg-pink-600 text-white border-pink-400'
                          : isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-600'
                          : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
                    className={`grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
                      isWolf
                        ? 'bg-[#18080a] border-rose-700/90 hover:border-rose-500 shadow-[0_0_14px_rgba(225,29,72,0.4)] text-slate-200'
                        : 'bg-[#161311] hover:bg-[#181a2e] border-slate-800 hover:border-amber-600 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1a1410] border border-slate-700 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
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
                  className={`grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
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
                  className="w-full text-xs py-1 pl-8 pr-2 rounded-xl bg-[#1a1410] border border-slate-700 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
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
                    className="grimoire-picker w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all duration-200 bg-[#161311] hover:bg-[#1f0b12] border-slate-800 hover:border-rose-600/70 text-slate-300 cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs border ${
                        isWolf ? 'bg-rose-950/80 text-rose-300 border-rose-700' : 'bg-[#1a1410] text-slate-300 border-slate-800'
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
      case 'scapegoat_decree':
        return (
          <ScapegoatDecreeModalContent
            alivePlayers={alivePlayers}
            actionData={actionData}
            onSaveAction={onSaveAction}
            onClose={onClose}
          />
        );

      // ================= GÁN / LỘ VAI TRÒ CHO NGƯỜI CHƠI =================
      case 'assign_role':
        return (
          <AssignRoleModalContent
            player={player}
            role={role}
            players={players}
            alivePlayers={alivePlayers}
            deckRoleIds={deckRoleIds}
            nightState={nightState}
            onClose={onClose}
            onSaveAction={onSaveAction}
            onAssignRole={onAssignRole}
            onRevivePlayer={onRevivePlayer}
            onManualKillPlayer={onManualKillPlayer}
            onToggleHypnotized={onToggleHypnotized}
            onToggleSheriff={onToggleSheriff}
            onOpenJourney={setJourneyPlayer}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4 modal-safe-overlay bg-black/65 backdrop-blur-sm animate-fade-in">
      <div className="grimoire-book w-full max-w-lg overflow-hidden flex flex-col max-h-[92dvh]" role="dialog" aria-modal="true" aria-labelledby="gm-action-title">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-line bg-surface-1 shrink-0">
          <h2 id="gm-action-title" className="font-display font-bold text-title text-ink">
            {actionType === 'assign_role' ? 'Gán Vai & Trạng Thái' : 'Thao Tác Quản Trò'}
          </h2>
          <IconButton
            icon={X}
            label="Đóng cửa sổ thao tác bí mật"
            onClick={onClose}
          />
        </div>

        {/* Body */}
        <div className="min-h-0 p-3.5 sm:p-5 overflow-y-auto overscroll-contain">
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
