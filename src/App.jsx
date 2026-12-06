import React, { useState, useEffect, useRef } from 'react';
import { ROLES, PRESETS } from './data/roles';
import { getRoleCapacity } from './utils/deckUtils';
import { getRole, getPlayerRole, getPlayerOriginalRole, isWolfPlayer, WOLF_ROLE_IDS } from './utils/roleUtils';
import { DEFAULT_PLAYER_NAMES, getDefaultPlayerNames } from './data/defaultPlayers';
import { useGothicDialog } from './context/GothicDialogContext';
import { checkGameEnd, resolveNightPhase } from './utils/gameLogic';
import { safeGetStorageItem, safeSetStorageItem, safeRemoveStorageItem, safeReadJsonStorage, safeWriteJsonStorage } from './utils/storage';
import { updatePlayerState } from './utils/playerHelpers';
import { Player } from './domain/models/Player.js';
import { WerewolfGame } from './domain/models/WerewolfGame.js';
import triggerHaptic from './utils/haptics';
import { checkNeonConnection, syncGameStateApi, loadGameStateApi, saveMatchRecordApi, fetchTemplates } from './services/api';
import NightPhaseView from './components/NightPhaseView';
import DayPhaseView from './components/DayPhaseView';
import PlayersGridView from './components/PlayersGridView';
import ActionModal from './components/ActionModal';
import UnifiedGameSetupModal from './components/UnifiedGameSetupModal';
import GameOverModal from './components/GameOverModal';
import SheriffSuccessionModal from './components/SheriffSuccessionModal';
import RoleLibraryModal from './components/RoleLibraryModal';
import DeckTemplateModal from './components/DeckTemplateModal';
import PlayerRosterModal from './components/PlayerRosterModal';
import MatchHistoryModal from './components/MatchHistoryModal';
import CemeteryModal from './components/CemeteryModal';
import GameSettingsModal from './components/GameSettingsModal';
import GothicButton from './components/ui/GothicButton';
import IconButton from './components/ui/IconButton';
import GothicBadge from './components/ui/GothicBadge';
import WolfIcon from './components/ui/WolfIcon';
import { Moon, Sun, Users, BookOpen, RotateCcw, Shield, Eye, Skull, Sparkles, Trophy, Layers, Database, CheckCircle2, RefreshCw, History, Settings, SlidersHorizontal, FlaskConical } from 'lucide-react';

const STORAGE_KEY = 'werewolf_active_game_state';
export const GAME_SCHEMA_VERSION = 2;

export const DEFAULT_NIGHT_STATE = {
  protectedPlayerId: null,
  lastNightProtectedId: null,
  wolfTargetId: null,
  wolfTargetId2: null,
  wolfSkipped: false,
  bigBadWolfTargetId: null,
  bigBadWolfSkipped: false,
  isCursedInfect: false,
  cursedUsed: false,
  lastCursedVictimId: null,
  witchSaved: false,
  witchPoisonTargetId: null,
  witchHasHeal: true,
  witchHasPoison: true,
  seerCheckedId: null,
  cupidChosenIds: null,
  wildChildIdolId: null,
  shadowHostId: null,
  piperChosenIds: [],
  foxTargetId: null,
  foxCheckedThisNight: false,
  foxSkipped: false,
  foxLostPower: false,
  foxFoundWolf: null,
  ravenTargetId: null,
  ravenSkipped: false,
  silencedPlayerId: null,
  moonPriestessSkipped: false,
  whiteWolfVictimId: null,
  whiteWolfSkipped: false,
  hypnotistTargetId: null,
  lastNightHypnotistId: null,
  hypnotistSkipped: false,
  assassinTargetId: null,
  assassinSkipped: false,
  pyroTargetId: null,
  pyroSkipped: false,
  thiefChosenRoleId: null,
  thiefSkipped: false,
  actorChosenRoleId: null,
  actorSkipped: false,
  apothecarySleepTargetId: null,
  apothecaryHasSleep: true,
  apothecaryCurePoison: false,
  apothecaryHasAntidote: true,
  apothecarySkipped: false,
  puppeteerTargetId: null,
  puppeteerUsed: false,
  puppeteerSkipped: false,
  soothsayerTargetId: null,
  soothsayerQuestion: null,
  soothsayerCount: 0,
  soothsayerSkipped: false,
  spiritualistSuspectId: null,
  spiritualistSkipped: false,
  avengerChosenFaction: null,
  cultGroupMap: {},
  littleGirlCaughtId: null,
  fireWolfTargetId: null,
  fireWolfSkipped: false,
  fireWolfActive: false,
  fireWolfBurnCount: 0,
  stutteringJudgeSignal: null,
  wolfBigBrotherId: null,
  wolfLittleBrotherId: null,
  skippedRoles: []
};

export const DEFAULT_PLAYER_PROPS = {
  currentRoleId: null,
  roleId: null,
  originalRoleId: null,
  isAlive: true,
  deathReason: null,
  deathPhase: null,
  loverId: null,
  elderLives: undefined,
  isRevealedIdiot: false,
  isSheriff: false
};

const DEFAULT_DECK_ROLE_IDS = [
  "soi-thuong", "soi-thuong", "nua-nguoi-nua-soi", 
  "tien-tri", "bao-ve", "phu-thuy", "tho-san", "cupid", "gia-lang", "thang-ngoc",
  "dan-lang", "dan-lang", "dan-lang", "dan-lang"
];

function getInitialSavedState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // Schema version check: Clean up legacy or incompatible cache across deployments
    if (parsed && parsed.schemaVersion !== GAME_SCHEMA_VERSION) {
      console.info(`[Storage] Stale schema version detected (stored: ${parsed.schemaVersion}, current: ${GAME_SCHEMA_VERSION}). Clearing cache.`);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('werewolf_current_night_step');
      return null;
    }

    if (parsed && Array.isArray(parsed.players) && parsed.players.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.error('Failed to parse saved game from localStorage:', err);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }
  return null;
}

