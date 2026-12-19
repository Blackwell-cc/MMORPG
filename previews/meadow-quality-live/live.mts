import { setGearEffects } from '../../packages/server/src/growth/combat-stats.ts'
import { rollMeadowQuality } from '../../packages/shared/src/data/meadow-quality.ts'
import {matchMaker} from 'colyseus'
import {setTrialClasses} from '../../packages/server/src/trial-classes.ts'
import {playtestIdentity} from '../../packages/server/src/rooms/mage.ts'
import {MEADOW_DROPS} from '../../packages/shared/src/data/youngleaf.ts'
import {rollDrops} from '../../packages/shared/src/rules/combat.ts'
// G7.83 isolated playtest. Real server equip requests, in-memory database, local browser only.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {ITEM} from '../../packages/shared/src/data/items.ts'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
if(process.env.UPCLASS_ENV==='production')throw Error('Local check only')
const host='127.0.0.1',port=Number(process.env.UPCLASS_FIT_PORT||2791)
const out=(p:string)=>fileURLToPath(new URL(p,import.meta.url))
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
const archer=process.argv.includes('--archer'),role=archer?'archer':'mage'
setTrialClasses(true)
setGearEffects(true)
const key=randomUUID(),name=archer?'Archer':'Mage'
const identity=playtestIdentity(key,archer?{archerTrial:true}:{mageTrial:true})
assert.ok(identity.archerTrial||identity.mageTrial)
const {playerId}=await s.save.loadOrCreatePlayer(identity.playerKey,name)
assert.ok((await s.save.chooseName({requestId:randomUUID(),playerId,name})).ok)
await s.save.applyKillReward({rewardId:'meadow-10',playerId,expGained:2460,newLevel:10,newExp:0})
const clothes=[ITEM.leatherCap,ITEM.travelerOutfit,ITEM.travelerPants]
const held=archer?[ITEM.acornBow]:[ITEM.leafStaff,ITEM.puffcapBook]
const ids=[...clothes,...held]
for(const itemTypeId of ids){
 const table=Object.values(MEADOW_DROPS).find(rows=>rows.some(d=>d.itemTypeId===itemTypeId))!
 let i=0
 const [drop]=rollDrops(table,()=>table[i++]?.itemTypeId===itemTypeId?0:.99999)
 assert.equal(drop?.itemTypeId,itemTypeId)
 assert.equal(drop?.qty,1)
 const [ground]=s.loot.spawnDrops({
   monsterId:randomUUID(),x:12,y:12,topDamagePlayerId:playerId,now:0,
   drops:[{...drop,quality:rollMeadowQuality(itemTypeId,randomUUID(),()=>.99),x:12,y:12}]
 })
 assert.ok(ground)
 const got=await s.loot.pickup({requestId:randomUUID(),playerId,playerX:12,playerY:12,dropId:ground.dropId,now:1})
 assert.ok(got.ok,itemTypeId)
}
const game=createServer(s,{server:{greet:false}})
const client=await vite({root:out('../../packages/client'),server:{hmr:false,host,port:0,strictPort:false,open:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const page=await browser.newPage({viewport:{width:1366,height:768}})
const errors:string[]=[]
page.on('pageerror',(e:Error)=>errors.push(e.message))
page.on('response',(r:any)=>{
 if(r.status()>=400 && !r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())
})
// Track which held textures actually draw. The bow is rendered from a cached flexed sheet.
await page.addInitScript(()=>{
 const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage
 const bows=new WeakSet()
 const hits=(window as any).paint={bow:0,staff:0,book:0}
 proto.drawImage=function(source:any,...args:any[]){
   const url=String(source?.src||'')
   if(url.endsWith('/held/leaf-staff.png'))hits.staff++
   if(url.endsWith('/held/puffcap-book.png'))hits.book++
   if(url.endsWith('/held/acorn-bow.png'))bows.add(this.canvas)
   if(bows.has(source)){
     if(this.canvas.width===432&&this.canvas.height===984)bows.add(this.canvas)
     else hits.bow++
   }
   return Reflect.apply(draw,this,[source,...args])
 }
})
const check=async(bow:boolean,staff:boolean,book:boolean)=>{
 await page.waitForTimeout(450)
 const paint=await page.evaluate(async()=>{
   const p=(window as any).paint
   p.bow=p.staff=p.book=0
   await new Promise(resolve=>setTimeout(resolve,500))
   return [p.bow>0,p.staff>0,p.book>0]
 })
 assert.deepEqual(paint,[bow,staff,book])
}
page.setDefaultTimeout(20000)
page.setDefaultNavigationTimeout(90000)
const shot=async (id:string)=>{if(process.argv.includes('--write'))await page.screenshot({path:out(id+'.png')})}
try{
 await game.listen(port,host)
 await client.listen()
 const base=client.resolvedUrls!.local[0]!
 await page.addInitScript(([k,r]:string[])=>localStorage.setItem('upclass.playerKey.'+r+'.main.default',k),[key,role])
 await page.goto(base+'?name='+name+'&port='+port + '&mute=1&'+role+'=1')
 await page.waitForSelector('.ahud canvas',{timeout:90000})
 await page.waitForTimeout(1200)
 await page.keyboard.press('i')
 await page.waitForSelector('.v88-slot[data-item]')
 const original = new Map((await s.save.getInventory(playerId)).map(x=>[x.itemTypeId,x.stackId]))
 const swap=async(id:string,takeOff=false)=>{
   const src=(takeOff?'.v88-equip':'.v88-slot')+'[data-item="'+id+'"]'+(!takeOff?'[data-stack="'+original.get(id)+'"]':'')
   await page.locator(src).click()
   if(!takeOff && held.includes(id)){
     assert.ok(!(await page.locator('body').innerText()).includes('ซื้อที่ช่างตีเหล็ก'))
     if(id===held[0] && (await page.locator('.v88-slot[data-item]').count())<=2){
       await page.waitForTimeout(450)
       await shot(role+'-bag')
     }
   }
   await page.locator('.v88-pop-equip').click()
   await page.locator(src).waitFor({state:'detached'})
   const worn=await s.equipment.getEquipped(playerId)
   assert.equal(worn.some(v=>v.itemTypeId===id),!takeOff)
   assert.ok(worn.every(v=>v.quality?.grade==="rare"&&v.quality.options.length===2))
 }
 for(const id of ids)await swap(id)
 // Extra copies in the temporary bag show all three allowed grades side by side.
 const spare=archer?ITEM.acornBow:ITEM.leafStaff
 for(const value of [.05,.70,.99]){
   const [ground]=s.loot.spawnDrops({monsterId:randomUUID(),topDamagePlayerId:playerId,x:0,y:0,now:0,
     drops:[{itemTypeId:spare,qty:1,x:0,y:0,quality:rollMeadowQuality(spare,randomUUID(),()=>value)}]})
   assert.ok((await s.loot.pickup({requestId:randomUUID(),playerId,playerX:0,playerY:0,dropId:ground!.dropId,now:1})).ok)
 }
 await page.reload()
 await page.waitForSelector('.ahud canvas',{timeout:90000})
 await page.waitForFunction((a:boolean)=>{const p=(window as any).paint;return a?p.bow>0:p.staff>0&&p.book>0},archer)
 await page.waitForTimeout(1200)
 await check(archer,!archer,!archer)
 await shot(role+'-field')
 // Confirm the live room applies a ranged hit with the class hands equipped.
 const rooms=await matchMaker.query({})
 const room=rooms.map(r=>matchMaker.getLocalRoomById(r.roomId)).find(r=>r?.state?.monsters?.size)
 assert.ok(room)
 const health=()=>Array.from(room.state.monsters.values(),(m:any)=>m.hp)
 const start=health()
 await page.keyboard.press('q')
 let damaged=false
 for(let i=0;i<35&&!damaged;i++){
   await page.waitForTimeout(100)
   damaged=health().some((hp,i)=>hp<start[i]!)
 }
 assert.ok(damaged,role+' ranged attack should damage a field monster')
 await page.keyboard.press('Escape')
 await page.locator('.ahud-portrait').click()
 for(const id of ids)await page.waitForSelector('.v88-equip[data-item="'+id+'"]')
 await page.waitForTimeout(450)
 await shot(role)
 const stat=archer?"dex":"int"
 const combat=archer?0:2
 const value = async()=>Number(await page.locator(".v88-combat-row b").nth(combat).textContent())
 const before = await value()
 const plus=page.locator('.v88-stat-btn.more[data-stat="'+stat+'"]')
 await plus.click()
 await plus.click()
 await page.mouse.move(680,600)
 await page.waitForTimeout(280)
 const delta=Number(await page.locator(".v88-combat-row .v88-gain").nth(combat).textContent())
 console.log('preview',before,delta,await page.locator(".v88-stat-value").allTextContents(), await page.locator('[data-smooth]').count())
 await shot(role+'-plan')
 await page.keyboard.press("i")
 await page.waitForTimeout(350)
 if (await page.locator('.v88-character').isVisible() && await page.locator('.v88-bag').isVisible()) {
   await page.locator('.v88-slot[data-grade="rare"]').click()
   await page.waitForTimeout(600)
   await page.waitForFunction(()=>document.querySelectorAll(".v88-character[data-smooth],.v88-bag[data-smooth],.v88-pop[data-smooth]").length===3,null,{timeout:5000})
   await shot(role+'-details')
   const popup = page.locator('.v88-pop')
   assert.ok(!(await popup.innerText()).match(/ครั้งละ|โอกาส [0-9]/))
   assert.equal(await popup.locator('.gear-options span').count(),2)
   assert.deepEqual(await page.locator('.v88-slot .gear-frame').evaluateAll(ns=>ns.map(n=>(n as HTMLElement).dataset.rank).sort()),["I","II","III"])
   assert.equal(await page.locator('.v88-pop .gear-frame').getAttribute('data-level'),"Lv.10")
   for (const size of [{width:1280,height:720},{width:2560,height:1080},{width:1366,height:768}]) {
     await page.setViewportSize(size)
     await page.waitForTimeout(300)
     if (!await popup.isVisible()) await page.locator('.v88-slot[data-grade="rare"]').click()
     await page.waitForTimeout(160)
     await page.waitForFunction(()=>document.querySelectorAll(".v88-character[data-smooth],.v88-bag[data-smooth],.v88-pop[data-smooth]").length===3,null,{timeout:5000})
     assert.equal(await page.locator('.v88-character[data-smooth],.v88-bag[data-smooth],.v88-pop[data-smooth]').count(),3)
     const box=await popup.boundingBox()
     assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=size.width && box.y+box.height<=size.height)
   }
   await page.locator('.v88-slot[data-grade="rare"]').click()
 }
 await page.keyboard.press("i")
 assert.equal(delta,archer?2:4)
 await page.locator(".v88-stat-confirm").click()
 await page.waitForFunction(([idx,n])=>Number(document.querySelectorAll(".v88-combat-row b")[idx!]!.textContent)===n,[combat,before+delta],{timeout:4000})
 await page.mouse.move(680,600)
 await shot(role+"-applied")
 await page.keyboard.press('i')
 if(archer){
   await swap(ITEM.acornBow,true)
   await check(false,false,false)
   await swap(ITEM.acornBow)
 }else{
   await swap(ITEM.leafStaff,true)
   await check(false,false,true)
   await swap(ITEM.puffcapBook,true)
   await check(false,false,false)
   await swap(ITEM.leafStaff)
   await check(false,true,false)
   await swap(ITEM.puffcapBook)
 }
 for(const id of clothes)await swap(id,true)
 await check(archer,!archer,!archer)
 for(const id of clothes)await swap(id)
 assert.deepEqual((await s.equipment.getEquipped(playerId)).map(v=>v.itemTypeId).sort(),ids.sort())
 assert.deepEqual(errors,[])
 console.log('Local client and server: ' + role + ' outfit, individual hands, removal and swap OK')
}catch(e){
 console.log(await page.evaluate(()=>(window as any).paint),errors)
 await page.screenshot({path:out(role+'-diagnostic.png')})
 throw e
}finally{
 await browser.close()
 await client.close()
 await game.gracefullyShutdown(false)
 await s.save.close()
}
