import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {room,skills,growth} from './patch.mjs'
if(process.env.UPCLASS_ENV==='production')throw Error('Local game trial only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_WARRIOR_II:'berserker',UPCLASS_PLAYTEST_PORT:process.env.UPCLASS_BERSERKER_WRATH==='1'?'2796':process.env.UPCLASS_BERSERKER_INSTINCT==='1'?'2795':process.env.UPCLASS_BERSERKER_BLOOD==="1"?"2794":process.env.UPCLASS_BERSERKER_BOLT==="1"?"2793":process.env.UPCLASS_BERSERKER_HOWL==="1"?"2792":process.env.UPCLASS_BERSERKER_WHEEL==='1'?'2791':process.env.UPCLASS_WOLF_LEAP==='1'?'2790':'2789'})
const adapters=[['/packages/shared/src/data/warrior.ts',skills],['/packages/shared/src/data/growth.ts',growth],['/packages/server/src/rooms/FieldRoom.ts',room]]
registerHooks({load(url,ctx,next){
 for(const [end,patch] of adapters)if(url.split('?')[0].endsWith(end)){
  const src=patch(readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n'))
  return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
 }
 return next(url,ctx)
}})
await import('./start.mts')
