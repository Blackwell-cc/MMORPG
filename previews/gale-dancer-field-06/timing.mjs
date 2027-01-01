// Only the isolated field and its Vite client import this. Retain lock, damage and reach.
export function syncCombo(move){
  if(move.moveId!=='assassin.basic'||move.beats.length!==3)throw Error('Unexpected dagger move')
  move.durationMs=1140
  move.beats=move.beats.map((beat,i)=>({...beat,atMs:[350,535,760][i]}))
}
