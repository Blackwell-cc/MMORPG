const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=process.argv[2]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:866}})
  const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href)
  await page.waitForFunction(()=>window.review,null,{timeout:5000})
  await page.click('[data-k="62"]')
  await page.screenshot({path:path.join(dir,'guard.png')})
  const state=()=>page.evaluate(()=>window.review.state)
  assert.equal((await state()).t,62)
  await page.keyboard.press('1');assert.equal((await state()).t,170)
  await page.keyboard.press('2');assert.equal((await state()).t,350)
  await page.keyboard.press('3');assert.equal((await state()).t,540)
  await page.keyboard.press('ArrowRight');assert.ok((await state()).t>556)
  await page.keyboard.press('ArrowLeft');assert.equal((await state()).t,540)
  await page.keyboard.press('a');assert.equal((await state()).dir,-1)
  await page.click('#slow');assert.equal((await state()).rate,.25)
  await page.click('#turn');assert.equal((await state()).dir,1)
  await page.click('#slow')
  await page.click('#replay')
  await page.waitForFunction(()=>!review.state.playing&&review.state.t===800,null,{timeout:5000})
  await page.check('#compare')
  await page.keyboard.press('1')
  await page.screenshot({path:path.join(dir,'compare.png')})
  await page.keyboard.press('c')
  assert.equal(await page.isChecked('#compare'),false)
  await page.check('#swap')
  for(const key of ['1','2','3'])await page.keyboard.press(key)
  await page.screenshot({path:path.join(dir,'swapped.png')})
  await page.uncheck('#swap')
  await page.check('#bones');await page.uncheck('#bones')
  const reach=await page.evaluate(()=>{
    const {combo}=review
    let low=-Infinity, maxError=0,air=0
    for(let t=0;t<=combo.end;t++){
      const pose=combo.sample(t),base=combo.reference(t)
      for(const name of ['root','chest','neck'])if(pose[name].x!==base[name].x||pose[name].y!==base[name].y||pose[name].a!==base[name].a)throw Error('body mismatch '+t)
      for(const side of ['right','left','near','far']){
        for(const [joint,point] of Object.entries(base[side])){
          const q=pose[side][joint]
          if(q.x!==point.x||q.y!==point.y)throw Error('joint mismatch '+t+' '+side+' '+joint)
        }
      }
      if(pose.far.ankle.y<-25&&pose.near.ankle.y+42*Math.sin(pose.near.ankle.a*Math.PI/180)<-25)air++
      for(const [side,leg] of [['right','near'],['left','far']]){
        const a=pose[side],b=pose[leg]
        const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
        maxError=Math.max(maxError,Math.abs(dist(a.shoulder,a.elbow)-50),Math.abs(dist(a.elbow,a.hand)-47),Math.abs(dist(b.hip,b.knee)-70),Math.abs(dist(b.knee,b.ankle)-64))
        low=Math.max(low,combo.tip(pose,side).y)
      }
    }
    const front=(t,side)=>combo.tip(combo.sample(t),side)
    return {low,maxError,air,rising:front(216,'right').y-front(125,'right').y,
     level:front(385,'left').x-front(324,'left').x,
     drift:Math.abs(front(385,'left').y-front(324,'left').y),
     descent:front(591,'right').y-front(495,'right').y,
     home:JSON.stringify(combo.sample(0))===JSON.stringify(combo.sample(combo.end))}
  })
  console.log(reach)

  await page.setViewportSize({width:1024,height:768})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1280,height:866})
  const board=await page.evaluate(()=>{
    const a=document.createElement('canvas');a.width=1344;a.height=1140
    const c=a.getContext('2d')
    for(const [i,t] of [62,125,170,216,285,350,385,470,495,540,591,800].entries()){
     review.frame(t)
     const x=i%4*336,y=Math.floor(i/4)*380
     c.drawImage(document.querySelector('#stage'),165,122,960,856,x,y,336,360)
     c.fillStyle='#ffe';c.fillRect(x,y+360,336,20);c.fillStyle='#124';c.font='15px sans-serif';c.fillText(t+' ms',x+20,y+375)
    }
    return a.toDataURL().split(',')[1]
  })
  fs.writeFileSync(path.join(dir,'keyframes.png'),Buffer.from(board,'base64'))
  await page.evaluate(()=>window.review.frame(540,-1,.25));await page.screenshot({path:path.join(dir,'finish.png')})
  assert.ok(reach.air===0&&reach.low<0&&reach.maxError<.001&&reach.rising< -180&&reach.level>60&&reach.drift<6&&reach.descent>180&&reach.home)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
