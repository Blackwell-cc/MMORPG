const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[]
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const shot=name=>p.screenshot({path:'dist/'+name+'.png'})
 const until=fn=>p.waitForFunction(fn,null,{timeout:12000})
 await p.goto('http://127.0.0.1:5551/?qa')
 await p.waitForSelector('#loader',{state:'hidden',timeout:16000})
 await p.keyboard.press('r');await p.waitForTimeout(120)
 await p.mouse.move(1120,384)
 await p.evaluate(()=>{
  let phases=[230,710,1170]
  fieldQA.socket.addEventListener('message',e=>{
   const s=JSON.parse(e.data)
   if(s.cast?.wing)window.start=s.cast.start
   if(!s.paused&&s.time-window.start>=phases[0]){phases.shift();fieldQA.send('pause')}
  })
 })
 await p.keyboard.press('q')
 for(const phase of ['seal','flight','burn']){
  await until(()=>fieldQA.state.paused)
  await p.waitForTimeout(130); await shot(phase)
  if(phase==='burn'){
   const stats=await p.evaluate(()=>fieldQA.state.wing)
   assert.ok(stats.lastCount>=3&&stats.lastCount<=7)
   assert.ok(stats.burns.length>0&&stats.mp<180)
  }
  console.log(phase,await p.evaluate(()=>{const s=fieldQA.state;return [s.time-window.start,s.wing.lastCount,s.wing.mp,s.hero.hp,s.wing.burns.length]}))
  await p.keyboard.press('p');await p.waitForTimeout(100)
 }
 await p.keyboard.press('r')
 await p.locator('#less').click()
 await until(()=>fieldQA.state.wing.rank===9)
 await p.keyboard.down('a')
 await p.mouse.move(210,384)
 await p.keyboard.press('1')
 await until(()=>fieldQA.state.wing.wave?.dx<0&&fieldQA.state.moving)
 await p.keyboard.up('a')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(400)
 await shot('mobile')
 await p.locator('#more').click()
 await until(()=>fieldQA.state.wing.rank===10)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
