// Real local game, fresh test identity. Only inspect state; play through ordinary input.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const calm=process.argv.includes('--calm'),errors=[]
    const p=await b.newPage({viewport:{width:1240,height:790},locale:'th-TH',reducedMotion:calm?'reduce':'no-preference'})
    p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
    const snap=name=>p.screenshot({path:path.resolve(process.argv[2],(calm?'calm-':'')+name+'.png')})
    const archer=process.argv.includes('--archer'),tag=archer?'pierce':'force'
    const slot='qa'+Date.now().toString(36)
    await p.goto(archer?'http://127.0.0.1:5499/?archer=1&port=2759&slot='+slot:'http://127.0.0.1:5498/?archer=1&port=2758&slot='+slot)
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!window.__upclassGame.scene.scenes[0].arrival,null,{timeout:75000})
    await p.waitForTimeout(1100)


    const rows=()=>p.locator('#drake-rank .result').evaluateAll(items=>items.map(r=>[r.dataset.order,r.dataset.rate,r.dataset.base,r.dataset.damage].map(Number)))
    const root=p.locator('#drake-rank')
    await snap(tag+'-start')
    await root.waitFor({timeout:4000})
    for(const rank of [5,0,3]){
      const btn=root.locator('nav button[value="'+rank+'"]')
      if(rank!==5)await btn.click()
      await root.locator('nav button[value="'+rank+'"][aria-pressed=true]').waitFor({timeout:3000})
      await p.mouse.move(474,375)
      await p.keyboard.press('2',{delay:80})
      await p.waitForTimeout(archer?800:1050)
      const result=await rows()
      console.log(tag,rank,result)
      await snap(tag+rank)
      assert.ok(result.length>=2)
      if(rank===5)assert.ok(result.length>=4)
      result.forEach(([order,pct,before,actual],i)=>{
        assert.equal(order,i+1)
        assert.equal(pct,Math.min(3,i)*rank*2)
        assert.ok(actual>=before)
        if(!pct)assert.equal(before,actual)
      })
      if(rank===5)assert.ok(result.some(r=>r[3]>r[2]))
      await p.waitForTimeout(archer?2430:800)
    }
    assert.deepEqual(errors,[])
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
