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
    const slot='drakeroots'+Date.now().toString(36)
    await p.goto('http://127.0.0.1:5498/?archer=1&port=2758&slot='+slot+'&skills=2')
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!window.__upclassGame.scene.scenes[0].arrival,null,{timeout:75000})
    await p.waitForTimeout(1100)


    const key=k=>p.keyboard.press(k,{delay:80})
    const pane=p.frameLocator('#drake-board')
    p.setDefaultTimeout(7500)
    const plain=process.argv.includes('--plain')
    const roots=pane.locator('button.skw-node').nth(8)
    await roots.waitFor()
    const read=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],p=s.rangedPlayer(),a=s.world.archer
      return {mp:s.knownMp,shield:p.rootShield,max:p.maxHp,cd:p.rootsReadyAt-s.serverNow,ttl:p.rootShieldUntil-s.serverNow,
        rank:s.knownSkillRanks?.['archer.drakeRoots'],bar:s.potions.slots.keyOfSkill('archer.drakeRoots'),
        marks:[...a.fractures.values()].map(m=>m.count),roots:a.rootFx.size,scales:a.scalesFx.size,
        held:[...s.link.state.monsters.values()].filter(m=>m.rootUntil>s.serverNow).length}
    })
    const init=await read()
    console.log('init',init)
    await snap('roots-board')
    assert.equal(init.rank,5)
    assert.equal(init.bar,'8')
    if(!plain){
      const passive=pane.locator('button.skw-node').nth(7)
      await passive.click()
      await pane.locator('.skw-minus').click()
      await p.locator('.scale-panel').getByText('เกล็ดคืนชีพ Lv.4').waitFor()
      await roots.click()
      await pane.getByText('เปิดเกล็ดคืนชีพ Lv.5 เพื่อใช้ท่านี้',{exact:true}).waitFor()
      await passive.click()
      await pane.locator('.skw-up').click()
      await p.locator('.scale-panel').getByText('เกล็ดคืนชีพ Lv.5').waitFor()
      const src=await roots.boundingBox(),dest=await p.locator('.ahud-hit[data-key="9"]').boundingBox()
      await p.mouse.move(src.x+20,src.y+20)
      await p.mouse.down()
      await p.mouse.move(dest.x+12,dest.y+12,{steps:12})
      await p.mouse.up()
      await pane.getByText('กลับไปใช้ · 9',{exact:true}).waitFor()
    }
    await key('Escape')
    await p.locator('#drake-board').waitFor({state:'hidden'})
    await p.mouse.move(437,373)
    if(!plain){
      await key('7')
      await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.archer.vineFx.size)
      await p.waitForTimeout(410)
      await key('5')
      await p.waitForFunction(()=>[...window.__upclassGame.scene.scenes[0].world.archer.fractures.values()].some(r=>r.count===2))
      await key('2')
      await p.waitForFunction(()=>[...window.__upclassGame.scene.scenes[0].world.archer.fractures.values()].some(r=>r.count===3))
    }
    const panel=p.locator('#drake-rank[data-branch=roots]')
    const shot=plain?'8':'9'
    await key(shot)
    await panel.locator('.result[data-wave="1"]').waitFor()
    // HP, MP and root state are replicated after the first impact event.
    await p.waitForFunction(()=>{
      const s=window.__upclassGame.scene.scenes[0]
      return s.rangedPlayer().rootShield>0&&[...s.link.state.monsters.values()].filter(m=>m.rootUntil>s.serverNow).length>=2
    },null,{timeout:2300})
    const after=await read()
    console.log('after',after)
    await panel.locator('.result[data-wave="2"]').waitFor()
    await snap('roots-grip')
    await key(shot)
    await panel.locator('.result[data-wave="4"]').waitFor()
    await snap('roots-final')
    const waves=await panel.locator('.result').evaluateAll(els=>els.map(el=>({...el.dataset})))
    console.log(waves)
    assert.equal(waves.length,4)
    assert.ok(waves.every(r=>+r.count>=1&&+r.count<=10&&+r.damage>0))
    assert.ok(after.held>=2&&after.shield>0&&after.cd>11000&&after.ttl<=5000)
    assert.ok(waves.slice(0,3).every(r=>!+r.broken))
    if(!plain)assert.ok(+waves[3].broken>0)
    if(plain){
      assert.ok(after.mp<=init.mp-30)
      assert.equal(after.scales,1)
      assert.equal(+waves[3].broken,0)
    }
    await p.waitForFunction(()=>{const s=window.__upclassGame.scene.scenes[0];return !s.world.archer.rootFx.size&&!s.rangedPlayer().rootShield})
    const end=await read()
    console.log('end',end)
    assert.equal(end.held,0)
    assert.ok(end.cd>0)
    assert.deepEqual(errors,[])
    console.log('OK')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
