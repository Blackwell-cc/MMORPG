import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const req=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome'})
const here=f=>new URL(f,import.meta.url)
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>errors.push(r.url()))
 await p.goto(here('../../data/Item/gear-quality-v1/index.html').href)
 assert.match(await p.locator('#odds').innerText(),/1% .*100 ตัว/)
 const links=await p.evaluate(()=>Array.from(document.querySelectorAll('select option'),o=>{
   const sel=document.querySelector('select')
   sel.value=o.value;sel.onchange()
   return [o.value,document.querySelector('#try').href]
 }))
 assert.equal(links.length,16)
 for(const [key,url] of links){
  await p.goto(url)
  await p.waitForSelector('[data-ready]',{timeout:5000})
  assert.equal(await p.locator('#options .on').count(),1)
  assert.equal(await p.evaluate(()=>window.fittings[+document.querySelector('#options .on').dataset.key.split('-')[1]-1].catalogKey),key)
 }
 await p.goto(here('../../data/Monster/loot/hollowwood-01/index.html').href)
 assert.equal(await p.evaluate(()=>window.book.baseline),1068)
 assert.equal(await p.evaluate(()=>window.book.monsters[0].drops.find(g=>g.slot).chance),.0098)
 assert.equal(await p.evaluate(()=>window.book.monsters[0].drops.filter(g=>g.pool==='mapRare').length),2)
 await p.locator('#gear button').first().click()
 await p.locator('dialog a').click()
 await p.waitForSelector('[data-ready]')
 assert.equal(await p.locator('#options .on').count(),1)
 await p.goto(here('index.html').href)
 await p.waitForSelector('[data-ready]')
 await p.evaluate(()=>document.fonts.ready)
 if(process.argv.includes('--screens')){
   await p.screenshot({fullPage:true,quality:93,type:'jpeg'}).then(data=>writeFileSync(here('review.jpg'),data))
   for(const [i,f] of [[4,'meadow'],[1,'river'],[2,'maple'],[3,'lantern']]){
     await p.locator('[data-preset="'+i+'"]').click()
     await p.locator('.stage').screenshot({type:'png'}).then(data=>writeFileSync(here(f+'.png'),data))
   }
 }
 for(const width of [390,1280]){
   await p.setViewportSize({width,height:900})
   for(const dir of [1,-1]){
     if(dir<0)await p.locator('#flip').click()
     const checked=await p.evaluate(()=>{
       const el=s=>document.querySelector(s)
       const count=()=>document.querySelectorAll('#options .on').length
       const rows=()=>Array.from(document.querySelectorAll('#slots button'),b=>b.title)
       let n=0
       for(const item of window.fittings){
         el('[data-preset="0"]').click()
         el('[data-key="item-'+item.id+'"]').click()
         if(count()!==1||!el('#detail').innerText.includes(item.name))throw Error('pick '+item.id)
         el('#slots button:not(:disabled)').click()
         if(count())throw Error('remove '+item.id)
         el('[data-preset="2"]').click()
         const before=rows()
         el('[data-key="item-'+item.id+'"]').click()
         if(count()!==5||rows().filter((s,i)=>s!==before[i]).length>1)throw Error('swap '+item.id)
         if(document.documentElement.scrollWidth>innerWidth||/undefined|NaN/.test(document.body.innerText))throw Error('layout')
         n++
       }
       return n
     })
     assert.equal(checked,16)
   }
 }
 assert.deepEqual(errors,[])
 console.log('16 book links, Hollowwood link, trial rates, 64 swap/remove scenarios, both wearers')
}finally{await browser.close()}
