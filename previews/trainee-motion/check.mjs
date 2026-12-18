import {movie} from './encode.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=f=>fileURLToPath(new URL(f,import.meta.url))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:980}})
 page.on('pageerror',e=>console.error(e))
 const root=new URL('../../',import.meta.url)
 await page.route('https://slots.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:fileURLToPath(url)})
 })
 await page.goto('https://slots.test/previews/trainee-motion/index.html?test')
 await page.waitForFunction(()=>window.review||window.failed,null,{timeout:8000})
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 const render=async(t,n,zoom=false,side=1)=>{
   const data=await page.evaluate(([t,zoom,side])=>{
     window.review.frame(t,undefined,side,zoom)
     return document.querySelector('canvas').toDataURL().split(',')[1]
   },[t,zoom,side])
   writeFileSync(file(n+'.png'),Buffer.from(data,'base64'))
 }
 if(process.argv.includes('--movie')){
   await movie(page,false)
   await movie(page,true)
 }else if(!process.argv.includes('--controls')){
   await render(3050,'walk')
   await render(8100,'attack')
   await render(5710,'knee',true)
 const report=await page.evaluate(()=>{
   const {draw,poses,full,end}=window.review
   const cv=document.createElement('canvas');cv.width=390;cv.height=406
   const c=cv.getContext('2d',{willReadFrequently:true})
   let n=0,points=0
   const worst={},holes={}
   const prev=[]
   for(let frame=0;frame<Math.round(end*.06);frame++){
     const ms=frame*1000/60,{rigs,d}=poses(ms)
     if(d>800||d<0)throw Error('Off route')
     for(const [i,r] of rigs.entries()){
       const joints={waist:r.root,near:r.near.knee,far:r.far.knee,front:r.right.shoulder,back:r.left.shoulder}
       for(const [name,p] of Object.entries(joints)){
         if(![p.x,p.y,p.a].every(Number.isFinite))throw Error('invalid pose '+i+' '+ms)
         if(frame){
           const old=prev[i][name],delta=Math.hypot(p.x-old.x,p.y-old.y)
           if(delta>(worst[i]?.delta??0))worst[i]={name,delta,ms}
         }
       }
       prev[i]=joints
       for(const side of [1,-1]){
         c.reset();c.translate(195,341);c.scale(side,1)
         draw(c,r,i,full);n++
         const pixels=c.getImageData(0,0,390,406).data
         for(const [name,p] of Object.entries(joints)){
           const radius=name==='waist'?15:8
           for(let dx=-radius;dx<=radius;dx+=2)for(let dy=-radius;dy<=radius;dy+=2){
             if(dx*dx+dy*dy>radius*radius)continue
             const x=Math.round(195+side*p.x)+dx,y=Math.round(341+p.y)+dy
             points++
             if(pixels[4*(390*y+x)+3]<224){
               const key=i+name
               holes[key]??={ms,count:0}
               holes[key].count++
             }
           }
         }
       }
     }
   }
   return {n,points,worst,holes}
 })
 console.log(report)
 assert.deepEqual(report.holes,{})
 }
 if(!process.argv.includes('--movie')){
 const controls=await page.evaluate(()=>{
   const {frame,full}=window.review
   const el=s=>document.querySelector(s)
   const pixels=()=>el('canvas').toDataURL()
   const slider=el('input')
   for(const t of [1110,3270,5760,8030]){
     slider.value=t;slider.dispatchEvent(new Event('input'))
     const original=pixels()
     for(const selector of ['#body','#legs','#band','#weapon','#flip','#zoom']){
       el(selector).click()
       if(pixels()===original)throw Error('No change '+selector+' @'+t)
       el(selector).click()
       if(pixels()!==original)throw Error('Failed to restore '+selector+' @'+t)
     }
     el('#legs').click();el('#body').click()
     const empty=pixels()
     frame(t,{...full,body:null,legs:null})
     if(empty!==pixels())throw Error('Unexpected base')
     el('#legs').click();el('#body').click()
     if(pixels()!==original)throw Error('Unexpected outfit')
   }
   el('#loop').click();el('#slow').click()
   slider.value=5049;slider.dispatchEvent(new Event('input'))
   el('#step').click()
   if(+slider.value<2200||+slider.value>2220)throw Error('Walk loop')
   return '4 poses · swap/restore · flip · zoom · step · loop'
 })
 console.log(controls)
 await page.goto(new URL('index.html?test',import.meta.url).href)
 await page.waitForFunction(()=>window.review||window.failed,null,{timeout:12000})
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 await page.click('[data-i="3"]')
 await page.waitForFunction(()=>Number(document.querySelector('input').value)>7520)
 await page.click('#play')
 assert.equal(await page.locator('#play').innerText(),'เล่น')
 console.log('PASS local file, play attack, pause')
 }
}finally{await browser.close()}
