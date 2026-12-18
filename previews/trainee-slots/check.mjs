import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=f=>fileURLToPath(new URL(f,import.meta.url))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1392,height:1200}})
 page.on('pageerror',e=>console.error(e))
 const root=new URL('../../',import.meta.url)
 await page.route('https://slots.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:fileURLToPath(url)})
 })
 await page.goto('https://slots.test/previews/trainee-slots/index.html')
 await page.waitForFunction(()=>window.ready||window.failed)
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 await page.locator('#sheet').screenshot({path:file('compare.png')})
 const layers=await page.evaluate(()=>{
   const {slots}=window.kit
   const alpha=(key,x,y)=>slots[key].equipped.getContext('2d').getImageData(x,y,1,1).data[3]
   if(alpha('body',600,530)<245||alpha('legs',600,530)||alpha('body',462,820)||alpha('legs',462,820)<245)throw Error('Belt or knee on wrong layer')
   const pair=[...document.querySelectorAll('#pair canvas')]
   const click=s=>document.querySelector(s).click()
   const names=['body','legs']
   const expected=[null,...Array.from(document.querySelectorAll('#compare section'),s=>[...s.querySelectorAll('canvas')].map(c=>c.toDataURL()))]
   const pixels=(c,...box)=>c.getContext('2d').getImageData(...box).data
   const snapshots=[]
   function check(id){
     const state=names.reduce((n,key,i)=>n+(document.querySelector('[data-slot='+key+']').ariaPressed==='true'?1<<i:0),0)
     if(state!==id)throw Error('Slot state '+state+' vs '+id)
     if(!expected[id])expected[id]=pair.map(c=>c.toDataURL())
     pair.forEach((cv,i)=>{if(cv.toDataURL()!==expected[id][i])throw Error('Changed on swap '+id+' class '+i)})
     snapshots[id]=pair.map(cv=>[pixels(cv,401,612,68,32),pixels(cv,348,727,55,44),pixels(cv,288,240,270,148),pixels(cv,250,850,339,70)])
   }
   check(3)
   for(const [key,id] of [['legs',1],['body',0],['legs',2],['body',3],['body',2],['legs',0],['body',1],['legs',3]]){
     click('[data-slot='+key+']');check(id)
   }
   for(const i of [0,1])for(const id of [0,1,2,3])for(const [part,flag] of [1,2,0,0].entries()){
     const original=snapshots[0][i][part]
     const same=snapshots[id][i][part].every((v,j)=>v===original[j])
     if(same===!!(id&flag))throw Error('Body region '+part+' outfit '+id)
   }
   click('#reset');check(0);click('#both');check(3)
   for(const s of ['#zoom','#band']){
     click(s)
     if(pair.some((c,i)=>c.toDataURL()===expected[3][i]))throw Error(s)
     click(s);check(3)
   }
   return Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,v.equipped.toDataURL().split(',')[1]]))
 })
 for(const [key,data] of Object.entries(layers))writeFileSync(file(key+'.png'),Buffer.from(data,'base64'))
 await page.setViewportSize({width:375,height:812})
 await page.goto(new URL('index.html',import.meta.url).href)
 await page.waitForFunction(()=>window.ready||window.failed)
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.click('[data-slot=body]')
 assert.equal(await page.locator('#status').innerText(),'เสื้อกล้ามฐาน + กางเกง 03')
 console.log('PASS Warrior + Mage, 4 states in both orders, belt and knee layers, faces, boots, headband, zoom, local file and mobile width')
}finally{await browser.close()}
