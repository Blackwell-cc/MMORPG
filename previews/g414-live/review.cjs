const {chromium}=require("playwright"), assert=require("node:assert/strict"),fs=require("node:fs")
const dir=process.env.G414_OUTPUT || "previews/g414-live"
fs.mkdirSync(dir,{recursive:true})
async function run() {
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]})
 const p=await browser.newPage({viewport:{width:1440,height:810},locale:"th-TH"})
 try {
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  const url="http://localhost:"+(process.env.G414_VITE||5173)+"/?port=28914&mute=1&name=BonusCheck"+Date.now().toString().slice(-4)
  await p.addInitScript(()=>setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit()},150))
  await p.goto(url)
  const click=box=>p.mouse.click(box.x+box.w/2,box.y+box.h/2)
  const open=async()=>{
   await p.waitForFunction(()=>globalThis.__upclassHud?.menuButtons?.()?.some(b=>b.action==="skills"))
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(900)
   await click(await p.evaluate(()=>__upclassHud.menuButtons().find(b=>b.action==="skills").box))
   await p.waitForFunction(()=>{const s=__upclassHud.skills();return s.open&&s.artReady&&s.nodes.length===16&&s.nodes.every(n=>n.rank===10)})
   return p.evaluate(()=>__upclassHud.skills().nodes)
  }
  const nodes=await open()
  for(const node of nodes){
   await click(node.box)
   await p.waitForTimeout(80)
   assert.equal(await p.locator('.skw-bonus[data-state="active"]').count(),2,node.id)
   const clipped=await p.locator(".skw-bonus span,.skw-status").evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1).map(n=>n.textContent))
   assert.deepEqual(clipped,[],node.id+" overflow "+clipped.join())
  }
  const storm=nodes.find(n=>n.id==="warrior.storm").box
  await click(storm)
  const slot=await p.evaluate(()=>__upclassHud.slots().find(x=>x.kind==="slot"&&x.key==="2").box)
  await p.mouse.move(storm.x+storm.w/2,storm.y+storm.h/2)
  await p.mouse.down()
  await p.mouse.move(slot.x+slot.w/2,slot.y+slot.h/2,{steps:15})
  await p.mouse.up()
  await p.mouse.move(4,4)
  await p.waitForTimeout(450)
  await p.screenshot({path:dir+"/max.png"})
  await p.keyboard.press("Escape")
  await p.waitForTimeout(300)
  await p.evaluate(()=>{window.events414=[];__upclass.link.on("action",a=>window.events414.push(a))})
  await p.keyboard.press("2")
  await p.waitForFunction(()=>window.events414.some(a=>a.moveId==="warrior.storm"))
  const radius=await p.evaluate(()=>window.events414.find(a=>a.moveId==="warrior.storm").area.radius)
  assert.equal(radius,165*1.15)
  await p.reload()
  await open()
  assert.deepEqual(errors,[])
  console.log("16 skills at rank 10, 32 active, Hotbar 2, storm radius",radius,"reload OK")
 } catch(e) {await p.screenshot({path:dir+"/debug.png"});throw e}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
