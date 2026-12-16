// G10.17–18. Read-only example for the existing client. No renderer, networking,
// save access, quest IDs or writes. The host adapts one confirmed server snapshot.
// "kind" and "where" are local labels, not new protocol messages or map IDs.
//
// accepted: membership + starter grant confirmed together. equippedOnce: confirmed
// equip milestone. bought, defeats and sold: credited totals for this quest.
// available: eligible unsold drops still in the bag, not cumulative pickups.
// where: 'town' or 'field' after arrival. During transfer pass null and wait.
export function currentObjective(state, goals) {
  if (state == null || state.reported) return null
  const { bought, defeats, available, sold, where } = state
  if (!['town', 'field'].includes(where)) return null
  for (const value of [goals.buy, goals.defeat, goals.sell]) {
    if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('Missing quest goal')
  }
  for (const value of [bought, defeats, available, sold]) {
    if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Invalid confirmed count')
  }

  const objective = (kind, target, progress = 0, goal = 1) => ({kind, target, progress, goal})
  const town = (kind, target, progress, goal) => where === 'town'
    ? objective(kind, target, progress, goal)
    : objective('return', 'town-gate')
  if (!state.accepted) return town('accept', 'guild-clerk')
  if (!state.equippedOnce) return town('equip', null)
  if (bought < goals.buy) return town('buy', 'potion-seller', bought, goals.buy)

  const remaining = Math.max(0, goals.sell - sold)
  if (where === 'town' && (defeats < goals.defeat || available < remaining)) {
    return objective('depart', null)
  }
  if (defeats < goals.defeat) return objective('hunt', 'slime.leaf', defeats, goals.defeat)
  if (available < remaining) return objective('collect', 'mat.slime-jelly', available, remaining)
  if (remaining > 0) return town('sell', 'town-buyer', sold, goals.sell)
  return town('report', 'guild-clerk')
}
