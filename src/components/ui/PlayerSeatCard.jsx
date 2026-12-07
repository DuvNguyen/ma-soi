import React from 'react';
import { Star, Heart, Skull, Shield, Eye, Check, Scale } from 'lucide-react';
import WolfIcon from './WolfIcon';
import RoleAvatar from './RoleAvatar';
import { isWolfPlayer, getPlayerRole } from '../../utils/roleUtils';

/**
 * Standardized PlayerSeatCard Primitive (Soft Bento Minimalist + Gothic)
 * Unified across PlayerSeatPicker, PlayersGridView, DayVotingSection, and Sheriff succession.
 */
export default function PlayerSeatCard({
  player,
  role = null,
  partner = null,
  mode = 'pick', // 'pick' | 'view' | 'vote'
  selected = false,
  disabled = false,
  variant = 'default', // 'default' | 'wolf' | 'seer' | 'cupid' | 'protect' | 'witch'
  showRole = false,
  showAvatar = false,
  skin = 'parchment',
  subtext = null,
  badges = null,
  onClick = null,
  className = ''
}) {
  const p = player;
  if (!p) return null;

  const isAlive = p.isAlive !== false;
  const isWolf = isWolfPlayer(p);
  const resolvedRole = role || getPlayerRole(p);

  // Faction identifier for CSS token mapping
  const faction = isWolf ? 'wolf' : resolvedRole?.teamCode === '3' ? 'neutral' : 'village';

  // Keep the parchment seat style outside the night target picker.
  let cardStyles = '';
  if (skin === 'night') {
    if (!isAlive) {
      cardStyles = 'opacity-50 grayscale cursor-not-allowed';
    } else if (selected) {
      cardStyles = 'text-[#fff0dc]';
    } else if (disabled) {
      cardStyles = 'opacity-40 cursor-not-allowed';
    } else {
      cardStyles = 'text-[#ead9bc]';
    }
  } else if (!isAlive) {
    cardStyles = 'bg-[#cfc1a5] border-[#3a2e22]/50 text-[#57493a] grayscale opacity-60 cursor-not-allowed';
  } else if (selected) {
    if (variant === 'wolf' || isWolf) {
      cardStyles = 'bg-[#6b141a] border-[#1a1410] text-[#f5e6d3] shadow-[0_3px_0_#1a1410] ring-2 ring-[#1a1410]';
    } else if (variant === 'cupid') {
      cardStyles = 'bg-[#7c1d45] border-[#1a1410] text-[#f5e6d3] shadow-[0_3px_0_#1a1410] ring-2 ring-[#1a1410]';
    } else if (variant === 'protect') {
      cardStyles = 'bg-[#1d4d47] border-[#1a1410] text-[#f5e6d3] shadow-[0_3px_0_#1a1410] ring-2 ring-[#1a1410]';
    } else {
      cardStyles = 'bg-[#1a1410] border-[#1a1410] text-[#efe2c9] shadow-[0_3px_0_#7c5a2b] ring-2 ring-[#c59b5f]';
    }
  } else if (disabled) {
    cardStyles = 'bg-[#d6c7aa] border-[#3a2e22]/40 opacity-45 cursor-not-allowed text-[#5c4e3e]';
  } else if (isWolf && (mode === 'view' || mode === 'vote')) {
    cardStyles = 'bg-[#ead2cb] hover:bg-[#e5c2b8] border-[#7c1d23] text-[#2b0b0e] shadow-[0_2px_0_#7c1d23]';
  } else {
    cardStyles = 'bg-[#e7d7b9] hover:bg-[#efe2c9] border-[#1a1410]/85 text-[#1a1410] shadow-[0_2px_0_rgba(26,20,16,0.65)]';
  }

  // Headrest indicator bar color
  let barColor = 'bg-[#3a2e22]/40';
  if (!isAlive) {
    barColor = 'bg-[#57493a]/50';
  } else if (selected) {
    barColor = 'bg-[#efe2c9]';
  } else if (isWolf) {
    barColor = 'bg-[#7c1d23]';
  } else {
    barColor = 'bg-[#1a1410]';
  }

  // Status icons
  const renderStatusIcon = () => {
    if (!isAlive) {
      return <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-label="Tử trận" />;
    }
    if (selected) {
      if (variant === 'cupid') return <Heart className="w-3.5 h-3.5 text-pink-200 fill-pink-300" />;
      if (variant === 'protect') return <Shield className="w-3.5 h-3.5 text-teal-300 fill-teal-400" />;
      if (variant === 'wolf') return <Skull className="w-3.5 h-3.5 text-rose-200" />;
      if (variant === 'seer') return <Eye className="w-3.5 h-3.5 text-[#c59b5f]" />;
      return <Check className="w-3.5 h-3.5 text-[#f5d294]" />;
    }
    if (isWolf && (mode === 'view' || mode === 'vote')) {
      return <WolfIcon className="w-3 h-3 text-rose-400 shrink-0" />;
    }
    return null;
  };

  const statusLabel = !isAlive
    ? 'tử trận'
    : selected
    ? 'đã chọn'
    : disabled
    ? 'bị cấm'
    : 'còn sống';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-faction={faction}
      data-seat-skin={skin}
      data-seat-variant={variant}
      aria-pressed={selected}
      aria-label={`Ghế ${p.id}, ${p.name}, ${statusLabel}`}
      className={`grimoire-seat relative p-2 sm:p-2.5 rounded-[4px] border-2 text-left transition-colors duration-100 select-none touch-manipulation active:scale-[0.98] cursor-pointer flex flex-col justify-between min-h-[72px] sm:min-h-[84px] overflow-hidden ${cardStyles} ${className}`}
    >
      {/* Top Headrest Indicator Bar */}
      <div className={`w-6 sm:w-8 h-0.5 sm:h-1 rounded-full mb-1 shrink-0 ${barColor}`} />

      {/* Header Row: Seat Number + Badges / Icons */}
      <div className="flex items-center justify-between w-full shrink-0 gap-1">
        <div className="flex items-center gap-1 min-w-0">
          <span className={`font-mono font-bold text-caption ${
            !isAlive ? 'line-through text-[#57493a]' : selected ? 'text-[#efe2c9] font-black' : skin === 'night' ? 'text-[#c8a876]' : isWolf ? 'text-[#7c1d23]' : 'text-[#3a2e22]'
          }`}>
            #{p.id < 10 ? `0${p.id}` : p.id}
          </span>
          {p.isSheriff && <Star className="w-3 h-3 text-[#9a6b21] fill-[#c59b5f] shrink-0" title="Cảnh Sát Trưởng (x2 phiếu)" />}
          {partner && <Heart className="w-3 h-3 text-[#9d174d] fill-[#be185d] shrink-0" title="Người yêu" />}
          {p.isHypnotized && <span className="text-[10px] select-none" title="Bị thôi miên">🎵</span>}
          {p.poisonedByRustySword && <span className="text-[10px] select-none" title="Nhiễm gỉ sét">🗡️</span>}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {badges}
          {renderStatusIcon()}
        </div>
      </div>

      {/* Center: Player Name + Role Avatar or Face-down Card Back */}
      <div className="flex items-center gap-1.5 w-full my-1 min-w-0">
        {showAvatar && (
          resolvedRole ? (
            <RoleAvatar role={resolvedRole} size="sm" dead={!isAlive} className="w-5 h-5 rounded-[3px] border border-[#1a1410]/40 shrink-0" />
          ) : (
            <img
              src="/card-back.jpg"
              alt="Chưa lộ vai"
              width="16"
              height="20"
              loading="lazy"
              className={`w-4 h-5 rounded-[2px] object-cover border border-[#1a1410]/60 shrink-0 ${!isAlive ? 'grayscale opacity-60' : ''}`}
            />
          )
        )}
        <div className={`text-body font-bold flex-1 min-w-0 ${mode === 'view' ? 'wrap-anywhere' : 'truncate'} ${
          !isAlive ? 'line-through text-[#57493a]' : selected ? 'text-[#efe2c9]' : skin === 'night' ? 'text-[#f0dfc3]' : isWolf ? 'text-[#4a0e13]' : 'text-[#1a1410]'
        }`}>
          {p.name}
        </div>
      </div>

      {/* Bottom Row: Role hint or custom subtext */}
      <div className="w-full text-caption truncate shrink-0">
        {subtext !== null ? (
          <div className="truncate">{subtext}</div>
        ) : showRole ? (
          <span className={`truncate block font-medium ${!isAlive ? 'text-[#57493a]' : selected ? 'text-[#d9c5a0]' : skin === 'night' ? 'text-[#b8a48a]' : 'text-[#4a392a]'}`}>
            {resolvedRole?.name || (!isAlive ? 'Tử trận' : disabled ? 'Bị cấm' : 'Chưa lộ vai')}
          </span>
        ) : !isAlive ? (
          <span className="text-[#7c1d23] font-bold">Tử trận</span>
        ) : null}
      </div>
    </button>
  );
}
