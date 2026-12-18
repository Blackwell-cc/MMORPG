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
 await page.goto('https://meadow.test/previews/shared-shirt/index.html?test&pixels')
 await page.waitForFunction(()=>window.frame||window.failed,null,{timeout:12000})
 const err=await page.evaluate(()=>window.failed)
 if(err)throw Error(err)
 const stats=await page.evaluate(()=>window.inspectSleeves())
 console.log(stats)
 if(stats.some((s,i)=>s.totalGaps||s.frames!==1272||s.maxError>1e-6||s.combo.join()!==(i?'1,2':'1,2,3')))throw Error('Binding failure')
 const swaps=await page.evaluate(()=>{
   const cv=document.querySelector('canvas'),c=cv.getContext('2d')
   const select=document.querySelector('select')
   let checked=0
   for(const t of [0,3030,5830,7805,8200,8325,9700])for(const dir of [1,-1]){
     const draw=index=>{
       window.frame(t,dir,1,select.options[index].value)
       return c.getImageData(462,72,818,568).data
     }
     const a=draw(0),dyed=draw(1),base=draw(select.length-1),back=draw(0)
     const changed=[0,0]
     for(let i=0;i<a.length;i+=4){
       if(Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-back[i+k])))>2)throw Error('Swap restore '+[t,i,a[i],back[i]])
       if(Math.abs(a[i]-dyed[i])<=2&&Math.abs(a[i]-base[i])<=2)continue
       const y=Math.floor(i/4/818),x=i/4%818
       if(y<164||y>420)throw Error('Swap outside body '+t+' y='+y)
       changed[+(x>=411)]++
     }
     if(changed.some(n=>n<1500))throw Error('No change for a class')
     checked++
   }
   return checked
 })
 console.log('Swap / restore pairs',swaps)
 const shots=await page.evaluate(()=>{
   const cv=document.querySelector('canvas'),out=document.createElement('canvas')
   out.width=1230;out.height=1050
   const c=out.getContext('2d')
   const times=[0,3300,5850,7805,8200,8325]
   for(const [i,t] of times.entries()){
     window.frame(t,i===5?-1:1)
     c.drawImage(cv,462,72,818,568,i%2*615,Math.floor(i/2)*350,613,348)
   }
   window.frame(3300)
   return [cv.toDataURL(),out.toDataURL()]
 })
 for(const [i,src] of shots.entries())writeFileSync(new URL(['review.png','poses.png'][i],import.meta.url),Buffer.from(src.split(',')[1],'base64'))
 // Test loading a separate image instance without disturbing the shirt clock.
 await page.setInputFiles('#png',new URL('../traveler-body-slot/traveler-a.png',import.meta.url).pathname.replace(/^\/(.:)/,'$1'))
 await page.waitForFunction(()=>document.querySelector('select').value==='@local')
 const diff=await page.evaluate(()=>{
   const c=document.querySelector('canvas').getContext('2d')
   function render(key){
     window.frame(8200,1,1,key)
     return c.getImageData(462,72,818,568).data
   }
   const a=render('@local'),b=render(document.querySelector('select').options[0].value)
   return a.reduce((n,v,i)=>Math.max(n,Math.abs(v-b[i])),0)
 })
 console.log('Local texture vs catalog maximum channel difference',diff)
 if(diff>2)throw Error('Texture registration failed')
 await page.selectOption('select',{index:0})
 if(process.argv.includes('--movie')){
   await movie(page,false)
   await movie(page,true)
   await movie(page,false,true)
 }
 await page.goto(new URL('index.html?test&pixels',import.meta.url).href)
 await page.waitForFunction(()=>window.frame||window.failed,null,{timeout:12000})
 if(await page.evaluate(()=>window.failed))throw Error('Local preview failed')
 for(const mode of [0,2200,5050,7450]){
   await page.locator('[data-t="'+mode+'"]').click()
   await page.locator('#play').click()
   const time=Number(await page.locator('input[type=range]').inputValue())
   if(time<mode||time>mode+1800)throw Error('Seek')
 }
 await page.click('#flip');await page.click('#slow');await page.click('#step')
 if(await page.getAttribute('#slow','aria-pressed')!=='true')throw Error('Slow replay')
 const top=page.locator('select')
 await top.selectOption({index:0})
 const before=await page.evaluate(()=>document.querySelector('select').value)
 const time=await page.locator('input[type=range]').inputValue()
 await top.selectOption('')
 await top.selectOption({index:1})
 await page.setInputFiles('#png',new URL('../traveler-body-slot/traveler-a.png',import.meta.url).pathname.replace(/^\/(.:)/,'$1'))
 await page.waitForFunction(()=>document.querySelector('select').value==='@local')
 if(!before||await page.locator('input[type=range]').inputValue()!==time)throw Error('PNG mismatch')
 console.log('File controls, clock and PNG reload passed')
}finally{await browser.close()}
