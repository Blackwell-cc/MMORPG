// Run from repository root with node --import tsx previews/warrior-ii-game/start.mts berserker|lionKnight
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
const here='http://'+host+':'+web+'/?play=warrior&port='+port+'&slot='+style
const other=warriorII.id===1?'http://127.0.0.1:5507/?play=warrior&port=2777&slot=lionKnight':'http://127.0.0.1:5506/?play=warrior&port=2776&slot=berserker'
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/warrior-ii-'+style+'.sqlite')},DEFAULT_SAVE_FILE)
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
configureFieldRoom({questLevelBands:false,playerSpawn:{x:3840,y:2160},playerSpawnJitter:0,
 slimeSpawns:[{x:4110,y:2160},{x:3570,y:2160},{x:4030,y:2340},{x:3620,y:2360},{x:3890,y:1940},{x:3300,y:2040}]})
const game=createServer({...services,save})
const client=await vite({
 root:path('packages/client'),cacheDir:path('node_modules/.vite-warrior-ii-'+style),
 define:{__WARRIOR_II_REALM__:JSON.stringify(style)},
 plugins:[{name:'warrior-ii-local',transformIndexHtml:{order:'pre',handler(html){
   const entry='<script type="module" src="/src/main.ts"></script>'
   if(!html.includes(entry))return html
   return html.replace(entry,`<script type="module">
     import { install } from "/src/art/world/warrior-ii/live.mjs";
     await install();
     await import("/src/main.ts");
   </script>
   <a id="switch-path" href="${other}" style="position:fixed;left:12px;bottom:2px;font:600 12px system-ui;padding:3px 9px;border-radius:6px;z-index:12;color:#ffedbd;background:#10322ee8;border:1px solid #b9904a;text-decoration:none">${warriorII!.title}　⇄　${warriorII!.id===1?'Lion Knight':'Berserker'}</a>`)
 }}}],server:{host,port:web,strictPort:true}
})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(warriorII.title,here)
