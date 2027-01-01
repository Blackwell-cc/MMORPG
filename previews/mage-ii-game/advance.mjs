// Local full game only. Combine the two reviewed combat adapters, keyed by the
// server's saved path rather than a per-process profile. No production entry imports this file.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
if(process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_ACCOUNTS==='1'||process.env.UPCLASS_NOVICE_ENTRY==='1')throw Error('Local only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:'2828',UPCLASS_MAGE_II:'advance',UPCLASS_MAGE_VORTEX:'all'})
registerHooks({load(url,ctx,next){
 if(!url.split('?')[0].endsWith('/packages/server/src/rooms/FieldRoom.ts'))return next(url,ctx)
 let src=readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n')
 function edit(line,value){
  if(src.split(line).length!==2)throw Error('Review adapter: '+line)
  src=src.replace(line,value)
 }
 const before=(line,value)=>edit(line,value+'\n'+line)
 before('[C2S.input]: (client: Client, msg: unknown)',`
  frostII: (client:Client,msg:unknown)=>{if(this.runtimes.get(client.sessionId)?.growth.magePath==='frostfire') frost.frostRequest(this,client,msg)},
  stoneII: (client:Client,msg:unknown)=>{if(this.runtimes.get(client.sessionId)?.growth.magePath==='thunderstone') stones.request(this,client,msg)},`)
 before('try { this.flushBuffered(rt); this.updatePlayer(rt, dt);',`try {
   if(rt.growth.magePath==='frostfire')frost.frostTick(this,rt,dtMs)
   if(rt.growth.magePath==='thunderstone')stones.tick(this,rt)
  }catch(err){this.stepFailed("mageII",err)}`)
 edit('const roll = rollPlayerDamage({','const roll = stones.roll(rt,m,h,rollPlayerDamage,{')
 edit('attackFactor: power,','attackFactor: h.frostII ? 1 : power*frost.frostBasicFactor(rt,h,this.now),')
 before('if (killed) this.onMonsterKilled(m, rt.playerId, h.cast);',`if(hit.damage>0){
   if(rt.growth.magePath==='frostfire')frost.frostContact(rt,m,h,hit)
   if(rt.growth.magePath==='thunderstone'&&!group&&h.move.moveId==="mage.basic")stones.contact(rt,m,h)
  }`)
 before('const rootsAbsorbed = p.rootShieldUntil','const stoneGuard=stones.guard(rt,amount);amount=stoneGuard.amount;')
 edit('const absorbed = rootsAbsorbed + rallyAbsorbed;','const absorbed = rootsAbsorbed + rallyAbsorbed + stoneGuard.absorbed; amount+=stoneGuard.absorbed;')
 before('const killed = p.hp <= 0;\n    const hit: HitEvent = {','stones.hurt(rt,by,attack.actionId,damage);')
 src='import * as frost from "../../../../previews/mage-ii-game/frost-server.mjs";\nimport * as stones from "../../../../previews/mage-ii-game/stone-server.mjs";\n'+src
 return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
}})
await import('./realm.mts')
