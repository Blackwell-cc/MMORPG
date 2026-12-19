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
 page.on('requestfailed',r=>errors.push(r.url()))
 for(const width of [1160,810,390]){
  await page.setViewportSize({width,height:930})
  await page.goto(file('index.html').href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
  assert.equal(await page.locator('tbody img').count(),36+33*3)
  assert.equal(await page.locator('figure img').count(),6)
  if(width===1160&&process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(file('review.png')),clip:{x:0,y:0,width,height:Math.ceil((await page.locator('#overview').boundingBox()).height)+50}})
  await page.locator('summary').click()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width))
  for(const [index,n] of [36,3,3,9,36].entries()){
   await page.selectOption('#filter',{index:index%4})
   assert.equal(await page.locator('tbody tr').count(),n)
  }
  let count=0
  for(let index=1;index<=6;index++){
   await page.selectOption('#source',{index})
   count+=await page.locator('tbody tr').count()
   await page.locator('button').click()
   const msg=await page.locator('#roll').textContent()
   assert.equal([...msg.matchAll(/× (\d+)/g)].reduce((s,m)=>s+Number(m[1]),0),100)
  }
  assert.equal(count,66)
 }
 assert.deepEqual(errors,[])
 console.log('Decoded sources, pickups, filters, 3 screen widths OK')
}finally{await browser.close()}
