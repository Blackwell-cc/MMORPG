import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {render} from './render.mjs'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const out=f=>new URL(f,import.meta.url)
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try {
  const page=await browser.newPage({viewport:{width:1280,height:850}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('https://fit.test/**',async route=>{
    const path=new URL(route.request().url()).pathname.slice(1)
    if(!path)return route.fulfill({body:'<!doctype html><title>G7.62</title>',contentType:'text/html'})
    if(!/^(packages\/client\/|art\/proposals\/meadow-class-drops\/|previews\/archer-)/.test(path))return route.abort()
    let body=readFileSync(out('../../'+path))
    // Swap only the painted object inside the existing joint. Retain fingers and sleeve layer order.
    if(path.endsWith('/mage/mage.mjs')){
      body=body.toString().replace(/    p\("M-10 -114 L9 -114[\s\S]*?(?=    hand\(c, true\);)/,
        '    c.rotate(.027); c.drawImage(globalThis.fitting.staff,-66,-221,132,402); c.restore();\n')
        .replace(/    p\("M-30 -51 L5 -74[\s\S]*?(?=    p\("M20 -19 C28 -7)/,
          '    c.drawImage(globalThis.fitting.book,-57,-95,112,112);\n')
      assert.match(body,/fitting.staff/);assert.match(body,/fitting.book/)
    }
    if(path.endsWith('/archer/archer.mjs')){
      body=body.toString().replace('function bow(c, r, upperStringOnly = false) {',
        '$& if(!upperStringOnly)joint(c,r.left.hand,()=>c.drawImage(globalThis.fitting.bow,-60,-164,108,328));return;')
      assert.match(body,/fitting.bow/)
    }
    return route.fulfill({body,contentType:path.endsWith('.mjs')?'text/javascript':'image/png'})
  })
  await page.goto('https://fit.test/')
  const sprites=await page.evaluate(render)
  assert.equal(new Set(Object.values(sprites)).size,9)
  for(const [id,data] of Object.entries(sprites)){
    const png=Buffer.from(data,'base64')
    if(process.argv.includes('--write'))writeFileSync(out(id+'.png'),png)
    else assert.ok(readFileSync(out(id+'.png')).equals(png),id)
  }
  await page.goto(out('index.html').href)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  if(process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(out('review.png'))})
  for(const width of [1280,950,768,390,340]){
    await page.setViewportSize({width,height:850})
    if(width===390 && process.argv.includes('--write'))await page.screenshot({path:fileURLToPath(out('mobile.png')),fullPage:true})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    for(const [key,actor,expected] of [['bow','archer','base'],['staff','mage','book'],['book','mage','base'],['staff','mage','staff'],['book','mage','both'],['bow','archer','bow']]){
      await page.click('#'+key)
      assert.equal(await page.getAttribute('#'+actor,'src'),actor+'-'+expected+'.png')
    }
    await page.click('#toggle')
    assert.equal(await page.locator('[aria-pressed=true]').count(),0)
    await page.click('#turn')
    assert.equal(await page.locator('.flip').count(),1)
    await page.click('#turn')
    await page.click('#toggle')
    assert.equal(await page.locator('[aria-pressed=true]').count(),3)
  }
  console.log('9 sprites, 6 poses, 5 widths, equipment and flip controls OK')
  assert.deepEqual(errors,[])
} finally {await browser.close()}
