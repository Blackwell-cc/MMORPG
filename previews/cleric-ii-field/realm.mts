import {fileURLToPath} from 'node:url'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'

const style=process.argv[2]
if(process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_PLAYTEST!=='1'||!['dawn','apostate'].includes(style??''))throw Error('Use both.cjs for local playtests')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',id=style==='dawn'?0:1,port=2833+id,web=5563+id
const titles=['Dawn Bishop','Apostate']
const url=(n:number)=>'http://'+host+':'+(5563+n)+'/?cleric=1&port='+(2833+n)+'&slot='+(n?'apostate':'dawn')
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/cleric-ii-'+style+'.sqlite')},DEFAULT_SAVE_FILE)
const services=withPlaytestStart(createDurableServices(file))
const save=new Proxy(services.save,{
 get(target,prop){
  if(prop==='loadOrCreatePlayer')return async(key:string,name:string)=>{
   const player=await target.loadOrCreatePlayer(key,name)
   if(!key.startsWith('cleric:'))return player
   const {playerId}=player,seed='c2-'+playerId
   if(target.nameChoice&&target.chooseName&&!(await target.nameChoice(playerId)).chosen){
    await target.chooseName({requestId:seed+'-name',playerId,name:(id?'Apostate':'Bishop')+playerId.replace(/[^a-zA-Z0-9]/g,'').slice(-4)})
   }
   // One-time kit, even if the player deliberately unequips it and reconnects.
   if(player.level<10){
    for(const [slot,itemTypeId] of CLASS_KITS.cleric!){
     const requestId=seed+'-'+slot
     if((await target.getEquipped(playerId)).some(x=>x.slot===slot))continue
     await target.commitBuy({requestId,playerId,npcId:'qa',itemTypeId,qty:1,unitPrice:0,bagRules:{maxBagStacks:200,maxStackQty:1,stackable:false,maxWeight:100000}})
     const stack=(await target.getInventory(playerId)).find(x=>x.itemTypeId===itemTypeId)
     if(stack)await target.commitEquip({requestId:requestId+'-wear',playerId,stackId:stack.stackId,judge:()=>slot,maxBagStacks:200})
    }
    await target.applyKillReward({rewardId:seed+'-start',playerId,expGained:0,newLevel:10,newExp:0})
   }
   return target.loadOrCreatePlayer(key,name)
  }
  const value=Reflect.get(target,prop,target)
  return typeof value==='function'?value.bind(target):value
 }
})
configureFieldRoom({questLevelBands:false,playerSpawn:{x:3840,y:2160},playerSpawnJitter:0,
 slimeSpawns:[[280,0],[-272,-12],[211,193],[-215,190],[65,-243],[-348,-203],[370,-150],[-80,300]].map(([x,y])=>({x:3840+x!,y:2160+y!}))})
const game=createServer({...services,save})
const local=path('previews/cleric-ii-field/live.mjs').replaceAll('\\','/')
const client=await vite({
 root:path('packages/client'),cacheDir:path('node_modules/.vite-cleric-ii-'+style),
 define:{__CLERIC_II_PATH__:String(id)},
 plugins:[{name:'cleric-ii-field',enforce:'pre',
   resolveId(source,importer){
    if(importer?.includes('/packages/client/')&&source.endsWith('/cleric-art.ts'))return local
   },
   transformIndexHtml:{order:'pre',handler(html){
    if(!html.includes('/src/main.ts'))return html
    return html.replace('</body>',`<a id="switch-path" href="${url(1-id)}" style="position:fixed;left:50%;transform:translateX(-50%);top:3px;white-space:nowrap;font:600 12px system-ui;padding:3px 10px;border-radius:6px;z-index:12;color:#ffedbd;background:#10322ee8;border:1px solid #b9904a;text-decoration:none">${titles[id]}　⇄　${titles[1-id]}</a></body>`)
   }}
 }],server:{host,port:web,strictPort:true}
})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(titles[id],url(id))
