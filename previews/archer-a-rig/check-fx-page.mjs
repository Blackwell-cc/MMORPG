import assert from 'node:assert/strict'
import {requireTools,out} from './io.mjs'
import {pathToFileURL} from 'node:url'
const browser=await requireTools('playwright').chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
try{
 const page=await browser.newPage({viewport:{width:1400,height:900},reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const snapshot=async tag=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/archer-fx-'+tag+'.png',fullPage:true})}
 const click=id=>page.click('#'+id),mark=t=>page.click('[data-ms="'+t+'"]')
 const active=async id=>await page.getAttribute('#'+id,'aria-pressed')==='true'
 const frame=()=>page.locator('#stage').evaluate(el=>{
  const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data
  let h=0
  for(const val of new Uint32Array(data.buffer))h=(Math.imul(h,31)+val)|0
  return h
 })
 const url=pathToFileURL(process.argv[2]||out+'effects.html').href
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.goto(url)
 await page.waitForFunction(()=>+document.querySelector('#seek').value>0)
 assert(await active('fx')&&await active('hit')&&await active('far'))
 await mark(443)
 const before=await frame()
 await click('clean');assert.equal(await frame(),before)
 await mark(444)
 const off=await frame()
 await click('white')
 const white=await frame();assert.notEqual(off,white)
 await click('fx');assert.notEqual(await frame(),white)
 await click('mid');await snapshot('mid')
 await click('contact');assert.equal(await page.textContent('#phase'),'กระทบเป้า')
 const hit=await frame()
 await click('reduced');assert.notEqual(await frame(),hit)
 await click('reduced');assert.equal(await frame(),hit)
 await click('after');await snapshot('impact')
 await click('miss');assert.equal(await page.textContent('#phase'),'พลาด')
 await snapshot('miss')
 await click('cancel');await click('contact')
 assert.equal(await page.textContent('#phase'),'ยกเลิก')
 const cancel=await frame()
 await click('clean');assert.equal(await frame(),cancel)
 await click('fx');await click('hit')
 for(const id of ['near','far','field']){
  await click(id);await click('contact')
  assert.equal(await page.textContent('#phase'),'กระทบเป้า')
  const f=await frame();await click('mirror');assert.notEqual(f,await frame())
  await click('cape');await click('mid');await snapshot(id)
 }
 await click('dark');await click('dark');await click('slow');assert(await active('slow'))
 await click('full');await click('fire')
 await page.waitForFunction(()=>document.querySelector('#seek').value==='1100')
 assert(!await active('loop'))
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>+document.querySelector('#seek').value<1000)
 await click('loop');assert(await active('loop'))
 await page.setViewportSize({width:390,height:850})
 await click('after')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await snapshot('mobile')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.reload()
 await page.waitForFunction(()=>document.querySelector('#phase').textContent==='ท่าพัก')
 assert(await active('reduced')&&!await active('loop'))
 assert.deepEqual(errors,[])
 console.log('Chrome offline review, release, impact, miss, cancel, cape, mirror, seek, playback, mobile, reduced motion OK')
}finally{await browser.close()}
