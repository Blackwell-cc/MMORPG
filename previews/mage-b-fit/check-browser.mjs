import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({headless:true,...(existsSync(chromium.executablePath())?{}:{channel:'chrome'})})
const url=new URL('../../coord/screens-mage-b-fit/Mage-B.html',import.meta.url).href
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[],net=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))net.push(r.url())})
 const btn=id=>page.locator('#'+id)
 const click=id=>btn(id).click({timeout:6000})
 const pose=()=>btn('screen').getAttribute('data-pose')
 // Pin a single renderer before taking comparison samples. Otherwise Chromium may
 // migrate a canvas from GPU to CPU after the second pixel read.
 await page.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,opts){
     return original.call(this,type,type==='2d'?{...opts,willReadFrequently:true}:opts)
   }
 })
 await page.goto(url)
 await page.waitForSelector('canvas[data-pose]',{timeout:10000})
 const pixels=()=>page.evaluate(()=>{
    const d=document.querySelector('canvas').getContext('2d').getImageData(0,0,1280,720).data
    if(!window.original){window.original=d;return 0}
    let changed=0
    for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-window.original[i])+Math.abs(d[i+1]-window.original[i+1])+Math.abs(d[i+2]-window.original[i+2])>36)changed++
    return changed
 })
 await click('idle');assert.match(await pose(),/^idle,/)
 await click('walk');await click('play');assert.match(await pose(),/^walk,.*0,0$/)
 const pre=await pose();await pixels()
 await click('swap');assert.equal(await pose(),pre.replace(',0,0,0,0',',7,0,0,0'))
 const delta=await pixels();console.log("swap changed pixels",delta);assert.ok(delta>24000)
 await click('swap');const restored=await pixels();console.log('restored changed pixels',restored);assert.equal(restored,0);assert.equal(await pose(),pre)
 await click('turn');assert.notEqual(pre.split(',')[1],(await pose()).split(',')[1])
 await click('bones');assert.match(await pose(),/,1,0,0$/)
 for(let k=0;k<5;k++){
   await click('piece'+k)
   assert.equal(+(await pose()).split(',')[2],(2<<k)-1)
 }
 await click('all');assert.equal((await pose()).split(',')[2],'0')
 await click('all');await click('reset')
 await click('slow');assert.equal(await btn('slow').getAttribute('aria-pressed'),'true')
 await click('demo')
 await page.keyboard.down('a');assert.match(await pose(),/^walk,-1,/)
 await page.keyboard.up('a');assert.match(await pose(),/^idle,-1,/)
 await page.keyboard.down('d');assert.match(await pose(),/^walk,1,/)
 await page.keyboard.up('d');assert.match(await pose(),/^idle,1,/)
 await click('bones')
 await btn('timeline').evaluate(el=>{el.value='12.5';el.dispatchEvent(new Event('input'))})
 assert.equal(await pose(),'walk,-1,7,0,1,0')
 const path=process.env.MAGE_CHECK
 for(const [width,height] of [[1366,768],[1920,1080],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(175)
   const layout=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,buttons:Array.from(document.querySelectorAll('button')).every(b=>b.getBoundingClientRect().width>0)}))
   console.log(width,layout);assert.ok(layout.w<=width&&layout.buttons&&layout.h<=height)
   if(path)await page.screenshot({path:path+'-'+width+'.png',fullPage:true})
 }
 assert.deepEqual(net,[]);assert.deepEqual(errors,[])
 console.log('PASS local standalone controls, step, exchange, five slots, keys, hold and release, reverse, timeline, no network')
}finally{await browser.close()}
