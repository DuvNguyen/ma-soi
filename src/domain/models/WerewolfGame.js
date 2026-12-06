import { Player } from './Player.js';
import { getRole, isWolfPlayer, WOLF_ROLE_IDS } from '../../utils/roleUtils.js';
import { checkGameEnd, resolveNightPhase } from '../../utils/gameLogic.js';

export const GAME_SCHEMA_VERSION = 2;

/**
 * Cỗ máy điều phối ván đấu (WerewolfGame Aggregate Root).
 * Đóng gói toàn bộ trạng thái và các quy tắc chuyển đổi vòng chơi (state machine) của Ma Sói.
 */
export class WerewolfGame {
  constructor(state = {}) {
    this.schemaVersion = state.schemaVersion || GAME_SCHEMA_VERSION;
    this.roundNumber = state.roundNumber || 1;
    this.isNight = state.isNight !== undefined ? Boolean(state.isNight) : true;
    this.activeTab = state.activeTab || (this.isNight ? 'night' : 'day');
    
    // Khởi tạo danh sách Player model
    const rawPlayers = state.players || [];
    this.players = rawPlayers.map(p => p instanceof Player ? p : Player.fromJSON(p));
    
    this.deckRoleIds = state.deckRoleIds || [];
    this.rolesInGameIds = state.rolesInGameIds || [];
    this.nightState = state.nightState || {};
    this.nightLogs = state.nightLogs || [];
    this.gameDiary = state.gameDiary || [];
    this.lynchedTodayPlayerId = state.lynchedTodayPlayerId ?? null;
    this.gameEndResult = state.gameEndResult || null;
    this.currentNightStepIdx = state.currentNightStepIdx || 0;
    this.canWolvesKillTeammates = Boolean(state.canWolvesKillTeammates);
    this.wolvesWinByEliminatingAllVillagers = Boolean(state.wolvesWinByEliminatingAllVillagers);
    this.hunterShootOnLoverDeath = state.hunterShootOnLoverDeath !== undefined ? Boolean(state.hunterShootOnLoverDeath) : true;
    this.isVillageCursed = Boolean(state.isVillageCursed);
    this.wolfCanKillDouble = Boolean(state.wolfCanKillDouble);
    this.scapegoatBannedVoterIds = state.scapegoatBannedVoterIds || [];
    this.scapegoatBannedRound = state.scapegoatBannedRound ?? null;
    this.updatedAt = state.updatedAt || new Date().toISOString();
  }

  /**
   * Lấy danh sách người chơi còn sống
   */
  getAlivePlayers() {
    return this.players.filter(p => p.isAlive);
  }

  getLivingPlayers() {
    return this.getAlivePlayers();
  }

  /**
   * Lấy danh sách Ma Sói hiện tại
   */
  getWolves() {
    return this.players.filter(p => p.isWolf());
  }

  /**
   * Tìm người chơi theo ID
   */
  getPlayer(id) {
    return this.players.find(p => p.id === id) || null;
  }

  /**
   * Kiểm tra một vai trò có bị loại khỏi làng (do trúng lời nguyền Sói Nguyền hoặc biến đổi vai) hay không
   */
  isRoleEliminated(roleId) {
    if (!roleId) return false;
    const hasActiveHolders = this.players.some(p => (p.currentRoleId || p.roleId) === roleId);
    const transformedHolder = this.players.find(p => p.originalRoleId === roleId && (p.currentRoleId !== roleId || p.roleId !== roleId));
    return Boolean(transformedHolder) && !hasActiveHolders;
  }

  /**
   * Kiểm tra một vai trò có được phép gán cho người khác hay không
   * (Chặn nếu người giữ vai đã chết hoặc đã biến đổi vai)
   */
  canRoleBeReassigned(roleId, targetPlayerId = null) {
    if (!roleId) return false;
    if (roleId === 'dan-lang' || roleId === 'dan-thuong') return true;
    
    // Nếu có người khác giữ vai này làm vai gốc đã biến đổi (Bán Sói, Sói Nguyền...)
    const transformedHolder = this.players.find(p => 
      p.id !== targetPlayerId && p.originalRoleId === roleId && (p.currentRoleId !== roleId || p.roleId !== roleId)
    );
    if (transformedHolder) return false;

    const roleHolders = this.players.filter(p => p.id !== targetPlayerId && (p.currentRoleId || p.roleId) === roleId);
    if (roleHolders.length > 0) {
      const anyAlive = roleHolders.some(p => p.isAlive);
      if (!anyAlive) return false; // Người giữ vai đã chết
    }
    return true;
  }

  /**
   * Gán vai trò cho người chơi với kiểm tra luật nghiêm ngặt
   */
  assignRole(playerId, roleId) {
    if (!this.canRoleBeReassigned(roleId, playerId)) {
      return { success: false, reason: 'Vai trò này đã bị loại hoặc người giữ vai đã hy sinh/biến đổi, không được gán lại!' };
    }

    const updatedPlayers = this.players.map(p => {
      if (p.id === playerId) {
        return p.assignRole(roleId);
      }
      return p;
    });

    return {
      success: true,
      game: this.clone({ players: updatedPlayers })
    };
  }

