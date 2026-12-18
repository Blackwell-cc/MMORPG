import assert from 'node:assert/strict'
import {requireTools,out} from './io.mjs'
import {pathToFileURL} from 'node:url'
const browser=await requireTools('playwright').chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
try{
 const page=await browser.newPage({viewport:{width:1400,height:900},reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const snapshot=async tag=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/archer-shot-'+tag+'.png',fullPage:true})}
 const click=id=>page.click('#'+id),mark=t=>page.click('[data-ms="'+t+'"]')
 const active=async id=>await page.getAttribute('#'+id,'aria-pressed')==='true'
 const frame=()=>page.locator('#stage').evaluate(el=>{
  const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data
  let h=0
  for(const val of new Uint32Array(data.buffer))h=(Math.imul(h,31)+val)|0
  return h
 })
 await page.goto(pathToFileURL(process.argv[2]||out+'range.html').href)
 await page.waitForFunction(()=>document.querySelector('#phase').textContent==='ง้าง'||+document.querySelector('#seek').value>10,null,{timeout:5000})
 assert(await active('clean'));assert(!await active('white'))
 await mark(375);assert.equal(await page.textContent('#phase'),'เล็ง')
 const aim=await frame()
 await snapshot('aim')
 await click('white');assert.equal(await frame(),aim)
 await mark(400);assert.equal(await page.textContent('#phase'),'ปล่อยสาย')
 await mark(444);assert.equal(await page.textContent('#phase'),'ลูกศรพุ่ง')
 await mark(490);const w=await frame();await click('clean');assert.notEqual(await frame(),w)
 await click('dark');await click('white');await snapshot('light')
 await click('clean');await click('near')
 const right=await frame();await click('mirror');assert.notEqual(await frame(),right)
 await click('field');assert(await active('field'));await mark(375)
 const cape=await frame();await click('cape');assert.notEqual(await frame(),cape)
 await page.keyboard.press('ArrowRight');assert.equal(await page.inputValue('#seek'),'392')
 await click('slow');assert(await active('slow'))
 await click('pause');await page.waitForFunction(()=>+document.querySelector('#seek').value>410)
 await click('full');await click('fire')
 await page.waitForFunction(()=>document.querySelector('#pause').textContent==='เล่นต่อ')
 assert.equal(await page.inputValue('#seek'),'800');assert(!await active('loop'))
 await page.keyboard.press('Space');await page.waitForFunction(()=>+document.querySelector('#seek').value<400)
 await click('loop');assert(await active('loop'))
 await page.setViewportSize({width:390,height:850})
 await click('far');await mark(375)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await snapshot('mobile')
 assert.deepEqual(errors,[])
 console.log('Chrome: default FX off, shot, repeat, seek, slow, mirror, near, field, cape, preview light and narrow layout OK')
}finally{await browser.close()}
