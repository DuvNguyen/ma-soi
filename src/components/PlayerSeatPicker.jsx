import React, { useState } from 'react';
import PlayerSeatCard from './ui/PlayerSeatCard';
import SearchInput from './ui/SearchInput';
import { matchesSearch, removeVietnameseTones } from '../utils/roleUtils';
import triggerHaptic from '../utils/haptics';

export default function PlayerSeatPicker({
  players = [],
  selectedIds = [],
  onSelect,
  maxSelect = 1,
  disabledIds = [],
  variant = 'default', // 'cupid' | 'protect' | 'wolf' | 'seer' | 'witch' | 'default'
  skin = 'night',
  isWolfPlayer = () => false,
  showRole = true,
  actionLabel = 'Chọn'
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPlayers = players.filter(p => {
    if (!searchQuery) return true;
    const q = removeVietnameseTones(searchQuery);
    return matchesSearch(p.name, q) || String(p.id).includes(q);
  });

  const renderSeatItem = (p) => {
    const isSelected = selectedIds.includes(p.id);
    const isDisabled = disabledIds.includes(p.id);

    return (
      <PlayerSeatCard
        key={p.id}
        player={p}
        mode="pick"
        selected={isSelected}
        disabled={isDisabled}
        variant={variant}
        skin={skin}
        showRole={showRole}
        onClick={() => {
          triggerHaptic('tap');
          onSelect(p.id);
        }}
      />
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Search & Counter Bar */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[11px] text-[#d0b17d] uppercase font-black tracking-wider flex items-center gap-1.5 shrink-0">
          <span>Ghế: {selectedIds.length}/{maxSelect}</span>
        </span>

        <SearchInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery('')}
          placeholder="Tìm tên..."
          className="flex-1 min-w-0 max-w-xs"
        />
      </div>

      {/* THEATRE SEAT MATRIX */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2 animate-fade-in">
        {filteredPlayers.map(p => renderSeatItem(p))}
      </div>
    </div>
  );
}
