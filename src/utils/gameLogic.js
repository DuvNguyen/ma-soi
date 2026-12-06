/**
 * Game logic engine for Werewolf GM
 */

import { getRole, getPlayerRole, getPlayerOriginalRole, isWolfPlayer, getPlayerFactionType, isHostileThirdParty, FACTION_TYPES } from './roleUtils.js';
import { transformToCursedWolfInPlace } from './playerHelpers.js';

function consumeElderLifeInPlace(target, roundNumber, attackerLabel) {
  target.elderLives = (target.elderLives ?? 2) - 1;
  target.roleHistory = Array.isArray(target.roleHistory) ? target.roleHistory : [];
  target.roleHistory.push({
    phase: `Đêm ${roundNumber}`,
    timestamp: Date.now(),
    type: 'ELDER_LOST_LIFE',
    title: 'Già Làng Mất 1 Mạng 🛡️',
    detail: `Bị ${attackerLabel} trong Đêm ${roundNumber}. Nhờ có 2 sinh mệnh nên kiên cường sống sót (còn 1 mạng).`,
    fromRole: 'gia-lang',
    toRole: 'gia-lang'
  });
}

export function checkGameEnd(players, extraRules = {}, roundNumber = 1) {
  const alivePlayers = players.filter(p => p.isAlive);
  
  // 0. Special case: All players died simultaneously (Draw / Tie)
  if (alivePlayers.length === 0) {
    return {
      isEnded: true,
      winner: 'Draw',
      winnerTitle: 'Cả Làng Diệt Vong (Hòa Cờ)! 🪦',
      teamCode: '?',
      description: 'Không một ai sống sót sau cuộc tàn sát đẫm máu. Ngôi làng chìm trong bóng tối vĩnh hằng!'
    };
  }

  // Count teams
  let aliveWolves = 0;
  let aliveVillagers = 0;
  let aliveThirdParty = 0;
  let totalWolves = 0;
  let hasCouple = false;
  let couplePlayers = [];

  players.forEach(p => {
    if (isWolfPlayer(p)) {
      totalWolves++;
    }
  });

  alivePlayers.forEach(p => {
    // Check couple
    if (p.loverId) {
      const partner = players.find(x => x.id === p.loverId);
      if (partner && partner.isAlive) {
        hasCouple = true;
        if (!couplePlayers.some(c => c.id === p.id)) {
          couplePlayers.push(p);
        }
      }
    }

    const factionType = getPlayerFactionType(p, roundNumber);
    if (factionType === FACTION_TYPES.WEREWOLF) {
      aliveWolves++;
    } else if (factionType === FACTION_TYPES.HOSTILE_THIRD_PARTY) {
      aliveThirdParty++;
    } else {
      // village hoặc neutral_objective (không cản trở Làng thắng khi Sói chết)
      aliveVillagers++;
    }
  });

  // 1. Special 3rd party: Pied Piper (Người Thổi Sáo)
  const piedPiper = alivePlayers.find(p => getPlayerRole(p)?.id === 'nguoi-thoi-sao');
  if (piedPiper) {
    const others = alivePlayers.filter(p => p.id !== piedPiper.id);
    if (others.length > 0 && others.every(p => p.isHypnotized)) {
      return {
        isEnded: true,
        winner: 'Pied Piper',
        winnerTitle: 'Người Thổi Sáo Chiến Thắng!',
        teamCode: '3',
        description: 'Tất cả người chơi còn sống đều đã bị mê hoặc bởi tiếng sáo kỳ diệu!'
      };
    }
  }

  // 2. Special 3rd party: Surviving Couple (Cặp đôi sống sót cuối cùng)
  if (couplePlayers.length === 2 && alivePlayers.length === 2) {
    const p1 = couplePlayers[0];
    const p2 = couplePlayers[1];
    const p1Role = getPlayerRole(p1);
    const p2Role = getPlayerRole(p2);
    return {
      isEnded: true,
      winner: 'Lovers',
      winnerTitle: 'Cặp Đôi Tình Yêu Chiến Thắng! 💘',
      teamCode: '3',
      description: `${p1.name} (${p1Role?.name || 'Chưa rõ'}) và ${p2.name} (${p2Role?.name || 'Chưa rõ'}) là hai người duy nhất sống sót bảo vệ tình yêu đến cùng!`
    };
  }

  // 3. Special 3rd party: White Werewolf (Sói Trắng)
  const whiteWolf = alivePlayers.find(p => getPlayerRole(p)?.id === 'soi-trang');
  if (whiteWolf && alivePlayers.length === 1) {
    return {
      isEnded: true,
      winner: 'White Werewolf',
      winnerTitle: 'Sói Trắng Độc Chiếm Ngôi Làng! 🐺👑',
      teamCode: '3',
      description: 'Sói Trắng là kẻ duy nhất sống sót sau khi thanh trừng cả Dân Làng lẫn bầy Ma Sói!'
    };
  }

  // 3.1. Special 3rd party: Bất kỳ người chơi Phe Thứ Ba Thù Địch nào là người duy nhất sống sót (Sát Thủ, v.v.)
  if (alivePlayers.length === 1 && aliveThirdParty === 1) {
    const solo = alivePlayers[0];
    if (isHostileThirdParty(solo, roundNumber)) {
      const soloRole = getPlayerRole(solo);
      return {
        isEnded: true,
        winner: soloRole?.name || 'Third Party',
        winnerTitle: `${soloRole?.name || 'Phe Thứ 3'} Đơn Độc Chiến Thắng! 👑`,
        teamCode: '3',
        description: `${solo.name} (${soloRole?.name || 'Phe Thứ 3'}) là kẻ duy nhất sống sót vượt qua mọi thế lực trong làng!`
      };
    }
  }

  // 3.2. Special 3rd party: Cult Leader (Thành Viên Giáo Phái)
  const cultLeader = alivePlayers.find(p => getPlayerRole(p)?.id === 'thanh-vien-giao-phai');
  if (cultLeader && cultLeader.isAlive && cultLeader.cultGroup) {
    const opposingGroupAlive = alivePlayers.filter(p => p.cultGroup && p.cultGroup !== cultLeader.cultGroup);
    const nonCultAlive = alivePlayers.filter(p => !p.cultGroup && p.id !== cultLeader.id);
    if (opposingGroupAlive.length === 0 && nonCultAlive.length === 0) {
      return {
        isEnded: true,
        winner: 'Cult Leader',
        winnerTitle: 'Thành Viên Giáo Phái Chiến Thắng! 🔮',
        teamCode: '3',
        description: `Toàn bộ thành viên thuộc phái đối lập đã bị tiêu diệt sạch. Giáo phái của ${cultLeader.name} đã hoàn toàn thống trị ngôi làng!`
      };
    }
  }

  // Nếu Sói Trắng còn sống và tất cả Dân Làng đã chết, nhưng vẫn còn Ma Sói thường:
  // Ván đấu PHẢI TIẾP TỤC để Sói Trắng và Sói thường thanh trừng lẫn nhau!
  const hasOtherWolves = alivePlayers.some(p => isWolfPlayer(p) && getPlayerRole(p)?.id !== 'soi-trang');
  if (whiteWolf && hasOtherWolves && aliveVillagers === 0) {
    return {
      isEnded: false,
      aliveWolves,
      aliveVillagers,
      aliveThirdParty,
      totalAlive: alivePlayers.length
    };
  }

  // 4. Werewolves win:
  // - Luật gốc (wolvesWinByEliminatingAllVillagers): Sói thắng khi loại hết phe Dân & Phe 3 (nonWolves === 0)
  // - Mặc định: Số Sói >= Số người đối địch (Dân + Phe 3) VÀ không còn Sói Trắng tranh chấp
  const nonWolves = aliveVillagers + aliveThirdParty;
  const wolvesWinCondition = extraRules?.wolvesWinByEliminatingAllVillagers
    ? nonWolves === 0
    : aliveWolves >= nonWolves;
  if (!whiteWolf && aliveWolves > 0 && wolvesWinCondition) {
    return {
      isEnded: true,
      winner: 'Werewolves',
      winnerTitle: 'Phe Ma Sói Chiến Thắng!',
      teamCode: 'W',
      description: extraRules?.wolvesWinByEliminatingAllVillagers
        ? 'Toàn bộ phe Dân Làng và các thế lực đối địch đã bị tiêu diệt sạch!'
        : `Số Ma Sói (${aliveWolves}) đã áp đảo hoặc bằng toàn bộ phe đối địch (${nonWolves}).`
    };
  }

  // 5. Villagers win: Có Ma Sói trong ván, toàn bộ Ma Sói đã bị tiêu diệt, còn ít nhất 1 dân sống VÀ không còn Phe 3 đối địch
  if (totalWolves > 0 && aliveWolves === 0 && aliveVillagers > 0 && aliveThirdParty === 0) {
    return {
      isEnded: true,
      winner: 'Villagers',
      winnerTitle: 'Phe Dân Làng Chiến Thắng! 🏆',
      teamCode: 'V',
      description: 'Toàn bộ Ma Sói độc ác và các thế lực thù địch đã bị thanh trừng sạch!'
    };
  }

  // Game continues
  return {
    isEnded: false,
    aliveWolves,
    aliveVillagers,
    aliveThirdParty,
    totalAlive: alivePlayers.length,
    waitingForThirdPartyElimination: aliveWolves === 0 && aliveThirdParty > 0
  };
}

