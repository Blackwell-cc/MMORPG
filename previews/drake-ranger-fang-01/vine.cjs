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
    await p.goto('http://127.0.0.1:5498/?archer=1&port=2758&slot='+slot+'&skills=2')
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!window.__upclassGame.scene.scenes[0].arrival,null,{timeout:75000})
    await p.waitForTimeout(1100)


    const key=k=>p.keyboard.press(k,{delay:80})
    const pane=p.frameLocator('#drake-board')
    const vine=pane.locator('button.skw-node').nth(6)
    await vine.waitFor()
    const art=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],a=s.world.archer
      const id='archer.drakeVine'
      return {mp:s.knownMp,level:s.knownSkillRanks?.[id],bar:s.potions.slots.keyOfSkill(id),
        cd:s.thornReady-s.serverNow,marks:[...a.fractures.values()].map(m=>m.count),vines:a.vineFx.size}
    })
    const init=await art()
    console.log(init)
    await snap('vine-board')
    assert.equal(init.level,10)
    assert.equal(init.bar,'7')
    const drag=!calm&&!process.argv.includes('--default')
    if(drag){
      const src=await vine.boundingBox(),dest=await p.locator('.ahud-hit[data-key="9"]').boundingBox()
      await p.mouse.move(src.x+20,src.y+20)
      await p.mouse.down()
      await p.mouse.move(dest.x+12,dest.y+12,{steps:12})
      await p.mouse.up()
      await pane.getByText('กลับไปยิง · 9',{exact:true}).waitFor({timeout:4000})
    }
    await key('Escape')
    await p.locator('#drake-board').waitFor({state:'hidden'})
    await p.mouse.move(437,373)
    const shot=drag?'9':'7'
    await key(shot)
    const panel=p.locator('#drake-rank[data-branch=vine]')
    await panel.locator('.result').first().waitFor({timeout:4500})
    // Compare replicated world positions against the original pre-pull snapshot.
    await p.waitForFunction(()=> {
      const s=window.__upclassGame.scene.scenes[0],fx=[...s.world.archer.vineFx.values()][0]
      return fx&&[...fx.victims].some(([id,v])=>{
        const m=s.world.monsters.get(id)
        return m&&v.pulled>50&&Math.hypot(m.wx-fx.x,m.wy-fx.y)+20<Math.hypot(v.tx-fx.x,v.ty-fx.y)
      })
    },null,{timeout:1800})
    await snap('vine-pull')
    const after=await art()
    console.log(after)
    const rows=await panel.locator('.result').evaluateAll(els=>els.map(el=>({...el.dataset})))
    console.log(rows.map(r=>[r.damage,r.pulled,r.stacks,r.slow]))
    assert.ok(rows.length>=2&&rows.length<=6)
    assert.ok(rows.some(r=>+r.pulled>0))
    assert.ok(rows.every(r=>+r.damage>0&&+r.slow===40&&+r.stacks===1))
    assert.ok(after.cd>0&&after.mp<init.mp)
    await key(shot)
    await p.waitForTimeout(430)
    await snap('vine-slow')
    assert.deepEqual((await art()).marks,after.marks)
    await p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].world.archer.vineFx.size,null,{timeout:3200})
    if(!calm){
      await key('5')
      await p.locator('#drake-rank[data-branch=fire] .result[data-stacks="2"]').first().waitFor({timeout:4000})
    }
    if(!calm){
      await key('2')
      await p.waitForFunction(()=>[...window.__upclassGame.scene.scenes[0].world.archer.fractures.values()].some(m=>m.count===3),null,{timeout:3500})
      await key('6')
      await p.locator('#drake-rank[data-branch=cataclysm] .result[data-burst="150"]').first().waitFor({timeout:5500})
      await snap('vine-combo')
    }
    console.log('OK',await art())
    assert.deepEqual(errors,[])
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
