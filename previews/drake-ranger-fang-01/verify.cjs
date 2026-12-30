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
    const slot='qa'+Date.now().toString(36)
    await p.goto('http://127.0.0.1:5498/?archer=1&port=2758&slot='+slot)
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!window.__upclassGame.scene.scenes[0].arrival,null,{timeout:75000})
    await p.waitForTimeout(1100)

    const info=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer()
      return {x:me.x,mp:s.knownMp,rank:s.knownSkillRanks?.['archer.drakeFang'],hits:s.hitLog.slice(-6).map(h=>[h.targetId,h.damage]),marks:[...s.world.archer.fractures].map(([id,m])=>[id,m.count,m.wing]),hp:s.link.state.monsters.get('slime-1').hp}
    })
    p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
    const pre=await info()
    console.log(pre)
    await snap('ready')
    await p.mouse.move(423,380)
    await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0], art=s.world.archer
      const shots=window.__fangShots={}
      function observe(){
        const cast=art.bodies.get(s.link.sessionId)?.cast
        if(cast?.pierce){
          const elapsed=performance.now()-cast.start*1000
          const shot=shots[cast.id]??={held:false}
          if(elapsed>=330&&elapsed<500&&!art.wind.has(cast.id))shot.held=true
          const bolt=art.wind.get(cast.id)
          if(bolt && !shot.flight)shot.flight=elapsed
        }
        requestAnimationFrame(observe)
      }
      observe()
    })
    const seen=[]
    for(let i=1;i<=3;i++){
      await p.keyboard.press('2',{delay:70})
      await p.waitForFunction(i=>Object.values(window.__fangShots).filter(x=>x.held).length>=i,i,{timeout:5000})
      if(i===1)await snap('charge')
      await p.waitForFunction(i=>Object.values(window.__fangShots).filter(x=>x.flight).length>=i,i,{timeout:3500})
      await snap('shot'+i)
      await p.waitForTimeout(630)
      const result=await info()
      seen.push(result)
      console.log(result)
      await snap('marks'+i)
      await p.waitForTimeout(476)
    }
    await p.keyboard.press('Escape')
    await p.keyboard.down('d');await p.waitForTimeout(390);await p.keyboard.up('d')
    await p.waitForTimeout(4050)
    const post=await info()
    console.log(post,errors)
    const shots=await p.evaluate(()=>Object.values(window.__fangShots))
    console.log('Draw and release (ms)',shots)
    assert.equal(shots.length,3)
    assert.ok(shots.every(x=>x.held&&x.flight>=510&&x.flight<845))
    assert.deepEqual(errors,[])
    assert.ok(seen[0].hp<pre.hp && seen[0].mp<pre.mp)
    assert.ok(seen[0].marks.length===6 && seen[0].marks.some(m=>m[2]))
    assert.deepEqual(seen.map(s=>Math.max(...s.marks.map(m=>m[1]))),[1,2,3])
    assert.ok(!post.marks.length&&post.x>4000)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
