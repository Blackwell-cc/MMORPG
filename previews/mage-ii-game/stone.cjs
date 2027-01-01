const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {mkdirSync}=require('node:fs'),{join}=require('node:path')
const output=join(__dirname,'../mage-ii-field/dist')
mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 try{
 const range=process.argv[2]==='range',level=Number(process.argv[3]||5)
 const p=await browser.newPage({viewport:{width:range?1920:1366,height:820}})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const shot=name=>p.screenshot({path:join(output,name+'.png')})
 const wait=ms=>p.waitForTimeout(ms)
 const key=k=>p.keyboard.press(k)
 await p.goto('http://127.0.0.1:5555/?mage=1&port=2825&slot=thunderstone'+(range?'&stepLv='+level:''),{waitUntil:'commit'})
 await p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&!document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:60000})
 await p.waitForSelector('.ff-slot[data-key="5"]',{timeout:6000})
 await wait(350)
 await p.evaluate(()=>{
  const l=window.__upclass.link
  window.results=[]
  window.effects=new Set()
  l.room.onMessage('stoneII',s=>{
   window.snap=s
   for(const e of s.fx)window.effects.add(e.kind)
   if(s.marks.some(([,v])=>v.count===3))window.effects.add('primed')
  })
  for(const kind of ['hit','useItemResult'])l.on(kind,e=>window.results.push([kind,e.actionId,e.damage,e.ok,e.absorbed]))
 })
 const until=fn=>p.waitForFunction(fn,null,{timeout:6500})
 const pos=()=>p.evaluate(()=>{const l=window.__upclass.link,a=l.state.players.get(l.sessionId);return [a.x,a.y,a.hp]})
 const aim=async()=>{
  const [x,y]=await p.evaluate(()=>{
   const u=window.__upclass,l=u.link,{view}=u.cameraProbe(),a=l.state.players.get(l.sessionId)
   const d=m=>Math.hypot(a.x-m.x,a.y-m.y)
   const m=[...l.state.monsters.values()].filter(m=>m.hp&&d(m)<475).sort((a,b)=>b.hp-a.hp||d(a)-d(b))[0]
   return [1366*(m.x-view.x)/view.width,820*(m.y-18-view.y)/view.height]
  })
  await p.mouse.move(x,y,{steps:4})
 }
 try{
  console.log('Start',await pos())
  if(range){
   await p.waitForFunction(l=>window.snap?.stepLevel===l,level,{timeout:5500})
   const limit=[260,300,340,380,420][level-1]
   assert.ok((await p.locator('.ff-slot[data-key="3"]').getAttribute('title')).includes(limit+' หน่วย'))
   await p.mouse.move(37,407,{steps:5});await key('r')
   await until(()=>window.effects.has('arrival'))
   await wait(85);await shot('stone-warp-'+level)
   const {from,to}=await p.evaluate(()=>window.snap.fx.find(e=>e.kind==='path'))
   const distance=Math.hypot(to.x-from.x,to.y-from.y)
   console.log('Step',level,from,to,distance)
   assert.ok(Math.abs(distance-limit)<1)
   await wait(850)
   const [x,y]=await pos()
   await p.mouse.move(1260,415,{steps:4});await key('5')
   await p.keyboard.down('s')
   try{
    await until(()=>window.snap.cast?.i===4&&!window.snap.cast.sent)
    await wait(180);await shot('stone-walk-cast')
    await until(()=>window.effects.has('strike'))
    const target=await p.evaluate(()=>[window.snap.sky.x,window.snap.sky.y])
    await wait(300);await shot('stone-great-seal')
    const [x2,y2]=await pos()
    console.log('Cast walk',x,y,'to',x2,y2,'storm',target)
    assert.ok(Math.hypot(x2-x,y2-y)>30)
    await until(()=>window.effects.has('quake'))
    assert.deepEqual(await p.evaluate(()=>window.snap.fx.filter(e=>e.kind==='quake').map(e=>[e.x,e.y])),[target])
   }finally{await p.keyboard.up('s')}
   assert.deepEqual(errors,[])
   return
  }
  await key('4');await until(()=>window.effects.has('armor'))
  await wait(650);await shot('stone-armor')
  await key('6');await until(()=>window.results.some(e=>e[0]==='useItemResult'&&e[3])&&window.snap.mp===132)
  if(process.argv[2]==='polish'){
   await p.mouse.move(886,402,{steps:4})
   await key('2')
   await until(()=>window.effects.has('prison'))
   await until(()=>[...window.__upclass.link.state.monsters.values()].some(m=>m.hp>0&&m.rootUntil>window.snap.time))
   await wait(970);await shot('stone-hold')
   await key('1')
   await until(()=>window.snap.cast?.i===0&&!window.snap.cast.sent)
   await wait(135);await shot('stone-meter')
   await until(()=>window.effects.has('punch'))
   await p.mouse.move(440,430,{steps:3});await key('3')
   await until(()=>window.effects.has('arrival'));await shot('stone-trail')
   const timing=await p.evaluate(()=>window.snap.fx.filter(e=>['path','arrival'].includes(e.kind)).map(e=>e.at))
   assert.equal(timing.length,2);assert.equal(timing[0],timing[1])
   await key('6');await wait(410)
   await p.mouse.move(895,445,{steps:5});await key('5')
   await until(()=>window.effects.has('strike'));await wait(365);await shot('stone-cloud')
   await until(()=>window.effects.has('quake'));await wait(110);await shot('stone-finale')
  }else if(process.argv[2]==='chain'){
   await aim();await p.mouse.down()
   await until(()=>window.effects.has('chain'));await p.mouse.up();await shot('stone-chain')
  }else{
   await p.mouse.move(895,405,{steps:4});await key('q')
   await until(()=>window.effects.has('punch'));await wait(60);await shot('stone-punch')
   await key('1');await wait(800);await key('1')
   await until(()=>window.effects.has('primed'))
   await key('e');await until(()=>window.effects.has('prison'))
   await wait(155);await shot('stone-prison')
   const [x]=await pos()
   await p.mouse.move(474,401,{steps:4});await key('r')
   await until(()=>window.effects.has('arrival'));await shot('stone-step')
   assert.ok((await pos())[0]<x-60)
   await key('6');await wait(350)
   await aim();await key('5');await until(()=>window.effects.has('strike'))
   await wait(260);await shot('stone-strike');await until(()=>window.effects.has('quake'))
   await wait(140);await shot('stone-quake')
  }
  assert.deepEqual(errors,[])
 }finally{
  console.log('End',await pos(),await p.evaluate(()=>[[...window.effects],window.snap?.notice,window.snap?.mp,window.results.length,window.results.slice(-8)]))
  await shot('stone-end')
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
