import React, { useState, useMemo } from 'react';
import { ROLES } from '../data/roles';
import { 
  BookOpen, X, Shield, Eye, Skull, ChevronLeft, ChevronRight,
  LayoutGrid, List, Sparkles, Sun, Moon, ArrowLeft, Info
} from 'lucide-react';
import WolfIcon from './ui/WolfIcon';
import IconButton from './ui/IconButton';
import SearchInput from './ui/SearchInput';
import { matchesSearch } from '../utils/roleUtils';

export default function RoleLibraryModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [activeRole, setActiveRole] = useState(ROLES[0]);
  const [mobileView, setMobileView] = useState('grid'); // 'grid' | 'detail'
  const [displayMode, setDisplayMode] = useState('grid'); // 'grid' | 'list'

  const filteredRoles = useMemo(() => {
    return ROLES.filter(r => {
      if (!searchTerm) {
        return selectedTeam === 'ALL' || r.teamCode === selectedTeam;
      }
      const matchesText = 
        matchesSearch(r.name, searchTerm) ||
        matchesSearch(r.enName, searchTerm) ||
        (r.aliases && r.aliases.some(a => matchesSearch(a, searchTerm))) ||
        matchesSearch(r.shortDesc, searchTerm) ||
        matchesSearch(r.fullDesc, searchTerm);
      const matchesTeam = selectedTeam === 'ALL' || r.teamCode === selectedTeam;
      return matchesText && matchesTeam;
    });
  }, [searchTerm, selectedTeam]);

  // Current index in filtered list for Next / Prev navigation
  const currentIndex = filteredRoles.findIndex(r => r.id === activeRole?.id);

  const handleSelectRole = (role) => {
    setActiveRole(role);
    setMobileView('detail');
  };

  const handlePrevRole = () => {
    if (filteredRoles.length === 0) return;
    const nextIdx = (currentIndex - 1 + filteredRoles.length) % filteredRoles.length;
    setActiveRole(filteredRoles[nextIdx]);
  };

  const handleNextRole = () => {
    if (filteredRoles.length === 0) return;
    const nextIdx = (currentIndex + 1) % filteredRoles.length;
    setActiveRole(filteredRoles[nextIdx]);
  };

  const teamCounts = useMemo(() => ({
    ALL: ROLES.length,
    V: ROLES.filter(r => r.teamCode === 'V').length,
    W: ROLES.filter(r => r.teamCode === 'W').length,
    3: ROLES.filter(r => r.teamCode === '3').length,
    '?': ROLES.filter(r => r.teamCode === '?').length,
  }), []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 modal-safe-overlay bg-black/65 backdrop-blur-sm animate-fade-in">
      <div className="grimoire-book w-full max-w-5xl flex flex-col h-[94dvh] overflow-hidden text-ink" role="dialog" aria-modal="true" aria-label="Thư viện vai trò">
        
        {/* ================= MODAL TOP HEADER ================= */}
        <div className="p-3 sm:p-4 border-b border-[#4a392a] bg-[#161311] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Back button when inside detail inspector */}
            <div className="md:hidden">
              {mobileView === 'detail' ? (
                <button
                  type="button"
                  onClick={() => setMobileView('grid')}
                  data-button-variant="secondary"
                  className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2.5 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Bộ Sưu Tập</span>
                </button>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[#2a2016] border border-[#8a6d43]/60 flex items-center justify-center text-[#c59b5f] shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Desktop Brand Icon */}
            <div className="hidden md:flex w-9 h-9 rounded-xl bg-[#2a2016] border border-[#8a6d43]/60 items-center justify-center text-[#c59b5f] shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>

            <div className="min-w-0">
              <h2 className={`font-display font-bold text-base sm:text-lg md:text-xl text-ink leading-tight ${mobileView === 'detail' ? 'hidden md:block' : ''}`}>
                Thư Viện Vai Trò
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* View Mode Toggle on Mobile (Grid 3 cols vs List) */}
            <div className="flex md:hidden items-center bg-[#161311] border border-[#4a392a] p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => { setDisplayMode('grid'); setMobileView('grid'); }}
                title="Dạng lưới thẻ bài"
                aria-label="Chuyển chế độ xem dạng lưới thẻ bài"
                aria-pressed={displayMode === 'grid'}
                className="grimoire-choice inline-flex items-center justify-center gap-1.5 text-caption font-semibold min-w-11"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => { setDisplayMode('list'); setMobileView('grid'); }}
                title="Dạng danh sách"
                aria-label="Chuyển chế độ xem dạng danh sách"
                aria-pressed={displayMode === 'list'}
                className="grimoire-choice inline-flex items-center justify-center gap-1.5 text-caption font-semibold min-w-11"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Close Button */}
            <IconButton
              icon={X}
              label="Đóng thư viện vai trò"
              onClick={onClose}
            />
          </div>
        </div>

        {/* ================= SEARCH & FACTION TABS (HIDDEN IN MOBILE DETAIL) ================= */}
        <div className={`p-2.5 sm:p-3 border-b border-[#4a392a] bg-[#161311] shrink-0 ${
          mobileView === 'detail' ? 'hidden md:block' : 'block'
        }`}>
          <div className="flex flex-col sm:flex-row items-center gap-2">
            {/* Search Input */}
            <SearchInput
              className="flex-1 w-full min-w-0"
              placeholder="Tìm vai trò…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm('')}
            />

            {/* Faction Filter Pills */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-0.5 scrollbar-none shrink-0">
              {[
                { id: 'ALL', label: `Tất Cả (${teamCounts.ALL})`, icon: BookOpen, tone: 'text-[#e8d5b5]' },
                { id: 'V', label: `Phe Dân (${teamCounts.V})`, icon: Shield, tone: 'text-[#c9b98f]' },
                { id: 'W', label: `Phe Sói (${teamCounts.W})`, icon: Skull, tone: 'text-[#e2a0a0]' },
                { id: '3', label: `Phe Thứ 3 (${teamCounts['3']})`, icon: Sparkles, tone: 'text-[#d9b66e]' },
                { id: '?', label: `Tùy Biến (${teamCounts['?']})`, icon: Eye, tone: 'text-[#c3ad8c]' }
              ].map(f => {
                const isSelected = selectedTeam === f.id;
                const FilterIcon = f.icon;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedTeam(f.id)}
                    aria-pressed={selectedTeam === f.id}
                    data-team-filter={f.id}
                    className="role-faction-tab grimoire-choice inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2.5 whitespace-nowrap"
                  >
                    <FilterIcon className={`w-3.5 h-3.5 shrink-0 ${f.tone}`} aria-hidden="true" />
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= MAIN CONTENT SPLIT VIEW ================= */}
        <div className="flex-1 flex overflow-hidden relative">

          {/* ---------------- LEFT: CODEX INVENTORY (ROLES LIST/GRID) ---------------- */}
          <div className={`w-full md:w-80 lg:w-96 md:border-r border-[#4a392a] overflow-y-auto p-2 sm:p-2.5 bg-[#161311] ${
            mobileView === 'detail' ? 'hidden md:block' : 'block'
          }`}>
            {filteredRoles.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#c59b5f]" />
                <p className="text-xs">Không tìm thấy vai trò nào phù hợp</p>
              </div>
            ) : displayMode === 'grid' ? (
              /* RPG CARD INVENTORY GRID (3 Columns on Mobile, 3 on Tablet/Desktop) */
              <div className="grid grid-cols-3 gap-2">
                {filteredRoles.map(r => {
                  const isActive = activeRole?.id === r.id;
                  const isWolf = r.teamCode === 'W';
                  const isNeutral = r.teamCode === '3';
                  const isVariable = r.teamCode === '?';

                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRole(r)}
                      className={`grimoire-picker group relative rounded-xl border p-1.5 transition-all flex flex-col items-center justify-between text-center cursor-pointer active:scale-95 ${
                        isActive
                          ? isWolf
                            ? 'bg-gradient-to-b from-[#38090f] to-[#1c0407] border-rose-500 shadow-[0_0_18px_rgba(225,29,72,0.6)] ring-1 ring-rose-400'
                            : isNeutral
                            ? 'bg-gradient-to-b from-[#382009] to-[#1c1004] border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.6)] ring-1 ring-amber-400'
                            : isVariable
                            ? 'bg-gradient-to-b from-[#06301d] to-[#03190e] border-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.6)] ring-1 ring-emerald-400'
                            : 'bg-gradient-to-b from-[#280d47] to-[#140624] border-[#c59b5f] shadow-md ring-1 ring-[#c59b5f]'
                          : isWolf
                          ? 'bg-[#150406] hover:bg-[#23060a] border-rose-900/60 hover:border-rose-600 text-slate-200'
                          : isNeutral
                          ? 'bg-[#170e04] hover:bg-[#241606] border-amber-900/60 hover:border-amber-600 text-slate-200'
                          : isVariable
                          ? 'bg-[#161311] hover:bg-[#161311] border-emerald-900/60 hover:border-emerald-600 text-slate-200'
                          : 'bg-[#161311] hover:bg-[#171a2e] border-[#4a392a] hover:border-[#c59b5f] text-slate-300'
                      }`}
                    >
                      {/* Top Badges: Wake order & Team */}
                      <div className="w-full flex items-center justify-between mb-1 px-0.5">
                        <span className={`text-[9px] font-mono font-bold px-1 rounded ${
                          isWolf ? 'bg-rose-950/80 text-rose-300' : isNeutral ? 'bg-amber-950/80 text-amber-300' : isVariable ? 'bg-emerald-950/80 text-emerald-300' : 'bg-[#2a2016] text-[#c59b5f]'
                        }`}>
                          {r.wakeOrder < 80 ? `#${r.wakeOrder}` : '☀️'}
                        </span>

                        {isWolf ? (
                          <WolfIcon className="w-2.5 h-2.5 text-rose-400" />
                        ) : isNeutral ? (
                          <span className="text-[9px] text-amber-400 font-black">3</span>
                        ) : isVariable ? (
                          <span className="text-[9px] text-emerald-400 font-black" title={r.team}>?</span>
                        ) : (
                          <span className="text-[9px] text-blue-400 font-bold">V</span>
                        )}
                      </div>

                      {/* Tarot Card Artwork Thumbnail */}
                      <div className="w-full aspect-[3/4] rounded-lg bg-black/60 border border-white/5 overflow-hidden flex items-center justify-center mb-1 relative shadow-inner">
                        {r.image ? (
                          <img
                            src={r.image}
                            alt={r.name}
                            loading="lazy"
                            decoding="async"
                            width="90"
                            height="120"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <span className="text-xl flex items-center justify-center">{isWolf ? <WolfIcon className="w-6 h-6" /> : isNeutral ? '🎭' : isVariable ? '🔮' : '👨‍🌾'}</span>
                        )}
                      </div>

                      {/* Role Name */}
                      <div className={`w-full text-[11px] font-bold truncate leading-tight ${
                        isWolf ? 'text-rose-200' : isNeutral ? 'text-amber-200' : isVariable ? 'text-emerald-200' : 'text-slate-200'
                      }`}>
                        {r.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* COMPACT LIST VIEW */
              <div className="space-y-1.5">
                {filteredRoles.map(r => {
                  const isActive = activeRole?.id === r.id;
                  const isWolf = r.teamCode === 'W';
                  const isNeutral = r.teamCode === '3';
                  const isVariable = r.teamCode === '?';

                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelectRole(r)}
                      className={`grimoire-picker w-full p-2.5 rounded-xl text-left transition-all flex items-center justify-between border cursor-pointer active:scale-95 ${
                        isActive
                          ? isWolf
                            ? 'bg-gradient-to-r from-rose-950 to-[#280509] border-rose-500 text-white shadow-md'
                            : isNeutral
                            ? 'bg-gradient-to-r from-amber-950 to-[#281705] border-amber-500 text-white shadow-md'
                            : isVariable
                            ? 'bg-gradient-to-r from-emerald-950 to-[#042816] border-emerald-500 text-white shadow-md'
                            : 'bg-[#1e1813] border-[#c59b5f] text-white shadow-md'
                          : isWolf
                          ? 'bg-[#160406] hover:bg-[#24060a] border-rose-900/60 text-slate-200'
                          : isNeutral
                          ? 'bg-[#180e04] hover:bg-[#261706] border-amber-900/60 text-slate-200'
                          : isVariable
                          ? 'bg-[#161311] hover:bg-[#161311] border-emerald-900/60 text-slate-200'
                          : 'bg-[#161311] hover:bg-[#16192c] border-[#4a392a] text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold font-cinzel border ${
                          isWolf 
                            ? 'bg-rose-950 text-rose-300 border-rose-800' 
                            : isNeutral 
                            ? 'bg-amber-950 text-amber-300 border-amber-800'
                            : isVariable
                            ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                            : 'bg-[#1a1410] text-slate-300 border-[#4a392a]'
                        }`}>
                          {r.wakeOrder < 80 ? r.wakeOrder : '☀️'}
                        </div>
                        <div className="truncate">
                          <div className={`font-bold text-xs truncate ${isWolf ? 'text-rose-200' : isNeutral ? 'text-amber-200' : isVariable ? 'text-emerald-200' : 'text-slate-100'}`}>
                            {r.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{r.enName}</div>
                        </div>
                      </div>

                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border shrink-0 ${
                        isWolf
                          ? 'bg-rose-950 text-rose-300 border-rose-700'
                          : isNeutral
                          ? 'bg-amber-950 text-amber-300 border-amber-700'
                          : isVariable
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                          : 'bg-blue-950 text-blue-300 border-blue-800'
                      }`}>
                        {r.teamCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ---------------- RIGHT: RPG CARD INSPECTOR (FULL DETAIL) ---------------- */}
          <div className={`flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 space-y-4 bg-[#161311] ${
            mobileView === 'grid' ? 'hidden md:block' : 'block'
          }`}>
            {activeRole ? (
              <div className="max-w-2xl mx-auto space-y-4">
                
                {/* Mobile Sub-Navigation Bar: Previous / Next Card Navigation */}
                <div className="flex items-center justify-between border-b border-[#4a392a] pb-3">
                  <button
                    type="button"
                    onClick={handlePrevRole}
                    data-button-variant="secondary"
                    className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2.5"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Trước</span>
                  </button>

                  <div className="text-center">
                    <span className="text-[11px] font-mono text-[#c59b5f] font-bold">
                      {currentIndex + 1} / {filteredRoles.length} Thẻ Bài
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextRole}
                    data-button-variant="secondary"
                    className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2.5"
                  >
                    <span>Sau</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Hero Card Showcase: Card Artwork & Main Badges */}
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-center sm:text-left">
                  {/* Tarot Card Artwork */}
                  <div className="relative shrink-0">
                    <div className={`w-36 h-52 sm:w-44 sm:h-64 rounded-2xl bg-black border-2 p-1.5 shadow-2xl flex items-center justify-center transition-all ${
                      activeRole.teamCode === 'W'
                        ? 'border-rose-500 shadow-[0_0_30px_rgba(225,29,72,0.6)] ring-1 ring-rose-400'
                        : activeRole.teamCode === '3'
                        ? 'border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.6)] ring-1 ring-amber-400'
                        : 'border-[#c59b5f] shadow-md ring-1 ring-[#c59b5f]'
                    }`}>
                      {activeRole.image ? (
                        <img
                          src={activeRole.image}
                          alt={activeRole.name}
                          width="240"
                          height="360"
                          decoding="async"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="text-6xl flex items-center justify-center">
                          {activeRole.teamCode === 'W' ? <WolfIcon className="w-16 h-16" /> : activeRole.teamCode === '3' ? '🎭' : '👨‍🌾'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Character Header Info */}
                  <div className="space-y-2 flex-1 w-full">
                    {/* Faction & Expansion Chips */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${
                        activeRole.teamCode === 'W'
                          ? 'bg-rose-950 text-rose-300 border-rose-700 shadow-sm'
                          : activeRole.teamCode === '3'
                          ? 'bg-amber-950 text-amber-300 border-amber-700 shadow-sm'
                          : 'bg-blue-950 text-blue-300 border-blue-700 shadow-sm'
                      }`}>
                        [{activeRole.teamCode}] {activeRole.team}
                      </span>

                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#2a2016] border border-[#8a6d43] text-[#c59b5f] font-medium">
                        {activeRole.expansion || 'Ma Sói Cơ Bản'}
                      </span>
                    </div>

                    {/* Name */}
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-black font-cinzel text-slate-100 tracking-wide">
                      {activeRole.name}
                    </h3>
                    <div className="text-xs sm:text-sm text-slate-400 italic">
                      {activeRole.enName} • Thứ tự thức dậy: #{activeRole.wakeOrder} ({activeRole.wakeTime})
                    </div>

                    {/* Quick Tactical Quote */}
                    {activeRole.shortDesc && (
                      <p className={`text-xs p-2.5 rounded-xl border font-medium leading-relaxed ${
                        activeRole.teamCode === 'W'
                          ? 'bg-rose-950/30 border-rose-900/50 text-rose-200'
                          : activeRole.teamCode === '3'
                          ? 'bg-amber-950/30 border-amber-900/50 text-amber-200'
                          : 'bg-[#2a2016] border-[#6b5335] text-[#efe2c9]'
                      }`}>
                        {activeRole.shortDesc}
                      </p>
                    )}
                  </div>
                </div>

                {/* RPG Lore & Mechanics Bento Panels */}
                <div className="space-y-2.5 pt-1 text-left">
                  {/* Detailed Description */}
                  <div className="p-3 sm:p-4 rounded-xl bg-[#161311] border border-[#4a392a] shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#c59b5f] mb-1.5 flex items-center gap-1.5">
                      <span>📖 Chi Tiết Năng Lực & Luật Chơi:</span>
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {activeRole.fullDesc}
                    </p>
                  </div>

                  {/* GM Script */}
                  {activeRole.gmCall && (
                    <div className="p-3 sm:p-4 rounded-xl bg-[#2a2016] border border-[#6b5335] shadow-sm">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#c59b5f] mb-1 flex items-center gap-1.5">
                        <span>🗣️ Kịch Bản Quản Trò Gọi Thức Dậy:</span>
                      </h4>
                      <p className="text-xs sm:text-sm text-[#efe2c9] italic leading-relaxed">
                        "{activeRole.gmCall}"
                      </p>
                    </div>
                  )}

                  {/* Important Notes */}
                  {activeRole.notes && activeRole.notes.length > 0 && (
                    <div className="p-3 sm:p-4 rounded-xl bg-amber-950/20 border border-amber-900/40 shadow-sm">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5 flex items-center gap-1.5">
                        <span>⚠️ Lưu Ý Quan Trọng Cho Quản Trò:</span>
                      </h4>
                      <ul className="text-xs text-amber-200/90 space-y-1 list-disc list-inside leading-relaxed">
                        {activeRole.notes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">
                <p className="text-xs">Chọn vai trò để xem chi tiết</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
