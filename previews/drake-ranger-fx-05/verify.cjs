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
    const snap=name=>p.screenshot({path:path.resolve(process.argv[2],(calm?'calm-':'')+name+'.png')})
    const slot='qa'+Date.now().toString(36)
    await p.goto('http://127.0.0.1:5495/?archer=1&port=2755&slot='+slot)
    await p.locator('.nm-root input').fill('Drake'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!document.body.innerText.includes('กำลังโหลด'))
    await p.waitForTimeout(1100)
    const aim=await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main,me=s.rangedPlayer()
      const options=[]
      s.link.state.monsters.forEach((m,id)=>{
        const a=s.remotePos(s.monsters.get(id))
        if(!a||m.hp<=0||Math.hypot(m.x-me.x,m.y-me.y)>486)return
        const x=(a.x-cam.worldView.x)*cam.zoom,y=(a.y-cam.worldView.y)*cam.zoom-18
        if(x>=165&&x<=925&&y>165&&y<578)options.push({id,x,y,hp:m.hp})
      })
      window.__observed=[]
      function observe(){
        const a=s.world.archer
        if(a){
          if(a.flashes.some(x=>x.drake05))window.__observed.push('release')
          if([...a.shots.values()].some(x=>x.drake05))window.__observed.push('flight')
          if(a.impacts.some(x=>x.drake05))window.__observed.push('impact')
        }
        requestAnimationFrame(observe)
      }
      observe()
      return options.sort((a,b)=>Math.abs(b.x-620)-Math.abs(a.x-620))[0]
    })
    console.log({aim})
    assert.ok(aim)
    await p.mouse.click(aim.x,aim.y)
    const wait=key=>p.waitForFunction(k=>window.__observed.includes(k),key,{timeout:4800})
    await wait('flight')
    await snap('field-shot')
    await wait('impact')
    await snap('field-impact')
    await p.keyboard.down('s')
    await p.waitForTimeout(290)
    await p.keyboard.up('s')
    await p.keyboard.press('Escape')
    const check=await p.evaluate(id=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer()
      return {events:[...new Set(window.__observed)],hp:s.link.state.monsters.get(id)?.hp,hits:s.hitLog.map(h=>[h.targetId,h.damage]),y:me.y}
    },aim.id)
    console.log(check,errors)
    assert.deepEqual(errors,[])
    assert.ok(check.events.includes('release')&&check.events.includes('flight')&&check.events.includes('impact'))
    assert.ok(check.hits.some(h=>h[1]>0)||check.hp<aim.hp)
    assert.ok(check.y>2160)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
