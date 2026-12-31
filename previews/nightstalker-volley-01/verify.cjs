// Real local game, fresh test identity. Only inspect state; play through ordinary input.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const calm=process.argv.includes('--calm'),errors=[]
    const p=await b.newPage({viewport:{width:1240,height:790},locale:'th-TH',reducedMotion:calm?'reduce':'no-preference'})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
    const snap=name=>p.screenshot({path:path.resolve(process.argv[2],(calm?'calm-':'')+name+'.png')})
    const slot='qa'+Date.now().toString(36)
    await p.goto('http://127.0.0.1:5521/?archer=1&port=2781&slot='+slot)
    p.on('pageerror',e=>console.log(e.message.slice(0,150)))
    p.on('response',r=>{if(r.status()>=500)console.log(r.status(),r.url().slice(0,150))})
    await p.locator('.nm-root input').fill('Moon'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
    await p.waitForTimeout(400)

    const frame=p.frameLocator('#moon-board')
    await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0]
      window.log={hits:[],bolts:[],casts:[],y:s.rangedPlayer().y}
      s.link.on('hit',e=>{if(e.targetKind==='monster')window.log.hits.push({id:e.actionId,i:e.hitIndex,v:e.targetId,d:e.damage,m:e.moon})})
      s.link.on('mageBolt',e=>{if(e.arrowIndex!=null)window.log.bolts.push([e.actionId,e.arrowIndex,e.targetId])})
      s.link.on('action',e=>{if(e.moveId==='archer.nightVolley')window.log.casts.push(e.startedAt)})
    })
    await p.keyboard.press('k')
    await frame.locator('.skw-up').waitFor({timeout:5000})
    assert.equal(await frame.locator('.gate').count(),0)
    await frame.locator('.skw-up').click()
    await p.waitForFunction(()=>window.__upclassGame.scene.scenes[0].knownSkillRanks['archer.nightVolley']===2,null,{timeout:4500})
    await snap('panel')
    const source=frame.locator('[data-skill="night-0"]')
    const barRect=async key=>p.locator('.ahud-hit[data-key="'+key+'"]:visible').first().boundingBox()
    async function drag(key){
      const a=await source.boundingBox(),b=await barRect(key)
      await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down()
      await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:14});await p.mouse.up()
      await p.waitForFunction(key=>{const x=window.__upclassGame.scene.scenes[0].potions.slots;return x.keyOfSkill('archer.nightVolley',x.page)===key},key,{timeout:2500})
    }
    await drag('2');await drag('1')
    await frame.locator('.skw-confirm').click()
    await p.waitForTimeout(220)
    const point=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main
      const monsters=[]
      s.link.state.monsters.forEach((m,id)=>{
        const a=s.remotePos(s.monsters.get(id))
        if(!a||m.hp<400||Math.hypot(a.x-4000,a.y-2160)>445)return
        const x=(a.x-cam.worldView.x)*cam.zoom,y=(a.y-cam.worldView.y)*cam.zoom-20
        if(x>120&&x<910&&y>180&&y<570)monsters.push({x,y})
      })
      return monsters.sort((a,b)=>a.x-b.x)[0]
    })
    assert.ok(point);await p.mouse.click(point.x,point.y)
    await p.keyboard.down('1')
    await p.waitForFunction(()=>window.log.bolts.length>0,null,{timeout:4000})
    await p.keyboard.down('s')
    await p.waitForTimeout(245)
    await snap('volley')
    await p.keyboard.up('s')
    await p.waitForTimeout(370)
    await snap('mark')
    await p.waitForFunction(()=>window.log.hits.some(h=>h.m?.count===3),null,{timeout:9000})
    await snap('full')
    await p.waitForFunction(()=>window.log.hits.some(h=>h.m?.burst),null,{timeout:5000})
    await snap('burst')
    await p.waitForTimeout(1600);await p.keyboard.up('1')
    const log=await p.evaluate(()=>({...window.log,end:window.__upclassGame.scene.scenes[0].rangedPlayer().y}))
    const groups=Object.groupBy(log.hits,h=>h.id)
    const volleys=Object.values(groups).filter(g=>g.some(h=>h.i>=3&&h.i<7))
    console.log('casts',log.casts,'hits',log.hits.length,'volleys',volleys.map(x=>x.length),'marks',log.hits.filter(h=>h.m).map(h=>h.m.burst?'burst':h.m.to?'transfer':h.m.count),'move',log.end-log.y)
    assert.ok(volleys.length>0&&log.end!==log.y)
    assert.ok(log.hits.some(h=>h.i===20&&h.d>0))
    assert.ok(volleys.some(g=>g.filter(h=>h.i<3&&h.d>0).length===3))
    for(const group of volleys){
     const forks=group.filter(h=>h.i>=3&&h.i<7)
     assert.ok(forks.length<=4)
     assert.equal(new Set(forks.map(h=>h.v)).size,forks.length)
     assert.ok(group.filter(h=>h.m&&!h.m.to).length<=1)
     assert.ok(forks.every(h=>h.d>0&&log.bolts.some(([id,i,v])=>id===h.id&&i===h.i&&v===h.v)))
    }
    assert.ok(log.casts.every((x,i)=>!i||x-log.casts[i-1]>=1499))
    assert.deepEqual(errors,[])
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
