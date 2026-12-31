const { chromium }=require("playwright"),path=require("node:path"),{pathToFileURL}=require("node:url");
const assert=require("node:assert/strict")
const dir=process.argv[2]||__dirname
;(async()=>{
 const b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1580,height:880}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e)})
 try{
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'?walk#capture')
 await p.waitForFunction(()=>window.frame!==undefined,null,{timeout:5000})
 const click=id=>p.locator(id).click()
 const shot=async(name,dt=0)=>{
  if(dt)await p.evaluate(dt=>{for(let i=0;i<Math.round(dt*60);i++)window.frame(1/60)},dt)
  await p.screenshot({path:path.join(dir,name+'.png')})
 }
 await shot('idle',.3)
 await click('[data-play=right]');await shot('walk',.25);await shot('other',.31)
 await click('#turn');await shot('mirror',.1)
 for(const k of ['body','legs','main','off'])await click('[data-swap='+k+']')
 await shot('swap',.2);await click('#empty');await shot('empty')
 await click('#reset');await click('#actual');await shot('actual')
 await click('#actual');await click('#bones');await shot('bones')
 await click('#bones');await click('[data-play=idle]');await shot('stop',.3)
 // The attack room uses a fixed clock for repeatable release and recovery checks.
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'#capture')
 await p.waitForFunction(()=>window.frame!==undefined,null,{timeout:5000})
 const frame=ms=>p.evaluate(ms=>window.frame(ms/1000),ms)
 const phases=()=>p.locator(".phase b").allTextContents()
 await click('[data-play=once]')
 await frame(340)
 assert.deepEqual(await phases(),["ส่งแรง","พับมือเข้าอก"])
 await frame(40)
 assert.deepEqual(await phases(),["ปล่อยเวท","สะบัดมือ"])
 await shot('frostfire-release')
 await frame(110)
 assert.deepEqual(await phases(),["คืนท่า","ปล่อยพลัง"])
 await shot('thunderstone-release')
 await frame(620)
 assert.deepEqual(await phases(),["พร้อม","พร้อม"])
 await p.keyboard.press('a')
 await click('#slow')
 await p.keyboard.press('f')
 await frame(1520)
 assert.equal((await phases())[0],"ปล่อยเวท")
 await click('#pause');await click('#step')
 assert.match(await p.locator('#status').textContent(),/413 ms/)
 await click('#turn')
 for(const k of ['body','legs','main','off'])await click('[data-swap='+k+']')
 await click('#empty');await click('#reset')
 await click('#actual');await click('#bones');await click('#bones');await click('#actual')
 await click('#slow')
 for(const width of [1366,390]){
  await p.setViewportSize({width,height:width===390?844:768})
  for(const borrowed of [false,true]){
   if(borrowed){await click('[data-swap=main]');await click('#turn')}
   await click('[data-play=once]')
   const result=await p.evaluate(()=>{
    const visible=[...document.querySelectorAll("article canvas")].filter(c=>c.clientWidth)
    const restore=[]
    const rows=visible.map(c=>{
     const ctx=c.getContext("2d"),draw=ctx.drawImage
     restore.push(()=>{ctx.drawImage=draw})
     const stats={grips:0,minClearance:Infinity}
     ctx.drawImage=function(img,...args){
      if(img.id==="mageGrip"){
       const m=this.getTransform(),z=Math.hypot(m.a,m.b)
       const floor=c.height/2+217*z
       stats.minClearance=Math.min(stats.minClearance,(floor-m.f-132*m.d)/z)
       stats.grips++
      }
      return draw.call(this,img,...args)
     }
     return stats
    })
    for(let i=0;i<144;i++)window.frame(1/120)
    restore.forEach(fn=>fn())
    return {width:document.documentElement.scrollWidth,rows}
   })
   assert.equal(result.width,width)
   assert.equal(result.rows.length,2)
   const grip=result.rows[Number(borrowed)]
   assert.equal(grip.grips,144)
   assert.ok(grip.minClearance>0)
   console.log('attack',width,{borrowed,minClearance:grip.minClearance})
   if(borrowed){await click('[data-swap=main]');await click('#turn')}
  }
  if(width===390)await shot('attack-mobile')
 }
 console.log('errors:',errors.length)
 if(errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})