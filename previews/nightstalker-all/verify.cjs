// Real local game, fresh test identity. Only inspect state; play through ordinary input.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const calm=process.argv.includes('--calm'),errors=[]
    const p=await b.newPage({viewport:{width:1240,height:790},locale:'th-TH',reducedMotion:calm?'reduce':'no-preference'})
    p.on('pageerror',e=>{console.log(e.message.slice(0,120));errors.push(e.message)})
    p.on('console',m=>{if(m.type()==='error'&&m.text().includes('frame failed'))errors.push(m.text())})
    const snap=name=>p.screenshot({path:path.resolve(process.argv[2],(calm?'calm-':'')+name+'.png')})
    const slot='qa'+Date.now().toString(36)
    await p.route('**/*virtual:moon*',async route=>{
     const res=await route.fetch()
     const body=(await res.text()).replace(/function receive\(e\)\s*\{/,m=>m+'window.log?.fx.push(e.kind);')
     await route.fulfill({response:res,body})
    })
    p.on("response",r=>{if(r.status()>=500)console.log(r.url())}); await p.goto('http://127.0.0.1:5639/?archer=1&port=2839&slot='+slot)
    console.log('loaded');await p.locator('.nm-root input').fill('Moon'+String(Date.now()).slice(-4))
    await p.keyboard.press('Enter')
    console.log('entered');await p.waitForFunction(()=>window.__upclassGame?.scene.scenes[0]?.rangedPlayer?.()&&!document.querySelector('#arrival,.map-cover:not([hidden])'))
    await p.waitForTimeout(400)

    const frame=p.frameLocator('#moon-board')
    await p.evaluate(()=>{
      const s=window.__upclassGame.scene.scenes[0]
      window.log={fx:[],hits:[],bolts:[],casts:[],y:s.rangedPlayer().y}
      s.link.on('hit',e=>{if(e.targetKind==='monster')window.log.hits.push({id:e.actionId,i:e.hitIndex,v:e.targetId,d:e.damage,m:e.moon})})
      s.link.on('mageBolt',e=>{if(e.arrowIndex!=null)window.log.bolts.push([e.actionId,e.arrowIndex,e.targetId])})
      s.link.on('action',e=>{window.log.casts.push(e.moveId)})
    })
    await p.keyboard.press('k')

    await p.waitForTimeout(600)
    await snap('board')
    await frame.locator('.skw-up').waitFor({timeout:3500})
    p.on('dialog',d=>d.accept())
    await frame.getByText('−',{exact:true}).first().click({timeout:3500})
    await frame.getByText('Lv. 4 / 5',{exact:true}).first().waitFor({timeout:3500})
    await frame.getByText('เต็มทุกสกิล',{exact:true}).click()
    await frame.getByText('Lv. 5 / 5',{exact:true}).first().waitFor({timeout:3500})
    await frame.locator('.skw-confirm').click({timeout:3500})
    await p.waitForTimeout(230)
    if(process.argv.includes('--focus')){
      const point=await p.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main
        const a=s.remotePos(s.monsters.get('slime-1'))
        return {x:(a.x-cam.worldView.x)*cam.zoom,y:(a.y-cam.worldView.y)*cam.zoom-20}
      })
      await p.mouse.click(point.x,point.y)
      await p.waitForTimeout(220)
      await p.keyboard.down('1')
      for(let i=0;i<12;i++){
        await p.waitForTimeout(620)
        const fx=await p.evaluate(()=>log.fx)
        if(fx.includes('echoHit')&&!fx.includes('saved')){
          await snap('echo')
          await p.evaluate(()=>log.fx.push('saved'))
        }
        if(fx.includes('finish'))break
      }
      await p.keyboard.up('1')
      const info=await p.evaluate(()=>[log.casts,log.fx,log.hits.filter(e=>e.i===0).map(e=>e.v)])
      console.log(info)
      assert.ok(info[1].includes('armed')&&info[1].includes('finish'))
      assert.deepEqual(errors,[])
      return
    }
    const triggered=[]
    for(const key of ['7','1','2','3','4','5','6']){
      if(['3','5','6'].includes(key)){
        await p.keyboard.press('k')
        await frame.getByText('เติม HP/MP',{exact:true}).click({timeout:3000})
        await frame.locator('.skw-confirm').click()
        await p.waitForTimeout(260)
      }
      const point=await p.evaluate(()=>{
        const s=window.__upclassGame.scene.scenes[0],cam=s.cameras.main
        const monsters=[]
        s.link.state.monsters.forEach((m,id)=>{
          const a=s.remotePos(s.monsters.get(id))
          if(!a||m.maxHp<1000||m.hp<1||Math.hypot(a.x-4000,a.y-2160)>465)return
          const x=(a.x-cam.worldView.x)*cam.zoom,y=(a.y-cam.worldView.y)*cam.zoom-20
          if(x>120&&x<920&&y>180&&y<575)monsters.push({x,y,hp:m.hp})
        })
        return monsters.sort((a,b)=>a.x-b.x)[0]
      })
      if(point&&key!=='7'){await p.mouse.click(point.x,point.y);if(key!=="2")await p.waitForTimeout(180)}
      await p.keyboard.down(key)
      await p.waitForTimeout(275)
      await p.keyboard.up(key)
      await p.waitForTimeout(410)
      await snap('skill'+key)
      await p.waitForTimeout(1450)
      const report=await p.evaluate(()=>[log.hits.length,log.fx.splice(0)])
      triggered.push(...report[1]);console.log(key,...report)
    }
    for(const kind of ['night','lunar','blast','burn','rain','trap','spines','drain','garden'])assert.ok(triggered.includes(kind),kind)
    const casts=await p.evaluate(()=>log.casts)
    for(const id of ['Volley','Execution','Flame','Eclipse','Trap','Garden'])assert.ok(casts.includes('archer.night'+id),id)
    assert.deepEqual(errors,[])
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
