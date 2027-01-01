// Run from repository root with node --import tsx previews/shadow-fang-skills-02/start.mts
import { fileURLToPath } from 'node:url'
import {createServer as vite} from 'vite'
import { ASSASSIN_BASIC } from '@upclass/shared/data/moves.ts'
import {fangPlugin} from '../shadow-fang-field-06/trial-plugin.mjs'
import {plugin} from './plugin.mjs'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',port=2779
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:String(port),VITE_UPCLASS_CLASSES:'1',VITE_UPCLASS_ASSASSIN_PATH:'shadow-fang'})
setPlaytest(true)
if(ASSASSIN_BASIC.durationMs!==800||ASSASSIN_BASIC.beats.map(b=>b.atMs).join()!=='170,350,540')throw Error('Check dagger timing before preview')
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/shadow-fang-skills-02.sqlite')},DEFAULT_SAVE_FILE)
const services=withPlaytestStart(createDurableServices(file))
// Trial characters don't pass through the Novice class grant. Equip real
// Assassin items once in this disposable save, so the normal server hand check applies.
const trial=services.save
const save=new Proxy(trial,{
  get(target,prop){
    if(prop==='loadOrCreatePlayer')return async(key:string,name:string)=>{
      const player=await target.loadOrCreatePlayer(key,name)
      if(!key.startsWith('assassin:'))return player
      const {playerId}=player
      if(player.level<10)await target.applyKillReward({rewardId:'fangall02-start-'+playerId,playerId,expGained:0,newLevel:10,newExp:0})
      await target.commitBuy({requestId:'fangall02-mp-'+playerId,playerId,npcId:'qa',itemTypeId:'potion.mp-s',qty:40,unitPrice:0,bagRules:{maxBagStacks:200,maxStackQty:9999,stackable:true,maxWeight:100000}})
      for(const [slot,itemTypeId] of CLASS_KITS.assassin){
        const id='fangall02-'+playerId+'-'+slot
        if((await target.getEquipped(playerId)).some(x=>x.slot===slot))continue
        await target.commitBuy({requestId:id,playerId,npcId:'qa',itemTypeId,qty:1,unitPrice:0,bagRules:{maxBagStacks:200,maxStackQty:1,stackable:false,maxWeight:100000}})
        const stack=(await target.getInventory(playerId)).find(x=>x.itemTypeId===itemTypeId)
        if(stack)await target.commitEquip({requestId:id+'-wear',playerId,stackId:stack.stackId,judge:()=>slot,maxBagStacks:200})
      }
      return target.loadOrCreatePlayer(key,name)
    }
    const v=Reflect.get(target,prop,target)
    return typeof v==='function'?v.bind(target):v
  }
})
configureFieldRoom({questLevelBands:false,monsterPack:null,reconnectWindowSeconds:1,playerSpawn:{x:4000,y:2160},playerSpawnJitter:0,slimeSpawns:[{x:4140,y:2070},{x:4160,y:2160},{x:4200,y:2260},{x:4250,y:2085},{x:3820,y:2070},{x:3800,y:2180},{x:3760,y:2210},{x:4220,y:2180},{x:4190,y:2000},{x:3810,y:2320},{x:3370,y:1960},{x:4290,y:2360},{x:4240,y:2230},{x:4250,y:2120},{x:4200,y:2080}]})
const game=createServer({...services,save})
const client=await vite({root:path('packages/client'),plugins:[fangPlugin(),plugin()],cacheDir:path('node_modules/.vite-fangall02'),server:{host,port:5579,strictPort:true}})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log('http://127.0.0.1:5579/?assassin=1&port=2779&slot=fangall02')
