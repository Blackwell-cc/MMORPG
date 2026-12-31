// Reuse the real Warrior II local launcher, including the class kit and account safeguards.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {change,skills,growth,room} from './adapter.mjs'
if(process.env.UPCLASS_ENV==='production')throw Error('Local trial only')
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_WARRIOR_II:'lionKnight',UPCLASS_PLAYTEST_PORT:'2798'})
function realm(s){
 const edit=(a,b)=>s=change(s,a,b)
 edit("+'&slot='+style","+'&slot=lion02'")
 edit("'packages/server/data/warrior-ii-'+style+'.sqlite'","'packages/server/data/lion-knight-02.sqlite'")
 edit("'node_modules/.vite-warrior-ii-'+style","'node_modules/.vite-lion02'")
 const spawns=[[166,0],[156,86],[156,-86],[70,165],[70,-165],[199,139],[199,-139],[242,0],[-95,-137],[-95,137]]
 edit(s.match(/slimeSpawns:\[.*?\]/)?.[0],'slimeSpawns:'+JSON.stringify(spawns.map(([x,y])=>({x:x+3840,y:y+2160}))))
 edit('questLevelBands:false,playerSpawn:', 'questLevelBands:false,reconnectWindowSeconds:1,playerSpawn:')
 edit(s.match(/plugins:\[\{name:'warrior-ii-local'[\s\S]*?\}\}\}\],server:/)?.[0],'plugins:[lionTrial()],server:')
 return 'import {lionTrial} from "../lion-knight-02/client.mjs";\n'+s
}
const adapters=[['/packages/shared/src/data/warrior.ts',skills],['/packages/shared/src/data/growth.ts',growth],['/packages/server/src/rooms/FieldRoom.ts',room],['/previews/warrior-ii-game/realm.mts',realm]]
registerHooks({load(url,ctx,next){
 for(const [end,patch] of adapters)if(url.split('?')[0].endsWith(end)){
  const src=patch(readFileSync(new URL(url),'utf8').replaceAll('\r\n','\n'))
  return {format:'module',shortCircuit:true,source:transformSync(src,{loader:'ts',target:'node24',format:'esm'}).code}
 }
 return next(url,ctx)
}})
await import('../warrior-ii-game/realm.mts')
