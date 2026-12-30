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
      const {poseFor,dist,onCord,cord,lengthAt,draw,state}=review
      let sampled=0,screen=0,cordError=0
      const check=(x,label,t)=>{if(!x)throw Error(label+' @'+t)}
      for(const bone of [true,false]){
        let previous=-Infinity
        for(let t=0;t<=800;t++){
          const r=poseFor(t,true,bone)
          const {hand,elbow,shoulder}=r.right
          check(Math.abs(r.near.ankle.x+57)<.001&&Math.abs(r.near.ankle.y+22)<.001,'rear foot',t)
          if(t>=163&&t<=610)check(dist(r.far.ankle,{x:91,y:-24})<.001,'front foot',t)
          check(dist(hand,elbow)<47.001&&dist(elbow,shoulder)<50.001,'arm reach',t)
          if(t>=194&&t<=402)check(dist(hand,onCord(r.serving))<.001,'finger anchor',t)
          if(t>=194&&t<=440)check(dist(r.arrow,r.serving)<.001,'arrow anchor',t)
          if(t<90)check(!r.arrow,'arrow too early',t)
          if(t>=440){
            check(r.arrow.x>=previous&&r.arrow.x<=state.range-211+.001,'flight',t)
            previous=r.arrow.x
          }
          if(bone)cordError=Math.max(cordError,Math.abs(lengthAt(r.string.flex,-r.string.x)-cord))
          sampled++
        }
        check(Math.abs(previous+211-state.range)<.001,'target',800)
      }
      check(cordError<.001,'cord length',800)
      state.compare=true
      for(const swap of [true,false])for(const side of [1,-1]){
        Object.assign(state,{swap,side})
        for(const t of [0,90,163,194,245,310,355,375,402,420,440,480,535,640,720,800]){
          state.t=t
          draw()
          screen++
        }
      }
      return {sampled,screen,cordError}
    })
    console.log(result)
    await page.goto(file)
    await page.waitForFunction(()=>!!window.review)
    await page.click('#aim')
    await page.click('#release')
    assert.equal(await page.evaluate(()=>review.state.t),440)
    await page.keyboard.press('ArrowLeft')
    assert.ok(await page.evaluate(()=>review.state.t<440&&review.state.paused))
    await page.keyboard.press('ArrowRight')
    for(const id of ['turn','compare','swap','bones','small'])await page.click('#'+id)
    await page.click('[data-rate=".25"]')
    const s=await page.evaluate(()=>review.state)
    assert.ok(s.compare&&s.swap&&s.bones&&s.small&&s.side===-1&&s.rate===.25)
    await page.click('#shoot')
    await page.waitForFunction(()=>review.state.paused&&review.state.t===800)
    assert.deepEqual(errors,[])
    console.log('OK')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
