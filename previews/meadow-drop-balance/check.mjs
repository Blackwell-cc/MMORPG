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
 for(const width of [1220,790,390]){
  await page.setViewportSize({width,height:960})
  await page.goto(file('index.html').href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
  assert.deepEqual(await page.locator('strong').allTextContents(),Array(3).fill('18.09%'))
  assert.match(await page.locator('#money').textContent(),/445.11 → 449.79/)
  if(width===1220&&process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(file('review.png')),fullPage:true})
  await page.locator('summary').click()
  assert.equal(await page.locator('#list tr').count(),36)
  for(const key of ['paired','proposed','split','base']){
    await page.selectOption('#policy',key)
    await page.selectOption('#path',{index:1})
    if(key==='paired')assert.deepEqual(await page.locator('strong').allTextContents(),Array(3).fill('18.02%'))
    if(key==='base')assert.deepEqual(await page.locator('strong').allTextContents(),['9.96%','16.07%','22.23%'])
    for(const i of [0,5]){
      await page.selectOption('#mob',{index:i})
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
  }
 }
 assert.deepEqual(errors,[])
 console.log('Browser OK')
}finally{await browser.close()}
