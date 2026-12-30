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
      return {x:me.x,mp:s.knownMp,rank:s.knownSkillRanks?.['archer.pierce'],hits:s.hitLog.slice(-6).map(h=>[h.targetId,h.damage]),marks:[...s.world.archer.fractures].map(([id,m])=>[id,m.count,m.wing]),hp:s.link.state.monsters.get('slime-1').hp}
    })
    p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
    const pre=await info()
    console.log(pre)
    await snap('ready')
    await p.mouse.move(423,380)
    const seen=[]
    for(let i=1;i<=3;i++){
      await p.keyboard.press('2',{delay:70})
      await p.waitForTimeout(60)
      if(i===1)await snap('seal')
      await p.waitForTimeout(i===1?150:272)
      await snap('shot'+i)
      await p.waitForTimeout(630)
      const result=await info()
      seen.push(result)
      console.log(result)
      await snap('marks'+i)
      await p.waitForTimeout(792)
    }
    await p.keyboard.press('Escape')
    await p.keyboard.down('d');await p.waitForTimeout(390);await p.keyboard.up('d')
    await p.waitForTimeout(4050)
    const post=await info()
    console.log(post,errors)
    assert.deepEqual(errors,[])
    assert.ok(seen[0].hp<pre.hp && seen[0].mp<pre.mp)
    assert.ok(seen[0].marks.length===5 && seen[0].marks.some(m=>m[2]))
    assert.deepEqual(seen.map(s=>Math.max(...s.marks.map(m=>m[1]))),[1,2,3])
    assert.ok(!post.marks.length&&post.x>4000)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
