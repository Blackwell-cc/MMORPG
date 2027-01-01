// Run with node --import tsx previews/mage-ii-game/vortex.mjs. Hooks live only in this playtest.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
if(process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_ACCOUNTS==='1'||process.env.UPCLASS_NOVICE_ENTRY==='1')throw Error('Local playtest only')
const learning=process.argv.includes('--learn')
const all=learning||process.argv.includes('--all')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:learning?'2826':all?'2824':'2823',UPCLASS_MAGE_II:'frostfire',UPCLASS_MAGE_VORTEX:all?'all':'1'})
registerHooks({load(url,ctx,next){
 if(url.split('?')[0].endsWith('/packages/server/src/rooms/monsters.ts')){
  const src=readFileSync(new URL(url),'utf8').replace('private frostSpeed(now:number) {',
    'private frostSpeed(now:number) { if(this.frostTrial?.spawn===this.spawnSeq && this.frostTrial.until>now)return .6;')
  return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
 }
 if(!url.split('?')[0].endsWith('/packages/server/src/rooms/FieldRoom.ts'))return next(url,ctx)
 let src=readFileSync(new URL(url),'utf8')
 const before=(line,add)=>{
  if(src.split(line).length!==2)throw Error('FieldRoom changed: '+line)
  src=src.replace(line,add+'\n'+line)
 }
 before('[C2S.input]: (client: Client, msg: unknown)',`frostII: (client: Client, msg: unknown) => frostRequest(this, client, msg),`)
 before('try { this.flushBuffered(rt); this.updatePlayer(rt, dt);',`try { frostTick(this,rt,dtMs) } catch(err){this.stepFailed("frostII",err)}`)
 // MATK already factors in equipment. Apply the game's crit, variance, armour, shield and drops once.
 before('const roll = rollPlayerDamage({', 'const trialSpell = h.frostII === true;')
 src=src.replace('attackFactor: power,','attackFactor: trialSpell ? 1 : power*frostBasicFactor(rt,h,this.now),')
 before('if (killed) this.onMonsterKilled(m, rt.playerId, h.cast);','if(hit.damage>0) frostContact(rt,m,h,hit);')
 src='import {frostTick,frostRequest,frostContact,frostBasicFactor} from "../../../../previews/mage-ii-game/frost-server.mjs";\n'+src
 return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
}})
await import('./realm.mts')
