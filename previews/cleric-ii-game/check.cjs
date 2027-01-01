const {chromium}=require('playwright'),assert=require('node:assert/strict')
const urls=['http://127.0.0.1:5583/?cleric=1&port=2853&slot=dawn','http://127.0.0.1:5584/?cleric=1&port=2854&slot=apostate']
async function test(browser,i){
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 const errors=[];let loaded=false
 p.on('response',r=>{if(r.url().includes('/src/art/world/cleric-ii/live.mjs')&&r.ok())loaded=true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400&&!(r.status()===404&&["/account-api/status","/beta"].includes(new URL(r.url()).pathname)))errors.push(r.status()+' '+r.url())})
 p.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))errors.push(m.text().slice(0,180))})
 const shot=s=>p.screenshot({path:__dirname+'/qa-'+i+s+'.png'})
 try{
 await p.goto(urls[i]+'&verify=1',{waitUntil:'commit',timeout:60000})
 await p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&window.__upclass.link.state?.players?.get(window.__upclass.link.sessionId)?.clericTrial&&
  !document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:40000})
 await p.waitForTimeout(950)
 await shot('idle')
 assert.equal(await p.locator('#switch-path').getAttribute('href'),urls[1-i])
 const state=()=>p.evaluate(()=>{
  const u=window.__upclass,l=u.link,a=l.state.players.get(l.sessionId)
  return {x:a.x,y:a.y,face:a.facing,cleric:a.clericTrial,level:a.level,hud:document.body.innerText.includes(l.sessionId && (location.port==='5583'?'Dawn Bishop':'Apostate'))}
 })
 const start=await state()
 console.log('start',i,start)
 assert.ok(start.cleric&&start.level>=10&&loaded&&start.hud)
 await p.keyboard.down('a');await p.waitForTimeout(1140);await p.keyboard.up('a')
 const left=await state()
 await p.keyboard.down('d');await p.waitForTimeout(290);await p.keyboard.up('d')
 await p.waitForTimeout(190)
 const right=await state()
 assert.ok(left.x<start.x&&right.x>left.x&&left.face!==right.face)
 const target=await p.evaluate(()=>{
  const u=window.__upclass,{view}=u.cameraProbe(),l=u.link,a=l.state.players.get(l.sessionId)
  const range=m=>Math.hypot(a.x-m.x,a.y-m.y)
  const m=[...l.state.monsters.values()].filter(m=>m.hp&&range(m)<435&&Math.abs(a.y-m.y)<275)
   .sort((a,b)=>Math.abs(range(a)-275)-Math.abs(range(b)-275))[0]
  if(!m)throw Error("nearest "+JSON.stringify([...l.state.monsters.values()].map(m=>[Math.round(range(m)),m.x,m.y]).sort((a,b)=>a[0]-b[0]).slice(0,4)))
  const box=u.scene.game.canvas.getBoundingClientRect()
  return {id:m.id,hp:m.hp,x:box.x+box.width*(m.x-view.x)/view.width,y:box.y+box.height*(m.y-24-view.y)/view.height}
 })
 console.log('target',i,target)
 await p.mouse.move(target.x,target.y);await p.mouse.down()
 await p.keyboard.down('s')
 await p.waitForTimeout(435);await shot('cast')
 await p.keyboard.up('s');await p.mouse.up()
 await p.waitForTimeout(650)
 const after=await state()
 const hp=await p.evaluate(id=>window.__upclass.link.state.monsters.get(id)?.hp??0,target.id)
 console.log('hit',i,after,hp,errors.slice(0,3))
 assert.ok(after.y>right.y&&hp<target.hp)
 assert.equal(errors.length,0)
 }catch(err){
  await shot('error')
  console.log(i,errors.slice(0,8),(await p.locator('body').innerText()).slice(-490))
  throw err
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{for(const i of [0,1])await test(b,i)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
