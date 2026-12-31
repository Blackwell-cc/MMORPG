// Only loaded by the isolated G5.154 game. All clocks are server milliseconds.
export const instinctId = 'warrior.breather'
export const instinctDuration = 6000
export const instinctCooldown = 30000
export function instinctStats(rank) {
 if (!Number.isInteger(rank) || rank < 1 || rank > 5) return
 return {crit:2+rank*2, reduction:5+rank*2}
}
export function instinctActive(buff, now) {
 return buff && now >= buff.start && now < buff.until
}
// Resolve the incoming hit first. The triggering blow cannot mitigate itself.
// A surviving hit below the threshold can trigger again after cooldown.
export function awaken(rt, rank, hit, now) {
 const stats = instinctStats(rank)
 if (!stats || hit.targetKind !== 'player' || hit.targetId !== rt.sessionId ||
     hit.killed || hit.dodged || !(hit.damage > 0) || rt.state.hp <= 0 ||
     rt.state.hp * 100 >= rt.state.maxHp * 35 || now < rt.instinct?.readyAt) return
 rt.instinct = {owner:rt.sessionId, start:now, until:now+instinctDuration,
  readyAt:now+instinctCooldown, ...stats}
 return rt.instinct
}
export function instinctChance(buff, now, base) {
 return instinctActive(buff,now) ? Math.min(1,base+buff.crit/100) : base
}
export function instinctGuard(buff, now, amount) {
 if (!instinctActive(buff,now) || amount <= 0) return amount
 return Math.max(1,Math.round(amount*(100-buff.reduction)/100))
}
