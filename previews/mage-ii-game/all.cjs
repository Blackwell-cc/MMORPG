const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs'),{join}=require('node:path')
const output=join(__dirname,'../mage-ii-field/dist')
mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 try{
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const shot=name=>p.screenshot({path:join(output,name+'.png')})
 const wait=ms=>p.waitForTimeout(ms)
 const key=k=>p.keyboard.press(k)
 await p.goto('http://127.0.0.1:5554/?mage=1&port=2824&slot=frostfire',{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&!document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:60000})
 await p.waitForSelector('.ff-slot[data-key="5"]',{timeout:6000})
 await wait(350)
 await p.evaluate(()=>{
  const l=window.__upclass.link
  window.results=[]
  window.effects=new Set()
  l.room.onMessage('frostII',s=>{
   window.snap=s
   for(const e of s.mastery.fx)window.effects.add(e.type)
   for(const b of s.mastery.shots)window.effects.add(b.ice?'iceShot':'fireShot')
   if(s.storm)window.effects.add('storm')
  })
  for(const kind of ['hit','growth','useItemResult']) l.on(kind,e=>window.results.push([kind,e.actionId,e.damage,e.mp,e.ok]))
 })
 const until=fn=>p.waitForFunction(fn,null,{timeout:6500})
 const outputState=()=>p.evaluate(()=>[[...window.effects],window.snap?.wing.mp,window.results.filter(r=>r[0]==='hit').slice(-5)])
 await p.mouse.move(890,415,{steps:3})
 try{
 await key('4');await until(()=>window.snap?.mastery.until>window.snap?.time)
 await wait(890);await shot('twins')
 await key('6')
 await until(()=>window.results.some(e=>e[0]==='useItemResult'&&e[4])&&window.snap.wing.mp===132)
 if(process.argv[2]==='combo'){
  await key('1');await wait(440);await key('2')
  await until(()=>window.effects.has('shield')&&window.effects.has('mana'))
  await wait(180);await shot('passives')
  await key('3')
  await until(()=>window.effects.has('storm'))
  await wait(1300);await shot('whirl')
 }else if(process.argv[2]==='basic'){
  const [x,y]=await p.evaluate(()=>{
   const u=window.__upclass,l=u.link,{view}=u.cameraProbe(),a=l.state.players.get(l.sessionId)
   const d=m=>Math.hypot(a.x-m.x,a.y-m.y)
   const m=[...l.state.monsters.values()].filter(m=>m.hp&&d(m)<390).sort((a,b)=>d(a)-d(b))[0]
   return [1366*(m.x-view.x)/view.width,820*(m.y-24-view.y)/view.height]
  })
  await p.mouse.move(x,y);await p.mouse.down()
  await until(()=>window.effects.has('fireShot'))
  await wait(145);await shot('bolt')
  await until(()=>window.effects.has('iceShot'))
  await p.mouse.up()
 }else{
  await key('5');await until(()=>window.snap.mastery.ultimate?.beat===1)
  await wait(270);await shot('freeze')
  await until(()=>window.results.some(e=>e[1]?.endsWith('-cat-2')));await shot('meteor')
  await until(()=>window.results.some(e=>e[1]?.endsWith('-cat-3')));await shot('rupture')
  for(const beat of [1,2,3])assert.ok(await p.evaluate(b=>window.results.some(e=>e[1]?.endsWith('-cat-'+b)&&e[2]>0),beat))
 }
 }finally{
 console.log('end',await outputState())
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
