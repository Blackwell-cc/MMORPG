// Node 24, Playwright + Chrome. Runs against the self-contained local preview.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:820}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const file=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'dist'),'index.html')).href
    await page.goto(file+'?capture')
    await page.waitForFunction(()=>!!window.review)
    const result=await page.evaluate(()=>{
      const {poseFor,state,draw,launch,duration,free}=review
      const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
      const check=(x,label,t)=>{if(!x)throw Error(label+' @'+t)}
      let samples=0,frames=0
      for(const swap of [true,false]){
        const start=poseFor(0,swap)
        let last=0
        for(let t=0;t<=duration;t++){
          const r=poseFor(t,swap)
          for(const a of [r.right,r.left]){
            check(Math.abs(dist(a.shoulder,a.elbow)-50)<.001&&Math.abs(dist(a.elbow,a.hand)-47)<.001,'arm reach',t)
          }
          for(const leg of ['near','far'])check(dist(start[leg].ankle,r[leg].ankle)<.001,'plant',t)
          check(r.stroke>=0&&r.stroke<=1,'string',t)
          if(t<free)check(!r.flight,'early bolt',t)
          else{
            check(r.flight.x>=last&&r.flight.y===launch.y,'flight axis',t)
            if(t===free)check(Math.abs(r.flight.x-launch.x-85)<.001&&r.stroke===1,'release',t)
            if(t>=292)check(r.flight.x===state.range-146+7,'arrival',t)
            last=r.flight.x
          }
          if(t===duration)check(dist(r.right.hand,start.right.hand)+dist(r.left.hand,start.left.hand)<.001,'reset',t)
          samples++
        }
        for(const side of [-1,1])for(const small of [true,false]){
          for(const t of [0,42,125,170,190,196,226,292,354,427,476,560]){
            Object.assign(state,{swap,side,small,t})
            draw()
            frames++
          }
        }
      }
      return {samples,frames}
    })
    for(const [id,t] of [['aim',150],['release',196],['load',390],['shoot',0]]){
      await page.click('#'+id)
      assert.equal(await page.evaluate(()=>review.state.t),t)
    }
    for(const key of ['burst','turn','bones','loop','small','swap','pause','next','prev'])await page.click('#'+key)
    await page.click('[data-rate=".25"]')
    assert.equal(await page.evaluate(()=>review.state.rate),.25)
    assert.deepEqual(errors,[])
    await page.goto(file)
    await page.waitForFunction(()=>window.review?.state.t>0)
    await page.click('#shoot')
    await page.waitForFunction(()=>review.state.paused&&review.state.t===560,null,{timeout:3500})
    await page.click('#burst')
    await page.waitForFunction(()=>review.state.t>365)
    await page.waitForFunction(()=>review.state.t<230)
    assert.deepEqual(errors,[])
    console.log(result,'controls and replay OK')
  }finally{await browser.close()}
})()
