import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {profile,paths} from './profiles.mjs'

const key=process.argv[2]
if(!Object.hasOwn(paths,key)||process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_ACCOUNTS==='1'||process.env.UPCLASS_NOVICE_ENTRY==='1'){
 throw Error('Local only: node --import tsx tools/warrior-ii-full/run.mjs berserker|lionKnight')
}
const def=paths[key]
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:String(def.port),UPCLASS_WARRIOR_II:key})
const api=await profile(key)
const sources=[
 ['/packages/shared/src/data/warrior.ts',api.skills],
 ['/packages/shared/src/data/growth.ts',api.growth],
 ['/packages/server/src/rooms/FieldRoom.ts',api.room]
]
registerHooks({load(url,ctx,next){
 for(const [end,build] of sources)if(url.split('?')[0].endsWith(end)){
  const src=build(readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n'))
  return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
 }
 return next(url,ctx)
}})
const {start}=await import('./game.mts')
await start(key,api.client)
