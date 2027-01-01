const {chromium}=require("playwright"),assert=require("node:assert/strict")
;(async()=>{
 const b=await chromium.launch({channel:"chrome",args:["--allow-file-access-from-files"]})
 try{
 const p=await b.newPage({viewport:{width:1200,height:800}})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 const url=process.env.CLERIC_PREVIEW||require('node:url').pathToFileURL(__dirname+'/Cleric-II.html').href
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url+'?capture')
 await p.waitForFunction(()=>!!window.frame,null,{timeout:5000})
 const next=(dt,v)=>p.evaluate(([dt,v])=>window.frame(dt,v),[dt,v])
 const shot=async name=>p.screenshot({path:name+'.png',animations:'disabled'})
 const start=await next(.12,0);await shot("idle")
 const still=await next(.5,0)
 for(let i=0;i<2;i++){
  for(const k of ['near','far'])assert.deepEqual(start[i][k].ankle,still[i][k].ankle)
  assert.notEqual(start[i].anchor.y,still[i].anchor.y)
 }
 const audit=await p.evaluate(()=>{
   let min=Infinity,max=-Infinity,plant=[false,false],lead=[false,false]
   const canvas=[...document.querySelectorAll('canvas')]
   for(const v of [1,-1])for(let j=0;j<50;j++){
    const actors=window.frame(1/45,v)
    if(j<10)continue
    const a=actors[0]
    for(const [i,k] of ['near','far'].entries()){
     if(a[k].ankle.y>-27)plant[i]=true
     if(a[k].ankle.x>40)lead[i]=true
    }
    for(const [i,c] of canvas.entries()){
     const ctx=c.getContext('2d'),w=c.width,h=c.height
     for(const [x,y,u,t] of [[0,0,w,2],[0,0,2,h*.85],[w-2,0,2,h*.85]]){
      const data=ctx.getImageData(x,y,u,t).data
      for(let k=3;k<data.length;k+=4)if(data[k]>50)throw Error('art touches edge at '+j+' '+i)
     }
     const ys=actors[i].right.y
     min=Math.min(min,ys);max=Math.max(max,ys)
    }
   }
   return {min,max,plant,lead}
 })
 console.log(audit)
 assert.ok(audit.plant.every(Boolean)&&audit.lead.every(Boolean))
 await next(.5,0)
 await next(.42,1);await shot("run")
 await next(.13,1);await shot("mid")
 await p.click('#body');await p.click('#main');await p.click('#off');await p.click('#legs')
 await next(.15,1);await shot('swap')
 await p.click('#empty');await shot('empty')
 await p.click('#empty');await p.click('#bones');await shot('bones');await p.click('#bones')
 await p.click('#reset');await p.click('#turn');await p.click('#dark')
 await next(.3,0);await shot('dark')
 await p.click('#ref');await shot('compare')
 await p.click('#ref');await p.click('#actual');await p.setViewportSize({width:390,height:744});await shot('small')
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1200,height:800})
 await p.goto(url+'?walk')
 await p.waitForFunction(()=>document.querySelector('#idle').getAttribute('aria-pressed')==='true')
 for(const [k,want] of [['a','เดินซ้าย'],['d','เดินขวา'],['ArrowRight','เดินขวา'],['ArrowLeft','เดินซ้าย']]){
  await p.keyboard.down(k)
  assert.equal(await p.locator('output').textContent(),want)
  await p.keyboard.up(k)
  assert.match(await p.locator('output').textContent(),/^ยืน/)
 }
 await p.click('#right');await p.click('#turn')
 assert.equal(await p.locator('output').textContent(),'เดินซ้าย')
 await p.click('#slow');await p.click('#pause')
 const frame=()=>p.evaluate(()=>document.querySelector('canvas').toDataURL())
 const a=await frame();await p.waitForTimeout(110);assert.ok(a===await frame())
 await p.click('#step');assert.ok(a!==await frame())
 await p.click('#idle');await p.waitForTimeout(340)
 for(const id of ['main','body','off','legs']){
  await p.click('#'+id)
  assert.equal(await p.getAttribute('#'+id,'aria-pressed'),'true')
  await p.click('#reset')
  assert.equal(await p.getAttribute('#'+id,'aria-pressed'),'false')
 }
 assert.deepEqual(errors,[]);console.log('OK • Both sides, rest, equipment, keyboard, pause, frame step and mobile')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
