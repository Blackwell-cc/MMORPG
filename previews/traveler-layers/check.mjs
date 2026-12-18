import {movie} from './encode.mjs'
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
const req=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}})
 page.on('pageerror',e=>console.error(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 const root=new URL('../../',import.meta.url)
 await page.route('https://meadow.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   const file=new URL(path,root)
   if(!file.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:decodeURIComponent(file.pathname).replace(/^\/(.:)/,'$1')})
 })
 await page.goto('https://meadow.test/previews/traveler-layers/index.html?test&pixels')
 await page.waitForFunction(()=>window.frame||window.failed,null,{timeout:12000})
 const err=await page.evaluate(()=>window.failed)
 if(err)throw Error(err)
 const stats=await page.evaluate(()=>{
   const {draw,top,sample,caster,slots}=window.testLayers
   const cv=document.createElement('canvas')
   cv.width=332;cv.height=280
   const c=cv.getContext('2d',{willReadFrequently:true})
   const full=Object.values(window.sets).at(-1)
   let frames=0,gaps=0,first=[],worst=0,loadouts=0
   for(let i=0;i<636;i++){
     const t=i*1000/60,s=sample(t)
     for(const [j,r] of [s.r,caster(t).r].entries()){
       for(const dir of [-1,1]){
         c.setTransform(dir,0,0,1,166,219)
         c.clearRect(-166,-219,332,280)
         draw(c,r,j,top,full)
         const data=c.getImageData(0,0,332,280).data
         for(const b of [r.near,r.far]){
           for(const [a,z,len] of [[b.hip,b.knee,70],[b.knee,b.ankle,64]]){
             worst=Math.max(worst,Math.abs(Math.hypot(a.x-z.x,a.y-z.y)-len))
             for(let f=0;f<=16;f++)for(const off of [-5,0,5]){
               const x=Math.floor(166+dir*(a.x+(z.x-a.x)*f/16+off))
               const y=Math.floor(219+a.y+(z.y-a.y)*f/16)
               if(!(data[4*(x+y*332)+3]>190)){
                 if(first.length<5)first.push([t,j,dir,x,y,f,off])
                 gaps++
               }
             }
           }
         }
         frames++
       }
     }
   }
   const ids=Object.keys(slots)
   if(ids.includes('pants')||Object.values(window.sets).some(kit=>kit.pants))throw Error('Retired fit')
   for(let i=0;i<2**ids.length;i++)for(const j of [0,1]){
     const state=Object.fromEntries(ids.map((id,k)=>[id,!!(i&(1<<k))]))
     const r=(j?caster:sample)(8200).r
     draw(c,r,j,state.shirt?top:null,state,1)
     loadouts++
   }
   return {frames,gaps,first,worst,loadouts}
 })
 console.log(stats)
 if(stats.gaps||stats.worst>1e-6||stats.frames!==2544)throw Error('leg coverage')
 const board=await page.evaluate(()=>{
   const cv=document.querySelector('canvas'),out=document.createElement('canvas')
   out.width=1440;out.height=568
   const c=out.getContext('2d')
   c.fillStyle='#112b2a';c.fillRect(0,0,out.width,out.height)
   for(const [i,title] of ['เดิม','เปลี่ยนเฉพาะรองเท้า','เพิ่มถุงมือและปลอกแขน'].entries()){
     window.frame(0,Object.values(window.sets)[i],1,true)
     c.drawImage(cv,61,90,476,500,480*i+2,68,476,500)
     c.fillStyle=i===1?'#ffda91':'#fff2d6';c.font='24px Prompt';c.textAlign='center'
     c.fillText(title,240+480*i,43)
   }
   return out.toDataURL().split(',')[1]
 })
 writeFileSync(new URL('compare.png',import.meta.url),Buffer.from(board,'base64'))
 const shots=await page.evaluate(()=>{
   const cv=document.querySelector('canvas')
   const take=(ms,mode,zoom=false,dir=1)=>{window.frame(ms,Object.values(window.sets)[mode],dir,zoom);return cv.toDataURL().split(',')[1]}
   const data={full:take(0,3),boots:take(300,1),walk:take(3120,2,true),attack:take(8190,3),mid:take(3300,2)}
   return data
 })
 for(const [name,data] of Object.entries(shots))writeFileSync(new URL(name+'.png',import.meta.url),Buffer.from(data,'base64'))
 if(process.argv.includes('--steps'))await movie(page,true)
 if(process.argv.includes('--movie')){await movie(page,false);await movie(page,true)}
 await page.goto(new URL('index.html?test',import.meta.url).href)
 await page.waitForFunction(()=>window.frame||window.failed)
 if(await page.evaluate(()=>window.failed))throw Error('local')
 const slider=page.locator('input')
 await slider.evaluate(e=>{e.value=8160;e.dispatchEvent(new Event('input'))})
 for(const b of await page.locator('#gear button').all()){
   await b.click()
   if(await b.getAttribute('aria-pressed')!=='false')throw Error('toggle')
   await b.click()
 }
 await page.click('#slow');await page.click('#flip');await page.click('#zoom')
 if(+await slider.inputValue()!==8160)throw Error('clock')
 await page.click('#step')
 if(+await slider.inputValue()<=8160)throw Error('step')
 console.log('All 7 controls, pause, flip, zoom and step passed')
}finally{await browser.close()}
