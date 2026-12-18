import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome'})
const root=new URL('../../',import.meta.url),here=f=>new URL(f,import.meta.url)
const page=await browser.newPage({viewport:{width:1360,height:905}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const shot=async f=>{await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});await page.screenshot({path:fileURLToPath(here(f))})}
try{
 await page.route('https://review.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:fileURLToPath(url)})
 })
 for(const url of ['https://review.test/previews/drop-sources/index.html',here('index.html').href]){
   await page.goto(url)
   await page.waitForFunction(()=>window.ready||window.failed)
   assert.equal(await page.evaluate(()=>window.failed),undefined)
   assert.equal(await page.locator('.tile').count(),16)
   if(url.startsWith('file:')){
     await shot('review.png')
     await page.click('#groups button:last-child')
     assert.equal(await page.locator('.tile').count(),3)
     await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())))
     continue
   }
   await page.click('#groups button:nth-child(2)')
   assert.equal(await page.locator('.tile').count(),69)
   const result=await page.evaluate(async()=>{
     const {items}=window.data
     let n=0
     for(const a of items){
       document.querySelector('.tile[value="'+a.key+'"]').click()
       await document.querySelector('#hero').decode()
       if(document.querySelector('code').textContent!==a.key)throw Error(a.key)
       const canvases=[...document.querySelectorAll('canvas')]
       if(canvases.length!==(a.fit&&a.key!=='bottom.traveler-pants'?2:0))throw Error('Class count')
       for(const cv of canvases){
         const d=cv.getContext('2d').getImageData(0,0,470,549).data
         let count=0
         for(let i=3;i<d.length;i+=4)if(d[i]>128)count++
         if(count<10000)throw Error('Empty '+a.key)
         n++
       }
     }
     return n
   })
   assert.equal(result,30)
   for(const [map,count] of [['meadow-01',33],['hollowwood-01',36]]){
     await page.click('#maps button[value="'+map+'"]')
     assert.equal(await page.locator('.tile').count(),count)
     for(const key of await page.locator('option').evaluateAll(opts=>opts.slice(1).map(o=>o.value))){
       await page.selectOption('#monster',key)
       const n=await page.evaluate(k=>window.data.items.filter(a=>a.sources.some(s=>s.monster===k)).length,key)
       assert.equal(await page.locator('.tile').count(),n)
     }
   }
   await page.click('#groups button:first-child')
   await page.fill('#search','hw-burr-knees')
   assert.equal(await page.locator('code').textContent(),'hw-burr-knees')
 }
 await page.setViewportSize({width:1240,height:750})
 for(const [query,name] of [['','match'],['?new','proposed']]){
   await page.goto(here('reference.html'+query).href)
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
   await page.locator('main').screenshot({path:fileURLToPath(here(name+'.png'))})
 }
 await page.goto(here('six.html').href)
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 assert.equal(await page.locator('article').count(),6)
 await page.locator('main').screenshot({path:fileURLToPath(here('six.png'))})
 for(const width of [1240,375]){
   await page.setViewportSize({width,height:820})
   for(const article of await page.locator('article').all()){
     await article.locator('button').click()
     assert.equal(await page.locator('dialog h2').textContent(),await article.locator('h2').textContent())
     assert.equal(await page.locator('dialog .row').count(),9)
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     await page.keyboard.press('Escape')
   }
 }
 assert.deepEqual(errors,[])
 console.log('69 icons, 30 old fittings, six gear cards, 12 monsters, 2 maps, 3 materials, local file OK')
}finally{await browser.close()}
