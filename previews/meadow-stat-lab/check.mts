import {setGearEffects,setClassTrial} from '../../packages/server/src/growth/combat-stats.ts'
import {setTrialClasses} from '../../packages/server/src/trial-classes.ts'
import {playtestIdentity} from '../../packages/server/src/rooms/mage.ts'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {createServer as vite} from 'vite'
import {createServer} from '../../packages/server/src/app.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
if(process.env.UPCLASS_ENV==='production') throw Error("local check only")
const host='127.0.0.1', port=Number(process.env.UPCLASS_FIT_PORT||2876)
const out=(p:string)=>fileURLToPath(new URL(p,import.meta.url))
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
setTrialClasses(true)
setGearEffects(true)
setClassTrial(true)
const game=createServer(s,{server:{greet:false}})
const client=await vite({root:out('../../packages/client'),server:{hmr:false,host,port:0,strictPort:false,open:false},logLevel:'error'})
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio']})
try{
 await game.listen(port,host)
 await client.listen()
 for(const [role,stat,width,height] of [['mage','int',1366,768],['archer','dex',1280,720],['warrior','str',1600,900]] as const){
   const key=randomUUID(), name=role+'Test'
   const identity=playtestIdentity(key, {archerTrial:role==='archer',mageTrial:role==='mage'})
   const {playerId}=await s.save.loadOrCreatePlayer(identity.playerKey,name)
   assert.ok((await s.save.chooseName({requestId:randomUUID(),playerId,name})).ok)
   const page=await browser.newPage({viewport:{width,height}})
   const errors:string[]=[]
   page.on('pageerror',(e:Error)=>errors.push(e.message))
   page.setDefaultTimeout(14000)
   await page.addInitScript(([k,r]:string[])=>localStorage.setItem('upclass.playerKey'+(r==='warrior'?'':'.'+r+'.main.default'),k),[key,role])
   try{
     await page.goto(client.resolvedUrls!.local[0]+'?name='+name+'&port='+port+'&mute=1&'+role+'=1')
     await page.waitForSelector('.ahud-portrait',{timeout:50000})
     await page.waitForTimeout(850)
     await page.locator('.ahud-portrait').click()
     await page.locator('.v88-more').click()
     const sheet=page.locator('.v88-sheet')
     await sheet.waitFor({state:'visible'})
     await page.waitForTimeout(300)
     const pts=(await page.locator('.v88-stat-value').allTextContents()).map(Number)
     console.log(role,pts,await sheet.locator('header').innerText())
     assert.equal(pts.reduce((a:number,b:number)=>a+b,0),60)
     assert.ok(await sheet.evaluate((e:HTMLElement)=>e.scrollHeight<=e.clientHeight+1 && e.getBoundingClientRect().right<=innerWidth))
     await page.locator('.v88-stat-btn.more[data-stat="'+stat+'"]').click()
     await page.mouse.move(20,20)
     await page.waitForTimeout(250)
     assert.ok(await sheet.locator('strong').count()>0)
     if(process.argv.includes('--write')) await page.screenshot({path:out(role+'.png')})
     const expected=role==="mage"?44:role==="archer"?52:51
     await page.locator(".v88-stat-confirm").click()
     await page.waitForFunction((value:number)=>Number(document.querySelector(".v88-sheet-body div b")?.textContent)===value,expected,{timeout:5000})
     const stored=await s.save.loadGrowth(playerId)
     assert.equal(stored.record.statsAdded[stat],1)
     console.log("confirmed", role, stat, expected)
     await page.keyboard.press('Escape')
     assert.ok(await sheet.isHidden())
     assert.ok(await page.locator('.v88-character').isVisible())
     assert.deepEqual(errors,[])
   }catch(e){console.error(errors.slice(0,2));await page.screenshot({path:out('debug.png')});throw e}
   finally{await page.close()}
 }
}finally{
 await browser.close()
 await client.close()
 await game.gracefullyShutdown(false)
 await s.save.close()
}
