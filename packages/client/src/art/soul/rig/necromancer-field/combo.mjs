// A single source for the room, local prediction and rig playback.
// A normal attack advances one stage. The game's existing combo window handles breaks.
function cut(name,durationMs,swingAtMs,atMs,damage,reach,push){
 return {name,durationMs,cooldownMs:durationMs,
  beats:[{swingAtMs,atMs,damage,reach,push,hitStopMs:0,lunge:0}]}
}
export const combo=[
 cut('กวาดเกี่ยว',485,268,374,30,146,3),
 cut('ตวัดวิญญาณ',415,65,156,32,146,4),
 cut('ผ่ารัตติกาล',700,206,323,44,156,24)
]
