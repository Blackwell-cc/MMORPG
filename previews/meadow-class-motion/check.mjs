import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {movie} from './encode.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const out=f=>new URL(f,import.meta.url)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await page.route('https://fit.test/**',async route=>{
   const f=new URL(route.request().url()).pathname.slice(1)
   if(!/^(packages\/client\/|art\/|previews\/)/.test(f))return route.abort()
   const contentType=f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.ttf')?'font/ttf':f.endsWith('.webp')?'image/webp':'image/png'
   return route.fulfill({body:readFileSync(out('../../'+f)),contentType})
 })
 await page.goto('https://fit.test/previews/meadow-class-motion/index.html?test')
 await page.waitForFunction(()=>!!window.review,null,{timeout:6000})
 const save=async(name,t,opts={})=>{
   const png=await page.evaluate(([t,opts])=>{window.review.frame(t,opts);return document.querySelector('canvas').toDataURL().split(',')[1]},[t,opts])
   writeFileSync(out(name+'.png'),Buffer.from(png,'base64'))
 }
 const report=await page.evaluate(()=>{
   const stats=[]
   for(let id=0;id<2;id++){
     const samples=Array.from({length:607},(_,i)=>window.review.sample(i*1000/60,id))
     for(const side of ['left','right']){
       const distances=samples.slice(1).map(({r},j)=>{
         const h=r[side].hand,a=samples[j].r[side].hand
         return Math.hypot(h.x-a.x,h.y-a.y)
       })
       const max=Math.max(...distances)
       stats.push([id,side,+max.toFixed(2),Math.round((distances.indexOf(max)+1)*1000/60)])
     }
   }
   return stats
 })
 console.log('peak displacement [actor,hand,units,time]',report)
 for(const item of report)assert.ok(Number.isFinite(item[2]))
 // Test mirrored poses and projected anchors with the same renderer as playback.
 const summary=await page.evaluate(()=>{
   let count=0
   const {frame,sample}=window.review
   for(const turn of [false,true])for(const book of [false,true])for(const t of [0,1850,2890,4580,5710,6840,7170,7480,7544,7620,8100,10090]){
     frame(t,{turn,book,zoom:turn,light:book})
     count++
   }
   for(const start of [7100,8650])for(const id of [0,1]){
     const ms=start+(id?500/1.2:444)
     const before=sample(ms-.001,id)
     const after=sample(ms+.001,id)
     const source=id?before.r.crystal:before.r.arrow
     if(!after.origin||before.origin||Math.hypot(after.origin.x-source.x,after.origin.y-source.y)>.1)throw Error('disconnected release')
   }
   return count
 })
 assert.equal(summary,48)
 const file=await browser.newPage()
 file.on('pageerror',e=>errors.push(e.message))
 await file.goto(out('index.html').href)
 await file.waitForFunction(()=>!!window.review,null,{timeout:10000})
 for(const key of ['play','zoom','turn','slow','book','light'])await file.click('#'+key)
 await file.locator('input').evaluate(slider=>{slider.value=7480;slider.dispatchEvent(new Event('input'))})
 assert.equal(await file.locator('#play').innerText(),'เล่น')
 assert.equal(await file.locator('#book').getAttribute('aria-pressed'),'false')
 await file.click('#book')
 assert.equal(await file.locator('#book').getAttribute('aria-pressed'),'true')
 await file.close()
 console.log('48 pose variants, 4 projectile origins, local playback OK')
 if(process.argv.includes('--write')){
   const compare=await page.evaluate(async()=>{
     const img=new Image()
     img.src='../meadow-class-drops/mage-both.png'
     await img.decode()
     window.review.frame(0,{zoom:true,light:false,clean:true})
     const sheet=document.createElement('canvas')
     sheet.width=1100;sheet.height=454
     const ctx=sheet.getContext('2d')
     ctx.fillStyle='#0d2724';ctx.fillRect(0,0,1100,454)
     const bg=ctx.createRadialGradient(275,242,50,275,242,435)
     bg.addColorStop(0,'#fff8df');bg.addColorStop(1,'#c1caaa')
     ctx.fillStyle=bg;ctx.fillRect(0,0,549,454)
     ctx.save();ctx.beginPath();ctx.rect(0,0,549,454);ctx.clip()
     ctx.drawImage(img,275-(250+79)*2.15,241-(492-167-27)*2.15,1075,1118)
     ctx.restore()
     ctx.drawImage(document.querySelector('canvas'),685,251,549,454,551,0,549,454)
     for(const [i,label] of ['ท่าจับเดิม','ท่ารองสันล่าง'].entries()){
       ctx.fillStyle='#173d34';ctx.beginPath();ctx.roundRect(i*551+14,12,178,41,19);ctx.fill()
       ctx.font='20px Prompt';ctx.textAlign='center';ctx.fillStyle='#ffdfa5'
       ctx.fillText(label,i*551+103,40)
     }
     return sheet.toDataURL().split(',')[1]
   })
   writeFileSync(out('compare.png'),Buffer.from(compare,'base64'))
   await save('field',7460)
   await save('grip',0,{zoom:true,light:false})
   await save('release',7540,{zoom:true,light:false})
   await save('run',5210)
 }
 if(process.argv.includes('--video')){await movie(page,false);await movie(page,true)}
 assert.deepEqual(errors,[])
}finally{await browser.close()}
