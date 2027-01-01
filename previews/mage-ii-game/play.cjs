// Smoke test against both running full-game rooms. Use fresh browser saves.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const os=require('node:os')
const urls=['http://127.0.0.1:5548/?mage=1&port=2818&slot=frostfire',
            'http://127.0.0.1:5549/?mage=1&port=2819&slot=thunderstone']
async function trial(browser,i){
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 let live=false
 p.on('response',r=>{if(r.url().includes('/mage-ii-game/live.mjs')&&r.ok())live=true})
 await p.goto(urls[i],{waitUntil:'commit',timeout:90000})
 await p.waitForFunction(()=>window.__upclass?.link?.status==='connected'&&
   !document.querySelector('#arrival,.map-cover:not([hidden])'),null,{timeout:120000})
 await p.waitForTimeout(900)
 assert.equal(await p.locator('#switch-path').getAttribute('href'),urls[1-i])
 assert.ok(live)
 const pos=()=>p.evaluate(()=>{
  const {link}=window.__upclass,a=link.state.players.get(link.sessionId)
  return {x:a.x,y:a.y,job:a.mageTrial,lvl:a.level,face:a.facing}
 })
 const start=await pos()
 assert.ok(start.job&&start.lvl>=10)
 await p.keyboard.down('a')
 await p.waitForTimeout(420)
 await p.keyboard.up('a')
 const left=await pos()
 assert.ok(left.x<start.x)
 await p.keyboard.down('d')
 await p.waitForTimeout(420)
 await p.keyboard.up('d')
 await p.waitForTimeout(250)
 const right=await pos()
 assert.ok(right.x>left.x&&left.face!==right.face)
 const [x,y]=await p.evaluate(()=>{
   const u=window.__upclass,{view}=u.cameraProbe(),l=u.link,a=l.state.players.get(l.sessionId)
   const range=m=>Math.hypot(a.x-m.x,a.y-m.y)
   const m=[...l.state.monsters.values()].filter(m=>m.hp&&range(m)<390&&Math.abs(a.y-m.y)<250)
     .sort((m,b)=>Math.abs(range(m)-240)-Math.abs(range(b)-240))[0]
   const box=u.scene.game.canvas.getBoundingClientRect()
   return [box.x+box.width*(m.x-view.x)/view.width,box.y+box.height*(m.y-24-view.y)/view.height]
 })
 await p.mouse.move(x,y)
 await p.mouse.down()
 const key=x>683?'d':'a'
 await p.keyboard.down(key)
 await p.waitForTimeout(i?445:390)
 const file=path.join(os.tmpdir(),'upclass-mage-ii-'+i+'.png')
 await p.screenshot({path:file})
 await p.keyboard.up(key)
 const moved=await pos()
 assert.ok(Math.abs(moved.x-right.x)>5)
 await p.waitForFunction(()=>window.__upclass.hits.some(h=>h.shown&&h.damage>0&&h.hpAfter<120&&h.targetId.startsWith('slime-')),null,{timeout:6500})
 await p.mouse.up()
 const hit=await p.evaluate(()=>window.__upclass.hits.at(-1))
 console.log(urls[i],left.x,right.x,moved.x,hit,file,errors)
 assert.deepEqual(errors,[])
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const i of [0,1])await trial(browser,i)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
