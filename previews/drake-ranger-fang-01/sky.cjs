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
    const board=process.argv.includes('--board')
    await p.goto(archer?'http://127.0.0.1:5499/?archer=1&port=2759&slot='+slot:'http://127.0.0.1:5498/?archer=1&port=2758&slot='+slot+(board?'&skills=2':''))
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!window.__upclassGame.scene.scenes[0].arrival,null,{timeout:75000})
    await p.waitForTimeout(1100)


    const key=k=>p.keyboard.press(k,{delay:80})
    const pane=p.frameLocator('#drake-board')
    const dragon=pane.locator('button.skw-node').nth(2)
    await dragon.waitFor()
    const art=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],a=s.world.archer
      return {mp:s.knownMp,sky:s.knownSkillRanks?.['archer.drakeSky'],bar:s.potions.slots.keyOfSkill('archer.drakeSky'),marks:[...a.fractures].map(([id,m])=>[id,m.count]),bursts:a.skyBursts.length}
    })
    const init=await art()
    console.log(init)
    await snap('sky-board')
    assert.equal(init.sky,5)
    assert.equal(init.bar,'4')
    const src=await dragon.boundingBox(),dest=await p.locator('.ahud-hit[data-key="6"]').boundingBox()
    await p.mouse.move(src.x+20,src.y+20)
    await p.mouse.down()
    await p.mouse.move(dest.x+12,dest.y+12,{steps:12})
    await p.mouse.up()
    await pane.getByText('กลับไปยิง · 6',{exact:true}).waitFor({timeout:3500})
    await key('Escape')
    await p.locator('#drake-board').waitFor({state:'hidden'})
    await p.mouse.move(437,373)
    const plain=process.argv.includes('--plain')
    if(!plain){
      for(let i=1;i<=3;i++){
        await key('2')
        await p.waitForFunction(i=>[...window.__upclassGame.scene.scenes[0].world.archer.fractures.values()].filter(v=>v.count===i).length>=3,i,{timeout:3900})
        if(i<3)await p.waitForTimeout(980)
      }
    }
    const before=await art()
    console.log('Before',before)
    await p.waitForTimeout(450)
    await key('6')
    await p.waitForTimeout(440)
    await snap('sky-draw')
    await p.waitForFunction(()=>[...window.__upclassGame.scene.scenes[0].world.archer.wind.values()].some(v=>v.ray.sky),null,{timeout:3300,polling:'raf'})
    await p.waitForTimeout(155)
    await snap('sky-flight')
    const after=await art()
    await p.waitForTimeout(380)
    await snap('sky-break')
    const hits=await p.locator('#drake-rank .result[data-burst]').evaluateAll(es=>es.map(el=>({...el.dataset})))
    console.log('After',after,'hit',hits.map(x=>[x.order,x.rate,x.burst,x.damage]))
    assert.ok(after.mp<before.mp)
    assert.ok(hits.length>=3&&hits.length<=10)
    assert.equal(hits[2].rate,'20')
    if(plain)assert.ok(hits.every(x=>x.burst==='0'))
    else {
      assert.ok(hits.filter(x=>x.burst==='150').length>=3)
      assert.ok(!(await art()).marks.some(([,n])=>n===3))
    }
    await key('6')
    await p.waitForTimeout(930)
    const last=await art()
    assert.equal(last.bursts,0)
    assert.ok(last.mp>=after.mp)
    assert.deepEqual(errors,[])
    await snap('sky-result')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
