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
    const slot='qa'+Date.now().toString(36)+(process.argv.includes('--swap')?'&outfit=archer':'')
    await p.goto('http://127.0.0.1:5496/?archer=1&port=2756&slot='+slot)
    await p.locator('.nm-root input').fill('Moon'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
    await p.waitForTimeout(400)
    const aim=async direction=>p.evaluate(direction=>{
      const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main,me=s.rangedPlayer()
      const options=[]
      s.link.state.monsters.forEach((m,id)=>{
        const a=s.remotePos(s.monsters.get(id))
        if(!a||m.hp<=0||(a.x-me.x)*direction<58)return
        const d=Math.hypot(m.x-me.x,m.y-me.y)
        const x=(a.x-cam.worldView.x)*cam.zoom,y=(a.y-cam.worldView.y)*cam.zoom-18
        if(d<440&&x>=160&&x<=928&&y>165&&y<578)options.push({id,x,y,hp:m.hp,d})
      })
      return options.sort((a,b)=>Math.abs(a.d-260)-Math.abs(b.d-260))[0]
    },direction)
    await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer()
      const log=window.__observed={x:me.x,y:me.y,locks:[],casts:{},flights:[],steps:0,events:{}}
      let lastY=me.y
      function observe(){
        const a=s.world.archer,me=s.rangedPlayer()
        if(a&&me){
          if(s.rangedLock&&log.locks.at(-1)!==s.rangedLock)log.locks.push(s.rangedLock)
          for(const body of a.bodies.values())if(body.night06&&body.cast)log.casts[body.cast.id]=body.cast.target
          if(a.flashes.some(x=>x.night06))log.events.release=true
          for(const shot of a.shots.values())if(shot.night06){
            log.events.flight=true
            if(!log.flights.includes(shot.targetId))log.flights.push(shot.targetId)
          }
          if(a.impacts.some(x=>x.night06))log.events.impact=true
          if([...a.bodies.values()].some(v=>v.night06&&v.cast)&&Math.abs(me.y-lastY)>.1)log.steps++
          lastY=me.y
        }
        requestAnimationFrame(observe)
      }
      observe()
    })
    const read=()=>p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0],me=s.rangedPlayer()
      return {...window.__observed,lock:s.rangedLock,hits:s.hitLog.map(h=>[h.targetId,h.damage]),end:[me.x,me.y]}
    })
    try{
      const select=async dir=>{
        const a=await aim(dir)
        assert.ok(a,'in-range monster')
        console.log('pick',a)
        await p.mouse.click(a.x,a.y)
        await p.waitForFunction(id=>window.__observed.locks.includes(id),a.id,{timeout:5000})
        return a.id
      }
      const hit=id=>p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.targetId===id&&h.damage>0&&window.__observed.casts[h.actionId]===id),id,{timeout:4900})
      const a=await select(-1)
      await p.keyboard.down('s')
      await p.waitForFunction(()=>window.__observed.events.release,null,{timeout:4500})
      await p.keyboard.up('s')
      await hit(a)
      const b=await select(1)
      await p.keyboard.down('w')
      await p.waitForTimeout(365)
      await p.keyboard.up('w')
      await hit(b)
      await snap('field-switch')
      await p.keyboard.press('Escape')
      await p.waitForTimeout(330)
      const r=await read()
      console.log(r)
      assert.ok(!r.lock&&r.steps>0)
      assert.ok(r.events.release&&r.events.flight&&r.events.impact)
      assert.ok(r.locks.includes(a)&&r.locks.includes(b))
      // A close hit can launch and land in the same render frame.
      // Require two distinct server action/target matches above, plus a visible flight.
      assert.ok(r.flights.some(id=>id===a||id===b))
      assert.equal(await p.getByText('เกมสะดุด',{exact:true}).count(),0)
      assert.deepEqual(errors,[])
    }catch(e){console.log(await read(),errors.slice(0,3));await snap('failed');throw e}
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
