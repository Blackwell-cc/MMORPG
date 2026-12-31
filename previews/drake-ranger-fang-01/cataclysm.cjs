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
    const dragon=pane.locator('button.skw-node').nth(5)
    await dragon.waitFor()
    const art=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],a=s.world.archer
      const id='archer.drakeCataclysm'
      return {mp:s.knownMp,level:s.knownSkillRanks?.[id],bar:s.potions.slots.keyOfSkill(id),
        marks:[...a.fractures.values()].map(m=>m.count),rains:a.rains.size}
    })
    const init=await art()
    console.log(init)
    await snap('cataclysm-board')
    assert.equal(init.level,5)
    assert.equal(init.bar,'6')
    const plain=process.argv.includes('--plain')
    if(!plain){
      const blood=pane.locator('button.skw-node').nth(4)
      await blood.click()
      await pane.locator('.skw-minus').click()
      await p.locator('#drake-rank[data-branch="fire"] nav button[value="4"][aria-pressed="true"]').waitFor({timeout:4000})
      await dragon.click()
      await pane.getByText('เปิดเลือดมังกรเดือด Lv.5 เพื่อใช้ท่านี้',{exact:true}).waitFor({timeout:4000})
      await blood.click()
      await pane.locator('.skw-up').click()
      await p.locator('#drake-rank[data-branch="fire"] nav button[value="5"][aria-pressed="true"]').waitFor({timeout:4000})
      await dragon.click()
      const src=await dragon.boundingBox(),dest=await p.locator('.ahud-hit[data-key="7"]').boundingBox()
      await p.mouse.move(src.x+20,src.y+20)
      await p.mouse.down()
      await p.mouse.move(dest.x+12,dest.y+12,{steps:12})
      await p.mouse.up()
      await pane.getByText('กลับไปยิง · 7',{exact:true}).waitFor({timeout:4000})
    }
    await key('Escape')
    await p.locator('#drake-board').waitFor({state:'hidden'})
    await p.mouse.move(437,373)
    if(!plain){
      for(let n=1;n<=2;n++){
        await key('2')
        await p.waitForFunction(level=>[...window.__upclassGame.scene.scenes[0].world.archer.fractures.values()].filter(m=>m.count===level).length>=2,n,{timeout:4100})
        await p.waitForTimeout(1080)
      }
      await key('5')
      await p.locator('#drake-rank .result[data-stacks="3"]').first().waitFor({timeout:3800})
      await p.waitForTimeout(260)
    }
    const before=await art()
    console.log('before',before)
    const shot=plain?'6':'7'
    await key(shot)
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.archer.rains.size>0,null,{timeout:4200})
    const panel=p.locator('#drake-rank[data-branch=cataclysm]')
    await panel.locator('.result[data-wave2]').first().waitFor({timeout:3500})
    if(!plain)await p.waitForTimeout(70)
    await snap('cataclysm-dive')
    await panel.locator('.result[data-wave4]').first().waitFor({timeout:4000})
    await snap('cataclysm-finale')
    const rows=await panel.locator('.result').evaluateAll(els=>els.map(el=>({...el.dataset})))
    console.log('hits',rows.map(r=>[r.wave1,r.wave2,r.wave3,r.wave4,r.burst,r.blood]))
    assert.ok(rows.length>=2&&rows.length<=10)
    assert.ok(rows.filter(r=>+r.wave1&&+r.wave2&&+r.wave3&&+r.wave4).length>=2)
    for(const row of rows.filter(r=>r.wave4)){
      assert.ok(+row.at4>+row.at3&&+row.at3>+row.at2&&+row.at2>+row.at1)
    }
    if(plain)assert.ok(rows.every(r=>!r.burst&&!r.blood))
    else assert.ok(rows.some(r=>r.burst==='150'&&r.blood==='20'))
    const after=await art()
    assert.ok(after.mp<before.mp)
    for(const row of rows.filter(row=>row.burst))assert.ok(row.wave4)
    await p.waitForTimeout(1050)
    await key(shot)
    await p.waitForTimeout(1150)
    const last=await art()
    assert.equal(last.rains,0)
    assert.ok(last.mp>=after.mp)
    await snap('cataclysm-result')
    assert.deepEqual(errors,[])
    console.log('OK',last)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
