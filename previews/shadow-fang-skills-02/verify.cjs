const {chromium}=require("playwright"),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:780},locale:'th-TH'})
 p.on('response',r=>{if(r.status()>=500)console.log(r.status(),r.url().split('?')[0])})
 const errors=[];p.on('pageerror',e=>console.log('error',e.stack?.slice(0,360)));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))console.log(m.text().slice(0,250))});p.setDefaultTimeout(35000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
 require('node:fs').mkdirSync(process.argv[2],{recursive:true})
 const snap=n=>p.screenshot({path:path.join(process.argv[2],n+'.png')})
 await p.goto('http://127.0.0.1:5579/?assassin=1&port=2779&slot=qa'+Date.now().toString(36))
 await p.locator('.nm-root input').fill('Fang'+String(Date.now()).slice(-4))
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.selfPos?.()&&window.__upclassGame.scene.scenes[0]?.world?.selfView?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
 await p.waitForTimeout(480)

 await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].potions.slots.entries()['1']?.id==='fang.0')
 const info=()=>p.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return [s.potions.slots.entries(),s.hotbar.dropLog,s.potions.slots.room?.synced,Object.keys(localStorage).filter(x=>x.endsWith("stocked"))]})
 await p.evaluate(()=>{window.actions=[];window.__upclassGame.scene.scenes[0].link.room.onMessage('fang.state',m=>window.actions.push(m))})

 const events=()=>p.evaluate(()=>window.actions)
 const slots=(await info())[0]
 assert.deepEqual(['1','2','3','4','5'].map(k=>slots[k]?.id),['fang.0','fang.1','fang.2','fang.3','fang.7'])
 const cast=async(k,delay,name)=>{
   const index=[0,1,2,3,7][+k-1],n=(await events()).length
   await p.keyboard.press(k)
   await p.waitForFunction(({index,n})=>window.actions.slice(n).some(m=>m.skill===index),{index,n},{timeout:3000})
   await p.waitForTimeout(delay)
   await snap(name)
   await p.waitForFunction(({index,n})=>window.actions.slice(n).some(m=>m.resolve===index||m.coat),{index,n},{timeout:3500})
   const batch=(await events()).slice(n)
   const hits=batch.filter(m=>m.impact)
   console.log(name,hits.map(m=>[m.impact.count,m.impact.spent]),batch.find(m=>m.bonus)?.bonus)
   await p.waitForTimeout(530)
   return batch
 }
 await p.mouse.move(822,358)
 if(process.argv.includes('--plan')){
   await p.keyboard.press('k');await p.waitForTimeout(500)
   const drag=async(i,x)=>{
  const box=await p.locator('[data-fang="'+i+'"]').boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await p.mouse.down();await p.mouse.move(x,730,{steps:14});await p.mouse.up();await p.waitForTimeout(130)
 }


   const active=p.locator('.assassin-board:not([hidden])')
   assert.equal(await active.locator('[data-fang]').count(),8)
   await active.locator('.skw-minus').click({timeout:3000})
   await active.locator('[data-fang="1"]').click()
   await active.locator('.skw-up').click({timeout:3000})
   await active.locator('.skw-confirm').click()
   await p.waitForFunction(()=>window.actions.some(m=>m.learned&&m.ranks[1]===6),null,{timeout:3500})
   await drag(5,626)
   assert.notEqual((await info())[0]['6']?.id,'fang.5')
   await drag(1,626)
   console.log((await info())[1])
   assert.equal((await info())[0]['6'].id,'fang.1')
   await p.keyboard.press('Escape');await p.waitForTimeout(410)
   await p.mouse.move(447,355);await p.keyboard.press('6')
   await p.waitForFunction(()=>window.actions.some(m=>m.skill===1&&m.rank===6),null,{timeout:3500})
   await p.waitForTimeout(460);await snap('left')
 }else if(process.argv.includes('--sun')){
   await cast('3',238,'bind')
   await cast('1',270,'viper')
   const sun=await cast('5',420,'sun')
   assert(sun.some(m=>m.spent>0&&m.bonus?.guard))
   console.log('spread',sun.find(m=>m.spread)?.spread?.to?.length)
   await snap('after')
 }else if(process.argv.includes('--buff')){
   await cast('4',310,'coat')
   await p.keyboard.down('d');await p.waitForTimeout(495);await p.keyboard.up('d')
   await p.waitForTimeout(180)
   await p.mouse.move(704,345);await p.mouse.down()
   await p.waitForTimeout(2270);await snap('blood');await p.mouse.up()
   assert((await events()).some(m=>m.impact?.coated&&m.impact.count>=2))
   console.log('buff hits',(await events()).filter(m=>m.impact?.coated).length)
 }else{
   await p.keyboard.press('k');await p.waitForTimeout(380);await snap('board')
   await p.keyboard.press('Escape');await p.waitForTimeout(300)
   await cast('1',255,'first')
   const binds=await cast('3',240,'chains')
   assert(binds.some(m=>m.impact?.slow===40))
   await cast('1',260,'again')
   await snap('marks')
   const moon=await cast('2',318,'moon')
   await snap('guard')
   await p.waitForTimeout(1900)
   console.log('absorb',(await events()).filter(m=>m.spentShield).length)
   assert(moon.some(m=>m.bonus?.guard))
   assert(moon.filter(m=>m.impact).every(m=>m.impact.count===0))
   if(moon.some(m=>m.impact?.spent===3))assert.equal(moon.filter(m=>m.bonus?.cut===350).length,1)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
