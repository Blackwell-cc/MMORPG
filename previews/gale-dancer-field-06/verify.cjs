const {chromium}=require("playwright"),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:780},locale:'th-TH'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
 const snap=n=>p.screenshot({path:path.join(process.argv[2],n+'.png')})
 await p.goto('http://127.0.0.1:5566/?assassin=1&port=2766&slot=qa'+Date.now().toString(36))
 await p.locator('.nm-root input').fill('Gale'+String(Date.now()).slice(-4))
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>window.__gale06?.armed&&window.__upclassGame.scene.scenes[0].selfPos()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
 await p.waitForTimeout(480)
 const pos=()=>p.evaluate(()=>{
  const s=window.__upclassGame.scene.scenes[0],me=s.link.state.players.get(s.link.sessionId)
  return {pos:[me.x,me.y],hp:me.hp,...window.__gale06}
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
  await p.waitForFunction(st=>window.__gale06.state===st,state,{timeout:3000})
  await p.waitForTimeout(290)
  const status=await pos()
  console.log(state,status)
  assert.equal(status.side,key==='a'?-1:1)
  await snap(state)
  await p.keyboard.up(key)
  await p.waitForFunction(()=>window.__gale06.state==='idle')
 }
 await p.keyboard.press('o')
 await p.waitForTimeout(260)
 assert.ok((await pos()).swap)
 await snap('swap')
 await p.keyboard.press('o')
 const targets=await aim()
 console.log('targets',targets.slice(0,3))
 const target=targets.find(t=>t.id.startsWith('slime-')&&Math.abs(t.y-360)<94&&t.d>112)??targets.find(t=>t.id.startsWith('slime-'))
 assert.ok(target)
 await p.mouse.click(target.x,target.y)
 try{
  await p.waitForFunction(()=>window.__gale06.state==='attack'&&window.__gale06.ms>290,null,{timeout:5500})
  await snap('cut')
  await p.waitForFunction(()=>window.__gale06.contacts>=3,null,{timeout:4500})
  await snap('cross')
  const triple=await p.evaluate(id=>{
   const s=window.__upclassGame.scene.scenes[0]
   return s.hitLog.filter(h=>h.targetId===id&&h.damage>0).slice(0,3)
  },target.id)
  assert.equal(new Set(triple.map(e=>e.actionId)).size,1)
  assert.deepEqual(triple.map(e=>e.hitIndex),[0,1,2])
  await p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].hitLog.some(e=>e.targetId===id&&e.killed),target.id,{timeout:8000})
  await snap('kill')
 }finally{
  console.log('end',await pos(),errors.slice(0,3))
  console.log(await p.evaluate(()=>{const s=window.__upclassGame.scene.scenes[0];return s.hitLog.map(e=>[e.actionId,e.hitIndex,e.targetId,e.damage,e.hpAfter])}))
  await snap('end')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
