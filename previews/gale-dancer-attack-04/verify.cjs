const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir=process.argv[2]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:866}})
  const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  await page.goto(pathToFileURL(path.join(dir,'index.html')).href)
  await page.waitForFunction(()=>window.review,null,{timeout:5000})
  await page.click('[data-k="185"]')
  await page.screenshot({path:path.join(dir,'guard.png')})
  const state=()=>page.evaluate(()=>window.review.state)
  assert.equal((await state()).t,185)
  await page.keyboard.press('1');assert.equal((await state()).t,350)
  await page.keyboard.press('2');assert.equal((await state()).t,535)
  await page.keyboard.press('3');assert.equal((await state()).t,760)
  await page.keyboard.press('ArrowRight');assert.ok((await state()).t>776)
  await page.keyboard.press('ArrowLeft');assert.equal((await state()).t,760)
  await page.keyboard.press('a');assert.equal((await state()).dir,-1)
  await page.click('#slow');assert.equal((await state()).rate,.25)
  await page.click('#turn');assert.equal((await state()).dir,1)
  await page.click('#slow')
  await page.click('#replay')
  await page.waitForFunction(()=>!review.state.playing&&review.state.t===1140,null,{timeout:5000})
  const reach=await page.evaluate(()=>{
    const {combo}=review
    let low=-Infinity, maxError=0
    for(let t=0;t<=combo.end;t++){
      const pose=combo.sample(t)
      for(const [side,leg] of [['right','near'],['left','far']]){
        const a=pose[side],b=pose[leg]
        const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
        maxError=Math.max(maxError,Math.abs(dist(a.shoulder,a.elbow)-50),Math.abs(dist(a.elbow,a.hand)-47),Math.abs(dist(b.hip,b.knee)-70),Math.abs(dist(b.knee,b.ankle)-64))
        low=Math.max(low,combo.tip(pose,side).y)
      }
    }
    const front=(t,side)=>combo.tip(combo.sample(t),side)
    const cross=combo.sample(760)
    return {low,maxError,rising:front(350,'right').y-front(315,'right').y,
     level:front(560,'left').x-front(500,'left').x,
     crossed:cross.right.hand.y<cross.left.hand.y&&front(760,'right').y>front(760,'left').y,
     home:JSON.stringify(combo.sample(0))===JSON.stringify(combo.sample(combo.end))}
  })
  console.log(reach)
  assert.ok(reach.low<0&&reach.maxError<.001&&reach.rising<0&&reach.level>0&&reach.crossed&&reach.home)
  await page.setViewportSize({width:1024,height:768})
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1280,height:866})
  const board=await page.evaluate(()=>{
    const a=document.createElement('canvas');a.width=1344;a.height=1140
    const c=a.getContext('2d')
    for(const [i,t] of [185,278,350,396,482,535,584,692,760,808,945,1140].entries()){
     review.frame(t)
     const x=i%4*336,y=Math.floor(i/4)*380
     c.drawImage(document.querySelector('#stage'),165,122,960,890,x,y,336,360)
     c.fillStyle='#ffe';c.fillRect(x,y+360,336,20);c.fillStyle='#124';c.font='15px sans-serif';c.fillText(t+' ms',x+20,y+375)
    }
    return a.toDataURL().split(',')[1]
  })
  fs.writeFileSync(path.join(dir,'keyframes.png'),Buffer.from(board,'base64'))
  await page.evaluate(()=>window.review.frame(760,-1,.25));await page.screenshot({path:path.join(dir,'cross.png')})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
