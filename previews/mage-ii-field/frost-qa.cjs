const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[]
 try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const shot=name=>p.screenshot({path:'dist/'+name+'.png'})
 const until=fn=>p.waitForFunction(fn,null,{timeout:7000})
 const key=k=>p.keyboard.press(k)
 await p.goto('http://127.0.0.1:5552/?qa')
 await p.waitForSelector('#ice',{state:'visible',timeout:16000})
 await p.waitForSelector('#loader',{state:'hidden'})
 await key('r');await p.waitForTimeout(250)
 await p.evaluate(()=>{
  window.phases=[120,510,925,'combo']
  fieldQA.socket.addEventListener('message',e=>{
   const s=JSON.parse(e.data),ice=s.wing.ice,phase=window.phases[0]
   if(!phase||s.paused)return
   if(phase==='combo'?ice.stacks&&s.time-ice.comboAt>=90:ice.zone&&s.time-ice.zone.at>=phase){
    window.phases.shift();fieldQA.send('pause')
   }
  })
 })
 for(const [a,b,shots] of [['e','q',['ice1','ice2','ice3','iceFire']],['1','2',['fireIce']]]){
  if(a==='1'){
   await key('r');await p.waitForTimeout(150)
   await p.evaluate(()=>window.phases=['combo'])
  }
  await p.mouse.move(960,374,{steps:3})
  await until(()=>fieldQA.worldPoint()?.x>fieldQA.state.hero.x+300)
  await key(a);await key(b)
  for(const name of shots){
   await until(()=>fieldQA.state.paused)
   await p.waitForTimeout(100);await shot(name)
   const info=await p.evaluate(()=>{
    const s=fieldQA.state,i=s.wing.ice
    return [s.time,i.zone?.beat,i.zone?.hits,i.stacks,s.kills,i.chilled.length,s.wing.mp]
   })
   console.log(name,info)
   if(/ice\d/.test(name)){
    assert.equal(info[1],Number(name[3]));assert.ok(info[2]>0)
    assert.ok(await p.evaluate(()=>fieldQA.state.wing.ice.zone.x>fieldQA.state.hero.x+300))
   }
   else assert.equal(info[3],1)
   await key('p');await until(()=>!fieldQA.state.paused)
  }
 }
 await key('r');await p.waitForTimeout(140)
 await p.locator('#iceLess').click();await until(()=>fieldQA.state.wing.ice.iceRank===9)
 await p.keyboard.down('a');await p.mouse.move(450,384);await key('2')
 await until(()=>fieldQA.state.wing.ice.zone?.x<fieldQA.state.hero.x&&fieldQA.state.moving)
 await p.keyboard.up('a')
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300)
 await shot('frostMobile')
 const pulse=await p.locator('#pulses i').first().boundingBox()
 assert.ok(pulse.height<8&&pulse.width>30)
 await p.locator('#iceMore').click();await until(()=>fieldQA.state.wing.ice.iceRank===10)
 await key('r');await p.waitForTimeout(130);await p.locator('#ice').click()
 await until(()=>fieldQA.state.wing.ice.zone?.hits>0)
 assert.deepEqual(errors,[])
 console.log('OK: casts, reactions, movement, ranks, mobile')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