  /**
   * Xử lý giải quyết kết quả Ban Đêm (Sói cắn, Phù Thủy, Bảo Vệ, Sói Nguyền, Cặp đôi)
   */
  resolveNight(nightActions) {
    const rawResult = resolveNightPhase(
      this.players.map(p => p.toJSON()),
      { ...nightActions, isVillageCursed: this.isVillageCursed },
      this.roundNumber
    );

    let updatedPlayers = rawResult.updatedPlayers.map(p => Player.fromJSON(p));
    let logs = [...rawResult.logs];
    // Sói cuồng sát chỉ diễn ra duy nhất 1 đêm sau khi Sói Con chết; sau khi đêm săn kết thúc thì trở lại bình thường
    let wolfCanKillDouble = false;
    let isVillageCursed = rawResult.elderKilledByWitch ? true : this.isVillageCursed;
    let nextNightState = { ...this.nightState };
    if (rawResult.clearWildChildIdol) {
      nextNightState.wildChildIdolId = null;
    }

    // 1. Tiêu hao & hoàn trả bình Phù Thủy khi kết thúc đêm
    if (nightActions.witchSaved && !this.isVillageCursed) {
      nextNightState.witchHasHeal = false;
    }
    if (nightActions.witchPoisonTargetId && !this.isVillageCursed) {
      nextNightState.witchHasPoison = false;
    }
    if (rawResult.refundWitchHeal) {
      nextNightState.witchHasHeal = true;
    }

    // 2. Sói Con chết trong đêm -> kích hoạt Sói cắn 2 người cho đêm kế tiếp
    const killedWolfPup = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && p.getRole()?.id === 'soi-con');
    if (killedWolfPup) {
      wolfCanKillDouble = true;
      logs.push(`🐺 SÓI CON (${killedWolfPup.name}) ĐÃ CHẾT! Bầy Ma Sói nổi cơn cuồng sát: Đêm tiếp theo bầy Sói được cắn 2 người!`);
    }

