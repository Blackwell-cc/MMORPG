import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({headless:true,...(existsSync(chromium.executablePath())?{}:{channel:'chrome'})})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[],net=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))net.push(r.url())})
 const el=id=>page.locator('#'+id)
 const click=id=>el(id).click({timeout:7000})
 const state=()=>el('screen').getAttribute('data-review')
 await page.goto(new URL('../../coord/screens-mage-b-strike/Mage-B-04.html',import.meta.url).href)
 await page.waitForSelector('canvas[data-review]',{timeout:12000})
 await click('release');assert.equal(await state(),'350,1,0,1,0')
 await click('prev');assert.equal(await state(),'333,1,0,1,0')
 await click('next');await click('next');assert.equal(await state(),'367,1,0,1,0')
 await click('slow');assert.match(await state(),/,0.25,1$/)
 await page.keyboard.press('r');await click('turn');await click('armor')
 assert.equal(await state(),'350,-1,7,0.25,0')
 await click('armor');await click('turn')
 await el('timeline').evaluate(e=>{e.value='12';e.dispatchEvent(new Event('input'))})
 assert.equal(await state(),'200,1,0,0.25,0')
 await click('repeat');await click('normal')
 await page.waitForFunction(()=>document.querySelector('canvas').dataset.review==='900,1,0,1,0',null,{timeout:12000})
 await click('release')
 for(const [width,height] of [[1366,768],[1920,1080],[390,844]]){
   await page.setViewportSize({width,height})
   const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
   console.log(width,size);assert.ok(size[0]<=width&&size[1]<=height)
   if(process.env.MAGE_CHECK)await page.screenshot({path:process.env.MAGE_CHECK+'-'+width+'.png',fullPage:true})
 }
 assert.deepEqual(errors,[]);assert.deepEqual(net,[])
 console.log('PASS local controls • step • exact release • mirrored • swapped set • 1x and 0.25x • offline')
}finally{await browser.close()}
