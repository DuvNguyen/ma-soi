/**
 * Shared pure helpers for updating Player instances or plain player objects consistently.
 */

/**
 * Append a transformation/event entry to a player's roleHistory without mutating the original array.
 * @param {object} player
 * @param {object} entry
 * @returns {object}
 */
export function appendRoleHistory(player, entry) {
  if (!player || !entry) return player;
  if (typeof player.recordHistory === 'function') {
    return player.recordHistory(entry);
  }
  const existing = Array.isArray(player.roleHistory) ? player.roleHistory : [];
  return {
    ...player,
    roleHistory: [...existing, { timestamp: Date.now(), ...entry }]
  };
}

/**
 * Update a Player instance or plain player object with a patch and optional roleHistory entry.
 * @param {object} player
 * @param {object} patch
 * @param {object|null} [historyEntry]
 * @returns {object}
 */
export function updatePlayerState(player, patch = {}, historyEntry = null) {
  if (!player) return player;
  const updated = typeof player.clone === 'function'
    ? player.clone(patch)
    : { ...player, ...patch };
  return historyEntry ? appendRoleHistory(updated, historyEntry) : updated;
}

/**
 * Mutate a plain player object in-place during resolveNightPhase to transform them into a Werewolf.
 * Preserves originalRoleId and records the transformation in roleHistory.
 * @param {object} target
 * @param {number} roundNumber
 * @param {object} historyEntry
 */
export function transformToCursedWolfInPlace(target, roundNumber, historyEntry) {
  const oldRoleId = target.currentRoleId || target.roleId;
  target.originalRoleId = target.originalRoleId || oldRoleId;
  target.isCursedWolf = true;
  target.curseNight = roundNumber;
  target.currentRoleId = 'soi-thuong';
  target.roleId = 'soi-thuong';
  delete target.role;
  delete target.originalRole;
  target.roleHistory = Array.isArray(target.roleHistory) ? target.roleHistory : [];
  target.roleHistory.push({
    timestamp: Date.now(),
    phase: `Đêm ${roundNumber}`,
    fromRole: oldRoleId,
    toRole: 'soi-thuong',
    ...historyEntry
  });
}
