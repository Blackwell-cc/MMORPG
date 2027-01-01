import {Encoder} from '@colyseus/schema'
import {fileURLToPath} from 'node:url'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {readFileSync} from 'node:fs'
import {decideLearn} from '@upclass/shared/rules/growth.ts'
import {book,limit} from '@upclass/shared/data/cleric-plan.ts'
import {itemStackCap} from '../../packages/server/src/loot/loot-service.ts'
import {clericII,dawnEnabled,dawnFull,apostateFull,WINGS} from '@upclass/shared/data/cleric-ii.ts'
import {CLASS_KITS} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'

const style=process.argv[2]
if(!clericII||process.env.UPCLASS_CLERIC_II!==style||process.env.UPCLASS_ENV==='production'||process.env.UPCLASS_PLAYTEST!=='1'||!['dawn','apostate'].includes(style??''))throw Error('Use both.cjs for local playtests')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',id=clericII.id,port=apostateFull?2858:dawnFull?2857:dawnEnabled?2856:2853+id,web=apostateFull?5588:dawnFull?5587:dawnEnabled?5586:5583+id
const titles=['Dawn Bishop','Apostate']
const url=(n:number)=>apostateFull?'http://127.0.0.1:5588/?cleric=1&port=2858&slot=apostatefull':dawnFull?'http://127.0.0.1:5587/?cleric=1&port=2857&slot=dawnfull':dawnEnabled?'http://127.0.0.1:5586/?cleric=1&port=2856&slot=wings':'http://'+host+':'+(5583+n)+'/?cleric=1&port='+(2853+n)+'&slot='+(n?'apostate':'dawn')
// Full field snapshot exceeds the default 16 KiB on first join.
Encoder.BUFFER_SIZE=Math.max(Encoder.BUFFER_SIZE,32*1024)
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/cleric-ii-game-'+(apostateFull?'apostatefull':dawnFull?'dawnfull':dawnEnabled?'wings':style)+'.sqlite')},DEFAULT_SAVE_FILE)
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
   if(dawnEnabled||apostateFull){
    const requestId=seed+'-wings'
    const out=await target.commitSkills({playerId,requestId,decide:cur=>decideLearn(1,cur.skillsLearned,
      (dawnFull||apostateFull)?Object.fromEntries(Object.entries(apostateFull?{
        lance:5,verdict:5,seal:5,sun:1,stream:5,rupture:5,shield:5,heart:5,faith:5,
        wail:5,grave:5,harvest:5,pact:3,guilt:3,devour:3,delirium:3,bloodmoon:3
      }:{
        lance:5,verdict:5,seal:5,sun:1,stream:5,blessing:5,spring:5,rupture:5,shield:5,
        wings:5,river:5,chime:5,sunrise:3,reflection:3,nectar:3,refuge:3,cathedral:3
      }).map(([k,v])=>['cleric.'+k,v])):{'cleric.lance':5,'cleric.verdict':1,[WINGS.id]:5},book,limit)})
    if(!out.repeated&&!out.decision.ok)throw Error(out.decision.reason)
    if(dawnFull||apostateFull){
      const itemTypeId='potion.mp-l',dropId=seed+'-large'
      await target.commitPickup({playerId,requestId:dropId,dropId,itemTypeId,qty:80},
        {maxBagStacks:200,maxStackQty:itemStackCap(itemTypeId),stackable:true,maxWeight:Infinity})
    }
    const itemTypeId='potion.mp-s',dropId=seed+'-quick-mana'
    await target.commitPickup({playerId,requestId:dropId,dropId,itemTypeId,qty:80},
      {maxBagStacks:200,maxStackQty:itemStackCap(itemTypeId),stackable:true,maxWeight:Infinity})
   }
   return target.loadOrCreatePlayer(key,name)
  }
  const value=Reflect.get(target,prop,target)
  return typeof value==='function'?value.bind(target):value
 }
})
configureFieldRoom({playerSpawn:{x:3840,y:2160},playerSpawnJitter:0,
 ...(dawnEnabled||apostateFull?{questLevelBands:false,slimeSpawns:[-1,1].flatMap(side=>
  [166,232,295,361,423,485,553,618].map((d,i)=>({x:3840+side*d,y:2160+[0,-50,41,-16,54,-47,20,-5][i]!})))
 }:{} )})
const game=createServer({...services,save})
const client=await vite({
 root:path('packages/client'),cacheDir:path('node_modules/.vite-cleric-ii-game-'+web),
 define:{__APOSTATE_FULL__:JSON.stringify(apostateFull),__DAWN_FULL__:JSON.stringify(dawnFull),__CLERIC_II_REALM__:JSON.stringify(style),__DAWN_WINGS__:JSON.stringify(dawnEnabled)},
 plugins:[{name:'cleric-ii-game-field',enforce:'pre',
   configureServer(server){
    if(!dawnEnabled&&!apostateFull)return
    const icons=readFileSync(path('previews/cleric-ii-board/icons.png'))
    server.middlewares.use('/dawn-skills.png',(_req,res)=>{res.setHeader('Content-Type','image/png');res.end(icons)})
   },
   transformIndexHtml:{order:'pre',handler(html){
    if(apostateFull||dawnEnabled||!html.includes('/src/main.ts'))return html
    return html.replace('</body>',`<a id="switch-path" href="${url(1-id)}" style="position:fixed;left:50%;transform:translateX(-50%);top:3px;white-space:nowrap;font:600 12px system-ui;padding:3px 10px;border-radius:6px;z-index:12;color:#ffedbd;background:#10322ee8;border:1px solid #b9904a;text-decoration:none">${titles[id]}　⇄　${titles[1-id]}</a></body>`)
   }}
 }],server:{host,port:web,strictPort:true}
})
game.onShutdown(async()=>{await client.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(titles[id],url(id))