    // 2.1 Sói Anh (Anh Em Sói) chết trong đêm -> Sói Em kích hoạt cuồng sát
    const killedBigBrother = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && (p.currentRoleId === 'anh-em-soi' || p.roleId === 'anh-em-soi' || p.getRole()?.id === 'anh-em-soi') && !p.isLittleBrother);
    if (killedBigBrother) {
      wolfCanKillDouble = true;
      const littleBro = updatedPlayers.find(p => p.isAlive && (p.currentRoleId === 'anh-em-soi' || p.roleId === 'anh-em-soi' || p.getRole()?.id === 'anh-em-soi') && p.isLittleBrother);
      if (littleBro) {
        logs.push(`🐺 SÓI ANH (${killedBigBrother.name}) ĐÃ CHẾT! Sói Em (${littleBro.name}) căm phẫn thức tỉnh bản năng cuồng sát: Đêm tiếp theo bầy Sói được cắn 2 người!`);
      }
    }

    // 3. Sói Nguyền đã lây nhiễm trong đêm
    if (nextNightState.isCursedInfect) {
      nextNightState.cursedUsed = true;
      nextNightState.isCursedInfect = false;
    }

    // 3.1 Cập nhật số lần dùng Bà Đồng, Dược Sĩ, Người Múa Rối
    if (nightActions.soothsayerTargetId && !nightActions.soothsayerSkipped) {
      nextNightState.soothsayerCount = (nextNightState.soothsayerCount || 0) + 1;
    }
    if (nightActions.apothecarySleepTargetId && !nightActions.apothecarySkipped) {
      nextNightState.apothecaryHasSleep = false;
    }
    if (nightActions.apothecaryCurePoison && !nightActions.apothecarySkipped) {
      nextNightState.apothecaryHasAntidote = false;
    }
    if (nightActions.puppeteerTargetId && !nightActions.puppeteerSkipped) {
      nextNightState.puppeteerUsed = true;
    }
    if (nightActions.fireWolfTargetId && !nightActions.fireWolfSkipped) {
      nextNightState.fireWolfBurnCount = (nextNightState.fireWolfBurnCount || 0) + 1;
    }

    // 4. Kiểm tra Cảnh Sát Trưởng tử trận trong đêm
    const deadSheriff = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && p.isSheriff) || null;

    // 5. Kiểm tra Thợ Săn tử trận trong đêm (Thợ Săn chết vì bất kỳ lý do gì trừ đầu độc/lời nguyền đều nổ súng)
    let hunterTrigger = null;
    const deadHunter = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && p.getRole()?.id === 'tho-san');
    if (deadHunter) {
      const isPoisoned = rawResult.poisonedPlayerIds?.includes(deadHunter.id) || deadHunter.deathReason?.includes('độc');
      const isLoverHeartbreak = deadHunter.deathReason?.includes('người yêu');
      if (isVillageCursed) {
        logs.push(`⚡ Thợ Săn ${deadHunter.name} tử trận nhưng không thể nổ súng do LỜI NGUYỀN GIÀ LÀNG (phe Dân đã mất sạch kỹ năng)!`);
      } else if (deadHunter.isPowerBurned) {
        logs.push(`🔥 Thợ Săn ${deadHunter.name} tử trận nhưng không thể nổ súng do đã bị SÓI LỬA thiêu rụi vũ khí!`);
      } else if (isPoisoned) {
        logs.push(`☠️ Thợ Săn ${deadHunter.name} bị Phù Thủy đầu độc trong lúc ngủ nên bị tê liệt, không thể rút súng bắn!`);
      } else if (isLoverHeartbreak && !this.hunterShootOnLoverDeath) {
        logs.push(`💔 Thợ Săn ${deadHunter.name} chết theo người yêu nên không thể nổ súng theo luật bàn chơi!`);
      } else {
        hunterTrigger = deadHunter;
      }
    }

    // 5.05 Kiểm tra Kẻ Báo Thù tử trận trong đêm
    let avengerTrigger = null;
    const deadAvenger = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && (p.currentRoleId === 'ke-bao-thu' || p.roleId === 'ke-bao-thu' || p.getRole()?.id === 'ke-bao-thu'));
    if (deadAvenger && deadAvenger.avengerFaction && !deadAvenger.isPowerBurned) {
      avengerTrigger = deadAvenger;
    }

    // 5.1 Kế thừa linh hồn của Ảnh Tử (Shadow) nếu chủ thể chết trong đêm
    const transformedShadows = rawResult.transformedShadows || [];
    // 5.2 Biến đổi của Đứa Trẻ Hoang Dã (Wild Child) nếu Thần Tượng chết trong đêm
    const transformedWildChildren = rawResult.transformedWildChildren || [];

    // 6. Thiên Sứ bị Ma Sói cắn chết ở Đêm 1 -> THẮNG NGAY LẬP TỨC
    let gameEndResult = null;
    if (this.roundNumber === 1) {
      const deadAngel = updatedPlayers.find(p => rawResult.killedPlayerIds.includes(p.id) && p.getRole()?.id === 'thien-su');
      if (deadAngel && nightActions.wolfTargetId === deadAngel.id) {
        gameEndResult = {
          isEnded: true,
          winner: 'Angel',
          winnerTitle: 'Thiên Sứ Chiến Thắng! 🪽',
          teamCode: '3',
          description: `${deadAngel.name} (Thiên Sứ) đã bị Ma Sói cắn chết vào Đêm 1 đúng như tâm nguyện, đắc đạo thăng thiên và một mình giành chiến thắng trò chơi!`
        };
      }
    }

    if (!gameEndResult) {
      const winResult = checkGameEnd(updatedPlayers, { wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers }, this.roundNumber);
      if (winResult.isEnded) gameEndResult = winResult;
    }

    const newGame = this.clone({
      players: updatedPlayers,
      isNight: false,
      activeTab: 'day',
      nightState: nextNightState,
      nightLogs: logs,
      gameEndResult: gameEndResult || this.gameEndResult,
      isVillageCursed,
      wolfCanKillDouble,
      lynchedTodayPlayerId: null,
      currentNightStepIdx: 0
    });

    return {
      game: newGame,
      killedPlayerIds: rawResult.killedPlayerIds,
      logs,
      deadSheriff,
      hunterTrigger,
      avengerTrigger,
      rustySwordKnight: rawResult.rustySwordKnight || null,
      transformedShadows,
      transformedWildChildren,
      elderKilledByWitch: rawResult.elderKilledByWitch,
      killedWolfPup: Boolean(killedWolfPup),
      wolfCanKillDouble,
      gameEndResult
    };
  }

  /**
   * Xử lý biểu quyết treo cổ người chơi ban ngày
   */
  lynchPlayer(playerId, options = {}) {
    const { cardStolenByServant = false } = options;
    const target = this.getPlayer(playerId);
    if (!target || !target.isAlive) {
      return { success: false, reason: 'Người chơi không tồn tại hoặc đã qua đời' };
    }

    const targetRole = cardStolenByServant ? null : target.getRole();

    // 1. Thiên Sứ (Angel) bị treo cổ Ngày 1 -> Thắng ngay lập tức
    if (targetRole?.id === 'thien-su' && this.roundNumber === 1) {
      const deadTarget = target.kill('Được dân làng biểu quyết đưa lên giàn treo cổ Ngày 1 đúng như tâm nguyện', `Ngày ${this.roundNumber}`);
      const updatedPlayers = this.players.map(p => p.id === playerId ? deadTarget : p);
      const gameEndResult = {
        isEnded: true,
        winner: 'Angel',
        winnerTitle: 'Thiên Sứ Chiến Thắng! 🪽',
        teamCode: '3',
        description: `${target.name} (Thiên Sứ) đã bị dân làng treo cổ vào ngày đầu tiên đúng như tâm nguyện, đắc đạo thăng thiên và giành chiến thắng trò chơi!`
      };
      return {
        success: true,
        isIdiotWin: false,
        isAngelWin: true,
        gameEndResult,
        game: this.clone({ players: updatedPlayers, lynchedTodayPlayerId: playerId, gameEndResult })
      };
    }

    // 2. Thằng Ngốc (Idiot / Tanner) bị treo cổ -> Thắng luôn theo User Rule!
    if (targetRole?.id === 'thang-ngoc') {
      const updatedPlayers = this.players.map(p => {
        if (p.id === playerId) {
          return p.clone({
            isAlive: true,
            deathReason: 'Bị dân làng treo cổ và đạt mục tiêu chiến thắng ván đấu!',
            deathPhase: `Ngày ${this.roundNumber}`
          });
        }
        return p;
      });

      const idiotWinResult = {
        isEnded: true,
        winner: 'Idiot',
        winnerTitle: 'Thằng Ngố Đơn Độc Chiến Thắng! 🃏',
        teamCode: '3',
        description: `${target.name} (Thằng Ngố) đã thành công lừa toàn bộ dân làng biểu quyết treo cổ mình và một mình giành chiến thắng chung cuộc!`
      };

      return {
        success: true,
        isIdiotWin: true,
        isAngelWin: false,
        gameEndResult: idiotWinResult,
        game: this.clone({ players: updatedPlayers, lynchedTodayPlayerId: playerId, gameEndResult: idiotWinResult })
      };
    }

    // 3. Già Làng (Elder) bị Dân Làng treo cổ -> Lời Nguyền Già Làng giáng xuống
    let isVillageCursed = this.isVillageCursed;
    let elderCurseTriggered = false;
    if (targetRole?.id === 'gia-lang') {
      isVillageCursed = true;
      elderCurseTriggered = true;
    }

    // 4. Sói Con (Wolf Pup) hoặc Sói Anh bị treo cổ -> Đêm tới bầy Sói cắn 2 người
    let wolfCanKillDouble = this.wolfCanKillDouble;
    let wolfPupKilled = false;
    if (targetRole?.id === 'soi-con' || (targetRole?.id === 'anh-em-soi' && !target.isLittleBrother)) {
      wolfCanKillDouble = true;
      wolfPupKilled = true;
    }

    // 5. Treo cổ người chơi
    const isScapegoatLynch = targetRole?.id === 'nguoi-the-than' || targetRole?.id === 'oan-nhan';
    const deadTarget = target.kill('Bị dân làng biểu quyết treo cổ trên giàn thiêu', `Ngày ${this.roundNumber}`);
    let updatedPlayers = this.players.map(p => p.id === playerId ? deadTarget : p);
    let deadSheriff = deadTarget.isSheriff ? deadTarget : null;
    let loverPartnerDied = null;
    let hunterTrigger = null;
    let avengerTrigger = null;

    if (targetRole?.id === 'tho-san') {
      if (isVillageCursed || deadTarget.isPowerBurned) {
        hunterTrigger = null;
      } else {
        hunterTrigger = deadTarget;
      }
    }

    if (targetRole?.id === 'ke-bao-thu' && deadTarget.avengerFaction && !deadTarget.isPowerBurned) {
      avengerTrigger = deadTarget;
    }

    // 6. Cặp đôi Cupid chết chùm nếu có
    if (deadTarget.loverId) {
      const partner = updatedPlayers.find(p => p.id === deadTarget.loverId);
      if (partner && partner.isAlive) {
        const deadPartner = partner.kill(`Chết vì quá đau buồn khi người yêu (${deadTarget.name}) bị treo cổ`, `Ngày ${this.roundNumber}`);
        updatedPlayers = updatedPlayers.map(p => p.id === deadPartner.id ? deadPartner : p);
        loverPartnerDied = deadPartner;
        if (deadPartner.isSheriff) deadSheriff = deadPartner;

        // Nếu người yêu chết theo là Thợ Săn -> chỉ bắn khi bật luật hunterShootOnLoverDeath
        if (deadPartner.getRole()?.id === 'tho-san' && this.hunterShootOnLoverDeath && !isVillageCursed && !deadPartner.isPowerBurned) {
          hunterTrigger = deadPartner;
        }

        if (deadPartner.getRole()?.id === 'ke-bao-thu' && deadPartner.avengerFaction) {
          avengerTrigger = deadPartner;
        }
      }
    }

    // 7. Kiểm tra Ảnh Tử kế thừa linh hồn nếu chủ thể chết
    const shadowRes1 = this._checkShadowInheritance(updatedPlayers, deadTarget);
    updatedPlayers = shadowRes1.updatedPlayers;
    let transformedShadows = [...shadowRes1.transformedShadows];
    if (loverPartnerDied) {
      const shadowRes2 = this._checkShadowInheritance(updatedPlayers, loverPartnerDied);
      updatedPlayers = shadowRes2.updatedPlayers;
      transformedShadows.push(...shadowRes2.transformedShadows);
    }

    // 8. Kiểm tra Đứa Trẻ Hoang Dã mất Thần Tượng khi bị treo cổ
    const wcRes1 = this._checkWildChildIdolDeath(updatedPlayers, deadTarget);
    updatedPlayers = wcRes1.updatedPlayers;
    let transformedWildChildren = [...wcRes1.transformedWildChildren];
    if (loverPartnerDied) {
      const wcRes2 = this._checkWildChildIdolDeath(updatedPlayers, loverPartnerDied);
      updatedPlayers = wcRes2.updatedPlayers;
      transformedWildChildren.push(...wcRes2.transformedWildChildren);
    }

    const winResult = checkGameEnd(updatedPlayers, { wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers }, this.roundNumber);
    const gameEndResult = winResult.isEnded ? winResult : null;

    const shouldClearWildChildIdol =
      targetRole?.id === 'dua-tre-hoang-da' ||
      loverPartnerDied?.getRole()?.id === 'dua-tre-hoang-da' ||
      transformedShadows.some(s => s.inheritRoleId === 'dua-tre-hoang-da');

    const nextGame = this.clone({
      players: updatedPlayers,
      lynchedTodayPlayerId: playerId,
      isVillageCursed,
      wolfCanKillDouble,
      nightState: shouldClearWildChildIdol ? { ...this.nightState, wildChildIdolId: null } : this.nightState,
      gameEndResult: cardStolenByServant ? gameEndResult : (gameEndResult || this.gameEndResult)
    });

    return {
      success: true,
      target,
      isIdiotWin: false,
      isAngelWin: false,
      elderCurseTriggered,
      wolfPupKilled,
      wolfCanKillDouble,
      deadSheriff,
      loverPartnerDied,
      hunterTrigger,
      avengerTrigger,
      isScapegoatLynch,
      transformedShadows,
      transformedWildChildren,
      gameEndResult,
      game: nextGame
    };
  }

  /**
   * Kế thừa vai trò cho Người Đầy Tớ Tận Tụy khi có người chơi bị treo cổ
   */
  inheritServantRole(servantId, targetRoleId, options = {}) {
    const { skipWinCheck = false } = options;
    const servant = this.getPlayer(servantId);
    if (!servant || !servant.isAlive) {
      return { success: false, reason: 'Người đầy tớ không tồn tại hoặc đã qua đời' };
    }
    const role = getRole(targetRoleId);
    if (!role) {
      return { success: false, reason: 'Vai trò kế thừa không hợp lệ' };
    }
    const isWolf = role.teamCode === 'W' || (WOLF_ROLE_IDS && WOLF_ROLE_IDS.includes(targetRoleId));
    const updatedPlayers = this.players.map(p => {
      if (p.id === servantId) {
        const updated = p.clone({
          originalRoleId: p.originalRoleId || 'nguoi-day-to-tan-tuy',
          currentRoleId: targetRoleId,
          roleId: targetRoleId,
          idolId: null,
          avengerFaction: null,
          wolfdogFaction: null,
          shadowHostId: null,
          elderLives: targetRoleId === 'gia-lang' ? 2 : p.elderLives
        });
        return updated.recordHistory ? updated.recordHistory({
          phase: `Ngày ${this.roundNumber}`,
          type: 'SERVANT_INHERIT',
          title: `Người Đầy Tớ Thừa Kế: ${role.name} 🗝️`,
          detail: `Kích hoạt lòng trung thành sau vụ hành quyết Ngày ${this.roundNumber}. Kế thừa vai trò ${role.name}.`,
          fromRole: 'nguoi-day-to-tan-tuy',
          toRole: targetRoleId
        }) : updated;
      }
      return p;
    });

    const winResult = skipWinCheck ? { isEnded: false } : checkGameEnd(updatedPlayers, { wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers });
    const gameEndResult = winResult.isEnded ? winResult : null;

    const nextNightState = targetRoleId === 'dua-tre-hoang-da'
      ? { ...this.nightState, wildChildIdolId: null }
      : this.nightState;

    const nextGame = this.clone({
      players: updatedPlayers,
      nightState: nextNightState,
      gameEndResult
    });

    return {
      success: true,
      servant: updatedPlayers.find(p => p.id === servantId),
      newRole: role,
      gameEndResult,
      game: nextGame
    };
  }

  /**
   * Kẻ Báo Thù trả thù (Avenger Retaliate)
   */
  avengerRetaliate(avengerId, targetId) {
    const avenger = this.getPlayer(avengerId);
    const target = this.getPlayer(targetId);
    if (!avenger || !target || !target.isAlive) {
      return { success: false, reason: 'Kẻ Báo Thù hoặc mục tiêu không hợp lệ' };
    }

    const avengerFaction = avenger.avengerFaction; // 'V' or 'W'
    const isTargetWolf = target.isWolf();
    const isOpposite = (avengerFaction === 'V' && isTargetWolf) || (avengerFaction === 'W' && !isTargetWolf);
    let updatedPlayers = [...this.players];
    let logs = [];
    let deadTarget = null;
    let deadSheriff = null;
    let hunterTrigger = null;
    let loverPartnerDied = null;
    let transformedShadows = [];
    let transformedWildChildren = [];
    let wolfCanKillDouble = this.wolfCanKillDouble;

    if (isOpposite) {
      deadTarget = target.kill(`Bị Kẻ Báo Thù (${avenger.name}) trả thù lôi xuống mồ do thuộc phe đối nghịch`, `Ngày ${this.roundNumber}`);
      updatedPlayers = updatedPlayers.map(p => p.id === targetId ? deadTarget : p);
      logs.push(`🗡️ BÁO THÙ THÀNH CÔNG: Kẻ Báo Thù (${avenger.name}) đã chỉ điểm chính xác kẻ thù đối nghịch (${target.name} #${target.id})! Nạn nhân đã bị trừng phạt gục chết tại chỗ!`);
      if (deadTarget.isSheriff) deadSheriff = deadTarget;
      if (deadTarget.getRole()?.id === 'soi-con' || (deadTarget.getRole()?.id === 'anh-em-soi' && !deadTarget.isLittleBrother)) wolfCanKillDouble = true;
      if (deadTarget.getRole()?.id === 'tho-san' && !this.isVillageCursed && !deadTarget.isPowerBurned) hunterTrigger = deadTarget;

      // Lover cascade
      if (deadTarget.loverId) {
        const partner = updatedPlayers.find(p => p.id === deadTarget.loverId && p.isAlive);
        if (partner) {
          const deadPartner = partner.kill(`Chết vì quá đau buồn khi người yêu (${deadTarget.name}) bị Kẻ Báo Thù tiêu diệt`, `Ngày ${this.roundNumber}`);
          updatedPlayers = updatedPlayers.map(p => p.id === deadPartner.id ? deadPartner : p);
          loverPartnerDied = deadPartner;
          if (deadPartner.isSheriff) deadSheriff = deadPartner;
          if (deadPartner.getRole()?.id === 'soi-con' || (deadPartner.getRole()?.id === 'anh-em-soi' && !deadPartner.isLittleBrother)) wolfCanKillDouble = true;
          if (deadPartner.getRole()?.id === 'tho-san' && this.hunterShootOnLoverDeath && !this.isVillageCursed && !deadPartner.isPowerBurned) hunterTrigger = deadPartner;
        }
      }

      // Shadow & Wild Child
      const shadowRes = this._checkShadowInheritance(updatedPlayers, deadTarget);
      updatedPlayers = shadowRes.updatedPlayers;
      transformedShadows.push(...shadowRes.transformedShadows);

      const wcRes = this._checkWildChildIdolDeath(updatedPlayers, deadTarget);
      updatedPlayers = wcRes.updatedPlayers;
      transformedWildChildren.push(...wcRes.transformedWildChildren);

      if (loverPartnerDied) {
        const shadowResLover = this._checkShadowInheritance(updatedPlayers, loverPartnerDied);
        updatedPlayers = shadowResLover.updatedPlayers;
        transformedShadows.push(...shadowResLover.transformedShadows);

        const wcResLover = this._checkWildChildIdolDeath(updatedPlayers, loverPartnerDied);
        updatedPlayers = wcResLover.updatedPlayers;
        transformedWildChildren.push(...wcResLover.transformedWildChildren);
      }
    } else {
      logs.push(`🛡️ BÁO THÙ BẤT THÀNH: Kẻ Báo Thù (${avenger.name}) đã chỉ vào ${target.name} (#${target.id}), nhưng người này cùng phe tôn thờ nên được an toàn!`);
    }

    const winResult = checkGameEnd(updatedPlayers, { wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers }, this.roundNumber);
    const gameEndResult = winResult.isEnded ? winResult : null;

    const shouldClearWildChildIdol =
      deadTarget?.getRole()?.id === 'dua-tre-hoang-da' ||
      loverPartnerDied?.getRole()?.id === 'dua-tre-hoang-da' ||
      transformedShadows.some(s => s.inheritRoleId === 'dua-tre-hoang-da');

    const nextGame = this.clone({
      players: updatedPlayers,
      wolfCanKillDouble,
      nightState: shouldClearWildChildIdol ? { ...this.nightState, wildChildIdolId: null } : this.nightState,
      gameEndResult: gameEndResult || this.gameEndResult
    });

    return {
      success: true,
      avenger,
      target,
      isOpposite,
      killedTarget: deadTarget,
      deadSheriff,
      hunterTrigger,
      loverPartnerDied,
      transformedShadows,
      transformedWildChildren,
      logs,
      gameEndResult,
      game: nextGame
    };
  }

  /**
   * Helper kiểm tra và chuyển đổi linh hồn cho Ảnh Tử (Private)
   */
  _checkShadowInheritance(playerList, deadPlayer) {
    if (!deadPlayer) return { updatedPlayers: playerList, transformedShadows: [] };
    const transformedShadows = [];
    const updatedPlayers = playerList.map(p => {
      if (p.isAlive && (p.currentRoleId === 'anh-tu' || p.roleId === 'anh-tu') && p.shadowHostId === deadPlayer.id) {
        const inheritRoleId = deadPlayer.currentRoleId || deadPlayer.roleId || deadPlayer.originalRoleId || 'dan-lang';
        const roleObj = getRole(inheritRoleId);
        const isWolf = isWolfPlayer(deadPlayer) || roleObj?.teamCode === 'W' || (WOLF_ROLE_IDS && WOLF_ROLE_IDS.includes(inheritRoleId));
        const updated = p.clone({
          originalRoleId: 'anh-tu',
          currentRoleId: inheritRoleId,
          roleId: inheritRoleId,
          shadowHostId: null,
          inheritedFromHostId: deadPlayer.id,
          idolId: null,
          avengerFaction: null,
          wolfdogFaction: null,
          elderLives: inheritRoleId === 'gia-lang' ? 2 : p.elderLives
        });
        const recorded = updated.recordHistory ? updated.recordHistory({
          phase: this.isNight ? `Đêm ${this.roundNumber}` : `Ngày ${this.roundNumber}`,
          type: 'SHADOW_INHERIT',
          title: `Ảnh Tử Kế Thừa: ${roleObj?.name || inheritRoleId} 👻`,
          detail: `Bản thể liên kết (#${deadPlayer.id} ${deadPlayer.name}) đã tử trận. Ảnh Tử kế thừa vai trò ${roleObj?.name || inheritRoleId}${inheritRoleId === 'dua-tre-hoang-da' ? ' (đêm sau sẽ chọn Mẹ mới)' : ''}.`,
          fromRole: 'anh-tu',
          toRole: inheritRoleId
        }) : updated;
        transformedShadows.push({
          shadow: recorded,
          host: deadPlayer,
          inheritRoleId
        });
        return recorded;
      }
      return p;
    });
    return { updatedPlayers, transformedShadows };
  }

  /**
   * Helper kiểm tra và chuyển hóa Đứa Trẻ Hoang Dã khi Thần Tượng tử trận (Private)
   */
  _checkWildChildIdolDeath(playerList, deadPlayer) {
    if (!deadPlayer) return { updatedPlayers: playerList, transformedWildChildren: [] };
    const transformedWildChildren = [];
    const updatedPlayers = playerList.map(p => {
      const isInheritedWildChild = p.originalRoleId === 'anh-tu' || p.originalRoleId === 'nguoi-day-to-tan-tuy';
      const idolId = p.idolId ?? (!isInheritedWildChild ? this.nightState?.wildChildIdolId : null);
      if (p.isAlive && (p.currentRoleId === 'dua-tre-hoang-da' || p.roleId === 'dua-tre-hoang-da' || p.getRole()?.id === 'dua-tre-hoang-da') && idolId === deadPlayer.id) {
        const transformed = p.clone({
          originalRoleId: p.originalRoleId || p.currentRoleId || 'dua-tre-hoang-da',
          currentRoleId: 'soi-thuong',
          roleId: 'soi-thuong',
          isCursedWolf: true,
          curseNight: this.roundNumber
        });
        const recorded = transformed.recordHistory ? transformed.recordHistory({
          phase: this.isNight ? `Đêm ${this.roundNumber}` : `Ngày ${this.roundNumber}`,
          type: 'WILD_CHILD_TRANSFORM',
          title: 'Con Hoang Hóa Sói 🐺',
          detail: `Mẹ / Thần tượng (#${deadPlayer.id} ${deadPlayer.name}) đã qua đời. Nỗi đau mất đi người bảo hộ đánh thức bản năng thú dữ, chính thức hóa thành Ma Sói.`,
          fromRole: 'dua-tre-hoang-da',
          toRole: 'soi-thuong'
        }) : transformed;
        transformedWildChildren.push({
          wildChild: recorded,
          idol: deadPlayer
        });
        return recorded;
      }
      return p;
    });
    return { updatedPlayers, transformedWildChildren };
  }

  /**
   * Kị Sĩ Thách Đấu (Knight Duel)
   */
  knightDuel(knightId, targetId) {
    const knight = this.getPlayer(knightId);
    const target = this.getPlayer(targetId);
    if (!knight || !target || !knight.isAlive || !target.isAlive) {
      return { success: false, reason: 'Kị Sĩ hoặc mục tiêu không hợp lệ' };
    }

    const isWolf = target.isWolf();
    let updatedPlayers = [...this.players];
    let logs = [];
    let deadSheriff = null;
    let transformedShadows = [];
    let transformedWildChildren = [];
    let hunterTrigger = null;
    let avengerTrigger = null;
    let wolfCanKillDouble = this.wolfCanKillDouble;

    // Đánh dấu Kị Sĩ đã dùng lượt lật bài
    const usedKnight = knight.clone({ hasUsedKnightDuel: true });
    updatedPlayers = updatedPlayers.map(p => p.id === knightId ? usedKnight : p);

    const casualties = [];
    if (isWolf) {
      // Sói chết tại chỗ
      const deadTarget = target.kill('Bị Kị Sĩ lật bài chém chết tại chỗ vì là Ma Sói', `Ngày ${this.roundNumber}`);
      updatedPlayers = updatedPlayers.map(p => p.id === targetId ? deadTarget : p);
      casualties.push(deadTarget);
      logs.push(`⚔️ Kị Sĩ ${knight.name} lật bài thách đấu thành công: Đã chém chết Ma Sói ${target.name} (#${target.id})!`);
    } else {
      // Kị Sĩ chết vì phán đoán sai
      const deadKnight = usedKnight.kill('Chết gục tại chỗ vì phán đoán sai lầm khi thách đấu người lương thiện', `Ngày ${this.roundNumber}`);
      updatedPlayers = updatedPlayers.map(p => p.id === knightId ? deadKnight : p);
      casualties.push(deadKnight);
      logs.push(`💀 Kị Sĩ ${knight.name} thách đấu sai lầm: ${target.name} vô tội. Kị Sĩ tử trận!`);
    }

    // Cascade 1: Lovers chết chùm vì quá đau buồn
    for (const c of [...casualties]) {
      if (c.loverId) {
        const partner = updatedPlayers.find(p => p.id === c.loverId && p.isAlive);
        if (partner) {
          const deadPartner = partner.kill(`Chết vì quá đau buồn khi người yêu (${c.name}) tử trận trong trận đấu Kị Sĩ`, `Ngày ${this.roundNumber}`);
          updatedPlayers = updatedPlayers.map(p => p.id === deadPartner.id ? deadPartner : p);
          casualties.push(deadPartner);
          logs.push(`💔 ${deadPartner.name} đau đớn gục chết theo người tình ${c.name}!`);
        }
      }
    }

    // Cascade 2: Kiểm tra toàn bộ nạn nhân cho Cảnh Trưởng, Thợ Săn, Sói Con, Ảnh Tử, Đứa Trẻ Hoang Dã
    casualties.forEach(deadP => {
      if (deadP.isSheriff) deadSheriff = deadP;
      if (deadP.getRole()?.id === 'soi-con' || (deadP.getRole()?.id === 'anh-em-soi' && !deadP.isLittleBrother)) {
        wolfCanKillDouble = true;
        logs.push(`🐺 ${deadP.getRole()?.id === 'anh-em-soi' ? 'SÓI ANH' : 'SÓI CON'} (${deadP.name}) ĐÃ CHẾT! Bầy Ma Sói cuồng nộ: Đêm tiếp theo bầy Sói được cắn 2 người!`);
      }
      const isLoverHeartbreak = deadP.deathReason?.includes('người yêu');
      if (deadP.getRole()?.id === 'tho-san' && !this.isVillageCursed && !deadP.isPowerBurned && (!isLoverHeartbreak || this.hunterShootOnLoverDeath)) {
        hunterTrigger = deadP;
      }
      if ((deadP.currentRoleId === 'ke-bao-thu' || deadP.roleId === 'ke-bao-thu' || deadP.getRole()?.id === 'ke-bao-thu') && deadP.avengerFaction && !deadP.isPowerBurned) {
        avengerTrigger = deadP;
      }
      const shadowRes = this._checkShadowInheritance(updatedPlayers, deadP);
      updatedPlayers = shadowRes.updatedPlayers;
      transformedShadows.push(...shadowRes.transformedShadows);

      const wcRes = this._checkWildChildIdolDeath(updatedPlayers, deadP);
      updatedPlayers = wcRes.updatedPlayers;
      transformedWildChildren.push(...wcRes.transformedWildChildren);
      wcRes.transformedWildChildren.forEach(item => {
        logs.push(`🐺 THẦN TƯỢNG TỬ TRẬN: Thần tượng (${deadP.name}) của Đứa Trẻ Hoang Dã (${item.wildChild.name}) đã chết trong trận thách đấu! Đứa Trẻ căm phẫn hóa thành Ma Sói!`);
      });
    });

    const winResult = checkGameEnd(updatedPlayers, { wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers }, this.roundNumber);
    const gameEndResult = winResult.isEnded ? winResult : null;

    const shouldClearWildChildIdol =
      casualties.some(c => c.getRole()?.id === 'dua-tre-hoang-da') ||
      transformedShadows.some(s => s.inheritRoleId === 'dua-tre-hoang-da');

    const nextGame = this.clone({
      players: updatedPlayers,
      lynchedTodayPlayerId: isWolf ? targetId : this.lynchedTodayPlayerId,
      wolfCanKillDouble,
      nightState: shouldClearWildChildIdol ? { ...this.nightState, wildChildIdolId: null } : this.nightState,
      gameEndResult: gameEndResult || this.gameEndResult
    });

    return {
      success: true,
      knight: usedKnight,
      target,
      isWolf,
      deadSheriff,
      hunterTrigger,
      avengerTrigger,
      wolfCanKillDouble,
      transformedShadows,
      transformedWildChildren,
      logs,
      gameEndResult,
      game: nextGame
    };
  }

  /**
   * Hoàn tác biểu quyết treo cổ (Undo Lynch)
   */
  undoLynch(playerId) {
    const target = this.getPlayer(playerId);
    if (!target) return this;

    const targetRole = target.getRole();
    const wasElder = targetRole?.id === 'gia-lang' || target.originalRoleId === 'gia-lang';
    const wasWolfPup = targetRole?.id === 'soi-con' || target.originalRoleId === 'soi-con';

    const updatedPlayers = this.players.map(p => {
      // 1. Hồi sinh người bị treo, người yêu chết chùm, và nạn nhân bị Thợ Săn bắn trong chuỗi lynch ngày hôm nay
      if (
        p.id === playerId || 
        p.loverId === playerId ||
        (p.deathReason && p.deathReason.includes('Thợ Săn') && p.deathPhase === `Ngày ${this.roundNumber}`) ||
        (p.deathReason && p.deathReason.includes('Kẻ Báo Thù') && p.deathPhase === `Ngày ${this.roundNumber}`) ||
        (p.deathReason && p.deathReason.includes('đau buồn') && p.deathPhase === `Ngày ${this.roundNumber}`)
      ) {
        return p.clone({ isAlive: true, deathReason: null, deathPhase: null });
      }

      // 2. Nếu Đứa Trẻ Hoang Dã (kể cả kế thừa từ Ảnh Tử / Người Hầu) đã biến thành Sói do Thần Tượng bị treo cổ ngày hôm nay -> Phục hồi lại thành Đứa Trẻ
      if (
        p.isAlive &&
        p.idolId === playerId &&
        p.isCursedWolf &&
        (p.originalRoleId === 'dua-tre-hoang-da' || p.originalRoleId === 'anh-tu' || p.originalRoleId === 'nguoi-day-to-tan-tuy') &&
        p.curseNight === this.roundNumber
      ) {
        return p.clone({
          currentRoleId: 'dua-tre-hoang-da',
          roleId: 'dua-tre-hoang-da',
          originalRoleId: p.originalRoleId === 'dua-tre-hoang-da' ? null : p.originalRoleId,
          isCursedWolf: false,
          curseNight: null
        });
      }

      // 3. Nếu Ảnh Tử đã kế thừa linh hồn người bị treo ngày hôm nay -> Hoàn trả lại Ảnh Tử
      if (
        p.isAlive &&
        (p.shadowHostId === playerId || p.inheritedFromHostId === playerId) &&
        p.originalRoleId === 'anh-tu'
      ) {
        return p.clone({
          currentRoleId: 'anh-tu',
          roleId: 'anh-tu',
          originalRoleId: null,
          shadowHostId: playerId,
          inheritedFromHostId: null,
          elderLives: undefined
        });
      }

      return p;
    });

    return this.clone({
      players: updatedPlayers,
      lynchedTodayPlayerId: null,
      isVillageCursed: wasElder ? false : this.isVillageCursed,
      wolfCanKillDouble: wasWolfPup ? false : this.wolfCanKillDouble,
      gameEndResult: null
    });
  }

  /**
   * Đánh giá điều kiện thắng cuộc
   */
  checkWinCondition(extraRules = {}) {
    return checkGameEnd(this.players, {
      wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers,
      ...extraRules
    });
  }

  /**
   * Tạo bản sao bất biến của Game Engine
   */
  clone(patch = {}) {
    return new WerewolfGame({
      ...this.toJSON(),
      ...patch,
      updatedAt: new Date().toISOString()
    });
  }

  /**
   * Xuất plain JSON để serialize lưu trữ vào localStorage và Neon DB
   */
  toJSON() {
    return {
      schemaVersion: this.schemaVersion,
      roundNumber: this.roundNumber,
      isNight: this.isNight,
      activeTab: this.activeTab,
      players: this.players.map(p => p.toJSON()),
      deckRoleIds: this.deckRoleIds,
      rolesInGameIds: this.rolesInGameIds,
      nightState: this.nightState,
      nightLogs: this.nightLogs,
      gameDiary: this.gameDiary,
      lynchedTodayPlayerId: this.lynchedTodayPlayerId,
      gameEndResult: this.gameEndResult,
      currentNightStepIdx: this.currentNightStepIdx,
      canWolvesKillTeammates: this.canWolvesKillTeammates,
      wolvesWinByEliminatingAllVillagers: this.wolvesWinByEliminatingAllVillagers,
      hunterShootOnLoverDeath: this.hunterShootOnLoverDeath,
      isVillageCursed: this.isVillageCursed,
      wolfCanKillDouble: this.wolfCanKillDouble,
      scapegoatBannedVoterIds: this.scapegoatBannedVoterIds,
      scapegoatBannedRound: this.scapegoatBannedRound,
      updatedAt: this.updatedAt
    };
  }

  /**
   * Tái tạo WerewolfGame instance từ plain object trong cache hoặc Neon DB
   */
  static fromJSON(raw = {}) {
    return new WerewolfGame(raw);
  }
}
