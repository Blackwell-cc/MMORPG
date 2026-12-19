import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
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
    if(!path)return route.fulfill({body:'<!doctype html><title>G7.57</title>',contentType:'text/html'})
    if(!/^(packages\/client\/|art\/final\/|previews\/archer-)/.test(path))return route.abort()
    const body=execFileSync('git',['show','96ee9716:'+path],{cwd:fileURLToPath(out('../../')),maxBuffer:12*1024*1024})
    return route.fulfill({body,contentType:path.endsWith('.mjs')?'text/javascript':'image/png'})
  })
  await page.goto('https://fit.test/')
  const sprites=await page.evaluate(render)
  assert.equal(Object.keys(sprites).length,4)
  for(const [id,data] of Object.entries(sprites)){
    const png=Buffer.from(data,'base64')
    if(process.argv.includes('--write'))writeFileSync(out(id+'.png'),png)
    else {
      const saved=readFileSync(out(id+'.png'))
      assert.deepEqual(png.subarray(16,24),saved.subarray(16,24))
      const diff=await page.evaluate(async ([a,b])=>{
        async function pixels(src) {
          const image=new Image();image.src='data:image/png;base64,'+src;await image.decode()
          const c=new OffscreenCanvas(500,520).getContext('2d');c.drawImage(image,0,0)
          return c.getImageData(0,0,500,520).data
        }
        const p=await pixels(a),q=await pixels(b)
        return p.reduce((sum,x,i)=>sum+Math.abs(x-q[i]),0)/p.length
      },[data,saved.toString('base64')])
      assert.ok(diff<0.9,id+' changed')
    }
  }
  console.log('Four eligible idle renders passed bounds checks')
  await page.goto(out('index.html').href)
  const ready=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
  for(const width of [1280,850,375]){
    await page.setViewportSize({width,height:850})
    await ready()
    assert.equal(await page.locator('article').count(),3)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    for(const mode of ['shield','base']){
      await page.click('#'+mode);await ready()
      assert.deepEqual(await page.locator('article img').evaluateAll(nodes=>nodes.map(im=>im.getAttribute('src'))),['warrior-'+mode+'.png','mage-base.png','archer-base.png'])
      if(width===1280 && process.argv.includes('--write'))await page.locator('main').screenshot({path:fileURLToPath(out(mode+'.png'))})
      for(const key of ['flip','mini']){
        await page.click('#'+key)
        assert.ok(await page.locator('section.'+key).count())
        await page.click('#'+key)
      }
    }
  }
  assert.deepEqual(errors,[])
  console.log('Controls, 3 viewports, no page errors')
} finally { await browser.close() }
