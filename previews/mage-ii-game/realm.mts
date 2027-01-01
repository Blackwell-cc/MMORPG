// Run from repository root with node --import tsx previews/mage-ii-game/start.mts frostfire|thunderstone
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import { fileURLToPath } from 'node:url'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {DEFAULT_SAVE_FILE} from '../../packages/server/src/persistence/durable-services.ts'
import {resolvePlaytestSaveFile,setPlaytest,withPlaytestStart} from '../../packages/server/src/playtest.ts'
import {applyServerSwitches,serverSwitchesFromEnv} from '../../packages/server/src/server-switches.ts'
import {CLASS_KITS,ITEM} from '@upclass/shared/data/items.ts'
import {configureFieldRoom} from '../../packages/server/src/rooms/config.ts'
import {mageII as selected,magePaths} from '@upclass/shared/data/mage-ii.ts'
const advancing=process.env.UPCLASS_MAGE_II==='advance'&&process.env.UPCLASS_PLAYTEST_PORT==='2828'
const profile=advancing?magePaths.frostfire:selected
const style=process.env.UPCLASS_MAGE_II
if(!profile||!style||process.env.UPCLASS_PLAYTEST!=='1')throw Error('Missing mage test profile')
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
const path=(file:string)=>fileURLToPath(new URL('../../'+file,import.meta.url))
const host='127.0.0.1',port=Number(process.env.UPCLASS_PLAYTEST_PORT),web=port+2730
const here='http://'+host+':'+web+'/?mage=1&port='+port+'&slot='+style
const other=profile.id===1?'http://127.0.0.1:5549/?mage=1&port=2819&slot=thunderstone':'http://127.0.0.1:5548/?mage=1&port=2818&slot=frostfire'
setPlaytest(true)
const switches=serverSwitchesFromEnv()
if(switches.accounts||switches.noviceEntry)throw Error('Test accounts only')
applyServerSwitches(switches)
const learning=advancing||process.argv.includes('--learn')&&port===(profile.id===2?2827:2826)
const stone=process.env.UPCLASS_MAGE_VORTEX==='stone'&&profile.id===2&&(learning||port===2825)
const complete=stone||process.env.UPCLASS_MAGE_VORTEX==='all'&&profile.id===1&&(learning||port===2824)
const vortex=complete||process.env.UPCLASS_MAGE_VORTEX==='1'&&profile.id===1&&port===2823
const trialName=advancing?'advance':learning?'learn-'+style:stone?'stone':complete?'complete':vortex?'vortex':style
const file=resolvePlaytestSaveFile({...process.env,UPCLASS_PLAYTEST_SAVE_FILE:path('packages/server/data/mage-ii-'+trialName+'.sqlite')},DEFAULT_SAVE_FILE)
let board:Buffer|undefined,closePlans:(()=>void)|undefined
if(learning){
 const out=path('previews/mage-ii-board/dist/'+style)
 execFileSync(process.execPath,[path('previews/mage-ii-board/build.cjs'),out])
 board=readFileSync(out+'/index.html')
 if(!advancing)closePlans=(await import('./learning.mjs')).setupLearning(file+'.skills.sqlite',profile.id-1)
}
const services=withPlaytestStart(createDurableServices(file))
// Trial characters don't pass through the Novice class grant. Equip real
// Mage items once in this disposable save, so the normal server hand check applies.
const advancement=advancing?(await import('./advance-store.mjs')).start(file):null
const trial=services.save
const save=new Proxy(trial,{
  get(target,prop){
    if(prop==='loadOrCreatePlayer')return async(key:string,name:string)=>{
      const player=await target.loadOrCreatePlayer(key,name)
      if(!key.startsWith('mage:'))return player
      const {playerId}=player
      advancement?.prepare(playerId)
      if(complete){
        // The purchase receipt makes the grant idempotent across joins and map changes.
        const result=await target.commitBuy({requestId:'ff-mp-300-'+playerId,playerId,npcId:'qa',
          itemTypeId:ITEM.mpPotionL,qty:300,unitPrice:0,
          bagRules:{maxBagStacks:200,maxStackQty:9999,stackable:true,maxWeight:5900}})
        if(typeof result==='string')throw Error('Cannot supply playtest potions: '+result)
        if(!await services.world.getHotbar?.(playerId)){
          await services.world.saveHotbar?.(playerId,JSON.stringify({job:'mage',page:0,
            slots:{6:{kind:'item',id:ITEM.mpPotionL}},starter:[ITEM.mpPotionL]}))
        }
      }
      // Skip the Class I appearance picker for a fresh trial. Keep existing names intact.
      if(target.nameChoice && target.chooseName && !(await target.nameChoice(playerId)).chosen){
        const tag=playerId.replace(/[^a-zA-Z0-9]/g,'').slice(-5)
        const label=advancing?'Mage':style==='frostfire'?'Frostfire':'Thunder'
        await target.chooseName({requestId:'m2-name-'+tag,playerId,name:label+tag})
      }
      if(player.level<10)await target.applyKillReward({rewardId:'mage-ii-start-'+playerId,playerId,expGained:0,newLevel:10,newExp:0})
      for(const [slot,itemTypeId] of CLASS_KITS.mage){
        const id='mage-ii-'+playerId+'-'+slot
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
 slimeSpawns:vortex?[[175,0],[243,-85],[254,90],[343,0],[405,-120],[413,97],[489,-44],[512,56],[-240,60],[-330,0]].map(([x,y])=>({x:3840+x!,y:2160+y!})):
 [{x:4110,y:2160},{x:3570,y:2160},{x:4030,y:2340},{x:3620,y:2360},{x:3890,y:1940},{x:3300,y:2040}]})
const title=profile.title,otherTitle=profile.id===1?'Thunderstone':'Frostfire'
const game=createServer({...services,save})
const client=await vite({
 root:path('packages/client'),cacheDir:path('node_modules/.vite-mage-ii-'+trialName),
 define:{__MAGE_II_REALM__:JSON.stringify(style)},
 plugins:[vortex && (await import('./vortex-plugin.mjs')).plugin(path,complete,stone,learning,advancing),{name:'mage-ii-local',enforce:'pre',
   configureServer(server){
     if(board)server.middlewares.use('/mage-plan',(_req,res)=>{
       res.setHeader('Content-Type','text/html; charset=utf-8')
       res.setHeader('Cache-Control','no-store')
       res.end(board)
     })
   },
   // Only the two private Vite instances resolve this view. Leave the
   // actual game entry, warmup, protocol and other classes untouched.
   resolveId(source,importer){
     if(importer?.endsWith('/art/world/world.ts') && source==='./mage-art.ts' ||
        importer?.endsWith('/ui/character-painter.ts') && source==='../art/world/mage-art.ts')
       return path('previews/mage-ii-game/live.mjs').replaceAll('\\','/')
   },
   transformIndexHtml:{order:'pre',handler(html){
   const entry='<script type="module" src="/src/main.ts"></script>'
   if(vortex||!html.includes(entry))return html
   return html.replace(entry,`${entry}
   <a id="switch-path" href="${other}" style="position:fixed;left:50%;transform:translateX(-50%);top:4px;white-space:nowrap;font:600 12px system-ui;padding:3px 9px;border-radius:6px;z-index:12;color:#ffedbd;background:#10322ee8;border:1px solid #b9904a;text-decoration:none">${title}　⇄　${otherTitle}</a>`)
 }}}],server:{host,port:web,strictPort:true}
})
game.onShutdown(async()=>{await client.close();closePlans?.();advancement?.close();await services.save.close()})
await game.listen(port,host)
await client.listen()
console.log(advancing?'Mage II':profile.title,here)
