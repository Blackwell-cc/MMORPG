import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=f=>new URL(f,import.meta.url)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const width of [1350,960,390]){
   await page.setViewportSize({width,height:790})
   await page.goto(file('index.html').href)
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
   if(width===1350&&process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(file('review.png')),fullPage:true})
   for(const [i,count] of [0,0,3,3,6,5,4].entries()){
     await page.locator('button').nth(i).click()
     assert.equal(await page.locator('.ready').count(),count)
     assert.equal(await page.locator('article').count(),9)
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   }
 }
 assert.deepEqual(errors,[])
 console.log('9 items / 7 views / 3 widths OK')
} finally { await browser.close() }
