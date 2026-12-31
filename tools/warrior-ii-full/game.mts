import {fileURLToPath} from 'node:url'
import {createServer as vite,type Plugin} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {warriorII} from '@upclass/shared/data/warrior-ii.ts'
import {paths,address} from './profiles.mjs'

const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
export async function start(key:keyof typeof paths,plugin:Plugin){
 const def=paths[key],host='127.0.0.1'
 if(!warriorII||warriorII.title!==def.title||process.env.UPCLASS_PLAYTEST!=='1'||process.env.UPCLASS_ENV==='production')throw Error('Wrong local profile')
 const switches=serverSwitchesFromEnv()
 if(switches.accounts||switches.noviceEntry)throw Error('Local saves only')
 setPlaytest(true)
 applyServerSwitches(switches)
 const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/warrior-ii-full-'+key+'.sqlite')},DEFAULT_SAVE_FILE)
 const services=withPlaytestStart(createDurableServices(file))
 // The first entry creates the character. Never buy, equip or level on a return trip.
 const save=new Proxy(services.save,{
  get(target,prop){
   if(prop==='loadOrCreatePlayer')return async(playerKey:string,name:string)=>{
    const player=await target.loadOrCreatePlayer(playerKey,name)
    const {playerId}=player
    if(!target.nameChoice||!target.chooseName||(await target.nameChoice(playerId)).chosen)return player
    const prefix='w2-'+playerId
    if(player.level<10)await target.applyKillReward({rewardId:prefix+'-level',playerId,expGained:0,newLevel:10,newExp:0})
    for(const [slot,itemTypeId] of CLASS_KITS.warrior){
     if((await target.getEquipped(playerId)).some(x=>x.slot===slot))continue
     const id=prefix+'-'+slot
     await target.commitBuy({requestId:id,playerId,npcId:'qa',itemTypeId,qty:1,unitPrice:0,bagRules:{maxBagStacks:200,maxStackQty:1,stackable:false,maxWeight:100000}})
     const stack=(await target.getInventory(playerId)).find(x=>x.itemTypeId===itemTypeId)
     if(!stack)throw Error('Missing starter item '+slot)
     await target.commitEquip({requestId:id+'-wear',playerId,stackId:stack.stackId,judge:()=>slot,maxBagStacks:200})
    }
    const tag=playerId.replace(/[^a-zA-Z0-9]/g,'').slice(-5)
    await target.chooseName({requestId:prefix+'-name',playerId,name:(key==='berserker'?'Wolf':'Lion')+tag})
    return target.loadOrCreatePlayer(playerKey,name)
   }
   const v=Reflect.get(target,prop,target)
   return typeof v==='function'?v.bind(target):v
  }
 })
 // Normal map definitions, town, portals, loot, NPCs and spawning rules.
 const game=createServer({...services,save})
 const client=await vite({
  root:path('packages/client'),cacheDir:path('node_modules/.vite-warrior-full-'+key),
  define:{__WARRIOR_II_REALM__:JSON.stringify(key)},plugins:[plugin],
  server:{host,port:def.web,strictPort:true}
 })
 game.onShutdown(async()=>{await client.close();await services.save.close()})
 await game.listen(def.port,host)
 await client.listen()
 console.log(def.title,address(key))
}
