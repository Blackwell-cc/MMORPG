import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(new URL('../../npc-motion-v71/package.json',import.meta.url))
const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1360,height:1180}})
 await page.goto(new URL('index.html',import.meta.url).href)
 const sizes=await page.evaluate(async()=>{
   await document.fonts.ready
   const imgs=Array.from(document.images)
   await Promise.all(imgs.map(i=>i.decode()))
   return imgs.map(i=>[i.clientWidth,i.clientHeight,i.naturalWidth,i.naturalHeight])
 })
 assert.equal(sizes.length,5)
 for(const [start,end] of [[0,2],[2,5]]){
   for(const [w,h,W,H] of sizes.slice(start,end)){
     assert.ok(W>0 && Math.abs(W/H-640/840)<.002)
     assert.equal(w,sizes[start][0])
     assert.ok(Math.abs(h-sizes[start][1])<=1)
   }
 }
 for(const id of ['full','detail'])await page.locator('#'+id).screenshot({path:fileURLToPath(new URL(id+'.png',import.meta.url))})
 console.log('Image sizes and comparison layouts checked',sizes)
}finally{await browser.close()}
