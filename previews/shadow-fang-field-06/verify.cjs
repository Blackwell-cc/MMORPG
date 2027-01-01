const {chromium}=require("playwright"),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:780},locale:'th-TH'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
 const snap=n=>p.screenshot({path:path.join(process.argv[2],n+'.png')})
 await p.goto('http://127.0.0.1:5576/?assassin=1&port=2776&slot=qa'+Date.now().toString(36))
 await p.locator('.nm-root input').fill('Fang'+String(Date.now()).slice(-4))
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>window.__fang06?.armed&&window.__upclassGame?.scene.scenes[0]?.selfPos?.()&&window.__upclassGame.scene.scenes[0]?.world?.selfView?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
 await p.waitForTimeout(480)
 await p.waitForFunction(()=>document.body.innerText.includes('Shadow Fang'))
 const pos=()=>p.evaluate(()=>{
  const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId)
  const actor=s.world.selfView();return {...window.__fang06,pos:[me.x,me.y],hp:me.hp,side:actor.facing,moving:actor.moving,state:actor.action?.move?.moveId,flashes:s.world.galeContacts?.flashes?.length}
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
 console.log('ready',await pos())
 await snap('idle')
 for(const [key,state] of [['a','walk'],['d','run']]){
  await p.keyboard.press('v')
  await p.keyboard.down(key)
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.selfView().moving,null,{timeout:3000})
  await p.waitForTimeout(290)
  const status=await pos(); console.log(state,status);assert.equal(status.side,key==='a'?-1:1);assert.equal(status.mode,state)
  await snap(state)
  await p.keyboard.up(key)
  await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].world.selfView().moving)
 }
 await p.keyboard.press('o')
 await p.waitForTimeout(260)
 assert.match(await p.locator('#fang06').innerText(),/Assassin/)
 assert.ok((await pos()).swap);await snap('swap')
 await p.keyboard.press('o')
 const targets=await aim()
 console.log('targets',targets.slice(0,3))
 const target=targets.find(t=>t.id.startsWith('slime-')&&Math.abs(t.y-360)<95&&t.d>112)??targets.find(t=>t.id.startsWith('slime-'))
 assert.ok(target)
 assert.equal((await pos()).swap,false)
 await p.evaluate(()=>{
   window.seenHits=new Set()
   function sample(){
     const s=window.__upclassGame.scene.scenes[0]
     for(const h of s.world.galeContacts.flashes)window.seenHits.add(h.i)
     if(window.__fang06.light)window.sawTrail=true
     if(window.seenHits.size<3||!window.sawTrail)requestAnimationFrame(sample)
   }
   sample()
 })
 await p.mouse.click(target.x,target.y)
 try{
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.galeContacts?.flashes.length>0,null,{timeout:6500})
  await snap('cut')
  await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.galeContacts.flashes.some(h=>h.i===2),null,{timeout:5000})
  await snap('finish')
  await p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].hitLog.some(e=>e.targetId===id&&e.killed),target.id,{timeout:8000})
  const triple=await p.evaluate(id=>window.__upclassGame.scene.scenes[0].hitLog.filter(e=>e.targetId===id&&e.damage>0).slice(0,3),target.id)
  assert.equal(new Set(triple.map(e=>e.actionId)).size,1)
  assert.deepEqual(triple.map(e=>e.hitIndex),[0,1,2])
  assert.deepEqual(await p.evaluate(()=>[window.sawTrail,...window.seenHits]),[true,0,1,2])
 }finally{
  console.log('end',await pos(),errors.slice(0,3))
  console.log(await p.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return s.hitLog.map(e=>[e.actionId,e.hitIndex,e.targetId,e.damage,e.hpAfter])}))
  await snap('end')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
