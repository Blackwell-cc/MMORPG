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
 const volley=process.argv.includes('--volley')
 await p.goto('http://127.0.0.1:'+(volley?5332:5330)+'/?'+(job==='warrior'?'play=warrior':job+'=1')+'&port='+(volley?2578:2576))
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
const click=s=>panel.locator(s).click(),skill=k=>click('.skw-node[data-skill="'+k+'"]')
const raise=async(k,times=1)=>{await skill(k); for(let n=0;n<times;n++)await click('.skw-up')}
const left=async()=>Number((await panel.locator('.skw-points').innerText()).match(/\d+/)[0])
const snap=async name=>{if(process.env.G539_OUTPUT){await p.screenshot({path:process.env.G539_OUTPUT+'/'+name+'.png'})}}
await panel.getByRole('button',{name:'ลองผัง',exact:true}).click()
await snap('first')
assert.equal(await panel.locator('.skw-node').count(),15)
assert.equal(await panel.locator('.skw-node-row .passive').count(),6)
assert.equal(await panel.locator('.skw-link-lv').count(),17)
for (const [key,count] of Object.entries({wind:4, fire:4, plant:4, shared:3})) {
 assert.equal(await panel.locator('.skw-node [data-element='+key+']').count(),count)
}
assert.equal(await left(),12)
assert.ok(await panel.locator('.skw-up').isEnabled())
for(const xy of [[1440,810],[1280,720],[1920,1080],[1024,768],[844,390],[2560,1080],[1080,2340]]){
  await p.setViewportSize({width:xy[0],height:xy[1]})
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const bounds=await panel.boundingBox();console.log(xy,bounds)
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=xy[0]&&bounds.y+bounds.height<=xy[1])
}
await p.setViewportSize({width:1440,height:810})
const nodes=await panel.locator('.skw-node').evaluateAll(els=>els.map(e=>[e.dataset.skill,e.nextElementSibling.textContent]))
for(const [id,name] of nodes){
 await skill(id)
 assert.equal(await panel.locator('.skw-detail-name').innerText(),name)
 assert.ok(await panel.locator('.skw-status:not(.skw-tip)').innerText())
 const over=await panel.locator('.skw-detail-name,.skw-status:not(.skw-tip),.skw-value,.skw-bonus,.as-rule,.skw-chain-item,.skw-node-name,.skw-link-lv,.skw-node-row').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3).map(e=>[e.className,e.textContent,e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]))
 assert.deepEqual(over,[],id+" label overflow "+JSON.stringify(over))
}
await raise('volley',2);await raise('brand',2);await raise('sight',3);await raise('mark')
assert.equal(await left(),4)
await snap('board')
await click('.skw-confirm')
assert.equal(await panel.locator('.skw-confirm').isDisabled(),true)
await skill('volley');assert.ok(await panel.locator('.skw-minus').isDisabled())
await p.keyboard.press('Escape')
assert.equal(await panel.isVisible(),false)
await p.locator('[data-menu="skills"]').click()
assert.equal(await left(),4)
await click('.skw-reset');assert.equal(await left(),12)
await raise('brand');await raise('rain',3);await raise('seed',2);await raise('dew',2);await raise('quiver')
assert.equal(await left(),3)
await snap('cross')
await click('[data-from=dew]');assert.ok(await panel.locator('.skw-minus').isDisabled())
await skill('quiver');await click('.skw-minus');await skill('dew');await click('.skw-minus')
assert.equal(await left(),5)
await click('.skw-nav:has-text("ดูแผน")')
await panel.locator('select').selectOption('49')
assert.equal(await left(),42)
await p.keyboard.press('Escape')
assert.ok(await panel.isVisible())
await click('.skw-nav:has-text("เส้นทางอาชีพ")')
await click('.as-career .skw-change:has-text("ไล่เงา")')
await click('.skw-reset')
for (const [a,b,c,d] of [['volley','pierce','stride','wing'],['brand','rain','ember','burst'],['seed','thorns','dew','roots']]) {
 await raise(a,2); await raise(b); await skill(d)
 assert.ok(await panel.locator('.skw-up').isDisabled())
 await raise(c); await raise(d)
}
await raise('sight',3);await raise('mark');await raise('thorns',2);await raise('dew');await raise('quiver')
assert.equal(await panel.locator('.skw-link-lv.met').count(),17)
await click('.skw-confirm')
await skill('rain');await snap('all')
const boxes=async f=>Promise.all(['.skw-board','.skw-detail','.skw-up','.skw-reset','.skw-confirm','.skw-points'].map(s=>f.locator(s).boundingBox()))
const standard=await boxes(panel)
await click('.d2-close')
assert.equal(await panel.isVisible(),false)
await p.close()
const w=await enter('warrior')
await w.locator('.skw-frame').waitFor()
assert.equal(await w.locator('.as-frame').count(),0)
assert.match(await w.locator('.skw-sub').innerText(),/Warrior/)
assert.deepEqual(await boxes(w.locator('.skw-frame')),standard)
assert.equal(await w.locator('.skw-node').count(),16)
assert.equal(await w.locator('.skw-link-lv').count(),13)
if(process.env.G539_OUTPUT) await w.screenshot({path:process.env.G539_OUTPUT+'/warrior.png'})
await w.locator('.skw-up').click()
assert.match(await w.locator('.skw-confirm').innerText(),/1 แต้ม/)
await w.locator('.skw-reset').click()
assert.ok(await w.locator('.skw-confirm').isDisabled())
await w.close()
const m=await enter('mage')
assert.equal(await m.locator('.skw-frame').isVisible(),false)
assert.equal(await m.locator('.as-frame').count(),0)
await m.close()
assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
console.log('Archer 15 nodes, 7 sizes, mark, quiver, refund guard, reset, budget, close/reopen, Warrior, Mage OK')
}finally{await end()}
