const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const {caster,target,contact}=await import('./light.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=process.env.CLERIC_PREVIEW||require('node:url').pathToFileURL(__dirname+'/Cleric-II.html').href
  await page.goto(url+'?capture')
  await page.waitForFunction(()=>window.frame,null,{timeout:7000})
  const frame=t=>page.evaluate(ms=>window.frame(0,0,ms),t)
  const click=id=>page.locator('#'+id).click()
  const labels=()=>page.locator('.phase').allTextContents()
  const shot=name=>page.locator('.lanes').screenshot({path:'fx-'+name+'.png'})
  for(const swap of [false,true]){
   await frame(0)
   if(swap)await click('main')
   for(const [i,ms] of [350,360].entries()){
    assert.equal((await frame(ms-1))[i].shot,undefined)
    const a=(await frame(ms))[i]
    assert.equal(a.source.x+caster,a.shot.x)
    assert.equal(a.source.y,a.shot.y)
    assert.equal(a.projectile.u,0)
    assert.ok(a.source.x>a.right.x+65)
   }
   const mid=await frame(500)
   await click('turn');await click('main')
   const next=await frame(565)
   for(const [i,a] of next.entries()){
    assert.deepEqual(a.shot,mid[i].shot)
    assert.ok(a.projectile.x>mid[i].projectile.x)
   }
   const landed=await frame(contact)
   for(const a of landed)assert.equal(a.projectile.x,target)
   assert.ok((await labels()).every(x=>x.endsWith('กระทบ')))
   await click('turn');await click('reset')
  }
  for(const [ms,name] of [[225,'before'],[350,'bishop'],[360,'release'],[508,'flight'],[740,'impact']]){
   await frame(ms);await shot(name)
  }
  await click('fx');await shot('plain');await click('fx')
  await click('miss');await frame(0)
  const miss=await frame(contact)
  assert.ok(miss.every(a=>a.projectile.y<-250))
  assert.ok((await labels()).every(x=>x.endsWith('พลาด')))
  await frame(567);await shot('miss')
  await click('cancel')
  for(const n of [0,245,350,360,510,710,1000]){
   const poses=await frame(n)
   assert.ok(poses.every(p=>!p.shot&&!p.projectile))
   if(n>=510)assert.ok(poses.every(p=>p.cast===null))
  }
  assert.ok((await labels()).every(x=>x.endsWith('ยกเลิก')))
  await click('hit');await click('impact')
  await page.setViewportSize({width:390,height:744})
  await page.waitForFunction(()=>document.querySelector('canvas').clientWidth>340)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.screenshot({path:'fx-mobile.png',fullPage:true})
  assert.deepEqual(errors,[])
  console.log('OK • Staff and lamp sockets, swapped gear, independent flight, hit, miss, cancel and phone')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
