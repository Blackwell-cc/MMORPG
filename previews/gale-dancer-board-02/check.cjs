const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
const dir=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try{
 const p=await b.newPage({viewport:{width:1370,height:760}})
 p.setDefaultTimeout(3000)
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
 await p.evaluate(()=>document.fonts.ready)
 const snap=name=>p.screenshot({path:path.join(dir,name+'.png')})
 const node=i=>p.locator('[data-skill="gale-'+i+'"]')
 const click=css=>p.locator(css).click()
 const plus=async(i,n)=>{await node(i).click();for(let k=0;k<n;k++)await click('.skw-up')}
 await snap('board')
 assert.equal(await p.locator('.skw-node').count(),8)
 assert.equal(await p.locator('.skw-link-lv').count(),7)
 assert.equal(await p.locator('[data-element=poison]').count(),0)
 assert.equal(await p.locator('.skw-node .gale').evaluateAll(ns=>new Set(ns.map(n=>n.style.backgroundPosition)).size),8)
 assert.ok(await p.evaluate(()=>{
  const a=firstPreset.slice(),v=[3,3,5,3,0,0,0,0]
  if(sum(a)!==58||sum(a.slice(4,8))||sum(skills.map(s=>s.max))!==50||valid(a,v,7))return false
  v[4]=1
  if(!valid(a,v,7))return false
  a[3]=a[11]=0
  if(valid(a,v,7))return false
  a[11]=1
  if(!valid(a,v,7))return false
  for(const [i,s] of skills.entries()){
   if(!valid(a,v,i))return false
   for(const [j,r] of s.needs){
    const w=v.slice();w[j]=r-1
    if(valid(a,w,i))return false
   }
   if(i!==7)for(const j of s.base){
    const q=a.slice();q[j]=4
    if(valid(q,v,i))return false
   }
  }
  return true
 }))
 await click('.skw-reset')
 for(let i=0;i<4;i++){
  await p.locator('.flow .option').nth(i).click()
  if(i===2)await snap('combo')
 }
 await click('.scrub button >> nth=1');await click('.scrub button >> nth=2')
 await p.keyboard.press('Escape')
 await click('[data-control=wings]');await snap('wings');await p.keyboard.press('Escape')
 for(let i=0;i<8;i++){
  await node(i).click()
  const bad=await p.evaluate(()=>[...document.querySelectorAll('.skw-detail-name,.skw-bonus,.skw-chain-item,.skw-value,.skw-status,.skw-node-name,.skw-legend,.skw-detail-lv')].filter(n=>n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2).map(n=>[n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]))
  assert.deepEqual(bad,[],'skill '+i+': '+JSON.stringify(bad))
 }
 await click('.skw-up')
 await plus(0,3);await plus(1,3);await plus(2,5);await plus(3,3)
 await node(7).click();assert.ok(await p.locator('.skw-up').isDisabled())
 await plus(4,1);await plus(7,5);await plus(6,5);await plus(5,5)
 assert.equal(await p.evaluate(()=>sum(plan)),30)
 await node(7).click();await snap('plan')
 await click('.skw-confirm');await p.reload();await p.waitForSelector('.skw-node')
 await click('.skw-up');assert.equal(await p.evaluate(()=>sum(plan)),30)
 p.once('dialog',d=>d.accept())
 await node(0).click();await click('.skw-minus')
 assert.equal(await p.evaluate(()=>plan[7]+plan[2]+plan[4]),0)
 for(const [width,height] of [[1280,720],[960,540],[390,844]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const box=await p.locator('.skw-frame').boundingBox()
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,JSON.stringify({width,height,box}))
 }
 assert.deepEqual(errors,[])
 console.log('OK: 8 skills, 7 links, 2 elements, 4 motion phases, 30 points, class I gates, persistence and refunds')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