/**
 * Resolve Night Phase kills and protections
 */
export function resolveNightPhase(players, nightActions, roundNumber) {
  let updatedPlayers = players.map(p => ({ ...p }));
  let killedPlayerIds = new Set();
  let killedByWolfIds = new Set();
  let killedByOtherIds = new Set();
  let deathReasons = {};
  let logs = [];
  let refundWitchHeal = false;
  let elderKilledByWitch = false;
  let rustySwordKnight = null;

    const {
      wolfTargetId,
      wolfTargetId2,
      bigBadWolfTargetId,
      protectedPlayerId,
      witchSaved,
      witchPoisonTargetId,
      whiteWolfVictimId,
      isCursedInfect,
      lastCursedVictimId,
      hypnotistTargetId,
      fireWolfTargetId,
      littleGirlCaughtId,
      silencedPlayerId,
      moonPriestessSkipped,
      isVillageCursed = false
    } = nightActions;

    const isSilencedByMoon = (roleId) => {
      if (!silencedPlayerId || moonPriestessSkipped || roleId === 'bao-ve') return false;
      const holder = updatedPlayers.find(p => p.isAlive && ((p.currentRoleId || p.roleId) === roleId || getPlayerRole(p)?.id === roleId));
      return Boolean(holder && holder.id === silencedPlayerId);
    };

    const isPowerBurnedRole = (roleId) => {
      const holder = updatedPlayers.find(p => p.isAlive && ((p.currentRoleId || p.roleId) === roleId || getPlayerRole(p)?.id === roleId));
      return Boolean(holder && holder.isPowerBurned);
    };

    const isRoleBlocked = (roleId) => isSilencedByMoon(roleId) || isPowerBurnedRole(roleId);

  // 0. Process Immediate Cursed Wolf Infection if occurred in current round
  if (lastCursedVictimId) {
    const cursedTarget = updatedPlayers.find(p => p.id === lastCursedVictimId);
    if (cursedTarget) {
      const origRole = getPlayerOriginalRole(cursedTarget);
      logs.push(`🔮 SÓI NGUYỀN ĐÃ LÂY NHIỄM: ${cursedTarget.name} (vốn giữ vai ${origRole?.name || 'Chưa lộ vai'}) không bị cắn chết mà đã được Sói Nguyền lây nhiễm, gia nhập bầy Ma Sói của làng!`);
    }
  }

  // 0.1 Process Rusty Sword Poison from previous night
  updatedPlayers.forEach(p => {
    if (p.isAlive && p.poisonedByRustySword && roundNumber >= (p.rustySwordPoisonRound || 1)) {
      killedPlayerIds.add(p.id);
      deathReasons[p.id] = 'Chết vì vết thương nhiễm trùng từ thanh kiếm gỉ của Hiệp Sĩ';
      logs.push(`🗡️ VẾT THƯƠNG PHÁT TÁC: Ma Sói ${p.name} (#${p.id}) đã gục chết trong đêm do nhát chém gỉ sét của Hiệp Sĩ từ trước!`);
      p.poisonedByRustySword = false;
    }
  });

  // 0.2 Process Fire Werewolf (Sói Lửa) Burn
  if (fireWolfTargetId && !isSilencedByMoon('soi-lua')) {
    const burnedTarget = updatedPlayers.find(p => p.id === fireWolfTargetId);
    if (burnedTarget) {
      burnedTarget.isPowerBurned = true;
      const bRole = getPlayerRole(burnedTarget);
      logs.push(`🔥 SÓI LỬA THIÊU RỤI: ${burnedTarget.name} (#${burnedTarget.id}, vai ${bRole?.name || 'Chưa rõ'}) đã bị Sói Lửa thiêu rụi vĩnh viễn năng lực đặc biệt!`);
    }
  }

  // 0.3 Process Little Girl (Cô Bé) Caught Peeking
  if (littleGirlCaughtId) {
    const littleGirl = updatedPlayers.find(p => p.id === littleGirlCaughtId && p.isAlive);
    if (littleGirl) {
      killedPlayerIds.add(littleGirl.id);
      deathReasons[littleGirl.id] = 'Bị bầy Ma Sói bắt quả tang khi đang hé mắt nhìn trộm trong đêm';
      logs.push(`👀💀 CÔ BÉ BỊ BẮT QUẢ TANG: Cô Bé (${littleGirl.name} #${littleGirl.id}) đã bị bầy Ma Sói phát hiện khi đang nhìn trộm và bị xé xác tại chỗ!`);
    }
  }

  // Helper to process wolf bite on a target
  const processWolfBite = (targetId, isSecondTarget = false) => {
    // Không còn con Ma Sói nào sống sót -> Bầy Sói không thể cắn người
    const livingWolves = updatedPlayers.filter(p => p.isAlive && isWolfPlayer(p));
    if (livingWolves.length === 0) return;

    const target = updatedPlayers.find(p => p.id === targetId);
    if (!target || !target.isAlive) return;

    const isProtected = !isVillageCursed && !isPowerBurnedRole('bao-ve') && protectedPlayerId === target.id;
    const isWitchSilenced = isRoleBlocked('phu-thuy');
    const isSavedByWitch = !isVillageCursed && !isWitchSilenced && !isSecondTarget && witchSaved;

    // RULE CONFLICT FIX #3: Nếu cả Bảo Vệ và Phù Thủy cùng cứu 1 người, Bảo Vệ đỡ đòn thành công -> hoàn trả bình cứu cho Phù Thủy
    if (isProtected && isSavedByWitch) {
      refundWitchHeal = true;
      logs.push(`🛡️ ${target.name} bị Ma Sói tấn công nhưng đã được BẢO VỆ che chở an toàn! Phù Thủy không bị tiêu hao bình cứu (đã hoàn trả lại bình thần dược)!`);
      return;
    }

    if (isProtected || isSavedByWitch) {
      let reason = isProtected ? 'được Bảo Vệ che chở' : 'được Phù Thủy dùng bình thần dược cứu sống';
      logs.push(`${target.name} bị Ma Sói tấn công nhưng may mắn ${reason}!`);
      return;
    }

    const targetRole = getPlayerRole(target);

    if (isCursedInfect && !isSecondTarget) {
      // Già Làng có 2 mạng chống Sói: cú cắn đầu tiên chỉ mất 1 mạng, không bị lây nhiễm
      if (targetRole?.id === 'gia-lang' && (target.elderLives ?? 2) > 1) {
        consumeElderLifeInPlace(target, roundNumber, 'Sói Nguyền tấn công');
        logs.push(`Già Làng ${target.name} bị Sói Nguyền tấn công nhưng đã kiên cường chống cự nhờ mạng sống thứ nhất (Còn 1 mạng)!`);
        return;
      }

      // SÓI NGUYỀN (NGƯỜI CHA CỦA SÓI) ĐỒNG HÓA LÂY NHIỄM
      transformToCursedWolfInPlace(target, roundNumber, {
        type: 'CURSED_WOLF_INFECT',
        title: 'Bị Sói Nguyền Lây Nhiễm 🔮',
        detail: `Bị Sói Nguyền đồng hóa trong Đêm ${roundNumber}, chuyển hóa thành Ma Sói.`
      });
      const origRole = getPlayerOriginalRole(target);
      logs.push(`🔮 SÓI NGUYỀN ĐÃ LÂY NHIỄM: ${target.name} (vốn giữ vai ${origRole?.name || 'Chưa lộ vai'}) không bị cắn chết mà đã được Sói Nguyền lây nhiễm, trở thành Ma Sói mới của làng!`);
      return;
    }

    // THẦY THÔI MIÊN THẾ MẠNG: Nếu Thầy Thôi Miên bị cắn chết, bùa mê chuyển sang mục tiêu bị thôi miên chết thay
    if ((targetRole?.id === 'thay-thoi-mien' || target.currentRoleId === 'thay-thoi-mien' || target.roleId === 'thay-thoi-mien') && !isVillageCursed && !isRoleBlocked('thay-thoi-mien')) {
      const scapegoat = hypnotistTargetId ? updatedPlayers.find(p => p.id === hypnotistTargetId && p.isAlive && p.id !== target.id) : null;
      if (scapegoat) {
        killedPlayerIds.add(scapegoat.id);
        deathReasons[scapegoat.id] = `Chết thay cho Thầy Thôi Miên (${target.name}) do bị trúng thuật thôi miên`;
        logs.push(`🛡️ THẾ MẠNG THÔI MIÊN: Thầy Thôi Miên (${target.name} #${target.id}) bị Ma Sói cắn nhưng bùa mê đã chuyển hướng sang ${scapegoat.name} (#${scapegoat.id}) chết thay!`);

        const scapegoatRole = getPlayerRole(scapegoat);
        if (scapegoatRole?.id === 'hiep-si-kiem-gi' && !isVillageCursed && !scapegoat.isPowerBurned) {
          rustySwordKnight = { id: scapegoat.id, name: scapegoat.name };
          logs.push(`🗡️ KIẾM GỈ KÍCH HOẠT: Hiệp Sĩ Kiếm Gỉ (${scapegoat.name} #${scapegoat.id}) chết thay cho Thầy Thôi Miên! Quản trò chọn con Sói gần nhất bên trái để nhiễm độc (chết vào đêm kế tiếp).`);
        }
        return;
      }
    }

    // Check Elder (Già Làng - 2 lives against wolves)
    if (targetRole?.id === 'gia-lang' && (target.elderLives ?? 2) > 1) {
      consumeElderLifeInPlace(target, roundNumber, 'Ma Sói cắn');
      logs.push(`Già Làng ${target.name} bị Ma Sói cắn nhưng đã kiên cường sống sót nhờ mạng sống thứ nhất (Còn 1 mạng)!`);
    } else if (targetRole?.id === 'nua-nguoi-nua-soi' || target.currentRoleId === 'nua-nguoi-nua-soi' || target.roleId === 'nua-nguoi-nua-soi') {
      transformToCursedWolfInPlace(target, roundNumber, {
        type: 'HALF_WOLF_AWAKEN',
        title: 'Bán Sói Thức Tỉnh 🐺',
        detail: `Bị bầy Ma Sói cắn trong Đêm ${roundNumber}. Vết cắn đánh thức dòng máu Sói ngủ sâu, không tử vong mà chính thức gia nhập bầy Ma Sói.`
      });
      logs.push(`🐺 BÁN SÓI THỨC TỈNH: ${target.name} (Nửa Người Nửa Sói) bị Ma Sói cắn trong đêm không chết mà đã chính thức thức tỉnh gen Sói, gia nhập đàn Ma Sói của làng!`);
    } else {
      killedPlayerIds.add(target.id);
      killedByWolfIds.add(target.id);
      deathReasons[target.id] = isSecondTarget 
        ? 'Bị Ma Sói cuồng nộ (Sói Con chết) cắn chết trong đêm'
        : 'Bị Ma Sói cắn chết trong đêm';

      // Hiệp Sĩ Kiếm Gỉ: Kích hoạt để Quản trò chọn thủ công con Ma Sói gần nhất bên trái
      if (targetRole?.id === 'hiep-si-kiem-gi' && !isVillageCursed && !target.isPowerBurned) {
        rustySwordKnight = { id: target.id, name: target.name };
        logs.push(`🗡️ KIẾM GỈ KÍCH HOẠT: Hiệp Sĩ Kiếm Gỉ (${target.name} #${target.id}) bị Sói cắn chết! Quản trò chọn con Sói gần nhất bên trái để nhiễm độc (chết vào đêm kế tiếp).`);
      }
    }
  };

  // 1. Process Primary Werewolf Kill (có tính đến sự thao túng của Người Múa Rối)
  const effectiveWolfTargetId = (!isVillageCursed && !isRoleBlocked('nguoi-mua-roi') && nightActions.puppeteerTargetId) || wolfTargetId;
  if (!isVillageCursed && !isRoleBlocked('nguoi-mua-roi') && nightActions.puppeteerTargetId) {
    logs.push(`🎭 RỐI THAO TÚNG: Người Múa Rối đã điều khiển tâm trí, buộc bầy Sói phải chuyển mục tiêu săn mồi!`);
  }
  if (effectiveWolfTargetId) {
    processWolfBite(effectiveWolfTargetId, false);
  }

  // 1.1 Process Secondary Werewolf Kill (RULE CONFLICT FIX #4: Khi Sói Con chết đêm trước)
  if (wolfTargetId2 && wolfTargetId2 !== effectiveWolfTargetId) {
    processWolfBite(wolfTargetId2, true);
  }

  // 1.2 Process Big Bad Wolf (Sói Lớn Xấu Xa) Extra Bite
  const bigBadWolfPlayer = updatedPlayers.find(p => p.isAlive && (p.currentRoleId || p.roleId) === 'soi-lon-xau-xa');
  const deadWolves = updatedPlayers.filter(p => !p.isAlive && isWolfPlayer(p));
  const canBigBadWolfBite = Boolean(bigBadWolfPlayer && bigBadWolfPlayer.isAlive && deadWolves.length === 0);

  if (canBigBadWolfBite && !isSilencedByMoon('soi-lon-xau-xa') && bigBadWolfTargetId && bigBadWolfTargetId !== effectiveWolfTargetId && bigBadWolfTargetId !== wolfTargetId2) {
    const bbTarget = updatedPlayers.find(p => p.id === bigBadWolfTargetId);
    if (bbTarget && bbTarget.isAlive) {
      const isProtected = !isVillageCursed && !isPowerBurnedRole('bao-ve') && protectedPlayerId === bbTarget.id;
      if (isProtected) {
        logs.push(`🛡️ ${bbTarget.name} bị Sói Lớn Xấu Xa cắn thêm nhưng đã được BẢO VỆ che chở an toàn!`);
      } else {
        const targetRole = getPlayerRole(bbTarget);
        const scapegoat = ((targetRole?.id === 'thay-thoi-mien' || bbTarget.currentRoleId === 'thay-thoi-mien' || bbTarget.roleId === 'thay-thoi-mien') && !isVillageCursed && !isRoleBlocked('thay-thoi-mien') && hypnotistTargetId)
          ? updatedPlayers.find(p => p.id === hypnotistTargetId && p.isAlive && p.id !== bbTarget.id)
          : null;

        if (scapegoat) {
          killedPlayerIds.add(scapegoat.id);
          deathReasons[scapegoat.id] = `Chết thay cho Thầy Thôi Miên (${bbTarget.name}) do bị trúng thuật thôi miên`;
          logs.push(`🛡️ THẾ MẠNG THÔI MIÊN: Thầy Thôi Miên (${bbTarget.name} #${bbTarget.id}) bị Sói Lớn Xấu Xa cắn nhưng bùa mê đã chuyển hướng sang ${scapegoat.name} (#${scapegoat.id}) chết thay!`);
        } else if (targetRole?.id === 'gia-lang' && (bbTarget.elderLives ?? 2) > 1) {
          consumeElderLifeInPlace(bbTarget, roundNumber, 'Sói Lớn Xấu Xa cắn');
          logs.push(`Già Làng ${bbTarget.name} bị Sói Lớn Xấu Xa cắn nhưng sống sót nhờ mạng sống thứ nhất (Còn 1 mạng)!`);
        } else if (targetRole?.id === 'nua-nguoi-nua-soi' || bbTarget.currentRoleId === 'nua-nguoi-nua-soi' || bbTarget.roleId === 'nua-nguoi-nua-soi') {
          transformToCursedWolfInPlace(bbTarget, roundNumber, {
            type: 'HALF_WOLF_AWAKEN',
            title: 'Bán Sói Thức Tỉnh 🐺',
            detail: `Bị Sói Lớn Xấu Xa cắn trong Đêm ${roundNumber}, thức tỉnh gen Sói và gia nhập phe Sói.`
          });
          logs.push(`🐺 BÁN SÓI THỨC TỈNH: ${bbTarget.name} bị Sói Lớn Xấu Xa cắn và đã thức tỉnh gen Sói, gia nhập phe Sói!`);
        } else {
          killedPlayerIds.add(bbTarget.id);
          killedByWolfIds.add(bbTarget.id);
          deathReasons[bbTarget.id] = 'Bị Sói Lớn Xấu Xa cắn chết trong đêm';
          logs.push(`🐺💀 SÓI LỚN XẤU XA RA TAY: ${bbTarget.name} (#${bbTarget.id}) đã bị Sói Lớn Xấu Xa cắn chết trong lượt săn đêm bổ sung!`);
        }
      }
    }
  }

  // 2. Process Witch Poison
  if (witchPoisonTargetId && !isVillageCursed && !isRoleBlocked('phu-thuy')) {
    const poisonTarget = updatedPlayers.find(p => p.id === witchPoisonTargetId);
    if (poisonTarget && poisonTarget.isAlive) {
      killedPlayerIds.add(poisonTarget.id);
      deathReasons[poisonTarget.id] = 'Bị Phù Thủy đầu độc chết trong đêm';
      logs.push(`${poisonTarget.name} đã bị Phù Thủy sử dụng bình thuốc độc tiêu diệt!`);
      
      // RULE CONFLICT FIX #2: Nếu Già Làng chết do độc Phù Thủy (phe Dân)
      const poisonRole = getPlayerRole(poisonTarget);
      if (poisonRole?.id === 'gia-lang') {
        elderKilledByWitch = true;
      }
    }
  }

  // 2.1 Process White Werewolf Kill (Sói Trắng giết đồng bọn cứ 2 đêm 1 lần)
  if (whiteWolfVictimId && !isSilencedByMoon('soi-trang')) {
    const whiteWolfTarget = updatedPlayers.find(p => p.id === whiteWolfVictimId);
    if (whiteWolfTarget && whiteWolfTarget.isAlive) {
      killedPlayerIds.add(whiteWolfTarget.id);
      killedByOtherIds.add(whiteWolfTarget.id);
      deathReasons[whiteWolfTarget.id] = 'Bị Sói Trắng bí mật sát hại trong đêm để độc chiếm ngôi làng';
      logs.push(`🐺 SÓI TRẮNG TÀN SÁT: Sói Trắng đã bí mật xé xác Ma Sói ${whiteWolfTarget.name} (#${whiteWolfTarget.id}) trong đêm!`);
    }
  }

  // 2.2 Process Assassin (Sát Thủ) Kill
  const { assassinTargetId, assassinSkipped } = nightActions;
  if (assassinTargetId && !assassinSkipped && !isSilencedByMoon('sat-thu')) {
    const assassinTarget = updatedPlayers.find(p => p.id === assassinTargetId);
    if (assassinTarget && assassinTarget.isAlive) {
      const isProtected = !isVillageCursed && !isPowerBurnedRole('bao-ve') && protectedPlayerId === assassinTarget.id;
      if (isProtected) {
        logs.push(`🛡️ ${assassinTarget.name} bị Sát Thủ ám sát nhưng đã được BẢO VỆ che chắn an toàn!`);
      } else {
        killedPlayerIds.add(assassinTarget.id);
        killedByOtherIds.add(assassinTarget.id);
        deathReasons[assassinTarget.id] = 'Bị Sát Thủ ám sát trong bóng đêm';
        logs.push(`🗡️ ÁM SÁT: ${assassinTarget.name} (#${assassinTarget.id}) đã bị Sát Thủ đâm chết trong đêm!`);
      }
    }
  }

  // 2.3 Process Pyromaniac (Kẻ Đốt Nhà) Counter-burn on Werewolves
  const { pyroTargetId, pyroSkipped } = nightActions;
  if (pyroTargetId && !pyroSkipped && !isVillageCursed && !isRoleBlocked('ke-dot-nha')) {
    const pyroTarget = updatedPlayers.find(p => p.id === pyroTargetId);
    if (pyroTarget) {
      logs.push(`🔥 HỎA HOẠN: Ngôi nhà của ${pyroTarget.name} (#${pyroTarget.id}) đã bị Kẻ Đốt Nhà tẩm dầu phóng hỏa!`);
      // Nếu ngôi nhà bị đốt chính là nạn nhân bị bầy Sói cắn đêm nay:
      if (effectiveWolfTargetId === pyroTarget.id) {
        // Tìm con Sói còn sống đầu tiên bên phải nạn nhân (theo chiều kim đồng hồ)
        const sortedAlive = [...updatedPlayers.filter(p => p.isAlive)].sort((a, b) => a.id - b.id);
        const victimIdx = sortedAlive.findIndex(p => p.id === pyroTarget.id);
        if (victimIdx !== -1) {
          const aliveWolves = sortedAlive.filter(p => isWolfPlayer(p));
          if (aliveWolves.length > 0) {
            aliveWolves.sort((a, b) => {
              const idxA = sortedAlive.findIndex(p => p.id === a.id);
              const idxB = sortedAlive.findIndex(p => p.id === b.id);
              const distA = (idxA - victimIdx + sortedAlive.length) % sortedAlive.length;
              const distB = (idxB - victimIdx + sortedAlive.length) % sortedAlive.length;
              return distA - distB;
            });
            const burnedWolf = aliveWolves[0];
            if (burnedWolf && !killedPlayerIds.has(burnedWolf.id)) {
              killedPlayerIds.add(burnedWolf.id);
              deathReasons[burnedWolf.id] = 'Bị ngọn lửa của Kẻ Đốt Nhà thiêu chết do tấn công nhầm ngôi nhà bị phóng hỏa';
              logs.push(`🔥🐺 SÓI BỊ THIÊU CHẾT: Ma Sói ${burnedWolf.name} (#${burnedWolf.id}) ngồi bên phải ngôi nhà phóng hỏa đã bị ngọn lửa bùng lên thiêu chết tại chỗ!`);
            }
            // Nạn nhân bị sói tấn công được ngọn lửa cứu mạng (trừ khi bị Phù Thủy đầu độc hoặc bị sát hại bởi nguồn khác)
            if (witchPoisonTargetId === pyroTarget.id) {
              deathReasons[pyroTarget.id] = 'Bị Phù Thủy đầu độc chết trong đêm';
              logs.push(`⚠️ Nạn nhân ${pyroTarget.name} (#${pyroTarget.id}) thoát khỏi nanh vuốt Sói nhờ ngọn lửa nhưng vẫn tử vong do trúng độc Phù Thủy!`);
            } else if (killedByOtherIds.has(pyroTarget.id)) {
              logs.push(`⚠️ Nạn nhân ${pyroTarget.name} (#${pyroTarget.id}) thoát khỏi nanh vuốt Sói nhờ ngọn lửa nhưng vẫn tử vong do bị thế lực khác ám sát!`);
            } else if (killedPlayerIds.has(pyroTarget.id)) {
              killedPlayerIds.delete(pyroTarget.id);
              delete deathReasons[pyroTarget.id];
              logs.push(`🛡️ NẠN NHÂN THOÁT CHẾT: ${pyroTarget.name} (#${pyroTarget.id}) may mắn sống sót do bầy Sói bị ngọn lửa đẩy lùi!`);
            }
          }
        }
      }
    }
  }

  // 2.4 Process Apothecary (Dược Sĩ)
  const { apothecarySleepTargetId, apothecaryCurePoison } = nightActions;
  if (apothecaryCurePoison && witchPoisonTargetId && !isVillageCursed && !isRoleBlocked('duoc-si')) {
    const alsoKilledByWolfOrOther = killedByWolfIds.has(witchPoisonTargetId) || killedByOtherIds.has(witchPoisonTargetId);
    if (!alsoKilledByWolfOrOther) {
      killedPlayerIds.delete(witchPoisonTargetId);
      delete deathReasons[witchPoisonTargetId];
    }
    if (elderKilledByWitch) {
      elderKilledByWitch = false;
    }
    const curedP = updatedPlayers.find(p => p.id === witchPoisonTargetId);
    logs.push(alsoKilledByWolfOrOther
      ? `🧪 DƯỢC SĨ GIẢI ĐỘC: Dược Sĩ đã giải độc Phù Thủy cho ${curedP?.name || `#${witchPoisonTargetId}`}, nhưng nạn nhân vẫn tử vong do bị thế lực khác sát hại trong đêm!`
      : `🧪 DƯỢC SĨ GIẢI ĐỘC: Dược Sĩ đã kịp thời dùng Bình Hồi Phục giải độc cho ${curedP?.name || `#${witchPoisonTargetId}`} thoát chết khỏi độc dược Phù Thủy!`);
  }
  if (apothecarySleepTargetId && !isVillageCursed && !isRoleBlocked('duoc-si')) {
    const sleepTarget = updatedPlayers.find(p => p.id === apothecarySleepTargetId);
    if (sleepTarget && sleepTarget.isAlive) {
      sleepTarget.isAsleepByApothecary = true;
      logs.push(`💤 THUỐC MÊ DƯỢC SĨ: ${sleepTarget.name} (#${sleepTarget.id}) đã uống phải Bình Thuốc Mê, bị cấm nói và cấm biểu quyết trong ngày hôm nay!`);
    }
  }

  // 3. Mark dead players
  killedPlayerIds.forEach(id => {
    const p = updatedPlayers.find(x => x.id === id);
    if (p) {
      p.isAlive = false;
      p.deathReason = deathReasons[id];
      p.deathPhase = `Đêm ${roundNumber}`;
    }
  });

  // 4. Cascade deaths: Lovers (Cupid)
  let loverCascade = true;
  while (loverCascade) {
    loverCascade = false;
    for (let p of updatedPlayers) {
      if (!p.isAlive && p.loverId) {
        const lover = updatedPlayers.find(x => x.id === p.loverId);
        if (lover && lover.isAlive) {
          lover.isAlive = false;
          lover.deathReason = `Chết vì quá đau buồn khi người yêu (${p.name}) qua đời`;
          lover.deathPhase = `Đêm ${roundNumber}`;
          killedPlayerIds.add(lover.id);
          logs.push(`${lover.name} đau đớn gục ngã chết theo người tình ${p.name}!`);
          loverCascade = true; // Check if lover had another link
        }
      }
    }
  }

  // 4.1. Process Pied Piper (Người Thổi Sáo) charm
  if (nightActions.piperChosenIds && Array.isArray(nightActions.piperChosenIds)) {
    nightActions.piperChosenIds.forEach(id => {
      const p = updatedPlayers.find(x => x.id === id);
      if (p && p.isAlive) {
        p.isHypnotized = true;
      }
    });
  }

  // 5. Check Wild Child (Đứa Trẻ Hoang Dã / Tarzan) idol death
  let transformedWildChildren = [];
  const globalWildChildIdolId = nightActions?.wildChildIdolId;
  updatedPlayers.forEach(p => {
    const isInheritedWildChild = p.originalRoleId === 'anh-tu' || p.originalRoleId === 'nguoi-day-to-tan-tuy';
    const idolId = p.idolId ?? (!isInheritedWildChild ? globalWildChildIdolId : null);
    if (p.isAlive && (p.currentRoleId === 'dua-tre-hoang-da' || p.roleId === 'dua-tre-hoang-da' || getPlayerRole(p)?.id === 'dua-tre-hoang-da') && idolId) {
      const idol = updatedPlayers.find(x => x.id === idolId);
      if (idol && !idol.isAlive) {
        transformToCursedWolfInPlace(p, roundNumber, {
          type: 'WILD_CHILD_TRANSFORM',
          title: 'Con Hoang Hóa Sói 🐺',
          detail: `Mẹ / Thần tượng (#${idol.id} ${idol.name}) đã qua đời trong Đêm ${roundNumber}. Nỗi đau mất đi người bảo hộ đánh thức bản năng thú dữ, chính thức hóa thành Ma Sói.`
        });
        transformedWildChildren.push({
          wildChild: p,
          idol
        });
        logs.push(`🐺 TARZAN HÓA SÓI: Thần tượng / Mẹ (${idol.name} #${idol.id}) của Con Hoang (${p.name} #${p.id}) đã qua đời trong đêm! Con Hoang nổi cơn thịnh nộ và chính thức biến thành Ma Sói!`);
      }
    }
  });

  // 6. Check Shadow (Ảnh Tử) host death
  let transformedShadows = [];
  let clearWildChildIdol = false;
  killedPlayerIds.forEach(id => {
    const deadP = updatedPlayers.find(x => x.id === id);
    if (deadP && (deadP.currentRoleId === 'dua-tre-hoang-da' || deadP.roleId === 'dua-tre-hoang-da')) {
      clearWildChildIdol = true;
    }
  });
  updatedPlayers.forEach(p => {
    if (p.isAlive && (p.currentRoleId === 'anh-tu' || p.roleId === 'anh-tu' || getPlayerRole(p)?.id === 'anh-tu') && p.shadowHostId) {
      if (killedPlayerIds.has(p.shadowHostId)) {
        const host = updatedPlayers.find(x => x.id === p.shadowHostId);
        if (host) {
          const inheritRoleId = host.currentRoleId || host.roleId || host.originalRoleId || 'dan-lang';
          p.originalRoleId = 'anh-tu';
          p.currentRoleId = inheritRoleId;
          p.roleId = inheritRoleId;
          p.shadowHostId = null;
          p.inheritedFromHostId = host.id;
          // Reset vai trò phụ thuộc chủ thể cũ để Ảnh Tử chọn lại từ đầu (Tarzan chọn Mẹ mới, Kẻ Báo Thù chọn phe mới...)
          p.idolId = null;
          p.avengerFaction = null;
          p.wolfdogFaction = null;
          if (inheritRoleId === 'gia-lang') p.elderLives = 2;
          if (inheritRoleId === 'dua-tre-hoang-da') clearWildChildIdol = true;
          delete p.role;
          delete p.originalRole;
          const newRole = getRole(inheritRoleId);
          p.roleHistory = Array.isArray(p.roleHistory) ? p.roleHistory : [];
          p.roleHistory.push({
            phase: `Đêm ${roundNumber}`,
            timestamp: Date.now(),
            type: 'SHADOW_INHERIT',
            title: `Ảnh Tử Kế Thừa: ${newRole?.name || inheritRoleId} 👻`,
            detail: `Bản thể liên kết (#${host.id} ${host.name}) đã qua đời trong Đêm ${roundNumber}. Ảnh Tử hấp thu linh hồn và trở thành ${newRole?.name || inheritRoleId}${inheritRoleId === 'dua-tre-hoang-da' ? ' (đêm sau sẽ chọn Mẹ mới)' : ''}.`,
            fromRole: 'anh-tu',
            toRole: inheritRoleId
          });
          transformedShadows.push({
            shadow: p,
            host,
            inheritRoleId
          });
          logs.push(`👻 ẢNH TỬ THỨC TỈNH: Bản thể (${host.name}) của Ảnh Tử (${p.name}) đã qua đời! Ảnh Tử hấp thu linh hồn và trở thành ${newRole?.name || inheritRoleId}!`);
        }
      }
    }
  });

  // TỔNG KẾT THƯƠNG VONG ĐẦU BẢN TIN (BẮT BUỘC IN ĐẦU TIÊN)
  const deadCount = killedPlayerIds.size;
  let summaryLog = '';
  if (deadCount === 0) {
    summaryLog = 'Đêm qua bình yên, không có ai chết!';
  } else {
    const deadListStr = Array.from(killedPlayerIds).map(id => {
      const p = updatedPlayers.find(x => x.id === id);
      return `${p?.name || 'Người chơi'} (#${id})`;
    }).join(', ');
    summaryLog = `Đêm qua có ${deadCount} người chết: ${deadListStr}.`;
  }
  logs.unshift(summaryLog);

  return {
    updatedPlayers,
    killedPlayerIds: Array.from(killedPlayerIds),
    poisonedPlayerIds: witchPoisonTargetId ? [witchPoisonTargetId] : [],
    refundWitchHeal,
    elderKilledByWitch,
    rustySwordKnight,
    transformedShadows,
    transformedWildChildren,
    clearWildChildIdol,
    logs
  };
}
