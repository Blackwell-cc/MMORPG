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
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'?attack#capture')
 await p.waitForFunction(()=>window.frame!==undefined,null,{timeout:5000})
 const frame=ms=>p.evaluate(ms=>window.frame(ms/1000),ms)
 const phases=()=>p.locator(".phase b").allTextContents()
 await click('[data-play=once]')
 await frame(340)
 assert.deepEqual(await phases(),["ส่งแรง","ง้างหมัดขวา"])
 await frame(40)
 assert.deepEqual(await phases(),["ปล่อยเวท","ชกไปข้างหน้า"])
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
 // Step 5. The two releases retain the accepted animation timings.
 await p.setViewportSize({width:1366,height:768})
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'?fx#capture')
 await p.waitForFunction(()=>window.frame!==undefined,null,{timeout:5000})
 const result=name=>click('[data-result='+name+']')
 await click('[data-play=once]')
 const shots=[[],[]]
 let last=0
 for(const [ms,labels] of [
  [320,["ส่งแรง","ง้างหมัดขวา"]],[380,["ปล่อยเวท","ชกไปข้างหน้า"]],
  [410],[470,["ปล่อยเวท","ปล่อยพลัง"]],[555],[584,["กำลังพุ่ง","กำลังพุ่ง"]],
  [586,["กำลังพุ่ง","กระทบเป้า"]],[620],[689,["กำลังพุ่ง","กระทบเป้า"]],
  [691,["กระทบเป้า","กระทบเป้า"]],[780]
 ]){
  await frame(ms-last);last=ms
  if(labels)assert.deepEqual(await phases(),labels)
  for(const [index,times] of [[0,[320,380,555,780]],[1,[410,470,555,620]]]){
   if(times.includes(ms))shots[index].push(await p.locator('article').nth(index+1).locator('canvas').evaluate(c=>c.toDataURL()))
  }
 }
 const strip=await p.evaluate(async shots=>{
  const out=document.createElement("canvas")
  out.width=1440;out.height=4*370
  const ctx=out.getContext("2d")
  for(let row=0;row<4;row++)for(let col=0;col<2;col++){
    const x=col*720,y=row*370
    const g=ctx.createLinearGradient(0,y,0,y+370)
    g.addColorStop(0,col?"#121831":"#281d2d");g.addColorStop(1,col?"#323257":"#442837")
    ctx.fillStyle=g;ctx.fillRect(x,y,720,370)
    const image=new Image();image.src=shots[col][row];await image.decode()
    ctx.drawImage(image,x,y+10,720,720*image.height/image.width)
    ctx.font="bold 21px Georgia";ctx.fillStyle=col?"#dfcaff":"#ffcb94"
    ctx.fillText((col?"Thunderstone":"Frostfire")+"   /   "+[[320,380,555,780],[410,470,555,620]][col][row]+" ms",x+24,y+36)
    ctx.textAlign="right";ctx.font="18px Prompt"
    ctx.fillText(["ก่อนปล่อย","ปล่อยพลัง","ระหว่างทาง","กระทบเป้า"][row],x+696,y+36)
    ctx.textAlign="left"
  }
  return out.toDataURL().split(",")[1]
 },shots)
 require('node:fs').writeFileSync(path.join(dir,'Mage-II-effects-frames.png'),Buffer.from(strip,'base64'))
 // Ignore subpixel rasterization noise from redrawing translucent layers.
 const toggleDifference=()=>p.evaluate(()=>{
  const snap=()=>[...document.querySelectorAll("canvas")].slice(1).map(c=>
   c.getContext("2d").getImageData(0,0,c.width,c.height).data)
  const before=snap()
  document.getElementById("toggleFX").click()
  return snap().map((data,i)=>{
   let changed=0
   for(let j=0;j<data.length;j++)if(Math.abs(data[j]-before[i][j])>12)changed++
   return changed
  })
 })
 await click('#turn')
 await result("miss");await frame(720)
 assert.deepEqual(await phases(),["พลาด","พลาด"])
 await result("cancel");await frame(720)
 assert.deepEqual(await phases(),["ยกเลิก","ยกเลิก"])
 assert.deepEqual(await toggleDifference(),[0,0])
 await result("hit");await frame(620)
 assert.ok((await toggleDifference()).every(count=>count>1000))
 await click('#actual');await click('#dark')
 await p.setViewportSize({width:390,height:844})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 await click("#turn");await click("#actual");await click("#dark")
 await shot('fx-mobile')
 console.log('errors:',errors.length)
 if(errors.length)process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
