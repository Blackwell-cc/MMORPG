// Play through the normal game inputs, with a fresh identity and no client combat overrides.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const test=async(job)=>{
   const errors=[]
   const p=await browser.newPage({viewport:{width:1280,height:795},locale:'th-TH'})
   p.setDefaultTimeout(65000)
   p.on('pageerror',e=>{console.log(String(e.stack).slice(0,460));errors.push(e.message)})
   p.on('response',r=>{// The isolated field server has no account or public beta endpoints.
     if(r.status()===404&&['/account-api/status','/beta'].includes(new URL(r.url()).pathname))return
     if(r.status()>=400)errors.push(r.url().split('?')[0])})
   const snap=n=>p.screenshot({path:path.join(process.argv[2],job+'-'+n+'.png')})
   const slot='qa'+Date.now().toString(36)
   await p.goto('http://127.0.0.1:5662/?archer=1&port=2862&slot='+slot)
   await p.locator('.nm-root input').fill('Ar'+slot.slice(-6))
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
   await p.waitForTimeout(600)
   console.log('joined',job)

   await p.keyboard.press('k')
   await p.waitForTimeout(350)
   await snap('k')
   await p.locator('button.arc-path-entry:visible').click()
   const board=p.locator('.arc-ii')
   if(job==='night')await board.locator('header button').nth(1).click()
   await snap('board')
   const nodes=board.locator('section button')
   assert.equal(await nodes.count(),12)
   for(const node of await nodes.all()){
     const title=await node.locator('span').textContent()
     await node.click()
     assert.equal(await board.locator('aside h2').textContent(),title)
     assert.match(await board.locator('.requirements').textContent(),/Archer .*Lv. 5/)
     assert.match(await board.locator('output').textContent(),/ยังไม่เปิด/)
     assert.equal(await board.locator('aside button').count(),0)
   }
   await snap('last')
   await p.keyboard.press('Escape')
   assert.equal(await board.isVisible(),false)
   await p.locator('button.arc-path-entry:visible').waitFor({timeout:2500})
   assert.equal(await p.locator('.arc-keys').count(),0)
   assert.equal(await p.evaluate(()=>window.__upclassGame.scene.scenes[0].rangedPlayer()?.archerPath),'')
   assert.deepEqual([...new Set(errors)].slice(0,6),[])
   console.log(job,'12 locked previews, no advanced bar, still class I')
   await p.close()
  }
  for(const job of ['night','drake'])await test(job)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
