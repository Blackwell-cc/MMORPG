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
  for(const width of [1250,790,390]){
    await page.setViewportSize({width,height:920})
    await page.goto(file('index.html').href)
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
    assert.equal(await page.locator('tbody tr').count(),9)
    assert.equal((await page.locator('td:nth-child(5)').allTextContents()).filter(v=>v==='—').length,3)
    assert.deepEqual(await page.locator('strong').allTextContents(),['16.05%','17.29%','3.90%','18.41%'])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(width===1250&&process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(file('review.png')),fullPage:true})
    await page.locator('button').first().click()
    assert.deepEqual(await page.locator('strong').allTextContents(),['16.05%','0.00%','3.90%','0.00%'])
    await page.selectOption('select',{index:1})
    assert.equal(await page.locator('strong').first().textContent(),'6.57%')
    await page.locator('button').last().click()
    assert.deepEqual(await page.locator('strong').allTextContents(),['30.77%','9.96%','16.07%','22.23%'])
    for(const input of await page.locator('input').all())await input.fill('0')
    assert.ok((await page.locator('strong').allTextContents()).every(v=>v==='0.00%'))
    await page.locator('button').last().click()
    assert.match(await page.locator('#total').textContent(),/111 ตัว/)
  }
  assert.deepEqual(errors,[])
  console.log('3 widths, both routes, both levels, zero & reset OK')
}finally{await browser.close()}
