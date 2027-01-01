const {chromium}=require("playwright"),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:780},locale:'th-TH'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
 require('node:fs').mkdirSync(process.argv[2],{recursive:true})
 const snap=n=>p.screenshot({path:path.join(process.argv[2],n+'.png')})
 await p.goto('http://127.0.0.1:5570/?assassin=1&port=2770&slot=qa'+Date.now().toString(36))
 await p.locator('.nm-root input').fill('Gale'+String(Date.now()).slice(-4))
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.selfPos?.()&&window.__upclassGame.scene.scenes[0]?.world?.selfView?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
 await p.waitForTimeout(480)
 const pos=()=>p.evaluate(()=>{
  const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId)
  const actor=s.world.selfView();return {pos:[me.x,me.y],hp:me.hp,side:actor.facing,moving:actor.moving,state:actor.action?.move?.moveId,flashes:s.world.galeContacts?.flashes?.length}
 })
 const aim=()=>p.evaluate(()=>{
  const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main,me=s.selfPos(),arr=[]
  s.link.state.monsters.forEach((m,id)=>{
   const a=s.remotePos(s.monsters.get(id))
   if(!a||m.hp<=0)return
   const d=Math.hypot(a.x-me.x,a.y-me.y)
   const x=(a.x-cam.worldView.x)*cam.zoom,y=(a.y-cam.worldView.y)*cam.zoom-18
   if(d<440&&x>200&&x<1050&&y>160&&y<590)arr.push({id,x,y,hp:m.hp,d})
  })
  return arr.sort((a,b)=>Math.abs(a.d-215)-Math.abs(b.d-215))
 })

 await p.waitForSelector('#swallow span:not(:empty)',{timeout:5000})
 await p.evaluate(()=>{
   window.actions=[]
   const s=window.__upclassGame.scene.scenes[0]
   s.link.room.onMessage('gale.state',m=>window.actions.push(m))
 })
 await snap('field')

 const events=()=>p.evaluate(()=>window.actions)
 const casts=()=>p.evaluate(()=>window.actions.filter(m=>m.path))
 await p.locator('#swallow [data-add="1"]').click()
 await p.waitForSelector('#swallow span:text("Lv.2")')
 let multi=0
 for(let i=0;i<5;i++){
   const arr=(await aim()).filter(a=>a.d<284).sort((a,b)=>b.hp-a.hp)
   console.log("in range",arr.length)
   if(arr[0])await p.mouse.move(arr[0].x,arr[0].y)
   await p.keyboard.press(i%2?'e':'q')
   await p.waitForFunction(n=>window.actions.filter(m=>m.path).length>n,i,{timeout:3500}).catch(async e=>{console.log((await events()).slice(-1));throw e})
   if(i===0)await p.keyboard.press('e')
   await p.waitForTimeout(118)
   if(i!==3)await snap('swoop'+i)
   await p.waitForTimeout(395)
   const log=await events(), fired=await casts(), start=fired.at(-1)
   assert.equal(fired.length,i+1)
   assert.equal(start.path.side,i%2?1:-1)
   assert.equal(start.mp,i===4?0:13)
   assert.equal(start.repeat,i===4)
   assert.equal(start.empowered,i===3)
   if(i===3)assert.equal(start.free,1390)
   const hits=log.slice(log.findLastIndex(m=>m.path)).filter(e=>e.impact).map(e=>e.impact.id)
   console.log({i,mp:start.mp,returning:!!start.path.returning,side:start.path.side,hits,wings:log.at(-1).wings,free:start.free})
   multi=Math.max(multi,hits.length)
   assert.ok(hits.length<=6&&new Set(hits).size===hits.length)
   assert.equal(log.at(-1).wings,i<3?i+1:0)
   if(i===2)await snap('full')
   if(i!==3)await p.waitForTimeout(1050)
 }
 assert.ok(multi>=2)
 await p.waitForTimeout(1100)
 const before=(await pos()).pos
 await p.keyboard.down('a');await p.waitForTimeout(370);await p.keyboard.up('a')
 assert.ok((await pos()).pos[0]<before[0])
 assert.deepEqual(errors,[])
 console.log('passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
