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
      const {sample,state,draw,launch,free,duration}=review
      const check=(x,label,t)=>{if(!x)throw Error(label+' @'+t)}
      let samples=0,frames=0
      for(const swap of [true,false])for(const result of ['hit','miss','cancel']){
        for(let t=0;t<=duration;t++){
          const r=sample(t,swap,result)
          check(r.hit===(result==='hit'&&t>=292&&t<540),'hit window',t)
          if(result==='cancel'){
            check(!r.flight&&!r.flash&&!r.stroke,'cancelled',t)
            if(t>220)check(!r.charge,'charge not cleared',t)
          }else{
            check(r.t===t,'approved clock',t)
            if(t<free)check(!r.flight,'early release',t)
            else if(t<=292){
              check(r.flight.y===launch.y,'tip height',t)
              if(t===free)check(Math.abs(r.flight.x-launch.x-85)<.001,'detachment',t)
              if(t===292)check(Math.abs(r.flight.x+146-7-state.range)<.001,'target',t)
            }
            if(t>292&&result==='miss'&&r.flight)check(r.flight.x+146>state.range,'miss path',t)
          }
          if(t===duration)check(!r.hit&&!r.flash&&!r.charge,'reset',t)
          samples++
        }
        for(const side of [-1,1])for(const small of [true,false])for(const night of [true,false]){
          for(const t of [0,144,170,196,243,292,333,428,560]){
            Object.assign(state,{swap,side,small,t,result,night,fx:true})
            const r=draw()
            state.fx=false
            const base=draw()
            check(JSON.stringify(r.right)===JSON.stringify(base.right)&&JSON.stringify(r.flight)===JSON.stringify(base.flight),'toggle changes shot',t)
            frames+=2
          }
        }
      }
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
      function pixels(t,result,fx){
        Object.assign(state,{t,result,fx,side:1,night:true,small:false,swap:false})
        draw()
        // Only sample the target face, excluding the passing bolt above a missed target.
        const y=546+launch.y+(result==='miss'?131:0)
        return ctx.getImageData(1530,Math.round(1.5*y)-75,120,150).data
      }
      for(const result of ['hit','miss','cancel']){
        const on=pixels(333,result,true),off=pixels(333,result,false)
        const changed=on.some((x,i)=>x!==off[i])
        check(changed===(result==='hit'),'impact pixels '+result,333)
      }
      return {samples,frames}
    })
    for(const [id,t] of [['aim',150],['release',196],['flight',243],['impact',332],['shoot',0]]){
      await page.click('#'+id)
      assert.equal(await page.evaluate(()=>review.state.t),t)
    }
    for(const key of ['fx','night','burst','turn','loop','small','swap','pause','next','prev'])await page.click('#'+key)
    for(const result of ['miss','cancel','hit']){
      await page.selectOption('#result',result)
      assert.equal(await page.evaluate(()=>review.state.result),result)
    }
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
    console.log(result,'pixels, controls and replay OK')
  }finally{await browser.close()}
})()
