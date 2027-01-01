const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1366,height:820}})
 const urls=['http://127.0.0.1:5563/?cleric=1&port=2833&slot=dawn','http://127.0.0.1:5564/?cleric=1&port=2834&slot=apostate']
 await p.goto(urls[0],{waitUntil:'commit'})
 const names=[]
 for (const i of [0,1,0]){
  await p.waitForURL(urls[i],{waitUntil:'commit'})
  await p.waitForFunction(()=>{const l=window.__upclass?.link;return l?.status==='connected'&&l.state?.players?.get(l.sessionId)?.clericTrial&&!document.querySelector('#arrival,.map-cover:not([hidden])')},null,{timeout:50000})
  await p.waitForTimeout(750)
  const v=await p.evaluate(()=>{const l=window.__upclass.link,a=l.state.players.get(l.sessionId);return [a.name,a.x,a.y,a.level]})
  console.log(i,v)
  if(names.length===2){assert.equal(names[0],v[0]);assert.notEqual(names[1],v[0]);break}
  names.push(v[0])
  for(const slot of ['right-hand','left-hand']){
   const item=await p.evaluate(k=>window.__upclass.equipped().find(e=>e.slot===k)?.itemTypeId,slot)
   assert.ok(item)
   await p.evaluate(k=>window.__upclass.equip().requestUnequip(k),slot)
   await p.waitForFunction(k=>!window.__upclass.equipped().some(e=>e.slot===k),slot,{timeout:4000})
   await p.waitForTimeout(320)
   await p.evaluate(t=>{const u=window.__upclass;u.equip().requestEquip([...u.scene.bag.values()].find(s=>s.itemTypeId===t).stackId)},item)
   await p.waitForFunction(k=>window.__upclass.equipped().some(e=>e.slot===k),slot,{timeout:4000})
  }
  await p.keyboard.down(i?'a':'d');await p.waitForTimeout(400);await p.keyboard.up(i?'a':'d')
  await p.waitForTimeout(400)
  await p.click('#switch-path')
 }
 console.log('Equip, switch and rejoin OK')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
