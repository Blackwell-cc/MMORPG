// Run from repository root with node --import tsx previews/drake-ranger-fang-01/run.mjs
import { fileURLToPath } from 'node:url'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'
import {archer} from './patch.mjs'
import {trialPlugin} from './client.mjs'
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',port=archer?2759:2758
Object.assign(process.env,{UPCLASS_PLAYTEST:'1',UPCLASS_PLAYTEST_PORT:String(port),VITE_UPCLASS_CLASSES:'1'})
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path(archer?'packages/server/data/archer-restored-01.sqlite':'packages/server/data/drake-board-02.sqlite')},DEFAULT_SAVE_FILE)
const services=withPlaytestStart(createDurableServices(file))
// Trial characters don't pass through the Novice class grant. Equip real
// Archer items once in this disposable save, so the normal server hand check applies.
const trial=services.save
const save=new Proxy(trial,{
  get(target,prop){
    if(prop==='loadOrCreatePlayer')return async(key:string,name:string)=>{
      const player=await target.loadOrCreatePlayer(key,name)
      if(!key.startsWith('archer:'))return player
      const {playerId}=player
      if(player.level<10)await target.applyKillReward({rewardId:'drakefang-start-'+playerId,playerId,expGained:0,newLevel:10,newExp:0})
      for(const [slot,itemTypeId] of CLASS_KITS.archer){
        const id='drakefang-'+playerId+'-'+slot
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
configureFieldRoom(archer?{questLevelBands:false,reconnectWindowSeconds:1}:{questLevelBands:false,monsterPack:null,reconnectWindowSeconds:1,playerSpawn:{x:4000,y:2160},playerSpawnJitter:0,slimeSpawns:[{x:3820,y:2160},{x:3710,y:2160},{x:3600,y:2160},{x:3490,y:2160},{x:3380,y:2160},{x:3490,y:2295},{x:3490,y:2025},{x:4410,y:2180},{x:4225,y:1860},{x:3740,y:2470},{x:3370,y:1960},{x:3070,y:2050}]})
const game=createServer({...services,save})
const client=await vite({root:path('packages/client'),plugins:archer?[]:[trialPlugin()],server:{host,port:archer?5499:5498,strictPort:true}})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(archer?'http://127.0.0.1:5499/?archer=1&port=2759&slot=drakeline':'http://127.0.0.1:5498/?archer=1&port=2758&slot=drakecataclysm&skills=2')
