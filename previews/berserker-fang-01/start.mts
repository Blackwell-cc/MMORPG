import {wheelPack} from './wheel.mjs'
// node --import tsx previews/berserker-fang-01/run.mjs
import {fangTrial} from './client.mjs'
import { fileURLToPath } from 'node:url'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'
import {warriorII} from '@upclass/shared/data/warrior-ii.ts'
const style=process.env.UPCLASS_WARRIOR_II
if(!warriorII||!style||process.env.UPCLASS_PLAYTEST!=='1')throw Error('Missing warrior test profile')
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',port=Number(process.env.UPCLASS_PLAYTEST_PORT),web=port+2730
const wrath=process.env.UPCLASS_BERSERKER_WRATH==='1'
const instinct=process.env.UPCLASS_BERSERKER_INSTINCT==='1'
const blood=process.env.UPCLASS_BERSERKER_BLOOD==='1'
const bolt=process.env.UPCLASS_BERSERKER_BOLT==='1'
const howl=process.env.UPCLASS_BERSERKER_HOWL==='1'
const wheel=process.env.UPCLASS_BERSERKER_WHEEL==='1'
const leap=process.env.UPCLASS_WOLF_LEAP==='1'
const here='http://'+host+':'+web+'/?play=warrior&port='+port+'&slot='+(wrath?'wrath08':instinct?'instinct07':blood?'blood06':bolt?'bolt05':howl?'howl04':wheel?'wheel03':leap?'wolf02':'fang01')
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path(wrath?'packages/server/data/berserker-wrath-08.sqlite':instinct?'packages/server/data/berserker-instinct-07.sqlite':blood?'packages/server/data/berserker-blood-06.sqlite':bolt?'packages/server/data/berserker-bolt-05.sqlite':howl?'packages/server/data/berserker-howl-04.sqlite':wheel?'packages/server/data/berserker-wheel-03.sqlite':leap?'packages/server/data/berserker-leap-02.sqlite':'packages/server/data/berserker-fang-01.sqlite')},DEFAULT_SAVE_FILE)
const services=withPlaytestStart(createDurableServices(file))
// Trial characters don't pass through the Novice class grant. Equip real
// Warrior items once in this disposable save, so the normal server hand check applies.
const trial=services.save
const save=new Proxy(trial,{
  get(target,prop){
    if(prop==='loadOrCreatePlayer')return async(key:string,name:string)=>{
      const player=await target.loadOrCreatePlayer(key,name)
      if(key.startsWith('archer:')||key.startsWith('mage:')||key.startsWith('assassin:'))return player
      const {playerId}=player
      // Skip the Class I appearance picker for a fresh trial. Keep existing names intact.
      if(target.nameChoice && target.chooseName && !(await target.nameChoice(playerId)).chosen){
        const tag=playerId.replace(/[^a-zA-Z0-9]/g,'').slice(-5)
        const label=style==='berserker'?'Berserker':'LionKnight'
        await target.chooseName({requestId:'w2-name-'+tag,playerId,name:label+tag})
      }
      if(player.level<10)await target.applyKillReward({rewardId:'warrior-ii-start-'+playerId,playerId,expGained:0,newLevel:10,newExp:0})
      for(const [slot,itemTypeId] of CLASS_KITS.warrior){
        const id='warrior-ii-'+playerId+'-'+slot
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
configureFieldRoom({questLevelBands:false,reconnectWindowSeconds:1,playerSpawn:{x:3840,y:2160},playerSpawnJitter:0,
 // Keep the eighth slime alone in melee range so the player can study the first proc.
 slimeSpawns:wrath?wheelPack.map((p,i)=>i>=10?p:{
   x:3840+Math.round((i%2?225:169)*Math.cos(i*Math.PI/5)),
   y:2160+Math.round((i%2?148:113)*Math.sin(i*Math.PI/5))
 }):instinct?wheelPack.map((p,i)=>i===7?p:{
   x:3840+Math.round(390*Math.cos(i*Math.PI/6.5)),
   y:2160+Math.round(286*Math.sin(i*Math.PI/6.5))
 }):wheel?wheelPack:leap?[{x:3960,y:2160},{x:4040,y:2120},{x:4118,y:2203},{x:4215,y:2050},{x:4270,y:2262},{x:4367,y:2160},{x:4056,y:2337},{x:3580,y:2160},{x:3550,y:2085}]:[{x:3960,y:2160},{x:3998,y:2082},{x:4000,y:2238},{x:3914,y:2062},{x:3920,y:2250},{x:4020,y:2160},{x:4092,y:2160},{x:3580,y:2160},{x:3550,y:2085}]})
const game=createServer({...services,save})
const client=await vite({
 root:path('packages/client'),cacheDir:path(wrath?'node_modules/.vite-wrath08':instinct?'node_modules/.vite-instinct07':blood?'node_modules/.vite-blood06':bolt?'node_modules/.vite-bolt05':howl?'node_modules/.vite-howl04':wheel?'node_modules/.vite-wheel03':leap?'node_modules/.vite-wolf02':'node_modules/.vite-fang-wolf'),
 define:{__WARRIOR_II_REALM__:JSON.stringify(style)},plugins:[fangTrial()],
 server:{host,port:web,strictPort:true}
})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(warriorII.title,here)
