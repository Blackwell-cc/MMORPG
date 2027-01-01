// Run with the local vortex server and Playwright Chrome. Fresh local save per run.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs'),{join}=require('node:path')
const output=join(__dirname,'../mage-ii-field/dist')
mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 try{
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 // These optional authentication endpoints are absent from a playtest server.
 p.on('response',r=>{if(r.status()>=400&&!['/account-api/status','/beta'].includes(new URL(r.url()).pathname))errors.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 const shot=name=>p.screenshot({path:join(output,name+'.png')})
 await p.goto('http://127.0.0.1:5553/?mage=1&port=2823&slot=frostfire',{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&!document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:70000})
 await p.waitForSelector('.ff-slot[data-key="3"]')
 await p.waitForTimeout(650)
 await p.evaluate(()=>{
   window.results=[]
   window.__upclass.link.on('hit',e=>window.results.push([e.actionId,e.targetId,e.damage,e.killed]))
 })
 const move=async x=>p.mouse.move(x,415,{steps:3})
 const player=()=>p.evaluate(()=>{
   const l=window.__upclass.link,a=l.state.players.get(l.sessionId)
   return [a.x,a.y,a.hp,a.level,a.mageTrial]
 })
 const mode=process.argv[2]
 if(mode==='combo'){
  await move(930)
  await p.keyboard.press('e');await p.waitForTimeout(160);await p.keyboard.press('q')
  await p.waitForTimeout(530);await shot('gameFang')
  await p.waitForFunction(()=>document.querySelector('.ff-stack')?.textContent==='×1',null,{timeout:5000})
  await shot('gameCombo')
  await p.waitForTimeout(900)
  const begin=await player()
  await p.keyboard.down('a')
  await p.locator('.ff-slot[data-key="3"]').click()
  await p.waitForTimeout(480)
  await p.keyboard.up('a')
  assert.ok((await player())[0]<begin[0])
  assert.ok(await p.locator('.ff-slot[data-key="3"]').getAttribute('data-wait'))
  console.log('combo, movement and click passed')
 }else{
  const start=await player()
  assert.ok(start[4]&&start[3]>=10)
  await move(885);await p.keyboard.press('3')
  await p.waitForTimeout(600);await shot('fullRise')
  await p.keyboard.press('r')
  await p.waitForTimeout(340);await shot('full1')
  await p.waitForTimeout(540);await shot('fullBlast')
  await p.waitForTimeout(620)
  const hits=await p.evaluate(()=>window.results.filter(([id])=>id.includes('-pulse-')))
  const counts=[1,2,3,4].map(i=>hits.filter(([id])=>id.endsWith('-pulse-'+i)).length)
  console.log('hits per pulse',counts,'player',start)
  assert.ok(counts.every(n=>n>0&&n<=8))
  assert.equal(new Set(hits.map(([id])=>id.split('-pulse-')[0])).size,1)
  assert.equal(new Set(hits.map(([id,target])=>id+target)).size,hits.length)
  await p.keyboard.press('1');await p.waitForTimeout(160);await p.keyboard.press('2')
  await p.waitForTimeout(2600);await shot('gameLoot')
  const kills=await p.evaluate(()=>window.results.filter(e=>e[3]).length)
  console.log('kills after follow-up',kills)
  assert.ok(kills>0)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
