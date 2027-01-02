import { byId } from "@upclass/shared/data/soul-plan.mjs"
import { skillMpCost } from "@upclass/shared/rules/mana.ts"
import { ranges, recoveryMs } from "@upclass/shared/data/soul-timing.mjs"

export const defaults = ["grasp","keeper","ward","crescent","hook","edge","seeker","rend","recall","empty"]

// Only slots 1–9 are overlaid by the class bar. Keep the potion in slot 0.
export function soulLayout(bar, underlying) {
  const slots = {}
  if (underlying["0"]?.kind === "item") slots["0"] = underlying["0"]
  bar.slice(0,9).forEach((key,i) => {
    if (byId[key]?.mp) slots[String(i+1)] = {kind:"skill", id:"soul."+key}
  })
  return slots
}

export function soulBusy(state,t) {
  return !!state?.events.some(e => !e.cancel && !e.finished && e.at+recoveryMs(e.id)>t)
}

// No target or mana authority here. The server validates the same request as a key press.
export function soulReady(state,t,id,checkMana=true) {
  if (!state || !id.startsWith("soul.")) return 0
  const key=id.slice(5), def=byId[key], rank=state.r[key]
  if (!def?.mp || !rank || state.ready[key]>t || state.souls<def.cost || soulBusy(state,t)) return 0
  if (checkMana && state.mp<skillMpCost(id,rank)) return 0
  if (key==="keeper" && state.units.some(u=>u.hp>0 && u.until>t)) return 0
  if ((key==="edge" || key==="ward") && state[key]?.until>t) return 0
  return ranges[key] ?? 500
}
