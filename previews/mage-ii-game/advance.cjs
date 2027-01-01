const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {join}=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const side=process.argv[2]==='stone'?1:0,job=side?'thunderstone':'frostfire'
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 p.setDefaultTimeout(18000)
 const shot=id=>p.screenshot({path:join(__dirname,'../mage-ii-board/dist/'+job+'-advance-'+id+'.png'),timeout:30000})
 const errors=[]
 p.on('response',r=>{if(r.status()===404&&!/account-api|\/beta/.test(r.url()))console.log(r.url())})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.log(m.text().slice(0,260))})
 p.on('dialog',d=>{console.log(d.message());d.accept()})
 const key=k=>p.keyboard.press(k)
 // Exercise actual mouse input and measure the server clock, including the visual release beat.
 async function shots(label,rate){
  await p.evaluate(()=>{
   const l=window.__upclass.link
   window.mageShots=[]
   window.stopShots=l.on('action',e=>{
    if(e.actorId===l.sessionId&&e.moveId==='mage.basic')window.mageShots.push([e.startedAt,e.resolvesAt-e.startedAt,e.rate??1])
   })
  })
  await p.mouse.move(835,455,{steps:3})
  for(let i=0;i<45;i++){
   await p.mouse.click(835,455)
   await p.waitForTimeout(95)
   if(await p.evaluate(()=>window.mageShots.length>=3))break
  }
  const events=await p.evaluate(()=>{window.stopShots?.();return window.mageShots})
  console.log(label,events.map(([t,d,r],i)=>[i?Math.round(t-events[i-1][0]):0,Math.round(d),r]))
  assert.ok(events.length>=3,'Expected three basic attacks '+label)
  for(const [,d,r] of events){
   assert.equal(r,rate)
   assert.ok(Math.abs(d-500/1.5/r)<1)
  }
  await p.waitForTimeout(950)
 }
 const ready=()=>p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&!document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:70000})
 await p.addInitScript(()=>{
   window.starts=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){window.starts.push({time:performance.now(),pitch:this.playbackRate.value,duration:this.buffer?.duration});return start.apply(this,args)}
 })
 try{
  await p.goto('http://127.0.0.1:5558/?mage=1&port=2828&slot=qa-'+job+'-'+Date.now().toString(36),{waitUntil:'commit'})
  await ready()
  const rate=side?1.08:1.04
  await shots('Mage I',1)
  await key('k')
  await p.locator('.skw-head button:visible').filter({hasText:'เส้นทางอาชีพ'}).first().click()
  await p.locator('.ac-card[data-career="'+job+'"] button').first().click()
  await shot('choose')
  await p.getByRole('button',{name:'ยืนยันเลือกสายนี้ถาวร'}).click()
  const bar=p.locator('.ff-slot[data-key="1"]')
  await bar.waitFor()
  console.log('selected',await bar.getAttribute('title'))
  await shots('Mage II',rate)
  await key('k')
  const frame=p.frameLocator('iframe[title^="ผังสกิล"]')
  await frame.getByText('แต้มคงเหลือ 30 / 30').waitFor()
  await frame.getByText('จัดชุดแนะนำ').click()
  await shot('plan')
  await frame.getByText('ยืนยันอัปสกิล').click()
  await p.waitForSelector('iframe[title^="ผังสกิล"]',{state:'detached'})
  const learned=await bar.getAttribute('title')
  console.log('learned',learned)
  assert.match(learned,/Lv\.5/)
  await p.mouse.move(1050,411,{steps:3})
  await p.evaluate(()=>window.starts.length=0)
  await key('1')
  await p.waitForFunction(()=>!!document.querySelector('.ff-slot[data-key="1"]').dataset.wait)
  await shot('cast')
  await p.waitForTimeout(1400)
  const clips=await p.evaluate(()=>window.starts)
  console.log('audio sources',clips.length,'pitches',clips.map(c=>c.pitch.toFixed(2)).join(','))
  assert.ok(clips.length>0,'No audio playback after cast')
  await p.reload({waitUntil:'commit'})
  await ready()
  await bar.waitFor()
  await shots('reloaded',rate)
  await key('k')
  await frame.getByText('คลาส 1 ›').click()
  await p.locator('.skw-head button:visible').filter({hasText:'เส้นทางอาชีพ'}).first().waitFor()
  await key('k')
  assert.equal(await bar.getAttribute('title'),learned)
  await shot('return')
  assert.deepEqual(errors,[])
  console.log('reconnected',job)
 }catch(e){await shot('error').catch(()=>{});throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
