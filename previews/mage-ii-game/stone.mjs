// Dedicated full client + FieldRoom. Only the local playtest process installs this adapter.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
if(process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_ACCOUNTS==='1'||process.env.UPCLASS_NOVICE_ENTRY==='1')throw Error('Local playtest only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:process.argv.includes('--learn')?'2827':'2825',UPCLASS_MAGE_II:'thunderstone',UPCLASS_MAGE_VORTEX:'stone'})
registerHooks({load(url,ctx,next){
 if(!url.split('?')[0].endsWith('/packages/server/src/rooms/FieldRoom.ts'))return next(url,ctx)
 let src=readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n')
 const edit=(line,change)=>{
  if(src.split(line).length!==2)throw Error('FieldRoom changed: '+line)
  src=src.replace(line,change)
 }
 const before=(line,add)=>edit(line,add+'\n'+line)
 before('[C2S.input]: (client: Client, msg: unknown)','stoneII: (client: Client, msg: unknown) => stones.request(this,client,msg),')
 before('try { this.flushBuffered(rt); this.updatePlayer(rt, dt);','try { stones.tick(this,rt) } catch(err){this.stepFailed("stoneII",err)}')
 edit('const roll = rollPlayerDamage({','const roll = stones.roll(rt,m,h,rollPlayerDamage,{')
 before('if (killed) this.onMonsterKilled(m, rt.playerId, h.cast);','if(hit.damage>0 && !group && h.move.moveId==="mage.basic") stones.contact(rt,m,h);')
 before('const rootsAbsorbed = p.rootShieldUntil','const stoneGuard=stones.guard(rt,amount);amount=stoneGuard.amount;')
 edit('const absorbed = rootsAbsorbed + rallyAbsorbed;','const absorbed = rootsAbsorbed + rallyAbsorbed + stoneGuard.absorbed; amount+=stoneGuard.absorbed;')
 before('const killed = p.hp <= 0;\n    const hit: HitEvent = {','stones.hurt(rt,by,attack.actionId,damage);')
 src='import * as stones from "../../../../previews/mage-ii-game/stone-server.mjs";\n'+src
 return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
}})
await import('./realm.mts')
