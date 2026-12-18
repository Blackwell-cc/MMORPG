import {movie} from './encode.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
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
 const pair=JSON.parse(readFileSync(new URL('shirts.json',import.meta.url))).filter(t=>t.compare)
 if(pair.length!==2||pair[0].texture===pair[1].texture)throw Error('Expected two separate shirt assets')
 for(const item of pair){
   const stats=await page.evaluate(key=>window.inspectSleeves(key),item.key)
   console.log(item.key,stats)
   if(stats.some((s,i)=>s.totalGaps||s.frames!==1272||s.maxError>1e-6||s.combo.join()!==(i?'1,2':'1,2,3')))throw Error('Binding failure')
 }
 const swaps=await page.evaluate(keys=>{
   const c=document.querySelector('canvas').getContext('2d')
   let checked=0
   for(const t of [0,3030,5830,7805,8200,8325,9700])for(const dir of [1,-1]){
     const draw=key=>{
       window.frame(t,dir,1,key)
       return c.getImageData(462,72,818,568).data
     }
     const a=draw(keys[0]),b=draw(keys[1]),back=draw(keys[0])
     const changed=[0,0]
     for(let i=0;i<a.length;i+=4){
       const y=Math.floor(i/4/818),x=i/4%818
       for(let k=0;k<3;k++){
         if(Math.abs(a[i+k]-back[i+k])>2)throw Error('Swap restore')
         if(Math.abs(a[i+k]-b[i+k])>2){
           if(y<164||y>420)throw Error('Swap outside body '+t+' y='+y)
           changed[+(x>=411)]++
         }
       }
     }
     if(changed.some(n=>n<1500))throw Error('No change for a class')
     checked++
   }
   return checked
 },pair.map(t=>t.key))
 console.log('Swap / restore pairs',swaps)
 const shots=await page.evaluate(()=>{
   const cv=document.querySelector('canvas')
   window.compare(1860)
   const still=cv.toDataURL()
   window.compare(8200,1,.25)
   return [still,cv.toDataURL()]
 })
 for(const [i,src] of shots.entries())writeFileSync(new URL(['pair.png','action.png'][i],import.meta.url),Buffer.from(src.split(',')[1],'base64'))
 if(process.argv.includes('--movie')){
    await movie(page,false,false,'pair')
    await movie(page,true,false,'close')
 }
 await page.goto(new URL('index.html',import.meta.url).href)
 await page.waitForFunction(()=>window.frame||window.failed)
 await page.click('#play')
 await page.click('#slow')
 const time=await page.locator('input[type=range]').inputValue()
 for(const item of [...pair].reverse()){
   await page.selectOption('select',item.key)
   if(await page.getAttribute('#pair','aria-pressed')!=='false')throw Error('Map mode')
 }
 await page.click('#pair')
 if(await page.getAttribute('#pair','aria-pressed')!=='true'||await page.locator('input[type=range]').inputValue()!==time)throw Error('Compare mode')
 console.log('Interactive compare, switch, clock passed')
}finally{await browser.close()}
