// G7.72 isolated playtest. Real server equip requests, in-memory database, local browser only.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {bagRulesOf} from '../../packages/server/src/shop/shop-service.ts'
import {ITEM} from '../../packages/shared/src/data/items.ts'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
if(process.env.UPCLASS_ENV==='production')throw Error('Local check only')
const host='127.0.0.1',port=Number(process.env.UPCLASS_FIT_PORT||2679)
const out=(p:string)=>fileURLToPath(new URL(p,import.meta.url))
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
const key=randomUUID(),name='Tracker'
const {playerId}=await s.save.loadOrCreatePlayer(key,name)
assert.ok((await s.save.chooseName({requestId:randomUUID(),playerId,name})).ok)
await s.save.applyKillReward({rewardId:'tracker-10',playerId,expGained:2460,newLevel:10,newExp:0})
const clothes=[ITEM.leatherCap,ITEM.travelerOutfit,ITEM.travelerPants]
const ids=[...clothes,ITEM.travelerShield,ITEM.trackerSword,ITEM.trackerShield]
for(const itemTypeId of ids){
 const record={requestId:randomUUID(),dropId:randomUUID(),playerId,itemTypeId,qty:1}
 assert.ok((await s.save.commitPickup(record,bagRulesOf()(itemTypeId))).ok)
}
const game=createServer(s,{server:{greet:false}})
const client=await vite({root:out('../../packages/client'),server:{host,port:0,strictPort:false,open:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors:string[]=[]
page.on('pageerror',(e:Error)=>errors.push(e.message))
page.on('response',(r:any)=>{
 if(r.status()>=400 && !r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())
})
// Observe actual canvas calls, including the cached shield. Only installed in this test browser.
await page.addInitScript(()=>{
 const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage
 const shields=new WeakSet()
 const hits=(window as any).trackerPaint={sword:0,shield:0}
 proto.drawImage=function(source:any,...args:any[]){
   const url=source?.src||''
   if(typeof url==='string'&&url.endsWith('/tracker-sword.png'))hits.sword++
   if(typeof url==='string'&&url.endsWith('/tracker-shield.png'))shields.add(this.canvas)
   if(shields.has(source))hits.shield++
   return Reflect.apply(draw,this,[source,...args])
 }
})
const checkHands=async(sword:boolean,shield:boolean)=>{
 await page.waitForTimeout(500)
 const painted=await page.evaluate(async()=>{
   const counts=(window as any).trackerPaint
   counts.sword=counts.shield=0
   await new Promise(resolve=>setTimeout(resolve,500))
   return [counts.sword>0,counts.shield>0]
 })
 assert.deepEqual(painted,[sword,shield],'drawn tracker sword / shield')
}
page.setDefaultTimeout(20000)
page.setDefaultNavigationTimeout(90000)
const shot=async (id:string)=>{if(process.argv.includes('--write'))await page.screenshot({path:out(id+'.png')})}
try{
 await game.listen(port,host)
 await client.listen()
 const base=client.resolvedUrls!.local[0]!
 await page.addInitScript((k:string)=>localStorage.setItem('upclass.playerKey',k),key)
 await page.goto(base+'?name='+name+'&port='+port+'&mute=1')
 await page.waitForSelector('.ahud canvas',{timeout:90000})
 await page.waitForTimeout(1200)
 await page.keyboard.press('i')
 await page.waitForSelector('.v88-slot[data-item]')
 const swap=async(id:string,takeOff=false)=>{
   const src=(takeOff?'.v88-equip':'.v88-slot')+'[data-item="'+id+'"]'
   await page.locator(src).click()
   await page.locator('.v88-pop-equip').click()
   await page.locator(src).waitFor({state:'detached'})
   const worn=await s.equipment.getEquipped(playerId)
   assert.equal(worn.some(v=>v.itemTypeId===id),!takeOff)
 }
 for(const id of [...clothes,ITEM.travelerShield,ITEM.trackerSword,ITEM.trackerShield])await swap(id)
 await page.reload()
 await page.waitForSelector('.ahud canvas',{timeout:90000})
 await page.waitForFunction(()=> (window as any).trackerPaint.shield>0 && (window as any).trackerPaint.sword>0)
 await page.waitForTimeout(1600)
 await checkHands(true,true)
 await shot('field')
 await page.locator('.ahud-portrait').click()
 for(const id of [...clothes,ITEM.trackerSword,ITEM.trackerShield])await page.waitForSelector('.v88-equip[data-item="'+id+'"]')
 await page.waitForTimeout(500)
 await shot('inventory')
 await page.keyboard.press('i')
 await swap(ITEM.trackerSword,true)
 await checkHands(false,true)
 await swap(ITEM.travelerShield)
 await checkHands(false,false)
 await swap(ITEM.trackerSword)
 await checkHands(true,false)
 await swap(ITEM.trackerShield)
 await checkHands(true,true)
 for(const id of clothes)await swap(id,true)
 await checkHands(true,true)
 for(const id of clothes)await swap(id)
 assert.deepEqual((await s.equipment.getEquipped(playerId)).map(v=>v.itemTypeId).sort(),[...clothes,ITEM.trackerShield,ITEM.trackerSword].sort())
 assert.deepEqual(errors,[])
 console.log('Local client and server: tracker outfit, individual hands, removal and swap OK')
}catch(e){
 console.log(await page.evaluate(()=>(window as any).trackerPaint),errors)
 await page.screenshot({path:out('diagnostic.png')})
 throw e
}finally{
 await browser.close()
 await client.close()
 await game.gracefullyShutdown(false)
 await s.save.close()
}
