// G5.151. The class board stores recovery as tenths of a percent.
export const bloodId = 'warrior.hunt'
export const bloodDuration = 3000
export function bloodStats(rank) {
 if (!Number.isInteger(rank) || rank < 1 || rank > 5) return
 return {healPct: Math.round(10 + (rank - 1) * 2.5) / 10, speedPct: 5 + 2 * rank}
}
export function bloodWalk(buff, now) {
 return buff && now >= buff.start && now < buff.until ? 1 + buff.speedPct / 100 : 1
}
export function bloodKill(rt, rank, hit, now, origin) {
 const stats = bloodStats(rank)
 const player = rt.state
 if (!stats || player.hp <= 0 || !hit.killed || hit.targetKind !== 'monster' || hit.damage <= 0 || hit.dodged) return
 const readyAt = rt.blood?.healReadyAt ?? 0
 const amount = now < readyAt ? 0 : Math.ceil(player.maxHp * stats.healPct / 100)
 const healed = Math.max(0, Math.min(amount, player.maxHp - player.hp))
 player.hp += healed
 // One timer for every source of damage, even simultaneous kills during a spin.
 rt.blood = {
  start: now, until: now + bloodDuration, speedPct: stats.speedPct,
  healReadyAt: healed > 0 ? now + 1000 : readyAt
 }
 return {owner: rt.sessionId, ...rt.blood, healed, x: origin.x, y: origin.y}
}
