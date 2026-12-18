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
 await page.goto('https://meadow.test/previews/traveler-motion/index.html?test')
 await page.waitForFunction(()=>window.frame||window.failed,null,{timeout:12000})
 const err=await page.evaluate(()=>window.failed)
 if(err)throw Error(err)
 const stats=await page.evaluate(()=>window.inspectSleeves())
 console.log(stats)
 if(stats.totalGaps || stats.frames!==1272 || stats.combo.join()!=='1,2,3'||!(stats.maxError<1e-6))throw Error('Rig regression')
 if(process.argv.includes('--movie')){
   await movie(page,false)
   await movie(page,true)
 }
 const shots=await page.evaluate(()=>{
   const cv=document.querySelector('canvas'),out=document.createElement('canvas')
   out.width=1440;out.height=1290
   const c=out.getContext('2d')
   const times=[0,2850,3580,5500,5900,7730,7775,7805,7925,8020,8140,8220,8282,8325,8460,8630]
   for(const [i,t] of times.entries()){
     window.frame(t)
     c.drawImage(cv,766,110,514,445,i%4*360,Math.floor(i/4)*322,359,310)
     c.font='13px Arial';c.fillStyle='white';c.fillText(t,i%4*360+5,Math.floor(i/4)*322+320)
   }
   window.frame(3820)
   return [cv.toDataURL(),out.toDataURL()]
 })
 for(const [i,src] of shots.entries())writeFileSync(new URL(['review.png','poses.png'][i],import.meta.url),Buffer.from(src.split(',')[1],'base64'))
 await page.goto(new URL('index.html?test',import.meta.url).href)
 await page.waitForFunction(()=>window.frame||window.failed,null,{timeout:12000})
 if(await page.evaluate(()=>window.failed))throw Error('Local preview failed')
 for(const mode of [0,2200,5050,7450]){
   await page.locator('[data-t="'+mode+'"]').click()
   await page.locator('#play').click()
   const time=Number(await page.locator('input').inputValue())
   if(time<mode||time>mode+1800)throw Error('Seek')
 }
 await page.click('#flip');await page.click('#slow');await page.click('#step')
 if(await page.getAttribute('#slow','aria-pressed')!=='true')throw Error('Slow replay')
 console.log('File preview controls passed')
}finally{await browser.close()}