export default function App() {
  const { showConfirm, showAlert } = useGothicDialog();

  // Load saved state synchronously on first render to prevent any layout flash
  const savedInitial = getInitialSavedState();

  // Navigation tabs & position preservation across switches
  const [activeTab, setActiveTab] = useState(() => savedInitial?.activeTab || (savedInitial?.isNight === false ? 'day' : 'night'));
  const tabScrollPositions = useRef({});

  const handleTabSwitch = (newTab) => {
    if (newTab === activeTab) return;
    tabScrollPositions.current[activeTab] = window.scrollY;
    setActiveTab(newTab);
  };

  useEffect(() => {
    const targetY = tabScrollPositions.current[activeTab] ?? 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' });
    });
  }, [activeTab]);

  // Neon DB Connection Status
  const [neonStatus, setNeonStatus] = useState({ ok: false, checked: false, branch: 'production' });
  const savedMatchIdRef = useRef(null);

  // Game state
  const [deckRoleIds, setDeckRoleIds] = useState(() => savedInitial?.deckRoleIds || DEFAULT_DECK_ROLE_IDS);
  const [roundNumber, setRoundNumber] = useState(() => savedInitial?.roundNumber || 1);
  const [isNight, setIsNight] = useState(() => savedInitial?.isNight !== undefined ? savedInitial.isNight : true);
  
  const [rolesInGame, setRolesInGame] = useState(() => {
    const ids = savedInitial?.rolesInGameIds || savedInitial?.deckRoleIds || DEFAULT_DECK_ROLE_IDS;
    return Array.from(new Set(ids)).map(id => ROLES.find(r => r.id === id)).filter(Boolean);
  });

  const [players, setPlayers] = useState(() => {
    if (savedInitial?.players && savedInitial.players.length > 0) {
      return savedInitial.players.map((p, idx) => {
        // Loại bỏ triệt để tên Thu Hà tồn lưu từ cache cũ
        const cleanName = p.name === 'Thu Hà' ? `Người chơi ${p.id || idx + 1}` : (p.name || `Người chơi ${p.id || idx + 1}`);
        return Player.fromJSON({
          ...p,
          name: cleanName
        });
      });
    }
    return Array.from({ length: 14 }, (_, i) => Player.fromJSON({
      id: i + 1,
      name: DEFAULT_PLAYER_NAMES[i] || `Người chơi ${i + 1}`
    }));
  });

  const [nightLogs, setNightLogs] = useState(() => savedInitial?.nightLogs || []);
  const [gameDiary, setGameDiary] = useState(() => savedInitial?.gameDiary || []);
  const [gameEndResult, setGameEndResult] = useState(() => savedInitial?.gameEndResult || null);
  const [lynchedTodayPlayerId, setLynchedTodayPlayerId] = useState(() => savedInitial?.lynchedTodayPlayerId ?? null);
  const [isVillageCursed, setIsVillageCursed] = useState(() => savedInitial?.isVillageCursed || false);
  const [wolfCanKillDouble, setWolfCanKillDouble] = useState(() => savedInitial?.wolfCanKillDouble || false);
  const [pendingHunterShot, setPendingHunterShot] = useState(() => savedInitial?.pendingHunterShot || null);
  const [pendingAvengerShot, setPendingAvengerShot] = useState(() => savedInitial?.pendingAvengerShot || null);
  const [scapegoatBannedVoterIds, setScapegoatBannedVoterIds] = useState(() => savedInitial?.scapegoatBannedVoterIds || []);
  const [scapegoatBannedRound, setScapegoatBannedRound] = useState(() => savedInitial?.scapegoatBannedRound ?? null);
  const [scapegoatNominatedId, setScapegoatNominatedId] = useState(() => savedInitial?.scapegoatNominatedId ?? null);
  const [scapegoatNominatedRound, setScapegoatNominatedRound] = useState(() => savedInitial?.scapegoatNominatedRound ?? null);
  const [preLynchSnapshot, setPreLynchSnapshot] = useState(() => savedInitial?.preLynchSnapshot || null);
  const [selectedTemplateId, setSelectedTemplateId] = useState(() => savedInitial?.selectedTemplateId || null);
  const [canWolvesKillTeammates, setCanWolvesKillTeammates] = useState(() => {
    const saved = safeReadJsonStorage('werewolf_rule_wolves_can_kill_teammates', null);
    return saved !== null ? saved : (savedInitial?.canWolvesKillTeammates || false);
  });
  const [wolvesWinByEliminatingAllVillagers, setWolvesWinByEliminatingAllVillagers] = useState(() => {
    const saved = safeReadJsonStorage('werewolf_rule_wolves_win_all_villagers', null);
    return saved !== null ? saved : (savedInitial?.wolvesWinByEliminatingAllVillagers || false);
  });
  const [hunterShootOnLoverDeath, setHunterShootOnLoverDeath] = useState(() => {
    const saved = safeReadJsonStorage('werewolf_rule_hunter_shoot_on_lover', null);
    if (saved !== null) return saved;
    return savedInitial?.hunterShootOnLoverDeath !== undefined ? savedInitial.hunterShootOnLoverDeath : true;
  });

  const handleToggleWolvesWinMode = (nextVal) => {
    setWolvesWinByEliminatingAllVillagers(nextVal);
    safeWriteJsonStorage('werewolf_rule_wolves_win_all_villagers', nextVal);
  };

  const handleToggleHunterShootOnLoverDeath = (nextVal) => {
    setHunterShootOnLoverDeath(nextVal);
    safeWriteJsonStorage('werewolf_rule_hunter_shoot_on_lover', nextVal);
  };
  const [isTestMode, setIsTestMode] = useState(() => {
    const saved = safeReadJsonStorage('werewolf_test_mode', null);
    return saved !== null ? saved : false;
  });

  const handleToggleTestMode = (nextVal) => {
    setIsTestMode(nextVal);
    safeWriteJsonStorage('werewolf_test_mode', nextVal);
  };

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Persistence of current night step (survival across F5 / reload)
  const [currentNightStepIdx, setCurrentNightStepIdx] = useState(() => {
    const savedStep = safeGetStorageItem('werewolf_current_night_step', null);
    if (savedStep !== null) {
      const parsed = parseInt(savedStep, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
    return savedInitial?.currentNightStepIdx || 0;
  });

  // Night action state: shallow merge with defaults to ensure newly added properties are never undefined
  const [nightState, setNightState] = useState(() => {
    return {
      ...DEFAULT_NIGHT_STATE,
      ...(savedInitial?.nightState || {})
    };
  });

  // Modals state
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [setupModalTab, setSetupModalTab] = useState('setup');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCemeteryOpen, setIsCemeteryOpen] = useState(false);
  const [isRostersOpen, setIsRostersOpen] = useState(false);
  const [sheriffModalState, setSheriffModalState] = useState({
    isOpen: false,
    deadSheriff: null,
    isMandatory: false
  });
  const [actionModal, setActionModal] = useState({
    isOpen: false,
    actionType: null,
    role: null,
    player: null
  });

  // Initial load: Check Neon DB connection & sync default template
  useEffect(() => {
    checkNeonConnection().then(res => {
      setNeonStatus({
        ok: res.ok,
        checked: true,
        branch: res.branch || 'production',
        dbName: res.connection?.db_name
      });
    });

    // If no saved state from a previous round, or template is unspecified, load default template from Neon DB
    if (!savedInitial || savedInitial.selectedTemplateId === 'preset-9-11' || !savedInitial.selectedTemplateId) {
      fetchTemplates().then(templates => {
        if (templates && templates.length > 0) {
          const defaultTmpl = templates.find(t => t.isDefault) || templates[0];
          if (defaultTmpl) {
            setSelectedTemplateId(defaultTmpl.id);
            if (!savedInitial) {
              handleApplyTemplate(defaultTmpl);
            }
          }
        }
      }).catch(err => console.warn('Failed to load initial default template:', err));
    }
  }, []);

  // Auto-sync game state to localStorage & Neon DB
  useEffect(() => {
    if (players.length > 0) {
      const stateToSave = {
        schemaVersion: GAME_SCHEMA_VERSION,
        roundNumber,
        isNight,
        activeTab,
        players,
        deckRoleIds,
        rolesInGameIds: rolesInGame.map(r => r.id),
        nightState,
        nightLogs,
        gameDiary,
        lynchedTodayPlayerId,
        gameEndResult,
        isVillageCursed,
        wolfCanKillDouble,
        pendingHunterShot,
        pendingAvengerShot,
        scapegoatBannedVoterIds,
        scapegoatBannedRound,
        scapegoatNominatedId,
        scapegoatNominatedRound,
        preLynchSnapshot,
        selectedTemplateId,
        currentNightStepIdx,
        canWolvesKillTeammates,
        wolvesWinByEliminatingAllVillagers,
        hunterShootOnLoverDeath,
        updatedAt: new Date().toISOString()
      };

      // 1. Instant local persistence (survival across F5 / reload)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
      } catch (err) {
        console.warn('Failed to save state to localStorage:', err);
      }
      // Lưu ý: Không đồng bộ Cloud DB liên tục trong lúc chơi để loại bỏ độ trễ (lag).
      // Bản ghi ván đấu hoàn chỉnh sẽ được lưu lên Neon khi kết thúc game.
    }
  }, [roundNumber, isNight, activeTab, players, deckRoleIds, rolesInGame, nightState, lynchedTodayPlayerId, gameEndResult, isVillageCursed, wolfCanKillDouble, pendingHunterShot, pendingAvengerShot, scapegoatBannedVoterIds, scapegoatBannedRound, scapegoatNominatedId, scapegoatNominatedRound, preLynchSnapshot, selectedTemplateId, currentNightStepIdx, gameDiary, canWolvesKillTeammates, wolvesWinByEliminatingAllVillagers, hunterShootOnLoverDeath]);

  // Helper canonical diary chronologist: merges & sorts chapters strictly by round number and phase (Night before Day)
  const appendToDiary = (prevDiary, newEntry) => {
    const existing = (prevDiary || []).find(d => d.phase === newEntry.phase);
    let updated;
    if (existing) {
      const mergedEvents = [...(existing.events || []), ...(newEntry.events || [])];
      const mergedLogs = [...(existing.logs || []), ...(newEntry.logs || [])];
      const uniqueLogs = Array.from(new Set(mergedLogs));
      const uniqueEvents = mergedEvents.filter((ev, idx, arr) => 
        arr.findIndex(x => (x.text && x.text === ev.text) || (x.tag === ev.tag && x.text === ev.text)) === idx
      );
      const mergedEntry = {
        ...existing,
        ...newEntry,
        events: uniqueEvents,
        logs: uniqueLogs
      };
      updated = (prevDiary || []).map(d => d.phase === newEntry.phase ? mergedEntry : d);
    } else {
      updated = [...(prevDiary || []), newEntry];
    }

    return updated.sort((a, b) => {
      const extractRound = (item) => {
        if (typeof item.round === 'number') return item.round;
        const match = String(item.phase || '').match(/\d+/);
        return match ? parseInt(match[0], 10) : 1;
      };
      const rA = extractRound(a);
      const rB = extractRound(b);
      if (rA !== rB) return rA - rB;
      const isNightA = a.type === 'night' || (a.phase && a.phase.includes('Đêm'));
      const isNightB = b.type === 'night' || (b.phase && b.phase.includes('Đêm'));
      return isNightA ? -1 : isNightB ? 1 : 0;
    });
  };

  const handleToggleWolvesKillTeammates = (nextVal) => {
    setCanWolvesKillTeammates(nextVal);
    safeWriteJsonStorage('werewolf_rule_wolves_can_kill_teammates', nextVal);
    handleResetGame();
  };

  const resetRoundAndPhaseState = () => {
    setRoundNumber(1);
    setIsNight(true);
    tabScrollPositions.current['night'] = 0;
    setActiveTab('night');
    setNightLogs([]);
    setGameDiary([]);
    setGameEndResult(null);
    savedMatchIdRef.current = null;
    setLynchedTodayPlayerId(null);
    setPendingHunterShot(null);
    setPendingAvengerShot(null);
    setScapegoatBannedVoterIds([]);
    setScapegoatBannedRound(null);
    setScapegoatNominatedId(null);
    setScapegoatNominatedRound(null);
    setPreLynchSnapshot(null);
    setIsVillageCursed(false);
    setWolfCanKillDouble(false);
    setCurrentNightStepIdx(0);
    safeRemoveStorageItem('werewolf_current_night_step');
    setNightState({ ...DEFAULT_NIGHT_STATE });
  };

  const initDefaultGame = () => {
    const defaultRoleIds = [
      "soi-thuong", "soi-thuong", "nua-nguoi-nua-soi", 
      "tien-tri", "bao-ve", "phu-thuy", "tho-san", "cupid", "gia-lang", "thang-ngoc",
      "dan-lang", "dan-lang", "dan-lang", "dan-lang"
    ];
    setDeckRoleIds(defaultRoleIds);

    // MẶC ĐỊNH BẮT ĐẦU: 14 NGƯỜI CHƠI VỚI TÊN THỰC TẾ, ROLE = NULL (CHƯA CÓ ROLE NGAY TỪ ĐẦU)
    // QUẢN TRÒ BẮT ĐẦU GỌI TỪNG VAI TRONG ĐÊM 1 ĐỂ GÁN DẦN TỪNG NGƯỜI
    const initialPlayers = Array.from({ length: 14 }, (_, i) => Player.fromJSON({
      id: i + 1,
      name: DEFAULT_PLAYER_NAMES[i] || `Người chơi ${i + 1}`
    }));

    setPlayers(initialPlayers);
    const uniqueRoles = Array.from(new Set(defaultRoleIds))
      .map(id => ROLES.find(r => r.id === id))
      .filter(Boolean);
    setRolesInGame(uniqueRoles);
    resetRoundAndPhaseState();
  };

  // THỰC THI RESET GAME VỀ 0
  const executeResetGame = () => {
    setPlayers(prev => prev.map((p) => {
      const resetProps = {
        currentRoleId: null,
        roleId: null,
        originalRoleId: null,
        role: null,
        isAlive: true,
        deathReason: null,
        deathPhase: null,
        loverId: null,
        elderLives: undefined,
        isRevealedIdiot: false,
        isSheriff: false,
        isCursedWolf: false,
        curseNight: null,
        poisonedByRustySword: false,
        rustySwordPoisonRound: null,
        hasUsedKnightDuel: false,
        shadowHostId: null,
        isHypnotized: false,
        idolId: null
      };
      return p instanceof Player ? p.clone(resetProps) : new Player({ ...p, ...resetProps });
    }));

    setRoundNumber(1);
    setIsNight(true);
    setActiveTab('night');
    setNightLogs([]);
    setGameEndResult(null);
    savedMatchIdRef.current = null;
    setLynchedTodayPlayerId(null);
    setIsVillageCursed(false);
    setWolfCanKillDouble(false);
    setPendingHunterShot(null);
    setScapegoatBannedVoterIds([]);
    setScapegoatBannedRound(null);
    setScapegoatNominatedId(null);
    setScapegoatNominatedRound(null);
    setPreLynchSnapshot(null);
    setCurrentNightStepIdx(0);
    setGameDiary([]);
    setNightState({ ...DEFAULT_NIGHT_STATE });

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
  };

  // RESET GAME DATA TO 0 (CHƠI LẠI TỪ ĐẦU)
  const handleResetGame = (forceImmediate = false) => {
    // Nếu ván đấu đã có phe thắng (gameEndResult) hoặc được yêu cầu force -> Reset ngay lập tức không confirm
    if (forceImmediate || gameEndResult?.isEnded) {
      executeResetGame();
      return;
    }

    showConfirm({
      title: 'HỦY DIỆT VÁN ĐẤU ĐỂ CHƠI LẠI?',
      message: 'Khôi phục toàn bộ vai trò về trạng thái ban đầu để chia bài lại từ Đêm 1. Giữ nguyên danh sách người chơi và số ghế.',
      variant: 'blood',
      confirmText: 'Bắt Đầu Ván Mới 🩸',
      cancelText: 'Giữ Lại Ván Chơi',
      onConfirm: executeResetGame
    });
  };

  // Start custom game from SetupModal or Template
  const handleStartCustomGame = ({ playerCount, roleIds, playerNames }) => {
    setDeckRoleIds(roleIds);
    const uniqueRoles = Array.from(new Set(roleIds))
      .map(id => ROLES.find(r => r.id === id))
      .filter(Boolean);
    setRolesInGame(uniqueRoles);

    const newPlayers = Array.from({ length: playerCount }, (_, i) => Player.fromJSON({
      id: i + 1,
      name: (playerNames && playerNames[i]) || DEFAULT_PLAYER_NAMES[i] || `Người chơi ${i + 1}`
    }));

    setPlayers(newPlayers);
    resetRoundAndPhaseState();
  };

  const handleApplyGameSetup = ({ playerNames, roleIds, templateId }) => {
    if (templateId) {
      setSelectedTemplateId(templateId);
    }
    const finalRoleIds = roleIds && roleIds.length > 0 ? roleIds : deckRoleIds;
    const count = playerNames?.length || finalRoleIds.length;

    setDeckRoleIds(finalRoleIds);
    const uniqueRoles = Array.from(new Set(finalRoleIds))
      .map(id => ROLES.find(r => r.id === id))
      .filter(Boolean);
    setRolesInGame(uniqueRoles);

    const newPlayers = Array.from({ length: count }, (_, i) => {
      const name = playerNames?.[i] || DEFAULT_PLAYER_NAMES[i] || `Người chơi ${i + 1}`;
      return Player.fromJSON({
        id: i + 1,
        name
      });
    });

    setPlayers(newPlayers);
    resetRoundAndPhaseState();
  };

  const handleApplyTemplate = (template) => {
    if (template.id) {
      setSelectedTemplateId(template.id);
    }
    setDeckRoleIds(template.roleIds);
    const uniqueRoles = Array.from(new Set(template.roleIds))
      .map(id => ROLES.find(r => r.id === id))
      .filter(Boolean);
    setRolesInGame(uniqueRoles);
    const count = template.playerCount || template.roleIds.length;

    const newPlayers = Array.from({ length: count }, (_, i) => {
      const existingName = players[i]?.name;
      const tplName = template.playerNames?.[i];
      return Player.fromJSON({
        id: i + 1,
        name: tplName || existingName || DEFAULT_PLAYER_NAMES[i] || `Người chơi ${i + 1}`
      });
    });

    setPlayers(newPlayers);
    resetRoundAndPhaseState();
  };

  const handleApplyRoster = (roster) => {
    const names = roster.playerNames;
    if (!names || names.length === 0) return;

    // Set the table size to match exactly the roster count
    const targetCount = names.length;

    setPlayers(prev => {
      return Array.from({ length: targetCount }, (_, i) => {
        const existing = prev[i];
        if (existing) {
          return {
            ...existing,
            id: i + 1,
            name: names[i] || `Người chơi ${i + 1}`,
            loverId: existing.loverId && existing.loverId <= targetCount ? existing.loverId : null
          };
        }
        return Player.fromJSON({
          id: i + 1,
          name: names[i] || `Người chơi ${i + 1}`
        });
      });
    });

    // Automatically adjust deck size to match the new player count
    setDeckRoleIds(prevDeck => {
      let nextDeck = [...prevDeck];
      if (nextDeck.length > targetCount) {
        // If deck has more cards than players, remove excess "dan-lang" first
        while (nextDeck.length > targetCount && nextDeck.includes('dan-lang')) {
          const idx = nextDeck.lastIndexOf('dan-lang');
          nextDeck.splice(idx, 1);
        }
        // If still more cards than players, slice to targetCount
        if (nextDeck.length > targetCount) {
          nextDeck = nextDeck.slice(0, targetCount);
        }
      } else if (nextDeck.length < targetCount) {
        // If deck has fewer cards than players, pad with "dan-lang"
        while (nextDeck.length < targetCount) {
          nextDeck.push('dan-lang');
        }
      }
      return nextDeck;
    });

    // Sanitize night state for targets beyond targetCount
    setNightState(prev => ({
      ...prev,
      cupidChosenIds: (prev.cupidChosenIds || []).filter(id => id <= targetCount),
      wolfTargetId: prev.wolfTargetId && prev.wolfTargetId <= targetCount ? prev.wolfTargetId : null,
      protectedPlayerId: prev.protectedPlayerId && prev.protectedPlayerId <= targetCount ? prev.protectedPlayerId : null,
      seerCheckedId: prev.seerCheckedId && prev.seerCheckedId <= targetCount ? prev.seerCheckedId : null,
    }));
  };

  // Reactive Game End Evaluator: Tự động kiểm tra điều kiện kết thúc ván đấu khi có biến cố thay đổi
  useEffect(() => {
    if (!players || players.length === 0) return;
    if (gameEndResult?.isEnded) return;

    // Không kích hoạt kết thúc game trong Đêm 1 khi quản trò đang gán vai trò theo lượt thức dậy
    if (isNight && roundNumber === 1) return;

    // Ván đấu chỉ kết thúc khi đã gán Ma Sói và có người chơi hy sinh
    const hasAssignedWolves = players.some(p => isWolfPlayer(p));
    const hasAnyDeaths = players.some(p => !p.isAlive);
    if (!hasAssignedWolves || !hasAnyDeaths) return;

    const result = checkGameEnd(players);
    if (result.isEnded) {
      evaluateGameEnd(players);
    }
  }, [players, gameEndResult, isNight, roundNumber]);

  const handleOpenSheriffModal = (deadSheriff = null, isMandatory = false) => {
    setSheriffModalState({
      isOpen: true,
      deadSheriff: deadSheriff || players.find(p => p.isSheriff) || null,
      isMandatory: !!isMandatory
    });
  };

  const handleCloseSheriffModal = () => {
    setSheriffModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handleSelectSheriffSuccessor = (newSheriffId) => {
    handleToggleSheriff(newSheriffId);
    handleCloseSheriffModal();
  };

  const evaluateGameEnd = (currentPlayers) => {
    const result = checkGameEnd(currentPlayers, { wolvesWinByEliminatingAllVillagers });
    if (result.isEnded) {
      setGameEndResult(result);
      if (savedMatchIdRef.current) {
        return result;
      }

      if (isTestMode) {
        // Test Mode: Không lưu lịch sử đấu vào LocalStorage hay Neon DB
        console.log('[Test Mode] Game ended, match record is NOT saved to match history.');
        return result;
      }

      const matchId = `match-${Date.now()}`;
      savedMatchIdRef.current = matchId;

      // Auto save match record to Neon Database
      // Quyển nhật ký biên niên sử đầy đủ từng đêm / ngày
      let fullTimeline = [...gameDiary];
      if (!isNight) {
        const lynchedP = players.find(p => p.id === lynchedTodayPlayerId);
        const lynchText = lynchedP 
          ? `Dân làng biểu quyết treo cổ ${lynchedP.name} (#${lynchedP.id}) - Vai: ${getPlayerRole(lynchedP)?.name || 'Chưa lộ vai'}.` 
          : 'Ban ngày trôi qua, không ai bị treo cổ.';
        fullTimeline = appendToDiary(fullTimeline, {
          phase: `Ngày ${roundNumber}`,
          type: 'day',
          round: roundNumber,
          events: [
            {
              type: lynchedP ? 'LYNCH' : 'NO_LYNCH',
              icon: lynchedP ? '⚖️' : '🕊️',
              tag: lynchedP ? 'Xử Tử' : 'Hòa Bình',
              text: lynchText
            }
          ],
          logs: [lynchText]
        });
      }

      const totalNights = fullTimeline.filter(d => d.type === 'night' || d.phase?.includes('Đêm')).length;
      const totalDays = fullTimeline.filter(d => d.type === 'day' || d.phase?.includes('Ngày')).length;
      const totalRounds = Math.max(roundNumber, totalNights, totalDays, 1);

      const matchData = {
        id: matchId,
        roomName: `Ván đấu Ma Sói (${players.length} người)`,
        roundNumber,
        totalRounds,
        totalNights,
        totalDays,
        winnerTeam: result.teamCode || (result.winner === 'Werewolves' ? 'W' : result.winner === 'Villagers' ? 'V' : result.winner ? '3' : 'NONE'),
        winnerDesc: result.description || result.reason,
        winnerDescription: result.description || result.reason,
        playerCount: players.length,
        aliveCount: currentPlayers.filter(p => p.isAlive).length,
        cupidPair: nightState.cupidChosenIds || null,
        cupidLovers: nightState.cupidChosenIds && nightState.cupidChosenIds.length === 2 ? {
          player1: currentPlayers.find(p => p.id === nightState.cupidChosenIds[0]),
          player2: currentPlayers.find(p => p.id === nightState.cupidChosenIds[1])
        } : null,
        playersSnapshot: currentPlayers.map(p => ({
          id: p.id,
          name: p.name,
          currentRoleId: p.currentRoleId || p.roleId,
          roleId: p.currentRoleId || p.roleId,
          originalRoleId: p.originalRoleId || null,
          isAlive: p.isAlive,
          isCursedWolf: p.isCursedWolf || false,
          deathReason: p.deathReason || null,
          deathPhase: p.deathPhase || null,
          loverId: p.loverId || null
        })),
        nightLogs: fullTimeline,
        dayLogs: fullTimeline.filter(d => d.type === 'day'),
        createdAt: new Date().toISOString()
      };

      // 1. Lưu tức thì tiến trình vào LocalStorage (JSON) cho bảng lịch sử đấu
      try {
        const savedHistory = JSON.parse(localStorage.getItem('werewolf_match_history') || '[]');
        savedHistory.unshift(matchData);
        localStorage.setItem('werewolf_match_history', JSON.stringify(savedHistory.slice(0, 50)));
      } catch (err) {
        console.warn('Failed to save match to localStorage:', err);
      }

      // 2. Tự động lưu lên Neon Database với idempotency guard
      saveMatchRecordApi(matchData).catch(err => console.error("Auto save match failed:", err));
    }
    return result;
  };

  const handleSaveAction = (type, payload, extra = {}) => {
    setNightState(prev => {
      const next = { ...prev };
      if (type === 'protect') {
        next.protectedPlayerId = payload;
        next.protectSkipped = !!extra.protectSkipped;
      } else if (type === 'seer') {
        next.seerCheckedId = payload;
      } else if (type === 'wolves') {
        if (payload && !canWolvesKillTeammates) {
          const target = players.find(p => p.id === payload);
          if (target && isWolfPlayer(target)) {
            return prev;
          }
        }
        next.wolfTargetId = payload;
        next.wolfSkipped = !!extra.wolfSkipped;
        if (extra.wolfTargetId2 !== undefined) {
          if (extra.wolfTargetId2 && !canWolvesKillTeammates) {
            const target2 = players.find(p => p.id === extra.wolfTargetId2);
            if (!target2 || !isWolfPlayer(target2)) {
              next.wolfTargetId2 = extra.wolfTargetId2;
            }
          } else {
            next.wolfTargetId2 = extra.wolfTargetId2;
          }
        }
        if (extra.isCursedInfect !== undefined) {
          next.isCursedInfect = !!extra.isCursedInfect;
        }
      } else if (type === 'wolves_second') {
        if (payload && !canWolvesKillTeammates) {
          const target = players.find(p => p.id === payload);
          if (target && isWolfPlayer(target)) {
            return prev;
          }
        }
        next.wolfTargetId2 = payload;
      } else if (type === 'bigBadWolf') {
        if (payload && !canWolvesKillTeammates) {
          const target = players.find(p => p.id === payload);
          if (target && isWolfPlayer(target)) {
            return prev;
          }
        }
        next.bigBadWolfTargetId = payload;
        next.bigBadWolfSkipped = !!extra.bigBadWolfSkipped;
      } else if (type === 'curse_convert') {
        // Immediately convert victim into Werewolf and clear bite target so wolves can pick again
        const victimId = payload;
        const victim = players.find(p => p.id === victimId);
        // Bỏ logic Sói nguyền Sói: không cho phép nguyền người đã là Sói
        if (!victim || isWolfPlayer(victim)) {
          return prev;
        }

        next.wolfTargetId = null;
        next.isCursedInfect = false;
        next.cursedUsed = true;
        next.lastCursedVictimId = victimId;

        setPlayers(current => {
          const updated = current.map(p => {
            if (p.id === victimId) {
              const origId = p.originalRoleId || p.currentRoleId || p.roleId || null;
              const history = Array.isArray(p.roleHistory) ? [...p.roleHistory] : [];
              const origRoleObj = origId ? getPlayerRole({ currentRoleId: origId, roleId: origId }) : null;
              history.push({
                phase: `Đêm ${roundNumber}`,
                timestamp: Date.now(),
                type: 'CURSED_WOLF_INFECT',
                title: 'Bị Sói Quỷ Nguyền Rủa 🔮',
                detail: `Bị Sói Quỷ lây nhiễm lời nguyền bóng tối trong Đêm ${roundNumber}, chuyển hóa thành Ma Sói. Chức năng vai gốc (${origRoleObj?.name || 'ban đầu'}) bị phong ấn vĩnh viễn.`,
                fromRole: origId,
                toRole: 'soi-thuong'
              });
              return {
                ...p,
                originalRoleId: origId,
                currentRoleId: 'soi-thuong',
                roleId: 'soi-thuong',
                role: null,
                isCursedWolf: true,
                curseNight: roundNumber,
                roleHistory: history
              };
            }
            return p;
          });
          evaluateGameEnd(updated);
          return updated;
        });
      } else if (type === 'undo_curse_convert') {
        // Revert cursed werewolf back to original role
        const victimId = payload || prev.lastCursedVictimId;
        if (victimId) {
          next.cursedUsed = false;
          next.lastCursedVictimId = null;
          next.wolfTargetId = victimId;

          setPlayers(current => current.map(p => {
            if (p.id === victimId) {
              const origId = p.originalRoleId || null;
              const restoredProps = {
                currentRoleId: origId,
                roleId: origId,
                originalRoleId: null,
                isCursedWolf: false,
                curseNight: undefined
              };
              return p instanceof Player ? p.clone(restoredProps) : { ...p, ...restoredProps };
            }
            return p;
          }));
        }
      } else if (type === 'witch') {
        next.witchSaved = payload.saved;
        next.witchPoisonTargetId = payload.poisonTargetId;
      } else if (type === 'cupid') {
        next.cupidChosenIds = payload;
        setPlayers(current => current.map(p => {
          if (p.id === payload[0]) return p instanceof Player ? p.clone({ loverId: payload[1] }) : { ...p, loverId: payload[1] };
          if (p.id === payload[1]) return p instanceof Player ? p.clone({ loverId: payload[0] }) : { ...p, loverId: payload[0] };
          if (p.loverId && !payload.includes(p.id)) return p instanceof Player ? p.clone({ loverId: null }) : { ...p, loverId: null };
          return p;
        }));
      } else if (type === 'wildChild') {
        next.wildChildIdolId = payload;
        setPlayers(current => {
          const idolP = payload ? current.find(x => x.id === payload) : null;
          return current.map(p => {
            if (p.isAlive && ((p.currentRoleId || p.roleId) === 'dua-tre-hoang-da' || getPlayerRole(p)?.id === 'dua-tre-hoang-da')) {
              const updated = p instanceof Player ? p.clone({ idolId: payload }) : { ...p, idolId: payload };
              if (payload && idolP) {
                const histEntry = {
                  phase: isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`,
                  timestamp: Date.now(),
                  type: 'WILD_CHILD_CHOSE_IDOL',
                  title: 'Con Hoang Chọn Mẹ ★',
                  detail: `Chọn #${idolP.id} ${idolP.name} làm Mẹ (Thần tượng).`,
                  fromRole: 'dua-tre-hoang-da',
                  toRole: 'dua-tre-hoang-da'
                };
                return updated instanceof Player
                  ? updated.recordHistory(histEntry)
                  : { ...updated, roleHistory: [...(updated.roleHistory || []), histEntry] };
              }
              return updated;
            }
            return p;
          });
        });
      } else if (type === 'shadowHost') {
        next.shadowHostId = payload;
        setPlayers(current => {
          const hostP = payload ? current.find(x => x.id === payload) : null;
          return current.map(p => {
            if (p.isAlive && ((p.currentRoleId || p.roleId) === 'anh-tu' || getPlayerRole(p)?.id === 'anh-tu')) {
              const updated = p instanceof Player ? p.clone({ shadowHostId: payload }) : { ...p, shadowHostId: payload };
              if (payload && hostP) {
                const histEntry = {
                  phase: isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`,
                  timestamp: Date.now(),
                  type: 'SHADOW_CHOSE_HOST',
                  title: 'Ảnh Tử Chọn Bản Thể 👻',
                  detail: `Liên kết linh hồn với #${hostP.id} ${hostP.name}.`,
                  fromRole: 'anh-tu',
                  toRole: 'anh-tu'
                };
                return updated instanceof Player
                  ? updated.recordHistory(histEntry)
                  : { ...updated, roleHistory: [...(updated.roleHistory || []), histEntry] };
              }
              return updated;
            }
            return p;
          });
        });
      } else if (type === 'piper') {
        next.piperChosenIds = payload;
        setPlayers(current => current.map(p => {
          if (Array.isArray(payload) && payload.includes(p.id)) {
            return p instanceof Player ? p.clone({ isHypnotized: true }) : { ...p, isHypnotized: true };
          }
          return p;
        }));
      } else if (type === 'raven') {
        next.ravenTargetId = payload;
        next.ravenSkipped = !!extra.ravenSkipped;
      } else if (type === 'fox') {
        next.foxTargetId = payload;
        next.foxLostPower = !!extra.foxLostPower;
        next.foxCheckedThisNight = !extra.foxSkipped;
        next.foxSkipped = !!extra.foxSkipped;
        next.foxFoundWolf = extra.foxFoundWolf ?? (extra.foxLostPower ? false : true);
      } else if (type === 'whiteWolf') {
        next.whiteWolfVictimId = payload;
        next.whiteWolfSkipped = !!extra.whiteWolfSkipped;
      } else if (type === 'moonPriestess') {
        next.silencedPlayerId = payload;
        next.moonPriestessSkipped = !!extra.moonPriestessSkipped;
      } else if (type === 'hypnotist') {
        next.hypnotistTargetId = payload;
        next.hypnotistSkipped = !!extra.hypnotistSkipped;
      } else if (type === 'assassin') {
        next.assassinTargetId = payload;
        next.assassinSkipped = !!extra.assassinSkipped;
      } else if (type === 'pyro') {
        next.pyroTargetId = payload;
        next.pyroSkipped = !!extra.pyroSkipped;
      } else if (type === 'thief_swap') {
        const targetRoleId = payload;
        const targetRoleObj = ROLES.find(r => r.id === targetRoleId) || { id: targetRoleId, name: targetRoleId };
        next.thiefChosenRoleId = targetRoleId;
        if (targetRoleObj && !rolesInGame.some(r => r.id === targetRoleObj.id)) {
          setRolesInGame(currRoles => [...currRoles, targetRoleObj]);
        }
        setPlayers(current => current.map(p => {
          if (p.isAlive && ((p.currentRoleId || p.roleId) === 'an-trom' || p.originalRoleId === 'an-trom')) {
            const history = Array.isArray(p.roleHistory) ? [...p.roleHistory] : [];
            history.push({
              phase: `Đêm ${roundNumber}`,
              timestamp: Date.now(),
              type: 'THIEF_SWAP',
              title: `Ăn Trộm Nhận Vai: ${targetRoleObj.name} 🎭`,
              detail: `Ăn Trộm lật bài thừa ngoài cuộc và quyết định tráo đổi sang vai trò ${targetRoleObj.name}.`,
              fromRole: 'an-trom',
              toRole: targetRoleId
            });
            const swapProps = {
              originalRoleId: p.originalRoleId || 'an-trom',
              currentRoleId: targetRoleId,
              roleId: targetRoleId,
              idolId: null,
              avengerFaction: null,
              wolfdogFaction: null,
              shadowHostId: null,
              elderLives: targetRoleId === 'gia-lang' ? 2 : undefined,
              roleHistory: history
            };
            if (p instanceof Player) {
              return p.clone(swapProps);
            }
            return {
              ...p,
              ...swapProps,
              role: null
            };
          }
          return p;
        }));
      } else if (type === 'actor_swap') {
        const targetRoleId = payload;
        const targetRoleObj = ROLES.find(r => r.id === targetRoleId) || { id: targetRoleId, name: targetRoleId };
        next.actorChosenRoleId = targetRoleId;
        if (targetRoleObj && !rolesInGame.some(r => r.id === targetRoleObj.id)) {
          setRolesInGame(currRoles => [...currRoles, targetRoleObj]);
        }
        setPlayers(current => current.map(p => {
          if (p.isAlive && ((p.currentRoleId || p.roleId) === 'dien-vien' || p.originalRoleId === 'dien-vien')) {
            const history = Array.isArray(p.roleHistory) ? [...p.roleHistory] : [];
            history.push({
              phase: `Đêm ${roundNumber}`,
              timestamp: Date.now(),
              type: 'ACTOR_SWAP',
              title: `Diễn Viên Đổi Vai: ${targetRoleObj.name} 🎬`,
              detail: `Diễn Viên lựa chọn hóa thân thành ${targetRoleObj.name} trong 3 đêm đầu.`,
              fromRole: 'dien-vien',
              toRole: targetRoleId
            });
            const swapProps = {
              originalRoleId: p.originalRoleId || 'dien-vien',
              currentRoleId: targetRoleId,
              roleId: targetRoleId,
              idolId: null,
              avengerFaction: null,
              wolfdogFaction: null,
              shadowHostId: null,
              elderLives: targetRoleId === 'gia-lang' ? 2 : undefined,
              roleHistory: history
            };
            if (p instanceof Player) {
              return p.clone(swapProps);
            }
            return {
              ...p,
              ...swapProps,
              role: null
            };
          }
          return p;
        }));
      } else if (type === 'apothecary') {
        next.apothecarySleepTargetId = extra.sleepTargetId || null;
        next.apothecaryCurePoison = !!extra.curePoison;
        next.apothecarySkipped = !!extra.apothecarySkipped;
      } else if (type === 'puppeteer') {
        next.puppeteerTargetId = payload;
        next.puppeteerSkipped = !!extra.puppeteerSkipped;
      } else if (type === 'soothsayer') {
        next.soothsayerTargetId = payload;
        next.soothsayerQuestion = extra.question || null;
        next.soothsayerCount = prev.soothsayerCount || 0;
        next.soothsayerSkipped = !!extra.soothsayerSkipped;
      } else if (type === 'spiritualist') {
        next.spiritualistSuspectId = payload;
        next.spiritualistSkipped = !!extra.spiritualistSkipped;
      } else if (type === 'avenger_allegiance') {
        next.avengerChosenFaction = payload;
        setPlayers(current => current.map(p => {
          if (p.isAlive && ((p.currentRoleId || p.roleId) === 'ke-bao-thu' || p.originalRoleId === 'ke-bao-thu')) {
            return p instanceof Player ? p.clone({ avengerFaction: payload }) : { ...p, avengerFaction: payload };
          }
          return p;
        }));
      } else if (type === 'wolfdog_allegiance') {
        const targetFaction = payload; // 'V' or 'W'
        const targetRoleId = targetFaction === 'W' ? 'soi-thuong' : 'dan-lang';
        const targetRoleName = targetFaction === 'W' ? 'Phe Sói (Ma Sói)' : 'Phe Dân (Dân Làng)';
        setPlayers(current => current.map(p => {
          if (p.isAlive && ((p.currentRoleId || p.roleId) === 'cho-soi-soi-lai' || p.originalRoleId === 'cho-soi-soi-lai')) {
            const updated = p instanceof Player
              ? p.clone({
                  originalRoleId: p.originalRoleId || 'cho-soi-soi-lai',
                  currentRoleId: targetRoleId,
                  roleId: targetRoleId,
                  wolfdogFaction: targetFaction
                })
              : {
                  ...p,
                  originalRoleId: p.originalRoleId || 'cho-soi-soi-lai',
                  currentRoleId: targetRoleId,
                  roleId: targetRoleId,
                  role: null,
                  wolfdogFaction: targetFaction
                };
            const histEntry = {
              phase: isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`,
              timestamp: Date.now(),
              type: 'WOLFDOG_CHOSE_FACTION',
              title: `Chó Sói Chọn ${targetRoleName} 🐺`,
              detail: `Chó Sói / Sói Lai chọn đứng về ${targetRoleName}.`,
              fromRole: 'cho-soi-soi-lai',
              toRole: targetRoleId
            };
            return updated instanceof Player
              ? updated.recordHistory(histEntry)
              : { ...updated, roleHistory: [...(updated.roleHistory || []), histEntry] };
          }
          return p;
        }));
      } else if (type === 'cult_setup') {
        next.cultGroupMap = payload;
        setPlayers(current => current.map(p => {
          return p instanceof Player ? p.clone({ cultGroup: payload[p.id] || null }) : { ...p, cultGroup: payload[p.id] || null };
        }));
      } else if (type === 'fire_wolf') {
        next.fireWolfTargetId = payload;
        next.fireWolfSkipped = !!extra.fireWolfSkipped;
        next.fireWolfActive = false;
      } else if (type === 'wolf_brothers_designate') {
        next.wolfBigBrotherId = payload.bigBrotherId;
        next.wolfLittleBrotherId = payload.littleBrotherId;
        setPlayers(current => current.map(p => {
          if (p.id === payload.littleBrotherId) {
            return p instanceof Player ? p.clone({ isLittleBrother: true }) : { ...p, isLittleBrother: true };
          }
          if (p.id === payload.bigBrotherId) {
            return p instanceof Player ? p.clone({ isLittleBrother: false }) : { ...p, isLittleBrother: false };
          }
          return p;
        }));
      } else if (type === 'stuttering_judge_signal') {
        next.stutteringJudgeSignal = payload;
      } else if (type === 'little_girl_caught') {
        next.littleGirlCaughtId = payload;
      } else if (type === 'hunter') {
        const shotPlayer = players.find(p => p.id === payload);
        const shotRole = getPlayerRole(shotPlayer);

        let shotLover = null;
        if (shotPlayer?.loverId) {
          shotLover = players.find(p => p.id === shotPlayer.loverId);
        }

        const hunterLog = `🎯 Thợ Săn đã nổ súng bắn hạ ${shotPlayer?.name || `Người chơi #${payload}`} (#${payload})!`;
        const loverLog = shotLover && shotLover.isAlive
          ? `💔 ${shotLover.name} (#${shotLover.id}) chết theo người yêu (${shotPlayer?.name})!`
          : null;

        // Cập nhật nightLogs để nạn nhân lập tức xuất hiện trong bản tin người chết & nhật ký
        setNightLogs(prev => {
          const currentLogs = prev || [];
          const additions = [hunterLog];
          if (loverLog) additions.push(loverLog);
          return [...currentLogs, ...additions];
        });

        triggerHaptic('shot');

        // Kiểm tra Sói Con hoặc Sói Anh bị Thợ Săn bắn chết
        if (
          shotRole?.id === 'soi-con' ||
          (shotRole?.id === 'anh-em-soi' && !shotPlayer?.isLittleBrother) ||
          (shotLover && (getPlayerRole(shotLover)?.id === 'soi-con' || (getPlayerRole(shotLover)?.id === 'anh-em-soi' && !shotLover?.isLittleBrother)))
        ) {
          setWolfCanKillDouble(true);
        }

        if (shotRole?.id === 'gia-lang') {
          setIsVillageCursed(true);
          showAlert({
            title: '⚡ LỜI NGUYỀN GIÀ LÀNG GIÁNG XUỐNG!',
            message: `Thợ Săn đã nổ súng bắn chết GIÀ LÀNG (${shotPlayer?.name} #${payload})!\n\nToàn bộ phe Dân mất sạch năng lực đặc biệt đến hết ván đấu.${shotLover && shotLover.isAlive ? `\n\nNgoài ra, người yêu là ${shotLover.name} (#${shotLover.id}) cũng tử trận theo vì quá đau buồn!` : ''}`,
            variant: 'danger',
            confirmText: 'Đã Rõ 🎯'
          });
        } else {
          showAlert({
            title: '🎯 PHÁT SÚNG CỦA THỢ SĂN!',
            message: shotLover && shotLover.isAlive
              ? `Thợ Săn đã nổ súng tiêu diệt ${shotPlayer?.name} (#${payload})!\n\n💔 Người yêu là ${shotLover.name} (#${shotLover.id}) cũng tử trận theo vì quá đau buồn!`
              : `Thợ Săn đã nổ súng tiêu diệt thành công ${shotPlayer?.name} (#${payload})!`,
            variant: 'gold',
            confirmText: 'Đã Rõ 🎯'
          });
        }

        const deadSheriff = (shotPlayer?.isSheriff ? shotPlayer : null) || (shotLover?.isAlive && shotLover?.isSheriff ? shotLover : null);

        const phaseText = isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`;
        let transformedShadowsFromShot = [];
        let transformedWildChildrenFromShot = [];
        const shouldClearWCIdolFromShot =
          shotRole?.id === 'dua-tre-hoang-da' ||
          (shotLover && getPlayerRole(shotLover)?.id === 'dua-tre-hoang-da');

        setPlayers(current => {
          let updated = current.map(p => {
            if (p.id === payload) {
              return p instanceof Player
                ? p.kill('Bị Thợ Săn nổ súng bắn chết', phaseText)
                : { ...p, isAlive: false, deathReason: 'Bị Thợ Săn nổ súng bắn chết', deathPhase: phaseText };
            }
            if (shotLover && p.id === shotLover.id && p.isAlive) {
              const loverReason = `Chết vì quá đau buồn khi người yêu (${shotPlayer.name}) bị Thợ Săn bắn chết`;
              return p instanceof Player
                ? p.kill(loverReason, phaseText)
                : { ...p, isAlive: false, deathReason: loverReason, deathPhase: phaseText };
            }
            return p;
          });

          // Kiểm tra Ảnh Tử kế thừa linh hồn & Đứa Trẻ Hoang Dã biến đổi khi thần tượng tử trận
          const helperGame = new WerewolfGame({ players: updated, nightState: next, roundNumber, isNight });
          if (shotPlayer) {
            const shadowRes1 = helperGame._checkShadowInheritance(updated, shotPlayer);
            updated = shadowRes1.updatedPlayers;
            transformedShadowsFromShot.push(...shadowRes1.transformedShadows);
            const wcRes1 = helperGame._checkWildChildIdolDeath(updated, shotPlayer);
            updated = wcRes1.updatedPlayers;
            transformedWildChildrenFromShot.push(...wcRes1.transformedWildChildren);
          }
          if (shotLover && shotLover.isAlive) {
            const shadowRes2 = helperGame._checkShadowInheritance(updated, shotLover);
            updated = shadowRes2.updatedPlayers;
            transformedShadowsFromShot.push(...shadowRes2.transformedShadows);
            const wcRes2 = helperGame._checkWildChildIdolDeath(updated, shotLover);
            updated = wcRes2.updatedPlayers;
            transformedWildChildrenFromShot.push(...wcRes2.transformedWildChildren);
          }

          if (transformedShadowsFromShot.length > 0) {
            transformedShadowsFromShot.forEach(({ shadow, host, inheritRoleId }) => {
              const newRole = getRole(inheritRoleId);
              triggerHaptic('confirm');
              showAlert({
                title: '👻 ẢNH TỬ KẾ THỪA LINH HỒN!',
                message: `Chủ thể (${host.name} #${host.id}) đã tử trận!\n\nẢnh Tử (${shadow.name} #${shadow.id}) lập tức hấp thu linh hồn và trở thành: ${newRole?.name || inheritRoleId}!`,
                variant: 'purple'
              });
            });
          }

          if (transformedWildChildrenFromShot.length > 0) {
            transformedWildChildrenFromShot.forEach(({ wildChild, idol }) => {
              triggerHaptic('warning');
              showAlert({
                title: '🐺 ĐỨA TRẺ HOANG DÃ HÓA SÓI!',
                message: `Thần tượng (${idol.name} #${idol.id}) đã bị Thợ Săn bắn chết!\n\nĐứa Trẻ Hoang Dã (${wildChild.name} #${wildChild.id}) nổi cơn thịnh nộ và chính thức biến thành Ma Sói!`,
                variant: 'blood'
              });
            });
          }

          evaluateGameEnd(updated);
          return updated;
        });

        if (shouldClearWCIdolFromShot) {
          next.wildChildIdolId = null;
        }

        if (deadSheriff) {
          handleOpenSheriffModal(deadSheriff, false);
        }

        setPendingHunterShot(null);
      } else if (type === 'skip_hunter') {
        setPendingHunterShot(null);
        evaluateGameEnd(players);
        showAlert({
          title: 'THỢ SĂN BỎ QUA',
          message: 'Thợ Săn không sử dụng phát súng cuối cùng.',
          variant: 'info',
          confirmText: 'Đã Rõ'
        });
      } else if (type === 'avenger_retaliate') {
        const avengerId = pendingAvengerShot?.avengerId;
        if (avengerId) {
          const game = new WerewolfGame({
            roundNumber,
            isNight,
            players,
            deckRoleIds,
            rolesInGameIds: rolesInGame.map(r => r.id),
            nightState,
            nightLogs,
            gameDiary,
            isVillageCursed,
            wolfCanKillDouble,
            wolvesWinByEliminatingAllVillagers,
            hunterShootOnLoverDeath,
            gameEndResult
          });

          const retRes = game.avengerRetaliate(avengerId, payload);
          if (retRes.success) {
            setPlayers(retRes.game.players);
            setNightState(retRes.game.nightState);
            if (retRes.logs && retRes.logs.length > 0) {
              setNightLogs(prev => [...(prev || []), ...retRes.logs]);
            }
            if (retRes.wolfCanKillDouble) {
              setWolfCanKillDouble(true);
            }
            if (retRes.deadSheriff) {
              handleOpenSheriffModal(retRes.deadSheriff, false);
            }
            if (retRes.hunterTrigger) {
              setPendingHunterShot({
                hunterId: retRes.hunterTrigger.id,
                hunterName: retRes.hunterTrigger.name
              });
              setActionModal({
                isOpen: true,
                actionType: 'hunter',
                role: retRes.hunterTrigger.getRole(),
                player: retRes.hunterTrigger
              });
            }
            if (retRes.gameEndResult) {
              setGameEndResult(retRes.gameEndResult);
            }
            if (retRes.isOpposite) {
              triggerHaptic('shot');
              showAlert({
                title: '🗡️ BÁO THÙ THÀNH CÔNG!',
                message: `Kẻ Báo Thù đã chỉ định chính xác kẻ thù (${retRes.target.name} #${retRes.target.id})!\n\nNạn nhân thuộc phe đối nghịch nên đã bị trừng phạt gục chết tại chỗ!`,
                variant: 'blood',
                confirmText: 'Đã Rõ 🗡️'
              });
            } else {
              triggerHaptic('info');
              showAlert({
                title: '🛡️ BÁO THÙ BẤT THÀNH!',
                message: `Kẻ Báo Thù đã chỉ điểm ${retRes.target.name} (#${retRes.target.id}), nhưng người này cùng phe tôn thờ nên được an toàn!`,
                variant: 'info',
                confirmText: 'Đã Rõ'
              });
            }
          }
        }
        setPendingAvengerShot(null);
      } else if (type === 'skip_avenger') {
        setPendingAvengerShot(null);
        evaluateGameEnd(players);
        showAlert({
          title: 'KẺ BÁO THÙ BỎ QUA',
          message: 'Kẻ Báo Thù không thực hiện quyền năng báo thù.',
          variant: 'info',
          confirmText: 'Đã Rõ'
        });
      } else if (type === 'scapegoat_decree') {
        const targetRound = (scapegoatBannedRound === roundNumber || scapegoatNominatedRound === roundNumber)
          ? roundNumber
          : roundNumber + 1;

        let bannedList = [];
        let nominatedId = null;

        if (Array.isArray(payload)) {
          bannedList = payload;
        } else if (payload && typeof payload === 'object') {
          bannedList = Array.isArray(payload.bannedVoterIds) ? payload.bannedVoterIds : [];
          nominatedId = payload.nominatedId || null;
        }

        setScapegoatBannedVoterIds(bannedList);
        setScapegoatBannedRound(bannedList.length > 0 ? targetRound : null);
        setScapegoatNominatedId(nominatedId);
        setScapegoatNominatedRound(nominatedId ? targetRound : null);

        const nominatedPlayer = players.find(p => p.id === nominatedId);
        const bannedNames = players.filter(p => bannedList.includes(p.id)).map(p => `#${p.id} ${p.name}`).join(', ');

        let detailText = '';
        if (nominatedPlayer) {
          detailText = `Chỉ định #${nominatedPlayer.id} ${nominatedPlayer.name} lên bàn nghi vấn / giàn treo Ngày ${targetRound}`;
        }
        if (bannedList.length > 0) {
          detailText += (detailText ? ' | ' : '') + `Cấm biểu quyết Ngày ${targetRound}: ${bannedNames}`;
        }
        if (!detailText) {
          detailText = `Không áp dụng sắc lệnh nào cho Ngày ${targetRound}`;
        }

        showAlert({
          title: 'SẮC LỆNH OAN NHÂN ⚖️',
          message: `Oan Nhân đã thi hành quyền năng di ngôn!\n\n${detailText}`,
          variant: 'gold'
        });

        const decreeEntry = {
          id: Date.now(),
          phase: isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`,
          round: roundNumber,
          title: '⚖️ SẮC LỆNH OAN NHÂN',
          detail: detailText,
          timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        };
        setGameDiary(prev => appendToDiary(prev, decreeEntry));
      } else if (type === 'rusty_sword') {
        const wolfId = payload;
        const targetRound = roundNumber + 1;
        setPlayers(current => current.map(p => {
          if (p.id === wolfId) {
            return p instanceof Player
              ? p.clone({ poisonedByRustySword: true, rustySwordPoisonRound: targetRound })
              : { ...p, poisonedByRustySword: true, rustySwordPoisonRound: targetRound };
          }
          if (p.poisonedByRustySword && p.rustySwordPoisonRound === targetRound) {
            return p instanceof Player
              ? p.clone({ poisonedByRustySword: false, rustySwordPoisonRound: null })
              : { ...p, poisonedByRustySword: false, rustySwordPoisonRound: null };
          }
          return p;
        }));
        if (wolfId) {
          const wolfPlayer = players.find(p => p.id === wolfId);
          setGameDiary(prev => appendToDiary(prev, {
            phase: `Ngày ${roundNumber}`,
            type: 'day',
            round: roundNumber,
            logs: [`🗡️ KIẾM GỈ NHIỄM ĐỘC: Quản trò đánh dấu #${wolfId} ${wolfPlayer?.name || ''} (Sói gần nhất bên trái) trúng độc kiếm gỉ, sẽ chết vào Đêm ${targetRound}.`]
          }));
        }
      }
      return next;
    });
  };

  const handleAssignRole = (playerId, roleInput, options = {}) => {
    const { forceOverride = false } = options;
    if (!roleInput) {
      setPlayers(prev => prev.map(p => {
        if (p.id === playerId) {
          return p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, role: null, elderLives: undefined };
        }
        return p;
      }));
      return;
    }

    const role = typeof roleInput === 'string'
      ? (ROLES.find(r => r.id === roleInput) || { id: roleInput, name: roleInput, teamCode: 'V' })
      : roleInput;

    const game = new WerewolfGame({
      roundNumber,
      isNight,
      players,
      deckRoleIds,
      rolesInGameIds: rolesInGame.map(r => r.id),
      nightState,
      nightLogs,
      gameDiary,
      isVillageCursed,
      wolfCanKillDouble,
      wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath,
      gameEndResult
    });

    if (!forceOverride) {
      // Rule: Nếu vai này là vai độc bản/chức năng và đã có người giữ làm vai gốc (kể cả đã bị cắn/biến đổi thành Sói)
      if (role.id !== 'dan-lang' && role.id !== 'dan-thuong') {
        const originalHolder = players.find(p => p.id !== playerId && p.originalRoleId === role.id);
        if (originalHolder) {
          showAlert({
            title: 'VAI TRÒ ĐÃ CÓ CHỦ!',
            message: `Vai trò "${role.name}" thuộc về ${originalHolder.name} (#${originalHolder.id}) (lá bài gốc thuộc về người này kể cả khi đã biến đổi chức năng hoặc bị cắn). Theo luật chơi, lá bài này không được gán cho người khác!`,
            variant: 'warning'
          });
          return;
        }
      }

      // Rule: Nếu vai này đã có người giữ và người đó bị Sói Nguyền lây nhiễm thành Sói -> vai đã bị loại khỏi làng, không gán cho người khác
      const transformedHolder = players.find(p => p.id !== playerId && p.originalRoleId === role.id && (p.currentRoleId !== role.id || p.roleId !== role.id));
      if (transformedHolder) {
        showAlert({
          title: 'VAI TRÒ ĐÃ BỊ LOẠI!',
          message: `Vai trò "${role.name}" đã bị loại khỏi làng vì người giữ vai ban đầu (${transformedHolder.name} #${transformedHolder.id}) đã bị đồng hóa hoặc biến đổi. Theo luật chơi, lá bài này không được gán cho người khác!`,
          variant: 'warning'
        });
        return;
      }

      // Rule: Nếu tất cả người giữ vai này trước đó đã chết -> vai đã mất, không gán cho người khác (ngoại trừ Dân Làng)
      if (role.id !== 'dan-lang' && !game.canRoleBeReassigned(role.id, playerId)) {
        const deadHolders = players.filter(p => (p.currentRoleId || p.roleId) === role.id && !p.isAlive);
        showAlert({
          title: 'NGƯỜI GIỮ VAI ĐÃ HY SINH!',
          message: `Vai trò "${role.name}" đã bị mất vì người giữ vai (${deadHolders.map(p => `#${p.id} ${p.name}`).join(', ')}) đã qua đời. Theo luật chơi, vai này không được gán lại cho người khác!`,
          variant: 'warning'
        });
        return;
      }
    }

    const capacity = getRoleCapacity(role.id, deckRoleIds);

    setPlayers(prev => {
      const targetPlayer = prev.find(p => p.id === playerId);
      if (!targetPlayer) return prev;

      const isTargetHoldingOriginal = targetPlayer.isCursedWolf && targetPlayer.originalRoleId === role.id;
      const targetCurrentId = targetPlayer.currentRoleId || targetPlayer.roleId;

      // Toggle unassign if clicking current holder
      if ((!forceOverride && isTargetHoldingOriginal) || (!targetPlayer.isCursedWolf && targetCurrentId === role.id)) {
        return prev.map(p => p.id === playerId ? (p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, originalRoleId: null, role: null, elderLives: undefined }) : p);
      }

      // If GM explicitly overrides from Tab Sơ đồ, cleanly set the new role (resetting cursed/inherited flags if changed)
      if (forceOverride) {
        const phaseText = isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`;
        const nextPlayers = prev.map(p => {
          if (p.id === playerId) {
            const oldRoleId = p.currentRoleId || p.roleId;
            const overrideProps = {
              currentRoleId: role.id,
              roleId: role.id,
              originalRoleId: null,
              isCursedWolf: false,
              curseNight: null,
              elderLives: role.id === 'gia-lang' ? 2 : undefined,
              idolId: role.id === 'dua-tre-hoang-da' ? p.idolId : null,
              shadowHostId: role.id === 'anh-tu' ? p.shadowHostId : null,
              avengerFaction: role.id === 'ke-bao-thu' ? p.avengerFaction : null,
              wolfdogFaction: role.id === 'cho-soi-soi-lai' ? p.wolfdogFaction : null
            };
            const updated = p instanceof Player ? p.clone(overrideProps) : { ...p, ...overrideProps, role: null };
            const histEntry = {
              phase: phaseText,
              timestamp: Date.now(),
              type: 'GM_ROLE_OVERRIDE',
              title: `Quản Trò Đổi Vai: ${role.name} ✏️`,
              detail: `Quản trò điều chỉnh vai trò từ ${getRole(oldRoleId)?.name || oldRoleId || 'Chưa gán'} sang ${role.name}.`,
              fromRole: oldRoleId || null,
              toRole: role.id
            };
            return updated instanceof Player
              ? updated.recordHistory(histEntry)
              : { ...updated, roleHistory: [...(updated.roleHistory || []), histEntry] };
          }
          // If capacity === 1, remove this role from any other holder
          const pCurrentId = p.currentRoleId || p.roleId;
          if (capacity === 1 && (pCurrentId === role.id || p.originalRoleId === role.id)) {
            if (pCurrentId === role.id) {
              return p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, originalRoleId: null, role: null, elderLives: undefined };
            }
            return p instanceof Player ? p.clone({ originalRoleId: null }) : { ...p, originalRoleId: null };
          }
          return p;
        });
        const winRes = checkGameEnd(nextPlayers, { wolvesWinByEliminatingAllVillagers });
        setGameEndResult(winRes.isEnded ? winRes : null);
        return nextPlayers;
      }

      // If player was infected by Cursed Wolf prior to assigning their functional role:
      // Keep their werewolf identity intact, assign role as originalRoleId
      if (targetPlayer.isCursedWolf || targetPlayer.currentRoleId === 'soi-bi-nguyen') {
        return prev.map(p => {
          if (p.id === playerId) {
            return p instanceof Player ? p.assignRole(role.id) : {
              ...p,
              originalRoleId: role.id,
              currentRoleId: 'soi-bi-nguyen',
              roleId: 'soi-bi-nguyen',
              isCursedWolf: true
            };
          }
          if (p.originalRoleId === role.id) {
            return p instanceof Player ? p.unassignRole() : { ...p, originalRoleId: null };
          }
          return p;
        });
      }

      // Single role capacity (capacity === 1): STRICTLY REVOKE FROM ANY OTHER HOLDER
      if (capacity === 1) {
        return prev.map(p => {
          if (p.id === playerId) {
            const extraProps = {
              elderLives: role.id === 'gia-lang' ? 2 : p.elderLives,
              idolId: role.id === 'dua-tre-hoang-da' ? (p.idolId || nightState.wildChildIdolId) : p.idolId
            };
            return p instanceof Player ? p.assignRole(role.id).clone(extraProps) : {
              ...p,
              currentRoleId: role.id,
              roleId: role.id,
              role: null,
              ...extraProps
            };
          }
          const pCurrentId = p.currentRoleId || p.roleId;
          if (pCurrentId === role.id) {
            return p instanceof Player ? p.unassignRole() : {
              ...p,
              currentRoleId: null,
              roleId: null,
              role: null,
              elderLives: undefined
            };
          }
          return p;
        });
      }

      // Multi-capacity role (e.g. werewolves / villagers):
      const currentHolders = prev.filter(p => (p.currentRoleId || p.roleId) === role.id);
      if (currentHolders.length >= capacity && capacity > 1) {
        const oldestHolder = currentHolders[0];
        return prev.map(p => {
          if (p.id === playerId) {
            return p instanceof Player ? p.assignRole(role.id) : { ...p, currentRoleId: role.id, roleId: role.id, role: null };
          }
          if (p.id === oldestHolder.id) {
            return p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, role: null };
          }
          return p;
        });
      }

      return prev.map(p => {
        if (p.id === playerId) {
          return p instanceof Player ? p.assignRole(role.id) : {
            ...p,
            currentRoleId: role.id,
            roleId: role.id,
            role: null,
            elderLives: role.id === 'gia-lang' ? 2 : p.elderLives
          };
        }
        return p;
      });
    });

    // Special check: Nếu gán vai cho người đã chết (vừa bị treo cổ hoặc chết trong đêm)
    const targetPlayer = players.find(p => p.id === playerId);
    const isDead = targetPlayer && (!targetPlayer.isAlive || playerId === lynchedTodayPlayerId);

    if (isDead) {
      if (role.id === 'gia-lang' && playerId === lynchedTodayPlayerId) {
        setIsVillageCursed(true);
        showAlert({
          title: '⚡ LỜI NGUYỀN GIÀ LÀNG GIÁNG XUỐNG!',
          message: 'Nạn nhân bị treo cổ chính là GIÀ LÀNG!\n\nNỗi oán hận biến thành lời nguyền: Toàn bộ phe Dân Làng bị tước đoạt toàn bộ chức năng đặc biệt từ nay về sau!',
          variant: 'danger'
        });
      } else if (role.id === 'tho-san') {
        const isPoisoned = targetPlayer?.deathReason && (targetPlayer.deathReason.includes('độc') || targetPlayer.deathReason.includes('thuốc độc'));
        if (isVillageCursed) {
          showAlert({
            title: 'LỜI NGUYỀN GIÀ LÀNG ⚡',
            message: `Thợ Săn ${targetPlayer.name} tử trận nhưng không thể nổ súng do toàn bộ phe Dân Làng đã bị phong ấn năng lực!`,
            variant: 'warning'
          });
        } else if (isPoisoned) {
          showAlert({
            title: 'THỢ SĂN TRÚNG ĐỘC ☠️',
            message: `Thợ Săn ${targetPlayer.name} tử trận do trúng độc của Phù Thủy nên bị tê liệt, không thể rút súng bắn!`,
            variant: 'warning'
          });
        } else {
          // Kích hoạt phát súng Thợ Săn & lưu vào pendingHunterShot
          setPendingHunterShot({
            hunterId: playerId,
            hunterName: targetPlayer.name
          });

          const deadHunterObj = targetPlayer instanceof Player
            ? targetPlayer.assignRole('tho-san')
            : { ...targetPlayer, currentRoleId: 'tho-san', roleId: 'tho-san' };

          setActionModal({
            isOpen: true,
            actionType: 'hunter',
            role,
            player: deadHunterObj
          });
        }
      } else if (role.id === 'soi-con') {
        setWolfCanKillDouble(true);
        showAlert({
          title: '🐺 SÓI CON ĐÃ BỊ TIÊU DIỆT!',
          message: 'Bầy Ma Sói nổi cơn cuồng sát: Đêm tiếp theo bầy Sói được cắn 2 người!',
          variant: 'warning'
        });
      }
    }

    setRolesInGame(prev => {
      if (!prev.some(r => r.id === role.id)) {
        return [...prev, role];
      }
      return prev;
    });
  };

  const handleAssignRoleToMultiple = (playerIds, roleInput) => {
    if (!roleInput) return;
    const role = typeof roleInput === 'string'
      ? (ROLES.find(r => r.id === roleInput) || { id: roleInput, name: roleInput, teamCode: 'V' })
      : roleInput;
    const isWolf = WOLF_ROLE_IDS.includes(role.id);
    
    // For werewolves, maximum capacity is strictly configured by the deck
    const capacity = isWolf
      ? (deckRoleIds.filter(id => WOLF_ROLE_IDS.includes(id)).length || 2)
      : getRoleCapacity(role.id, deckRoleIds);

    const allowedIds = capacity > 1 ? playerIds.slice(0, capacity) : playerIds.slice(0, 1);

    // If it's a wolf pack, grab the available wolf roles from deckRoleIds to assign correctly
    const wolfRolesInDeck = isWolf
      ? deckRoleIds
          .filter(id => WOLF_ROLE_IDS.includes(id))
          .map(id => ROLES.find(r => r.id === id))
          .filter(Boolean)
      : [];

    // User Rule: Người được chọn đầu tiên thì là Sói Nguyền (nếu bộ bài có Sói Nguyền/Sói Quỷ)
    if (isWolf && wolfRolesInDeck.length > 0) {
      const cursedIdx = wolfRolesInDeck.findIndex(r => ['soi-quy', 'nguoi-cha-cua-soi', 'soi-nguyen'].includes(r.id));
      if (cursedIdx > 0) {
        const [cursedRole] = wolfRolesInDeck.splice(cursedIdx, 1);
        wolfRolesInDeck.unshift(cursedRole);
      }
    }

    setPlayers(prev => prev.map(p => {
      const targetIdx = allowedIds.indexOf(p.id);
      if (targetIdx !== -1) {
        const assignedRole = (isWolf && wolfRolesInDeck[targetIdx]) ? wolfRolesInDeck[targetIdx] : role;
        return p instanceof Player ? p.assignRole(assignedRole.id) : {
          ...p,
          currentRoleId: assignedRole.id,
          roleId: assignedRole.id,
          role: null,
          elderLives: assignedRole.id === 'gia-lang' ? 2 : p.elderLives
        };
      }
      // If someone was previously assigned this role or wolf role but was removed from allowedIds
      const pCurrentId = p.currentRoleId || p.roleId;
      if (isWolf && (isWolfPlayer(p) || WOLF_ROLE_IDS.includes(pCurrentId)) && !allowedIds.includes(p.id)) {
        return p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, role: null };
      }
      if (!isWolf && pCurrentId === role.id && !allowedIds.includes(p.id)) {
        return p instanceof Player ? p.unassignRole() : { ...p, currentRoleId: null, roleId: null, role: null };
      }
      return p;
    }));

    setRolesInGame(prev => {
      const rolesToAdd = isWolf && wolfRolesInDeck.length > 0 ? wolfRolesInDeck : [role];
      let updated = [...prev];
      rolesToAdd.forEach(r => {
        if (!updated.some(existing => existing.id === r.id)) {
          updated.push(r);
        }
      });
      return updated;
    });
  };

  const handleAutoAssignVillagers = () => {
    setPlayers(prev => prev.map(p => {
      const pCurrentId = p.currentRoleId || p.roleId;
      if (!pCurrentId) {
        return p instanceof Player ? p.assignRole('dan-lang') : {
          ...p,
          currentRoleId: 'dan-lang',
          roleId: 'dan-lang',
          role: null
        };
      }
      return p;
    }));
  };

  const handleSkipRole = (roleId) => {
    setNightState(prev => ({
      ...prev,
      skippedRoles: [...(prev.skippedRoles || []), roleId]
    }));
  };

  const handleToggleSheriff = (playerId) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return p instanceof Player ? p.clone({ isSheriff: !p.isSheriff }) : { ...p, isSheriff: !p.isSheriff };
      }
      return p instanceof Player ? p.clone({ isSheriff: false }) : { ...p, isSheriff: false };
    }));
  };

  const handleRevivePlayer = (playerId) => {
    const phaseText = isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`;
    let revivedTarget = null;
    setPlayers(prev => {
      const nextPlayers = prev.map(p => {
        if (p.id === playerId) {
          revivedTarget = p;
          const revived = p instanceof Player
            ? p.clone({ isAlive: true, deathReason: null, deathPhase: null })
            : { ...p, isAlive: true, deathReason: null, deathPhase: null };
          const histEntry = {
            phase: phaseText,
            timestamp: Date.now(),
            type: 'GM_REVIVE',
            title: 'Quản Trò Hồi Sinh ✨',
            detail: `Quản trò khôi phục #${p.id} ${p.name} về trạng thái còn sống.`,
            fromRole: p.currentRoleId || p.roleId || null,
            toRole: p.currentRoleId || p.roleId || null
          };
          return revived instanceof Player
            ? revived.recordHistory(histEntry)
            : { ...revived, roleHistory: [...(revived.roleHistory || []), histEntry] };
        }
        return p;
      });
      // Nếu hồi sinh Già Làng và không còn Già Làng nào khác đã chết -> gỡ lời nguyền Già Làng
      const revivedRole = revivedTarget ? getPlayerRole(revivedTarget)?.id : null;
      if (revivedRole === 'gia-lang') {
        const otherDeadElder = nextPlayers.some(p => p.id !== playerId && !p.isAlive && getPlayerRole(p)?.id === 'gia-lang');
        if (!otherDeadElder) setIsVillageCursed(false);
      }
      const winRes = checkGameEnd(nextPlayers, { wolvesWinByEliminatingAllVillagers });
      setGameEndResult(winRes.isEnded ? winRes : null);
      return nextPlayers;
    });
    if (lynchedTodayPlayerId === playerId) {
      setLynchedTodayPlayerId(null);
    }
    triggerHaptic('confirm');
  };

  const handleManualKillPlayer = (playerId, reason = 'Quản trò đánh dấu hy sinh') => {
    const phaseText = isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`;
    setPlayers(prev => {
      const deadPlayer = prev.find(p => p.id === playerId);
      const nextPlayers = prev.map(p => {
        if (p.id === playerId) {
          const killed = p instanceof Player
            ? p.clone({ isAlive: false, deathReason: reason, deathPhase: phaseText })
            : { ...p, isAlive: false, deathReason: reason, deathPhase: phaseText };
          const histEntry = {
            phase: phaseText,
            timestamp: Date.now(),
            type: 'GM_MANUAL_KILL',
            title: 'Quản Trò Đánh Dấu Hy Sinh 💀',
            detail: `Quản trò đánh dấu #${p.id} ${p.name} tử trận (${reason}).`,
            fromRole: p.currentRoleId || p.roleId || null,
            toRole: p.currentRoleId || p.roleId || null
          };
          return killed instanceof Player
            ? killed.recordHistory(histEntry)
            : { ...killed, roleHistory: [...(killed.roleHistory || []), histEntry] };
        }
        if (deadPlayer?.loverId && p.id === deadPlayer.loverId && p.isAlive) {
          const loverReason = `Chết theo người yêu (#${deadPlayer.id} ${deadPlayer.name})`;
          return p instanceof Player
            ? p.clone({ isAlive: false, deathReason: loverReason, deathPhase: phaseText })
            : { ...p, isAlive: false, deathReason: loverReason, deathPhase: phaseText };
        }
        return p;
      });
      const winRes = checkGameEnd(nextPlayers, { wolvesWinByEliminatingAllVillagers });
      if (winRes.isEnded) setGameEndResult(winRes);
      return nextPlayers;
    });
    triggerHaptic('error');
  };

  const handleToggleHypnotized = (playerId) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return p instanceof Player
          ? p.clone({ isHypnotized: !p.isHypnotized })
          : { ...p, isHypnotized: !p.isHypnotized };
      }
      return p;
    }));
    triggerHaptic('selection');
  };

  const handleAdvanceToDay = () => {
    const game = new WerewolfGame({
      roundNumber,
      isNight,
      players,
      deckRoleIds,
      rolesInGameIds: rolesInGame.map(r => r.id),
      nightState,
      nightLogs,
      gameDiary,
      isVillageCursed,
      wolfCanKillDouble,
      wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath,
      gameEndResult
    });

    const result = game.resolveNight(nightState);
    const { game: nextGame, deadSheriff, hunterTrigger, avengerTrigger, rustySwordKnight, elderKilledByWitch, transformedShadows, transformedWildChildren, logs, gameEndResult: endResult } = result;

    setPlayers(nextGame.players);
    setNightLogs(logs);
    setIsNight(false);
    tabScrollPositions.current['day'] = 0;
    setActiveTab('day');
    setLynchedTodayPlayerId(null);
    setCurrentNightStepIdx(0);
    setNightState(nextGame.nightState);
    setWolfCanKillDouble(nextGame.wolfCanKillDouble);
    setIsVillageCursed(nextGame.isVillageCursed);

    // Thông báo nếu có Ảnh Tử kế thừa linh hồn trong đêm
    if (transformedShadows && transformedShadows.length > 0) {
      transformedShadows.forEach(({ shadow, host, inheritRoleId }) => {
        const newRole = getRole(inheritRoleId);
        triggerHaptic('confirm');
        showAlert({
          title: '👻 ẢNH TỬ KẾ THỪA LINH HỒN!',
          message: `Chủ thể (${host.name} #${host.id}) đã qua đời trong đêm!\n\nẢnh Tử (${shadow.name} #${shadow.id}) lập tức hấp thu linh hồn và trở thành: ${newRole?.name || inheritRoleId}!`,
          variant: 'purple'
        });
      });
    }

    // Thông báo nếu có Đứa Trẻ Hoang Dã biến đổi thành Sói trong đêm do Thần Tượng tử trận
    if (transformedWildChildren && transformedWildChildren.length > 0) {
      transformedWildChildren.forEach(({ wildChild, idol }) => {
        triggerHaptic('warning');
        showAlert({
          title: '🐺 CON HOANG (TARZAN) HÓA SÓI!',
          message: `Mẹ / Thần tượng (${idol.name} #${idol.id}) đã qua đời trong đêm!\n\nCon Hoang (${wildChild.name} #${wildChild.id}) nổi cơn thịnh nộ và chính thức biến thành Ma Sói! Hãy bí mật chạm vai người chơi để báo hiệu.`,
          variant: 'blood'
        });
      });
    }

    // Ghi nhận nhật ký sự kiện chi tiết của Đêm vừa qua vào quyển nhật ký biên niên sử
    const nightEvents = [];

    // 1. Cupid se duyên (Đêm 1)
    if (roundNumber === 1 && Array.isArray(nightState.cupidChosenIds) && nightState.cupidChosenIds.length === 2) {
      const p1 = players.find(p => p.id === nightState.cupidChosenIds[0]);
      const p2 = players.find(p => p.id === nightState.cupidChosenIds[1]);
      if (p1 && p2) {
        nightEvents.push({
          type: 'CUPID',
          icon: '💘',
          tag: 'Se Duyên',
          text: `Cupid kết nối duyên phận giữa #${p1.id} ${p1.name} và #${p2.id} ${p2.name}.`
        });
      }
    }

    // 2. Hai Chị Em (Đêm 1)
    if (roundNumber === 1) {
      const sisters = players.filter(p => (p.currentRoleId || p.roleId) === 'hai-chi-em');
      if (sisters.length >= 2) {
        nightEvents.push({
          type: 'SISTERS',
          icon: '👭',
          tag: 'Hai Chị Em',
          text: `Hai Chị Em (#${sisters.map(s => `${s.id} ${s.name}`).join(' & #')}) thức dậy nhận diện nhau.`
        });
      }
    }

    // 3. Ba Anh Em (Đêm 1)
    if (roundNumber === 1) {
      const brothers = players.filter(p => (p.currentRoleId || p.roleId) === 'ba-anh-em');
      if (brothers.length >= 3) {
        nightEvents.push({
          type: 'BROTHERS',
          icon: '👨‍👦‍👦',
          tag: 'Ba Anh Em',
          text: `Ba Anh Em (#${brothers.map(b => `${b.id} ${b.name}`).join(', #')}) thức dậy nhận diện nhau.`
        });
      }
    }

    // 4. Đứa Trẻ Hoang Dã chọn Thần Tượng (Đêm 1)
    if (roundNumber === 1 && nightState.wildChildIdolId) {
      const wildChild = players.find(p => (p.currentRoleId || p.roleId) === 'dua-tre-hoang-da' || p.originalRoleId === 'dua-tre-hoang-da');
      const idol = players.find(p => p.id === nightState.wildChildIdolId);
      if (wildChild && idol) {
        nightEvents.push({
          type: 'WILD_CHILD_IDOL',
          icon: '🔥',
          tag: 'Thần Tượng',
          text: `Đứa Trẻ Hoang Dã (${wildChild.name} #${wildChild.id}) chọn #${idol.id} ${idol.name} làm thần tượng.`
        });
      }
    }

    // 5. Ảnh Tử chọn Bản Thể (Đêm 1)
    if (roundNumber === 1 && nightState.shadowHostId) {
      const shadow = players.find(p => (p.currentRoleId || p.roleId) === 'anh-tu');
      const host = players.find(p => p.id === nightState.shadowHostId);
      if (shadow && host) {
        nightEvents.push({
          type: 'SHADOW_HOST',
          icon: '👻',
          tag: 'Bản Thể',
          text: `Ảnh Tử (${shadow.name} #${shadow.id}) liên kết linh hồn với #${host.id} ${host.name}.`
        });
      }
    }

    // 6. Tiên Tri soi
    if (nightState.seerCheckedId) {
      const seerTarget = players.find(p => p.id === nightState.seerCheckedId);
      if (seerTarget) {
        const isWolf = isWolfPlayer(seerTarget);
        nightEvents.push({
          type: 'SEER',
          icon: '🔮',
          tag: 'Tiên Tri',
          text: `Tiên Tri soi #${seerTarget.id} ${seerTarget.name} → Kết quả: ${isWolf ? '🔴 Phe Ma Sói' : '🔵 Phe Dân Làng'}.`
        });
      }
    }

    // 7. Cáo đánh hơi
    if (nightState.foxCheckedThisNight) {
      nightEvents.push({
        type: 'FOX',
        icon: '🦊',
        tag: 'Đánh Hơi',
        text: `Cáo đánh hơi nhóm 3 người → Kết quả: ${nightState.foxFoundWolf ? 'Có Ma Sói (giữ được phép)' : 'Không có Sói (Cáo mất năng lực)'}.`
      });
    }

    // 8. Bảo Vệ che chở
    if (nightState.protectedPlayerId && !nightState.protectSkipped) {
      const protectedP = players.find(p => p.id === nightState.protectedPlayerId);
      if (protectedP) {
        nightEvents.push({
          type: 'GUARD',
          icon: '🛡️',
          tag: 'Bảo Vệ',
          text: `Bảo Vệ lập lá chắn che chở cho #${protectedP.id} ${protectedP.name}.`
        });
      }
    }

    // 9. Ma Sói tấn công (có tính Người Múa Rối)
    const effectiveWolfTargetId = nightState.puppeteerTargetId || nightState.wolfTargetId;
    if (effectiveWolfTargetId) {
      const wolfTarget = players.find(p => p.id === effectiveWolfTargetId);
      if (wolfTarget) {
        nightEvents.push({
          type: 'WOLF_BITE',
          icon: '🐺',
          tag: 'Ma Sói',
          text: `Bầy Ma Sói tấn công cắn #${wolfTarget.id} ${wolfTarget.name}.`
        });
      }
    }

    // 10. Sói Cuồng Nộ (cắn mục tiêu thứ 2)
    if (nightState.wolfTargetId2) {
      const wolfTarget2 = players.find(p => p.id === nightState.wolfTargetId2);
      if (wolfTarget2) {
        nightEvents.push({
          type: 'WOLF_BITE',
          icon: '🔥',
          tag: 'Sói Cuồng Nộ',
          text: `Cú cắn cuồng nộ thứ hai nhắm vào #${wolfTarget2.id} ${wolfTarget2.name}.`
        });
      }
    }

    // 11. Sói Lớn Xấu Xa
    if (nightState.bigBadWolfTargetId) {
      const bbwTarget = players.find(p => p.id === nightState.bigBadWolfTargetId);
      if (bbwTarget) {
        nightEvents.push({
          type: 'WOLF_BITE',
          icon: '🐺',
          tag: 'Sói Lớn',
          text: `Sói Lớn Xấu Xa cắn thêm #${bbwTarget.id} ${bbwTarget.name}.`
        });
      }
    }

    // 12. Sói Trắng
    if (nightState.whiteWolfVictimId) {
      const whiteWolfVictim = players.find(p => p.id === nightState.whiteWolfVictimId);
      if (whiteWolfVictim) {
        nightEvents.push({
          type: 'WHITE_WOLF',
          icon: '🐺',
          tag: 'Sói Trắng',
          text: `Sói Trắng cắn sát hại đồng bọn #${whiteWolfVictim.id} ${whiteWolfVictim.name}.`
        });
      }
    }

    // 13. Phù Thủy
    if (nightState.witchSaved) {
      const savedP = players.find(p => p.id === effectiveWolfTargetId);
      if (savedP) {
        nightEvents.push({
          type: 'WITCH_SAVE',
          icon: '🧪',
          tag: 'Bình Cứu',
          text: `Phù Thủy dùng bình hồi sinh cứu sống #${savedP.id} ${savedP.name}.`
        });
      }
    }
    if (nightState.witchPoisonTargetId) {
      const poisonP = players.find(p => p.id === nightState.witchPoisonTargetId);
      if (poisonP) {
        nightEvents.push({
          type: 'WITCH_POISON',
          icon: '☠️',
          tag: 'Đầu Độc',
          text: `Phù Thủy dùng bình độc tiêu diệt #${poisonP.id} ${poisonP.name}.`
        });
      }
    }

    // 14. Thổi Sáo
    if (Array.isArray(nightState.piperChosenIds) && nightState.piperChosenIds.length > 0) {
      const piperTargets = players.filter(p => nightState.piperChosenIds.includes(p.id));
      nightEvents.push({
        type: 'PIPER',
        icon: '🎵',
        tag: 'Thôi Miên',
        text: `Người Thổi Sáo mê hoặc #${piperTargets.map(p => `${p.id} ${p.name}`).join(' & #')}.`
      });
    }

    // 15. Kẻ Đốt Nhà
    if (nightState.pyroTargetId) {
      const pyroP = players.find(p => p.id === nightState.pyroTargetId);
      if (pyroP) {
        nightEvents.push({
          type: 'PYRO',
          icon: '🔥',
          tag: 'Phóng Hỏa',
          text: `Kẻ Đốt Nhà tưới dầu phóng hỏa nhà #${pyroP.id} ${pyroP.name}.`
        });
      }
    }

    // 16. Sát Thủ
    if (nightState.assassinTargetId) {
      const assassinP = players.find(p => p.id === nightState.assassinTargetId);
      if (assassinP) {
        nightEvents.push({
          type: 'ASSASSIN',
          icon: '🗡️',
          tag: 'Ám Sát',
          text: `Sát Thủ ra tay ám sát #${assassinP.id} ${assassinP.name}.`
        });
      }
    }

    // 17. Sói Lửa
    if (nightState.fireWolfTargetId) {
      const fireP = players.find(p => p.id === nightState.fireWolfTargetId);
      if (fireP) {
        nightEvents.push({
          type: 'FIRE_WOLF',
          icon: '🔥',
          tag: 'Thiêu Rụi',
          text: `Sói Lửa thiêu rụi vĩnh viễn năng lực của #${fireP.id} ${fireP.name}.`
        });
      }
    }

    // 18. Dược Sĩ
    if (nightState.apothecarySleepTargetId) {
      const sleepP = players.find(p => p.id === nightState.apothecarySleepTargetId);
      if (sleepP) {
        nightEvents.push({
          type: 'APOTHECARY',
          icon: '💊',
          tag: 'Thuốc Ngủ',
          text: `Dược Sĩ cho #${sleepP.id} ${sleepP.name} uống thuốc ngủ.`
        });
      }
    }

    // 19. Nguyệt Nữ
    if (nightState.silencedPlayerId && !nightState.moonPriestessSkipped) {
      const silencedP = players.find(p => p.id === nightState.silencedPlayerId);
      if (silencedP) {
        nightEvents.push({
          type: 'SILENCED',
          icon: '🔇',
          tag: 'Khóa Phép',
          text: `Nguyệt Nữ khóa phép câm lặng #${silencedP.id} ${silencedP.name}.`
        });
      }
    }

    // 20. Quạ
    if (nightState.ravenTargetId && !nightState.ravenSkipped) {
      const ravenP = players.find(p => p.id === nightState.ravenTargetId);
      if (ravenP) {
        nightEvents.push({
          type: 'RAVEN',
          icon: '🦅',
          tag: 'Tố Cáo',
          text: `Quạ gieo 2 phiếu phạt lên đầu #${ravenP.id} ${ravenP.name}.`
        });
      }
    }

    // 21. Báo cáo thương vong từ resolveNight
    if (logs && logs.length > 0) {
      logs.forEach(l => {
        nightEvents.push({
          type: 'NIGHT_CASUALTY',
          icon: '⚰️',
          tag: 'Thương Vong',
          text: l
        });
      });
    } else {
      nightEvents.push({
        type: 'PEACEFUL',
        icon: '🕊️',
        tag: 'Bình Yên',
        text: 'Đêm trôi qua trong yên bình, không ai tử nạn.'
      });
    }

    // Ghi nhật ký Đêm vừa qua vào quyển nhật ký biên niên sử
    const nightEntry = {
      phase: `Đêm ${roundNumber}`,
      type: 'night',
      round: roundNumber,
      events: nightEvents,
      logs: nightEvents.map(e => e.text)
    };
    setGameDiary(prev => appendToDiary(prev, nightEntry));

    safeRemoveStorageItem('werewolf_current_night_step');

    // Lời Nguyền Già Làng
    if (elderKilledByWitch) {
      showAlert({
        title: 'LỜI NGUYỀN CỦA GIÀ LÀNG! ⚡',
        message: 'Phù Thủy đã dùng thuốc độc giết hại GIÀ LÀNG!\n\nNỗi oán hận biến thành lời nguyền: Toàn bộ phe Dân Làng bị tước đoạt toàn bộ chức năng đặc biệt từ nay về sau!',
        variant: 'destructive',
        confirmText: 'Chấp Nhận Lời Nguyền ⚡'
      });
    }

    // Cảnh Sát Trưởng tử trận trong đêm
    if (deadSheriff) {
      handleOpenSheriffModal(deadSheriff, false);
    }

    if (endResult && !hunterTrigger && !avengerTrigger) {
      setGameEndResult(endResult);
      return;
    }

    // Thợ Săn bắn trả
    if (hunterTrigger) {
      setPendingHunterShot({
        hunterId: hunterTrigger.id,
        hunterName: hunterTrigger.name
      });
      setActionModal({
        isOpen: true,
        actionType: 'hunter',
        role: hunterTrigger.getRole(),
        player: hunterTrigger
      });
    }

    if (avengerTrigger) {
      setPendingAvengerShot({
        avengerId: avengerTrigger.id,
        avengerName: avengerTrigger.name,
        avengerFaction: avengerTrigger.avengerFaction
      });
      setActionModal({
        isOpen: true,
        actionType: 'avenger',
        role: avengerTrigger.getRole(),
        player: avengerTrigger
      });
    }

    if (rustySwordKnight && !hunterTrigger && !avengerTrigger) {
      setActionModal({
        isOpen: true,
        actionType: 'rusty_sword',
        role: getRole('hiep-si-kiem-gi'),
        player: rustySwordKnight
      });
    }

    if (result.isScapegoatLynch) {
      setActionModal({
        isOpen: true,
        actionType: 'scapegoat_decree',
        player: target,
        role: target.getRole(),
        actionData: { bannedVoterIds: scapegoatBannedVoterIds, nominatedId: scapegoatNominatedId }
      });
    }
  };

  const executeLynch = (playerId, servantChoice = null) => {
    // Lưu snapshot trước khi treo cổ để hỗ trợ hoàn tác trọn vẹn mọi chuỗi chết phát sinh
    setPreLynchSnapshot({
      players: players.map(p => p instanceof Player ? p.toJSON() : p),
      isVillageCursed,
      wolfCanKillDouble,
      gameEndResult,
      lynchedTodayPlayerId,
      roundNumber
    });

    const game = new WerewolfGame({
      roundNumber,
      isNight,
      players,
      deckRoleIds,
      rolesInGameIds: rolesInGame.map(r => r.id),
      nightState,
      nightLogs,
      gameDiary,
      isVillageCursed,
      wolfCanKillDouble,
      wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath,
      gameEndResult
    });

    let workingGame = game;
    let inheritedRole = null;
    if (servantChoice) {
      const inheritRes = game.inheritServantRole(servantChoice.servantId, servantChoice.newRoleId, { skipWinCheck: true });
      if (inheritRes.success) {
        workingGame = inheritRes.game;
        inheritedRole = inheritRes.newRole;
        if (inheritedRole && !rolesInGame.some(r => r.id === inheritedRole.id)) {
          setRolesInGame(prev => [...prev, inheritedRole]);
        }
        const servantPlayer = players.find(p => p.id === servantChoice.servantId);
        setGameDiary(prev => appendToDiary(prev, {
          phase: `Ngày ${roundNumber}`,
          type: 'day',
          round: roundNumber,
          logs: [
            `🗝️ NGƯỜI HẦU KẾ THỪA: ${servantPlayer?.name || `Ghế #${servantChoice.servantId}`} đã lật bài trước khi hành quyết và lấy lá "${inheritedRole.name}" của ${servantChoice.victim.name} (#${servantChoice.victim.id}).`
          ]
        }));
      }
    }

    const result = workingGame.lynchPlayer(playerId, { cardStolenByServant: Boolean(inheritedRole) });
    if (!result.success) return;

    const {
      game: nextGame,
      target,
      isIdiotWin,
      isAngelWin,
      elderCurseTriggered,
      wolfPupKilled,
      deadSheriff,
      loverPartnerDied,
      hunterTrigger,
      avengerTrigger,
      gameEndResult: endResult
    } = result;

    setPlayers(nextGame.players);
    setNightState(nextGame.nightState);
    setLynchedTodayPlayerId(playerId);

    if (isAngelWin && endResult) {
      setGameEndResult(endResult);
      const dayEndEntry = {
        phase: `Ngày ${roundNumber}`,
        type: 'day',
        round: roundNumber,
        logs: [
          `Dân làng đã biểu quyết treo cổ ${target.name} (#${target.id}) - Thiên Sứ!`,
          `Thiên Sứ đã hoàn thành tâm nguyện bị treo cổ Ngày 1 và ĐƠN ĐỘC CHIẾN THẮNG TRẬN ĐẤU! 🪽🎉`
        ]
      };
      setGameDiary(prev => appendToDiary(prev, dayEndEntry));
      return;
    }

    if (elderCurseTriggered) {
      setIsVillageCursed(true);
      showAlert({
        title: 'LỜI NGUYỀN CỦA GIÀ LÀNG! ⚡',
        message: `Dân làng đã xử tử nhầm GIÀ LÀNG ${target.name}!\n\nLời nguyền giáng xuống: Toàn bộ phe Dân Làng bị tước đoạt toàn bộ năng lực đặc biệt (Bảo Vệ, Tiên Tri, Phù Thủy mất bình phép)!`,
        variant: 'destructive',
        confirmText: 'Chấp Nhận Lời Nguyền ⚡'
      });
    }

    if (wolfPupKilled) {
      setWolfCanKillDouble(true);
      const isBigBro = (target.currentRoleId === 'anh-em-soi' || target.roleId === 'anh-em-soi' || target.getRole()?.id === 'anh-em-soi') && !target.isLittleBrother;
      showAlert({
        title: isBigBro ? 'SÓI ANH BỊ TREO CỔ! 🐺' : 'SÓI CON BỊ TREO CỔ! 🐺',
        message: isBigBro
          ? `Sói Anh (${target.name}) đã bị dân làng xử tử!\n\nSói Em căm phẫn thức tỉnh bản năng cuồng sát: Đêm tiếp theo bầy Sói được cắn 2 người!`
          : `Sói Con (${target.name}) đã bị dân làng xử tử!\n\nBầy Ma Sói nổi cơn cuồng nộ: Đêm tiếp theo bầy Sói được quyền cắn 2 người chơi!`,
        variant: 'warning',
        confirmText: 'Ghi Nhận Cuồng Nộ 🔥'
      });
    }

    if (deadSheriff) {
      handleOpenSheriffModal(deadSheriff, false);
    }

    if (isIdiotWin && endResult) {
      setGameEndResult(endResult);
      const dayEndEntry = {
        phase: `Ngày ${roundNumber}`,
        type: 'day',
        round: roundNumber,
        logs: [
          `Dân làng đã biểu quyết treo cổ ${target.name} (#${target.id}) - Thằng Ngố!`,
          `Thằng Ngố đã đạt mục tiêu bị treo cổ và MỘT MÌNH GIÀNH CHIẾN THẮNG TRẬN ĐẤU! 🃏🎉`
        ]
      };
      const fullTimeline = appendToDiary(gameDiary, dayEndEntry);
      setGameDiary(fullTimeline);
      return;
    }

    if (loverPartnerDied) {
      showAlert({
        title: 'TÌNH YÊU BI KỊCH 💔',
        message: `${loverPartnerDied.name} đau đớn gục ngã chết theo người tình ${target.name}!\n\nSố phận của họ đã gắn kết với nhau từ khi Cupid ban phát mũi tên tình yêu.`,
        variant: 'tragedy',
        confirmText: 'Ghi Nhận Chết Theo 🥀'
      });
    }

    if (result.transformedShadows && result.transformedShadows.length > 0) {
      result.transformedShadows.forEach(({ shadow, host, inheritRoleId }) => {
        const newRole = getRole(inheritRoleId);
        triggerHaptic('confirm');
        showAlert({
          title: '👻 ẢNH TỬ KẾ THỪA LINH HỒN!',
          message: `Chủ thể của Ảnh Tử (${host.name} #${host.id}) đã qua đời!\n\nẢnh Tử (${shadow.name} #${shadow.id}) lập tức hấp thu linh hồn và chính thức trở thành: ${newRole?.name || inheritRoleId}!`,
          variant: 'purple'
        });
      });
    }

    if (result.transformedWildChildren && result.transformedWildChildren.length > 0) {
      result.transformedWildChildren.forEach(({ wildChild, idol }) => {
        triggerHaptic('alarm');
        showAlert({
          title: '🐺 CON HOANG (TARZAN) HÓA SÓI!',
          message: `Mẹ / Thần tượng (${idol.name} #${idol.id}) đã qua đời!\n\nCon Hoang (${wildChild.name} #${wildChild.id}) nổi giận và chính thức biến thành Ma Sói! Hãy bí mật chạm vai người chơi để báo hiệu.`,
          variant: 'blood'
        });
      });
    }

    if (inheritedRole && servantChoice) {
      const servantPlayer = players.find(p => p.id === servantChoice.servantId);
      triggerHaptic('confirm');
      setTimeout(() => {
        showAlert({
          title: '🗝️ ĐÃ KẾ THỪA VAI MỚI!',
          message: `${servantPlayer?.name || `Ghế #${servantChoice.servantId}`} đã lấy lá và chính thức trở thành: ${inheritedRole.name}!\n\nHiệu ứng khi chết của lá cũ không kích hoạt cho ${servantChoice.victim.name}.`,
          variant: 'cyan',
          confirmText: 'Đã Trao Thẻ Mới ✓'
        });
      }, 150);
    }

    if (endResult && !hunterTrigger && !avengerTrigger) {
      setGameEndResult(endResult);
      return;
    }

    if (hunterTrigger) {
      setPendingHunterShot({
        hunterId: hunterTrigger.id,
        hunterName: hunterTrigger.name
      });
      setActionModal({
        isOpen: true,
        actionType: 'hunter',
        role: hunterTrigger.getRole(),
        player: hunterTrigger
      });
    }

    if (avengerTrigger) {
      setPendingAvengerShot({
        avengerId: avengerTrigger.id,
        avengerName: avengerTrigger.name,
        avengerFaction: avengerTrigger.avengerFaction
      });
      setActionModal({
        isOpen: true,
        actionType: 'avenger',
        role: avengerTrigger.getRole(),
        player: avengerTrigger
      });
    }

    if (rustySwordKnight && !hunterTrigger && !avengerTrigger) {
      setActionModal({
        isOpen: true,
        actionType: 'rusty_sword',
        role: getRole('hiep-si-kiem-gi'),
        player: rustySwordKnight
      });
    }

    if (result.isScapegoatLynch) {
      setActionModal({
        isOpen: true,
        actionType: 'scapegoat_decree',
        player: target,
        role: target.getRole(),
        actionData: { bannedVoterIds: scapegoatBannedVoterIds, nominatedId: scapegoatNominatedId }
      });
    }
  };

  const handleLynchPlayer = (playerId) => {
    const target = players.find(p => p.id === playerId && p.isAlive);
    if (!target) return;

    // Luật Người Hầu: quyết định lấy lá TRƯỚC khi người bị treo rời ván (bị khóa nếu Già Làng đã nguyền phe Dân)
    const livingServant = !isVillageCursed
      ? players.find(p =>
          p.isAlive &&
          p.id !== playerId &&
          ((p.currentRoleId || p.roleId) === 'nguoi-day-to-tan-tuy' || getPlayerRole(p)?.id === 'nguoi-day-to-tan-tuy')
        )
      : null;
    const victimRole = getPlayerRole(target);

    if (livingServant && victimRole && victimRole.id !== 'nguoi-day-to-tan-tuy') {
      showConfirm({
        title: '🗝️ NGƯỜI ĐẦY TỚ TẬN TỤY',
        message: `${target.name} (#${target.id}) sắp bị treo cổ (vai "${victimRole.name}").\n\nNgười Đầy Tớ Tận Tụy (${livingServant.name} #${livingServant.id}) có muốn lật bài lấy lá "${victimRole.name}" trước khi ${target.name} rời ván không?`,
        variant: 'cyan',
        confirmText: `Lấy Lá "${victimRole.name}" 🗝️`,
        cancelText: 'Không Lấy (Treo Cổ Bình Thường)',
        onConfirm: () => {
          executeLynch(playerId, { servantId: livingServant.id, newRoleId: victimRole.id, victim: target });
        },
        onCancel: () => {
          executeLynch(playerId, null);
        }
      });
      return;
    }

    executeLynch(playerId, null);
  };

  // Kị Sĩ Thách Đấu Quyết Đấu Ban Ngày (Kị Sĩ lật bài 1 lần duy nhất)
  const handleKnightDuel = (knightId, targetId) => {
    const game = new WerewolfGame({
      roundNumber,
      isNight,
      players,
      deckRoleIds,
      rolesInGameIds: rolesInGame.map(r => r.id),
      nightState,
      nightLogs,
      gameDiary,
      isVillageCursed,
      wolfCanKillDouble,
      wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath,
      gameEndResult
    });

    const result = game.knightDuel(knightId, targetId);
    if (!result.success) return;

    const { game: nextGame, knight, target, isWolf, deadSheriff, transformedShadows, transformedWildChildren, hunterTrigger, avengerTrigger, wolfCanKillDouble: nextWolfDouble, logs, gameEndResult: endResult } = result;

    if (nextWolfDouble) {
      setWolfCanKillDouble(true);
    }

    if (isWolf) {
      setLynchedTodayPlayerId(targetId);
      triggerHaptic('danger');
      showAlert({
        title: '⚔️ KỊ SĨ CHÉM CHẾT MA SÓI!',
        message: `Kị Sĩ ${knight.name} dũng cảm lật bài thách đấu ${target.name}!\n\nKết quả: ${target.name} ĐÚNG LÀ MA SÓI (${target.getRole()?.name || 'Ma Sói'}) và đã bị Kị Sĩ chém gục tại chỗ!\n\nLàng hoàn thành công lý hôm nay, không cần biểu quyết treo cổ nữa!`,
        variant: 'blood'
      });
    } else {
      triggerHaptic('danger');
      showAlert({
        title: '💀 KỊ SĨ PHÁN ĐOÁN SAI LẦM & TỬ TRẬN!',
        message: `Kị Sĩ ${knight.name} lật bài thách đấu ${target.name}!\n\nKết quả: ${target.name} KHÔNG PHẢI MA SÓI (${target.getRole()?.name || 'Dân Làng'})!\n\nKị Sĩ ${knight.name} ngã gục tử trận vì nông nổi! Làng tiếp tục tiến hành tranh luận và biểu quyết treo cổ như thường lệ.`,
        variant: 'destructive'
      });
    }

    // Thông báo nếu có Ảnh Tử kế thừa linh hồn
    if (transformedShadows && transformedShadows.length > 0) {
      transformedShadows.forEach(({ shadow, host, inheritRoleId }) => {
        const newRole = getRole(inheritRoleId);
        triggerHaptic('confirm');
        showAlert({
          title: '👻 ẢNH TỬ KẾ THỪA LINH HỒN!',
          message: `Chủ thể của Ảnh Tử (${host.name} #${host.id}) đã qua đời!\n\nẢnh Tử (${shadow.name} #${shadow.id}) lập tức hấp thu linh hồn và chính thức trở thành: ${newRole?.name || inheritRoleId}!`,
          variant: 'purple'
        });
      });
    }

    // Thông báo nếu có Đứa Trẻ Hoang Dã mất thần tượng hóa sói
    if (transformedWildChildren && transformedWildChildren.length > 0) {
      transformedWildChildren.forEach(({ wildChild, idol }) => {
        triggerHaptic('alarm');
        showAlert({
          title: '🐺 CON HOANG (TARZAN) HÓA SÓI!',
          message: `Mẹ / Thần tượng (${idol.name} #${idol.id}) đã qua đời trong trận thách đấu!\n\nCon Hoang (${wildChild.name} #${wildChild.id}) nổi giận và chính thức biến thành Ma Sói! Hãy bí mật chạm vai người chơi để báo hiệu.`,
          variant: 'blood'
        });
      });
    }

    setPlayers(nextGame.players);
    setNightState(nextGame.nightState);
    setNightLogs(prev => [...prev, ...logs]);

    // Ghi nhật ký sự kiện Kị Sĩ khiêu chiến vào biên niên sử
    const duelEvent = {
      type: 'KNIGHT_DUEL',
      icon: '⚔️',
      tag: 'Khiêu Chiến',
      text: isWolf
        ? `Kị Sĩ (${knight.name} #${knight.id}) khiêu chiến thành công, chém gục Ma Sói (${target.name} #${target.id})!`
        : `Kị Sĩ (${knight.name} #${knight.id}) phán đoán sai lầm khiêu chiến ${target.name} và tử trận!`
    };
    const dayDuelEntry = {
      phase: `Ngày ${roundNumber}`,
      type: 'day',
      round: roundNumber,
      events: [duelEvent],
      logs: [duelEvent.text]
    };
    setGameDiary(prev => appendToDiary(prev, dayDuelEntry));
    if (deadSheriff) {
      handleOpenSheriffModal(deadSheriff, false);
    }
    if (hunterTrigger) {
      setPendingHunterShot({
        hunterId: hunterTrigger.id,
        hunterName: hunterTrigger.name
      });
      setActionModal({
        isOpen: true,
        actionType: 'hunter',
        role: hunterTrigger.getRole(),
        player: hunterTrigger
      });
    }

    if (avengerTrigger) {
      setPendingAvengerShot({
        avengerId: avengerTrigger.id,
        avengerName: avengerTrigger.name,
        avengerFaction: avengerTrigger.avengerFaction
      });
      setActionModal({
        isOpen: true,
        actionType: 'avenger',
        role: avengerTrigger.getRole(),
        player: avengerTrigger
      });
    }

    if (rustySwordKnight && !hunterTrigger && !avengerTrigger) {
      setActionModal({
        isOpen: true,
        actionType: 'rusty_sword',
        role: getRole('hiep-si-kiem-gi'),
        player: rustySwordKnight
      });
    }
    if (endResult) {
      setGameEndResult(endResult);
    }
  };

  const handleUndoLynch = (playerId) => {
    // Nếu có snapshot đầy đủ của toàn bộ trạng thái trước khi lynch -> Khôi phục chuẩn xác
    if (preLynchSnapshot && preLynchSnapshot.players) {
      setPlayers(preLynchSnapshot.players.map(p => Player.fromJSON(p)));
      setIsVillageCursed(Boolean(preLynchSnapshot.isVillageCursed));
      setWolfCanKillDouble(Boolean(preLynchSnapshot.wolfCanKillDouble));
      setGameEndResult(preLynchSnapshot.gameEndResult || null);
      setLynchedTodayPlayerId(preLynchSnapshot.lynchedTodayPlayerId || null);
      setPendingHunterShot(null);
      setPendingAvengerShot(null);
      setScapegoatBannedVoterIds([]);
      setScapegoatBannedRound(null);
      setScapegoatNominatedId(null);
      setScapegoatNominatedRound(null);
      setPreLynchSnapshot(null);
      setActionModal(prev => ({ ...prev, isOpen: false }));
      return;
    }

    const game = new WerewolfGame({
      roundNumber,
      isNight,
      players,
      deckRoleIds,
      rolesInGameIds: rolesInGame.map(r => r.id),
      nightState,
      nightLogs,
      gameDiary,
      isVillageCursed,
      wolfCanKillDouble,
      wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath,
      gameEndResult
    });
    const nextGame = game.undoLynch(playerId);
    setPlayers(nextGame.players);
    setIsVillageCursed(Boolean(nextGame.isVillageCursed));
    setWolfCanKillDouble(Boolean(nextGame.wolfCanKillDouble));
    setLynchedTodayPlayerId(null);
    setGameEndResult(nextGame.gameEndResult);
    setPendingHunterShot(null);
    setPendingAvengerShot(null);
    setScapegoatBannedVoterIds([]);
    setScapegoatBannedRound(null);
    setScapegoatNominatedId(null);
    setScapegoatNominatedRound(null);
    setPreLynchSnapshot(null);
    setActionModal(prev => ({ ...prev, isOpen: false }));
  };

  const handleSkipHunterShot = () => {
    setPendingHunterShot(null);
    setActionModal(prev => ({ ...prev, isOpen: false }));
    evaluateGameEnd(players);
  };

  const handleSkipAvengerShot = () => {
    setPendingAvengerShot(null);
    setActionModal(prev => ({ ...prev, isOpen: false }));
    evaluateGameEnd(players);
  };

  const handleOpenAvengerModal = () => {
    if (pendingAvengerShot) {
      const avenger = players.find(p => p.id === pendingAvengerShot.avengerId);
      if (avenger) {
        setActionModal({
          isOpen: true,
          actionType: 'avenger',
          role: getPlayerRole(avenger),
          player: avenger
        });
      }
    }
  };

  const handleEditScapegoatDecree = () => {
    setActionModal({
      isOpen: true,
      actionType: 'scapegoat_decree',
      actionData: {
        bannedVoterIds: scapegoatBannedVoterIds,
        nominatedId: scapegoatNominatedId
      }
    });
  };

  const handleClearScapegoatDecree = () => {
    setScapegoatBannedVoterIds([]);
    setScapegoatBannedRound(null);
    setScapegoatNominatedId(null);
    setScapegoatNominatedRound(null);
    const clearEntry = {
      id: Date.now(),
      phase: isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`,
      round: roundNumber,
      title: '⚖️ GỠ BỎ SẮC LỆNH OAN NHÂN',
      detail: 'Quản trò đã hủy bỏ toàn bộ sắc lệnh Oan Nhân.',
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };
    setGameDiary(prev => appendToDiary(prev, clearEntry));
    showAlert({
      title: 'GỠ BỎ SẮC LỆNH ⚖️',
      message: 'Đã hủy bỏ toàn bộ sắc lệnh Oan Nhân hôm nay.',
      variant: 'dark'
    });
  };

  const handleAdvanceToNight = () => {
    // Chặn nếu Thợ Săn đã ngã xuống nhưng chưa bắn phát súng cuối cùng
    if (pendingHunterShot) {
      triggerHaptic('error');
      showAlert({
        title: 'THỢ SĂN CHƯA BẮN!',
        message: `Thợ Săn (${pendingHunterShot.hunterName}) đã ngã xuống nhưng chưa thực hiện phát súng cuối cùng.\n\nVui lòng giải quyết phát súng hoặc bấm Bỏ Qua trước khi kết thúc ngày.`,
        variant: 'warning'
      });
      const hunter = players.find(p => p.id === pendingHunterShot.hunterId);
      if (hunter) {
        setActionModal({
          isOpen: true,
          actionType: 'hunter',
          role: getPlayerRole(hunter),
          player: hunter
        });
      }
      return;
    }

    // Chặn nếu Kẻ Báo Thù đã ngã xuống nhưng chưa chỉ điểm
    if (pendingAvengerShot) {
      triggerHaptic('error');
      showAlert({
        title: 'KẺ BÁO THÙ CHƯA CHỈ ĐIỂM!',
        message: `Kẻ Báo Thù (${pendingAvengerShot.avengerName}) đã ngã xuống nhưng chưa thực hiện quyền năng báo thù.\n\nVui lòng giải quyết chỉ điểm hoặc bấm Bỏ Qua trước khi kết thúc ngày.`,
        variant: 'warning'
      });
      handleOpenAvengerModal();
      return;
    }

    // Chặn nếu Cảnh Sát Trưởng đã hy sinh mà chưa chỉ định người kế nhiệm
    const sheriff = players.find(p => p.isSheriff);
    const sheriffDead = sheriff && !sheriff.isAlive;
    if (sheriffDead) {
      triggerHaptic('error');
      handleOpenSheriffModal(sheriff, true);
      return;
    }

    // Reset lynch snapshot & pending actions khi chuyển sang đêm mới
    setPreLynchSnapshot(null);
    setPendingHunterShot(null);
    setPendingAvengerShot(null);

    // Ghi nhận nhật ký Ban Ngày vừa qua vào quyển nhật ký
    const lynchedP = players.find(p => p.id === lynchedTodayPlayerId);
    const dayEvents = [];
    if (sheriff) {
      dayEvents.push({
        type: 'SHERIFF',
        icon: '👑',
        tag: 'Trưởng Làng',
        text: `Cảnh Sát Trưởng: ${sheriff.name} (#${sheriff.id})`
      });
    }
    if (lynchedP) {
      dayEvents.push({
        type: 'LYNCH',
        icon: '⚖️',
        tag: 'Xử Tử',
        text: `Dân làng biểu quyết treo cổ ${lynchedP.name} (#${lynchedP.id}) - Vai: ${getPlayerRole(lynchedP)?.name || 'Chưa lộ vai'}.`
      });
    } else {
      dayEvents.push({
        type: 'NO_LYNCH',
        icon: '🕊️',
        tag: 'Hòa Bình',
        text: 'Ban ngày trôi qua trong tranh luận. Không có ai bị xử tử.'
      });
    }

    const dayEntry = {
      phase: `Ngày ${roundNumber}`,
      type: 'day',
      round: roundNumber,
      events: dayEvents,
      logs: dayEvents.map(e => e.text)
    };
    setGameDiary(prev => appendToDiary(prev, dayEntry));

    // Kiểm tra Thiên Sứ sống sót qua Ngày 1 -> Mất năng lực thăng thiên và trở thành Dân Làng
    if (roundNumber === 1) {
      setPlayers(prev => prev.map(p => {
        const role = p.currentRoleId || p.roleId;
        if (p.isAlive && role === 'thien-su') {
          const history = Array.isArray(p.roleHistory) ? [...p.roleHistory] : [];
          history.push({
            phase: 'Hết Ngày 1',
            timestamp: Date.now(),
            type: 'ANGEL_DEMOTE',
            title: 'Thiên Sứ Trở Thành Dân Làng 🕊️',
            detail: 'Sống sót qua Ngày 1 mà không bị dân làng treo cổ. Năng lực thăng thiên tan biến, chính thức trở thành một Dân Làng bình thường.',
            fromRole: 'thien-su',
            toRole: 'dan-lang'
          });
          if (p instanceof Player) {
            return p.clone({
              originalRoleId: p.originalRoleId || 'thien-su',
              currentRoleId: 'dan-lang',
              roleId: 'dan-lang',
              roleHistory: history
            });
          }
          return {
            ...p,
            originalRoleId: p.originalRoleId || 'thien-su',
            currentRoleId: 'dan-lang',
            roleId: 'dan-lang',
            role: null,
            roleHistory: history
          };
        }
        return p;
      }));
    }

    setRoundNumber(r => r + 1);
    setIsNight(true);
    tabScrollPositions.current['night'] = 0;
    setActiveTab('night');
    setLynchedTodayPlayerId(null);
    setCurrentNightStepIdx(0);
    safeRemoveStorageItem('werewolf_current_night_step');

    // Reset hiệu ứng Thuốc Mê Dược Sĩ (chỉ có hiệu lực 1 ngày)
    setPlayers(prev => prev.map(p => (
      p.isAsleepByApothecary ? updatePlayerState(p, { isAsleepByApothecary: false }) : p
    )));

    setNightState(prev => ({
      protectedPlayerId: null,
      lastNightProtectedId: prev.protectedPlayerId,
      wolfTargetId: null,
      wolfTargetId2: null,
      wolfSkipped: false,
      bigBadWolfTargetId: null,
      bigBadWolfSkipped: false,
      isCursedInfect: false,
      cursedUsed: prev.cursedUsed || false,
      lastCursedVictimId: null,
      witchSaved: false,
      witchPoisonTargetId: null,
      witchHasHeal: prev.witchHasHeal,
      witchHasPoison: prev.witchHasPoison,
      seerCheckedId: null,
      cupidChosenIds: prev.cupidChosenIds,
      wildChildIdolId: (() => {
        const livingWC = players.find(p => p.isAlive && (p.currentRoleId || p.roleId) === 'dua-tre-hoang-da');
        return livingWC ? (livingWC.idolId || null) : null;
      })(),
      shadowHostId: (() => {
        const livingShadow = players.find(p => p.isAlive && (p.currentRoleId || p.roleId) === 'anh-tu');
        return livingShadow ? (livingShadow.shadowHostId || null) : null;
      })(),
      piperChosenIds: [],
      foxTargetId: null,
      foxCheckedThisNight: false,
      foxSkipped: false,
      foxLostPower: prev.foxLostPower || false,
      foxFoundWolf: null,
      ravenTargetId: null,
      ravenSkipped: false,
      silencedPlayerId: null,
      moonPriestessSkipped: false,
      whiteWolfVictimId: null,
      whiteWolfSkipped: false,
      hypnotistTargetId: null,
      lastNightHypnotistId: prev.hypnotistTargetId,
      hypnotistSkipped: false,
      assassinTargetId: null,
      assassinSkipped: false,
      pyroTargetId: null,
      pyroSkipped: false,
      thiefChosenRoleId: prev.thiefChosenRoleId,
      thiefSkipped: false,
      actorChosenRoleId: prev.actorChosenRoleId,
      actorSkipped: false,
      apothecarySleepTargetId: null,
      apothecaryCurePoison: false,
      apothecaryHasSleep: prev.apothecaryHasSleep !== false,
      apothecaryHasAntidote: prev.apothecaryHasAntidote !== false,
      apothecarySkipped: false,
      puppeteerTargetId: null,
      puppeteerUsed: prev.puppeteerUsed || false,
      puppeteerSkipped: false,
      soothsayerTargetId: null,
      soothsayerQuestion: null,
      soothsayerCount: prev.soothsayerCount || 0,
      soothsayerSkipped: false,
      spiritualistSuspectId: null,
      spiritualistSkipped: false,
      avengerChosenFaction: prev.avengerChosenFaction,
      cultGroupMap: prev.cultGroupMap || {},
      littleGirlCaughtId: null,
      fireWolfTargetId: null,
      fireWolfSkipped: false,
      fireWolfActive: false,
      fireWolfBurnCount: prev.fireWolfBurnCount || 0,
      stutteringJudgeSignal: prev.stutteringJudgeSignal || null,
      wolfBigBrotherId: prev.wolfBigBrotherId || null,
      wolfLittleBrotherId: prev.wolfLittleBrotherId || null,
      skippedRoles: []
    }));
  };

  const handleOpenAction = (actionType, role, player = null) => {
    setActionModal({
      isOpen: true,
      actionType,
      role,
      player
    });
  };

  const alivePlayers = players.filter(p => p.isAlive);
  const aliveWolves = alivePlayers.filter(isWolfPlayer).length;
  const initialWolvesInDeck = deckRoleIds.filter(id => WOLF_ROLE_IDS.includes(id)).length || 2;
  const allCurrentWolves = players.filter(isWolfPlayer).length;
  const totalWolvesInGame = Math.max(initialWolvesInDeck, allCurrentWolves);
  const aliveVillagers = alivePlayers.filter(p => !isWolfPlayer(p) && getPlayerRole(p)?.teamCode !== '3').length;

  const isDayTime = activeTab === 'day' || (!isNight && activeTab === 'table');

  return (
    <div className="grimoire-app min-h-screen w-full max-w-full text-ink flex flex-col font-sans selection:bg-[#4a1016] selection:text-ink relative" data-phase={isDayTime ? 'day' : 'night'}>
      <a href="#ban-choi" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:px-4 focus:py-3 focus:bg-surface-2 focus:text-ink">
        Đến bàn chơi
      </a>
      {/* Top Navigation Bar - Occult Grimoire */}
      <header className="grimoire-masthead sticky top-0 z-40 px-2 sm:px-4 py-1.5 sm:py-2 ios-safe-top">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-2">
          {/* Brand & Mini Status */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="grimoire-crest hidden min-[24rem]:flex size-8 sm:size-10 items-center justify-center shrink-0">
              <WolfIcon className="size-5 sm:size-6" alt="" />
            </div>
            <div className="min-w-0">
              <h1 className="grimoire-wordmark font-display font-bold whitespace-nowrap leading-tight">
                <span className="hidden md:inline">Quản Trò </span>Ma Sói
              </h1>
            </div>
          </div>

          {/* Quick Actions & Modals Triggers */}
          <div className="flex items-center gap-0.5 min-[24rem]:gap-1 sm:gap-1.5 shrink-0">
            {/* RESET GAME BUTTON */}
            <div className="sm:mr-1 sm:pr-1.5 sm:border-r sm:border-[#2d2629]">
              <GothicButton
                type="button"
                variant="danger"
                size="sm"
                onClick={handleResetGame}
                icon={RefreshCw}
                aria-label="Ván mới"
                title="Ván mới"
                className="min-w-11 px-2 sm:px-2.5"
              >
                <span className="hidden md:inline">Ván Mới</span>
              </GothicButton>
            </div>

            {/* Unified Setup Group */}
            <div className="grimoire-toolbar flex items-center sm:gap-0.5 sm:p-0.5 shrink-0">
              <GothicButton
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setSetupModalTab('setup');
                  setIsSetupOpen(true);
                }}
                icon={SlidersHorizontal}
                aria-label="Thiết lập ván"
                title="Thiết lập ván"
                className="min-w-11 px-2 sm:px-2.5"
              >
                <span className="hidden md:inline">Thiết Lập Ván</span>
                <span className="hidden min-[27rem]:inline md:hidden">Thiết Lập</span>
              </GothicButton>

              {/* Quick shortcut to Rosters */}
              <span className="hidden md:inline-flex">
                <IconButton
                  icon={Users}
                  label="Quản lý danh sách nhóm người chơi"
                  onClick={() => {
                    setSetupModalTab('rosters');
                    setIsSetupOpen(true);
                  }}
                  size="sm"
                />
              </span>

              {/* Quick shortcut to Templates */}
              <span className="hidden md:inline-flex">
                <IconButton
                  icon={Layers}
                  label="Quản lý bộ bài mẫu"
                  onClick={() => {
                    setSetupModalTab('templates');
                    setIsSetupOpen(true);
                  }}
                  size="sm"
                />
              </span>
            </div>

            {/* Tools Group: Cài Đặt, Lịch Sử, Thư Viện */}
            <div className="grimoire-toolbar flex items-center sm:gap-0.5 sm:p-0.5 shrink-0">
              {/* Test Mode Badge Alert */}
              {isTestMode && (
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  data-button-variant="gold"
                  className="grimoire-button hidden md:inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2 shrink-0"
                  title="Chế độ Thử Nghiệm đang BẬT: Trận này không lưu lịch sử đấu"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
                  <span>TEST</span>
                </button>
              )}

              {/* Cài Đặt Luật Chơi */}
              <IconButton
                icon={Settings}
                label={isTestMode ? 'Cài đặt hệ thống & luật chơi, đang bật thử nghiệm' : 'Cài đặt hệ thống & luật chơi'}
                onClick={() => setIsSettingsOpen(true)}
                size="sm"
                className={isTestMode ? 'relative max-md:after:absolute max-md:after:top-2 max-md:after:right-2 max-md:after:size-1.5 max-md:after:rounded-full max-md:after:bg-village' : ''}
              />

              {/* Lịch Sử */}
              <IconButton
                icon={History}
                label="Xem lịch sử các ván đã lưu"
                onClick={() => setIsHistoryOpen(true)}
                size="sm"
              />

              {/* Thư viện */}
              <IconButton
                icon={BookOpen}
                label={`Thư viện ${ROLES.length} vai trò Ma Sói`}
                onClick={() => setIsLibraryOpen(true)}
                variant="gold"
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* Row 2: Unified Segmented Tabs & Live Game Stats */}
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-1 sm:gap-2 mt-1.5 pt-1.5 border-t border-[#675039]/45">
          {/* Left: Tab Switcher */}
          <nav aria-label="Màn chơi" className="grimoire-toolbar flex items-center gap-0.5 sm:gap-1 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleTabSwitch(isNight ? 'night' : 'day')}
              aria-pressed={activeTab === 'night' || activeTab === 'day'}
              className="grimoire-choice inline-flex items-center justify-center gap-1.5 text-caption font-semibold grimoire-tab px-2 sm:px-3"
            >
              {isNight ? <Moon className="w-3.5 h-3.5 text-[#c59b5f] shrink-0" /> : <Sun className="w-3.5 h-3.5 text-[#c59b5f] shrink-0" />}
              <span>
                <span className="sm:hidden">{isNight ? `Đêm ${roundNumber}` : `Ngày ${roundNumber}`}</span>
                <span className="hidden sm:inline">{isNight ? `Kịch Bản Đêm ${roundNumber}` : `Ban Ngày ${roundNumber}`}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('table')}
              aria-pressed={activeTab === 'table'}
              className="grimoire-choice inline-flex items-center justify-center gap-1.5 text-caption font-semibold grimoire-tab px-2 sm:px-3"
            >
              <Users className="w-3.5 h-3.5 text-[#c59b5f] shrink-0" />
              <span>
                <span className="sm:hidden">Sơ Đồ</span>
                <span className="hidden sm:inline">Sơ Đồ Bàn</span>
              </span>
            </button>
          </nav>

          {/* Right: Unified Live Game Stats (Occult Grimoire) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Werewolf count */}
            <div 
              className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-[4px] bg-[#24070a] border border-[#8b1e24] text-[#f5c2c7] text-xs font-black flex items-center gap-1 shrink-0"
              title={`Số Ma Sói còn sống: ${aliveWolves} / ${totalWolvesInGame} Sói`}
            >
              <WolfIcon className="w-3.5 h-3.5 text-[#d94854] shrink-0" />
              <span>{aliveWolves}/{totalWolvesInGame}</span>
              <span className="hidden sm:inline text-[#f3b5bc] font-semibold ml-0.5">Sói</span>
            </div>

            {/* Villagers alive */}
            <div 
              className="h-7 sm:h-8 px-2 sm:px-2.5 rounded-[4px] bg-[#1a1510] border border-[#8a6d43]/70 text-[#e8d8be] text-xs font-bold flex items-center gap-1 shrink-0"
              title="Số Dân Làng còn sống"
            >
              <span>{aliveVillagers}</span>
              <span className="text-[#c59b5f] ml-0.5">Dân</span>
            </div>

            {/* Dead Players */}
            <button
              type="button"
              onClick={() => setIsCemeteryOpen(true)}
              data-button-variant="secondary"
              className="grimoire-button inline-flex items-center justify-center gap-1.5 text-caption font-semibold px-2 sm:px-2.5 shrink-0"
              aria-label={`Nghĩa trang (${players.length - alivePlayers.length})`}
              title={`Nghĩa trang (${players.length - alivePlayers.length} người đã chết)`}
            >
              <Skull className="w-3.5 h-3.5 text-[#9e9389] shrink-0" />
              <span>{players.length - alivePlayers.length}</span>
              <span className="hidden sm:inline ml-0.5">Chết</span>
              <span className="text-[10px] text-[#c59b5f]" aria-hidden="true">➔</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main View Area */}
      <main id="ban-choi" tabIndex={-1} className="grimoire-workspace relative z-10 flex-1 max-w-7xl w-full mx-auto px-2 sm:px-4 md:px-6">
        <div className="grimoire-chapter">
          <div className="grimoire-chapter-title">
            <span className="grimoire-chapter-round">{isDayTime ? 'Ngày' : 'Đêm'} {roundNumber}</span>
            <h2 className="font-display font-bold">{activeTab === 'table' ? 'Sơ Đồ Bàn' : isDayTime ? 'Làng Thức Giấc' : 'Kịch Bản Đêm'}</h2>
          </div>
        </div>
        <div className="grimoire-controls min-w-0" hidden={activeTab !== 'night'}>
          <NightPhaseView
            key={`night-${roundNumber}`}
            roundNumber={roundNumber}
            rolesInGame={rolesInGame}
            players={players}
            deckRoleIds={deckRoleIds}
            nightState={nightState}
            isVillageCursed={isVillageCursed}
            wolfCanKillDouble={wolfCanKillDouble}
            canWolvesKillTeammates={canWolvesKillTeammates}
            currentStepIdx={currentNightStepIdx}
            onStepChange={(newIdx) => {
              setCurrentNightStepIdx(newIdx);
              safeSetStorageItem('werewolf_current_night_step', String(newIdx));
            }}
            onSaveAction={handleSaveAction}
            onAssignRole={handleAssignRole}
            onAssignRoleToMultiple={handleAssignRoleToMultiple}
            onAutoAssignVillagers={handleAutoAssignVillagers}
            onSkipRole={handleSkipRole}
            onAdvanceToDay={handleAdvanceToDay}
          />
        </div>

        <div className="grimoire-controls min-w-0" hidden={activeTab !== 'day'}>
          <DayPhaseView
            roundNumber={roundNumber}
            nightLogs={nightLogs}
            players={players}
            isVillageCursed={isVillageCursed}
            onOpenRustySwordModal={(knight) => {
              setActionModal({
                isOpen: true,
                actionType: 'rusty_sword',
                role: getRole('hiep-si-kiem-gi'),
                player: knight || null
              });
            }}
            onLynchPlayer={handleLynchPlayer}
            onUndoLynch={handleUndoLynch}
            onAdvanceToNight={handleAdvanceToNight}
            onToggleSheriff={handleToggleSheriff}
            onKnightDuel={handleKnightDuel}
            nightState={nightState}
            lynchedTodayPlayerId={lynchedTodayPlayerId}
            onOpenSheriffModal={handleOpenSheriffModal}
            pendingHunterShot={pendingHunterShot}
            onOpenHunterModal={() => {
              if (pendingHunterShot) {
                const hunter = players.find(p => p.id === pendingHunterShot.hunterId);
                if (hunter) {
                  setActionModal({
                    isOpen: true,
                    actionType: 'hunter',
                    role: getPlayerRole(hunter),
                    player: hunter
                  });
                }
              }
            }}
            onSkipHunterShot={handleSkipHunterShot}
            pendingAvengerShot={pendingAvengerShot}
            onOpenAvengerModal={handleOpenAvengerModal}
            onSkipAvengerShot={handleSkipAvengerShot}
            onOpenAssignRole={(p) => {
              setActionModal({
                isOpen: true,
                actionType: 'assign_role',
                role: getPlayerRole(p),
                player: p
              });
            }}
            rolesInGame={rolesInGame}
            deckRoleIds={deckRoleIds}
            onAssignRole={handleAssignRole}
            scapegoatBannedVoterIds={roundNumber === scapegoatBannedRound ? scapegoatBannedVoterIds : []}
            scapegoatNominatedId={roundNumber === scapegoatNominatedRound ? scapegoatNominatedId : null}
            onEditScapegoatDecree={handleEditScapegoatDecree}
            onClearScapegoatDecree={handleClearScapegoatDecree}
          />
        </div>

        <div className="grimoire-controls min-w-0" hidden={activeTab !== 'table'}>
          <PlayersGridView
            players={players}
            nightState={nightState}
            scapegoatBannedVoterIds={roundNumber === scapegoatBannedRound ? scapegoatBannedVoterIds : []}
            scapegoatNominatedId={roundNumber === scapegoatNominatedRound ? scapegoatNominatedId : null}
            onOpenRosters={() => {
              setSetupModalTab('rosters');
              setIsSetupOpen(true);
            }}
            onOpenAssignRole={(p) => {
              setActionModal({
                isOpen: true,
                actionType: 'assign_role',
                role: getPlayerRole(p),
                player: p
              });
            }}
          />
        </div>
      </main>

      {/* 1-Step Sheriff Succession Modal */}
      <SheriffSuccessionModal
        isOpen={sheriffModalState.isOpen}
        onClose={handleCloseSheriffModal}
        deadSheriff={sheriffModalState.deadSheriff}
        alivePlayers={players.filter(p => p.isAlive)}
        onSelectSuccessor={handleSelectSheriffSuccessor}
        isMandatory={sheriffModalState.isMandatory}
      />

      {/* Action Modal */}
      <ActionModal
        isOpen={actionModal.isOpen}
        onClose={() => setActionModal(prev => ({ ...prev, isOpen: false }))}
        actionType={actionModal.actionType}
        role={actionModal.role}
        player={actionModal.player}
        players={players}
        deckRoleIds={deckRoleIds}
        rolesInGame={rolesInGame}
        nightState={nightState}
        actionData={actionModal.actionData}
        onSaveAction={handleSaveAction}
        onAssignRole={handleAssignRole}
        onRevivePlayer={handleRevivePlayer}
        onManualKillPlayer={handleManualKillPlayer}
        onToggleHypnotized={handleToggleHypnotized}
        onToggleSheriff={handleToggleSheriff}
      />

      {/* Unified Game Setup Modal (Tích hợp Người chơi + Bộ bài) */}
      <UnifiedGameSetupModal
        isOpen={isSetupOpen}
        onClose={() => setIsSetupOpen(false)}
        initialTab={setupModalTab}
        currentPlayers={players}
        currentDeckRoleIds={deckRoleIds}
        currentTemplateId={selectedTemplateId}
        onApplyGameSetup={handleApplyGameSetup}
        onApplyTemplate={handleApplyTemplate}
        onApplyRoster={handleApplyRoster}
      />

      {/* Deck Template Manager Modal */}
      <DeckTemplateModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        currentDeckRoleIds={deckRoleIds}
        onApplyTemplate={handleApplyTemplate}
      />

      {/* Player Roster Manager Modal */}
      <PlayerRosterModal
        isOpen={isRostersOpen}
        onClose={() => setIsRostersOpen(false)}
        currentPlayers={players}
        deckSize={deckRoleIds.length}
        onApplyRoster={handleApplyRoster}
      />

      {/* Game Over Banner */}
      <GameOverModal
        gameEndResult={gameEndResult}
        onRestartGame={() => handleResetGame(true)}
      />

      {/* Match History Modal */}
      <MatchHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      {/* Cemetery Modal: Who are they and when */}
      <CemeteryModal
        isOpen={isCemeteryOpen}
        onClose={() => setIsCemeteryOpen(false)}
        players={players}
        roundNumber={roundNumber}
      />

      {/* Role Library Modal */}
      <RoleLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
      />

      {/* Game Settings Modal */}
      <GameSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        canWolvesKillTeammates={canWolvesKillTeammates}
        onToggleWolvesKillTeammates={handleToggleWolvesKillTeammates}
        wolvesWinByEliminatingAllVillagers={wolvesWinByEliminatingAllVillagers}
        onToggleWolvesWinMode={handleToggleWolvesWinMode}
        hunterShootOnLoverDeath={hunterShootOnLoverDeath}
        onToggleHunterShootOnLoverDeath={handleToggleHunterShootOnLoverDeath}
        isTestMode={isTestMode}
        onToggleTestMode={handleToggleTestMode}
      />
    </div>
  );
}
