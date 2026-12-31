const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const dir=process.argv[2]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:880}})
  const errors=[]
  p.on('console',m=>console.log(m.text()))
  p.on('pageerror',e=>errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
  await p.waitForFunction(()=>window.review!=null,null,{timeout:8000})
  const state=()=>p.evaluate(()=>window.review.state)
  for(const [k,ms] of [[1,350],[2,535],[3,760]]){
   await p.keyboard.press(String(k))
   assert.equal((await state()).t,ms)
   assert.equal((await state()).playing,false)
   await p.keyboard.press('f')
   assert.equal((await state()).lit,false)
   await p.keyboard.press('f')
   assert.equal((await state()).lit,true)
  }
  await p.click('#turn');assert.equal((await state()).dir,-1)
  await p.click('#slow');assert.equal((await state()).rate,.25)
  await p.keyboard.press('d')
  for(const mode of ['miss','cancel','hit']){
   await p.selectOption('#case',mode)
   assert.equal((await state()).mode,mode)
   await p.keyboard.press('3')
  }
  const check=await p.evaluate(()=>{
   const {wind,combo,paint}=window.review
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360
   const c=canvas.getContext('2d',{willReadFrequently:true})
   function pixels(t,d,fx,mode){
    paint(c,t,d,1,fx,mode)
    return c.getImageData(0,40,437,281).data
   }
   // Chrome can round a few antialiased edge samples differently after a redraw.
   const near=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)<160
   for(const d of [-1,1]){
    for(const t of [185,350,535,760,800,1140]){
     const a=pixels(t,d,true,'cancel'),b=pixels(t,d,false,'cancel')
     if(!near(a,b))throw Error('cancel emitted FX '+[t,d])
     if(combo.beats.includes(t)){
      for(const mode of ['hit','miss']){
       const a=pixels(t,d,true,mode),b=pixels(t,d,false,mode)
       const again=pixels(t,d,true,mode)
       if(near(a,b))throw Error('toggle '+[t,d,mode])
       if(!near(a,again))throw Error('repeatability '+[t,d,mode])
      }
     }
    }
   }
   let max=0
   for(let t=0;t<=1140;t++){
    if(wind.events(t,'cancel').length||wind.events(t,'miss').length)throw Error('false hit')
    const active=wind.events(t,'hit').filter(h=>h.ms===t)
    if(active.length!==Number(combo.beats.includes(t)))throw Error('bad beat')
    for(const [arm,start,end] of wind.cuts){
     if(t>=start&&t<=end){
      const v=wind.blade(t,arm),p=combo.tip(combo.sample(t),arm)
      max=Math.max(max,Math.hypot(v.x-p.x,v.y-p.y))
     }
    }
   }
   if(max>1e-6||wind.time(390,'cancel')!==0)throw Error('tip or cancel')
   return {max,beats:wind.hits}
  })
  console.log(check)
  for(const [key,t] of Object.entries({before:275,rise:350,sweep:535,cross:760,after:857,miss:760,cancel:285})){
   await p.selectOption('#case',key==='miss'||key==='cancel'?key:'hit')
   await p.evaluate(t=>window.review.frame(t),t)
   await p.locator('#stage').screenshot({path:path.join(dir,key+'.png')})
  }
  assert.deepEqual(errors,[])
  console.log('UI, timing, both directions, independent anchors, miss/cancel, repeatability OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
