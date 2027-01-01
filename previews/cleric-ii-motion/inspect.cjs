const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:840}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const url=process.env.CLERIC_PREVIEW||require('node:url').pathToFileURL(__dirname+'/Cleric-II.html').href
  await p.goto(url+'?capture')
  await p.waitForFunction(()=>window.frame,null,{timeout:6000})
  await p.click('#cast')
  assert.equal(await p.locator('time').textContent(),'360 ms')
  await p.click('#step')
  assert.equal(await p.locator('time').textContent(),'393 ms')
  await p.locator('#scrub').focus()
  await p.keyboard.press('ArrowRight')
  assert.ok(parseInt(await p.locator('time').textContent())>393)
  await p.keyboard.press('f')
  assert.equal(await p.getAttribute('#attack','aria-pressed'),'true')
  for(const side of ['ขวา','ซ้าย']){
   if(side==='ซ้าย')await p.click('#turn')
   const audit=await p.evaluate(()=>{
    const start=window.frame(0,0,0)
    const release=[null,null]
    for(let ms=10;ms<=960;ms+=10){
     const actors=window.frame(0,0,ms)
     for(const [i,c] of [...document.querySelectorAll('canvas')].entries()){
      const a=actors[i]
      if(a.cast?.phase==='ปล่อย'&&!release[i])release[i]=[ms,a.right.a,a.left.x-start[i].left.x]
      const ctx=c.getContext('2d'),w=c.width,h=c.height
      for(const [x,y,u,t] of [[0,0,w,2],[0,0,2,h*.85],[w-2,0,2,h*.85]]){
       const data=ctx.getImageData(x,y,u,t).data
       for(let k=3;k<data.length;k+=4)if(data[k]>50)throw Error('edge '+ms+' '+i)
      }
     }
    }
    const pose=({shot,projectile,...r})=>r
    return {release,rest:JSON.stringify(start.map(pose))===JSON.stringify(window.frame(0,0,960).map(pose))}
   })
   assert.equal(audit.rest,true)
   assert.deepEqual(audit.release.map(a=>a[0]),[350,360])
   assert.ok(audit.release[0][1]>85&&audit.release[1][1]>85&&audit.release[1][2]<35)
   assert.ok((await p.locator('output').textContent()).includes(side))
  }
  await p.click('#turn')
  for(const ms of [220,350,360,508,740,850,960,'walk']){
   await p.evaluate(t=>t==='walk'?window.frame(.59,1):window.frame(0,0,t),ms)
   await p.screenshot({path:'preview-'+ms+'.png',clip:ms===360?undefined:{x:48,y:207,width:1184,height:341}})
  }
  assert.deepEqual(errors,[])
  console.log("OK • Attack, release, recovery, both directions, step, scrub, keyboard")
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
