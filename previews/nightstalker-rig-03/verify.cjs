// node verify.cjs <directory containing built index.html> · Playwright + Chrome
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
    const stats=await page.evaluate(()=>{
      const {state,draw,advance,reset}=review
      const keypoints=r=>[r.head,r.neck,r.chest,
        ...Object.values(r.near),...Object.values(r.far)].map(p=>[p.x,p.y,p.a]).flat()
      // Observe the actual boot cuts and their local +X direction after mirroring.
      const ctx=document.querySelector('canvas').getContext('2d')
      const paint=ctx.drawImage,boots=[]
      ctx.drawImage=function(img,...args){
        if(img.width===282&&img.height===241)boots.push(this.getTransform().a)
        return paint.call(this,img,...args)
      }
      let count=0
      for(const gait of ['idle','walk','jog']){
        reset(false)
        state.gait=gait
        for(let i=0;i<32;i++){
          advance(40)
          state.bits=i
          for(const side of [-1,1]){
            state.side=side
            boots.length=0
            const pair=draw()
            if(boots.length!==(gait==='idle'?1:2)||boots.some(x=>x*side<=0))
              throw Error('Boot profile or facing mismatch '+gait+' '+side+' '+i)
            for(const r of pair){
              for(const arm of [r.left,r.right]){
                const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
                if(Math.abs(dist(arm.shoulder,arm.elbow)-50)>.01 || Math.abs(dist(arm.elbow,arm.hand)-47)>.01) throw Error('arm length')
              }
              if(r.crossbow){
                const {x,y,a}=r.right.hand
                const t=a*Math.PI/180,dx=r.left.hand.x-x,dy=r.left.hand.y-y
                if(Math.abs(dx*Math.cos(t)+dy*Math.sin(t)-264*299/795)>.01||Math.abs(-dx*Math.sin(t)+dy*Math.cos(t)-37*299/795)>.01)throw Error('grip')
              }
            }
            const [a,b]=pair.map(keypoints)
            if(a.some((v,k)=>!Number.isFinite(v)||v!==b[k]))throw Error('Unequal joints '+gait+' '+i)
            count++
          }
        }
      }
      reset(false)
      ctx.drawImage=paint
      const original=draw()[0].chest.a
      state.gait='walk'
      for(let i=0;i<15;i++)advance(20)
      const active=draw()[0].chest.a
      state.gait='idle'
      for(let i=0;i<15;i++)advance(20)
      const stopped=draw()[0].chest.a
      return {count,original,active,stopped}
    })
    console.log(stats)
    assert.equal(stats.count,192)
    assert.ok(stats.active>10 && Math.abs(stats.stopped)<3)
    await page.goto(file)
    await page.waitForFunction(()=>!!window.review)
    for(const key of ['ArrowLeft','KeyD']){
      await page.keyboard.down(key)
      assert.equal(await page.evaluate(()=>review.state.side),key==='KeyD'?1:-1)
      assert.equal(await page.evaluate(()=>review.state.gait),'walk')
      await page.keyboard.up(key)
      assert.equal(await page.evaluate(()=>review.state.gait),'idle')
    }
    await page.click('#swap')
    assert.equal(await page.evaluate(()=>review.state.bits),31)
    for(const el of await page.locator('[data-piece]').all())await el.click()
    assert.equal(await page.evaluate(()=>review.state.bits),0)
    for(const key of ['turn','bones','bare','empty','pause','scale'])await page.click('#'+key)
    const s=await page.evaluate(()=>review.state)
    assert.ok(s.bare && s.empty && s.paused && s.actual && s.bones && s.side===-1)
    await page.click('#source')
    assert.equal(await page.evaluate(()=>review.state.source),true)
    await page.click('#play')
    await page.waitForFunction(()=>review.state.bits===31&&review.state.gait==='walk')
    await page.click('#reset')
    assert.equal(await page.evaluate(()=>review.state.bits),0)
    assert.deepEqual(errors,[])
    console.log('OK')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
