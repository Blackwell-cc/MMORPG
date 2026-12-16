import {createRequire} from 'node:module'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({headless:true,...(existsSync(chromium.executablePath())?{}:{channel:'chrome'})})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[],external=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))external.push(r.url())})
 const el=id=>page.locator('#'+id),click=id=>el(id).click({timeout:5000})
 const state=()=>el('screen').getAttribute('data-review')
 await page.goto(new URL('../../coord/screens-mage-prism/Mage-Prism.html',import.meta.url).href)
 await page.waitForSelector('canvas[data-review]',{timeout:8000})
 await click('release');assert.equal(await state(),'500,1,0,1,1,hit,1,0')
 await click('prev');assert.match(await state(),/^483,/)
 await click('next');await click('next');assert.match(await state(),/^517,/)
 await click('slow');assert.match(await state(),/,0.25,1,/)
 await page.keyboard.press('r')
 for(const id of ['mirror','armor','fx','guide','dark','calm','turn'])await click(id)
 assert.equal(await state(),'500,0.25,0,0,1,hit,-1,7')
 await click('scale');assert.ok(await el('row').isVisible())
 assert.equal((await el('row').boundingBox()).width,1280)
 await click('scale')
 for(const id of ['mirror','armor','fx','guide','dark','calm','turn'])await click(id)
 await click('burst');await click('release');assert.match(await state(),/,3,hit,/)
 await el('result').selectOption('cancel');await click('release');assert.match(await state(),/,1,cancel,/)
 await el('result').selectOption('miss');await click('release');assert.match(await state(),/,1,miss,/)
 await el('result').selectOption('hit');await click('normal');await click('replay')
 await page.waitForFunction(()=>+document.querySelector('canvas').dataset.review.split(',')[0]>940,null,{timeout:5000})
 await el('timeline').evaluate(e=>{e.value='690';e.dispatchEvent(new Event('input'))})
 assert.equal(await state(),'690,1,0,1,1,hit,1,0')
 for(const [width,height] of [[1366,768],[1920,1080],[390,844]]){
  await page.setViewportSize({width,height})
  const size=await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
  console.log(width,size);assert.ok(size[0]<=width&&size[1]<=height)
  if(process.env.MAGE_CHECK)await page.screenshot({path:process.env.MAGE_CHECK+'-'+width+'.png',fullPage:true})
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 console.log('PASS offline browser • single and sequence • swap and turn • clean and lit • outcomes • 100%')
}finally{await browser.close()}