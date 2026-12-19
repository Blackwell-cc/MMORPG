// Local playtest only. Start tools/archer-playtest.mts, then run this script.
// Uses the same Chrome/Playwright installation as tools/check-shared-archer.cjs.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright');
const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
const errors=[],warnings=[]
const enter=async(job,w=1440,h=810)=>{
 const p=await b.newPage({viewport:{width:w,height:h},locale:'th-TH'})
 p.on('response',r=>{
   if(r.status()>=400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url())
 })
 p.on("pageerror",err=>errors.push(err.message))
 p.on("console",msg=>{if(msg.type()==="error"&&!msg.location().url.endsWith('/favicon.ico'))warnings.push(msg.text().slice(0,90))})
 p.setDefaultTimeout(12500)
 await p.goto('http://127.0.0.1:5330/?'+(job==='warrior'?'play=warrior':job+'=1')+'&port=2576')
 const input=p.locator('.nm-root input')
 await input.fill('Bryn'+Math.floor(Math.random()*90000))
 await p.keyboard.press('Enter')
 await input.waitFor({state:'hidden'})
 await p.waitForFunction(job=>{const s=window.__upclassGame?.scene.scenes[0],l=s?.link,me=l?.state?.players.get(l.sessionId);return l?.status==='connected'&&s.self&&me&&(job==='warrior'||me[job+'Trial'])},job)
 await p.locator('[data-menu="skills"]').click()
 return p
}
const end=async()=>{console.log({errors,warnings:warnings.slice(0,4)});await b.close()}
try{
const p=await enter('archer')
const panel=p.locator('.as-frame')
await panel.waitFor()
await p.evaluate(()=>document.fonts.ready)
const click=s=>panel.locator(s).click(),skill=k=>click('[data-skill="'+k+'"]')
const raise=async(k,times=1)=>{await skill(k); for(let n=0;n<times;n++)await click('.as-plus')}
const left=async()=>Number(await panel.locator('.as-points b').innerText())
const snap=async name=>{if(process.env.G539_OUTPUT){await p.screenshot({path:process.env.G539_OUTPUT+'/'+name+'.png'})}}
assert.equal(await panel.locator('.as-node').count(),15)
assert.deepEqual(await panel.locator('.as-shared .as-label').evaluateAll(els=>els.map(e=>e.firstChild.textContent)),
  ['เนตรเวหา','หมายหัว','ชีพจรนักล่า'])
assert.equal(await left(),12)
assert.ok(await panel.locator('.as-plus').isDisabled())
for(const xy of [[1440,810],[1280,720],[1920,1080],[1024,768],[844,390]]){
  await p.setViewportSize({width:xy[0],height:xy[1]})
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const bounds=await panel.boundingBox();console.log(xy,bounds)
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=xy[0]&&bounds.y+bounds.height<=xy[1])
}
await p.setViewportSize({width:1440,height:810})
const nodes=await panel.locator('.as-node').evaluateAll(els=>els.map(e=>[e.dataset.skill,e.querySelector('.as-label').firstChild.textContent]))
for(const [id,name] of nodes){
 await skill(id)
 assert.equal(await panel.locator('h2').innerText(),name)
 assert.ok(await panel.locator('.as-effect').innerText())
}
await raise('volley',2);await raise('brand',2);await raise('sight',3);await raise('mark')
assert.equal(await left(),4)
console.log('Mark detail sizes',await panel.locator('.as-info').evaluate(e=>[e.clientHeight,e.scrollHeight]))
await snap('board')
await skill('volley');assert.ok(await panel.locator('.as-minus').isDisabled())
await p.keyboard.press('Escape')
assert.equal(await panel.isVisible(),false)
await p.locator('[data-menu="skills"]').click()
assert.equal(await left(),4)
await click('.as-reset');await click('.as-reset');assert.equal(await left(),12)
await raise('brand');await raise('rain',3);await raise('seed',2);await raise('dew',2);await raise('quiver')
assert.equal(await left(),3)
console.log('Quiver detail sizes',await panel.locator('.as-info').evaluate(e=>[e.clientHeight,e.scrollHeight]))
await snap('cross')
await click('[data-from=dew]');assert.ok(await panel.locator('.as-minus').isDisabled())
await skill('quiver');await click('.as-minus');await skill('dew');await click('.as-minus')
assert.equal(await left(),5)
await panel.locator('select').selectOption('49')
assert.equal(await left(),42)
await click('.d2-close')
assert.equal(await panel.isVisible(),false)
await p.close()
const w=await enter('warrior')
await w.locator('.skw-frame').waitFor()
assert.equal(await w.locator('.as-frame').count(),0)
assert.match(await w.locator('.skw-sub').innerText(),/Warrior/)
await w.close()
const m=await enter('mage')
assert.equal(await m.locator('.skw-frame').isVisible(),false)
assert.equal(await m.locator('.as-frame').count(),0)
await m.close()
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
console.log('Archer 15 nodes, 5 sizes, mark, quiver, refund guard, reset, budget, close/reopen, Warrior, Mage OK')
}finally{await end()}
