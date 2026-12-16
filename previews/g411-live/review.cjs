const {chromium}=require("playwright")
const fs=require("node:fs"),path=require("node:path"),{spawn}=require("node:child_process")
const root=process.cwd(), dir=path.resolve(root,process.env.G412_OUTPUT||"previews/g412-plan")
fs.mkdirSync(dir,{recursive:true})
const port=28917
async function run(){
 const {createServer}=await import("vite")
 const srv=spawn(process.execPath,["--import","tsx","tools/e2e/test-server.mts","--port",String(port),"--playtest"],{cwd:root,windowsHide:true,stdio:["ignore","pipe","inherit"]})
 let vite,browser,p
 try{
  await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error("server timeout")),20000)
   srv.stdout.on("data",data=>{if(String(data).includes("ws://localhost:")){clearTimeout(timer);ok()}})
   srv.on("exit",()=>{clearTimeout(timer);fail(Error("server stopped"))})
  })
  vite=await createServer({root:path.resolve("packages/client"),server:{host:"localhost",port:58917,strictPort:true},logLevel:"error"})
  await vite.listen()
  browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]})
  const width=1440,height=810
  p=await browser.newPage({viewport:{width,height},locale:"th-TH"})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on("pageerror",e=>errors.push(e.message))
  p.on("response",r=>{if(r.status()>=400)errors.push([r.status(),r.url().split("?")[0]])})
  p.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,135),m.location().url.split("?")[0])})
  await p.addInitScript(()=>setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit()},150))
  const wait=ms=>p.waitForTimeout(ms)
  const snap=async(name,clip)=>{
   await p.mouse.move(4,5);await wait(420)
   await p.screenshot({path:path.join(dir,name+'.png'),clip})
  }
  const hud=method=>p.evaluate(m=>window.__upclassHud[m](),method)
  const click=box=>p.mouse.click(box.x+box.w/2,box.y+box.h/2)
  const ready=async()=>{
   await p.waitForFunction(()=>globalThis.__upclassHud?.menuButtons?.()?.some(x=>x.action==="skills"),null,{timeout:28000})
   await p.evaluate(()=>document.fonts.ready);await wait(900)
  }
  const menu=async action=>{await click((await hud("menuButtons")).find(x=>x.action===action).box);await wait(600)}
  const skills=async()=>{await menu("skills");await p.waitForFunction(()=>__upclassHud.skills().artReady&&__upclassHud.skills().nodes.length===11&&__upclassHud.skills().open);return hud("skills")}
  await p.goto("http://localhost:58917/?name=Aster&port="+port+"&mute=1")
  await ready()
  const assert=require('node:assert/strict')
  const close=async()=>{await p.keyboard.press("Escape");await wait(380)}
  const slot=async k=>(await hud("slots")).find(x=>x.kind==="slot"&&x.key===String(k))
  const drag=async(id,k)=>{
   const a=(await hud("skills")).nodes.find(n=>n.id===id).box,b=(await slot(k)).box
   await p.mouse.move(a.x+a.w/2,a.y+a.h/2)
   await p.mouse.down()
   if(k===3){
    await p.mouse.move(765,505,{steps:12});await wait(180)
    await p.screenshot({path:path.join(dir,"drag.png")})
   }
   await p.mouse.move(b.x+b.w/2,b.y+b.h/2,{steps:24});await wait(100);await p.mouse.up();await wait(330)
   console.log(k,(await slot(k)).skill?.skillId)
   assert.equal((await slot(k)).skill?.skillId,id)
  }
  const node=(s,id)=>s.nodes.find(n=>n.id==="warrior."+id)
  const initial=await skills()
  assert.equal(initial.nodes.length,11)
  console.log(initial.points,initial.nodes.map(n=>n.state))
  assert.equal(node(initial,"guard").state,"ready")
  assert.equal(node(initial,"cleave").state,"locked")
  assert.equal(node(initial,"skill1").state,"learned")
  {
   const nodes=await p.locator(".skw-node").evaluateAll(list=>list.map(b=>{
    const image=b.querySelector("img")
    return {id:b.dataset.skill,file:image.src.split("/").pop(),width:image.naturalWidth,
      frame:getComputedStyle(b,"::after").backgroundImage,lock:getComputedStyle(b,"::before").backgroundImage,
      gray:getComputedStyle(image).filter.includes("grayscale")}
   }))
   assert.equal(new Set(nodes.map(n=>n.file)).size,11)
   for(const n of nodes)assert.equal(n.width,128)
   for(const [id,gray,lock,frame] of [["skill1",false,false,""],["guard",true,false,"-ready"],["cleave",true,true,"-locked"]]){
    const n=nodes.find(x=>x.id==="warrior."+id)
    assert.equal(n.gray,gray)
    assert.equal(n.lock.includes("lock.png"),lock)
    assert.ok(n.frame.includes("skill-node"+frame+".png"))
   }
   await p.locator(".skw-shortcut").last().click()
   assert.equal((await hud("skills")).selected,"warrior.cleave")
   assert.ok(await p.locator(".skw-up").isDisabled())
   assert.deepEqual(await p.locator(".skw-info-value").allTextContents(),["16 MP","7 วินาที","0.51 วินาที"])
   await p.locator(".skw-shortcut").nth(1).click()
   assert.match(await p.locator(".skw-detail-ico img").getAttribute("src"),/skill-sweep.png$/)
  }
  await snap("skill-tree")
  const choose=async id=>click(node(await hud("skills"),id).box)
  const add=async()=>p.locator(".skw-up").click()
  const confirm=p.locator(".skw-confirm")
  const minus=p.locator(".skw-minus")
  const sent=()=>p.evaluate(()=>__upclass.growth().log.filter(x=>x.kind==="skills"))
  await choose("skill1");await add()
  assert.equal(node(await hud("skills"),"cleave").state,"ready")
  await choose("cleave");await add()
  await choose("skill1");assert.ok(await minus.isDisabled())
  await choose("cleave");await minus.click()
  await choose("skill1");await minus.click()
  assert.ok(await confirm.isDisabled())
  assert.equal(node(await hud("skills"),"cleave").state,"locked")
  await add();await p.locator(".skw-reset").click()
  assert.equal((await hud("skills")).points,initial.points)
  await add();await close();await skills()
  assert.deepEqual((await hud("skills")).plan,{})
  const planAll=async()=>{for(const id of ["skill1","cleave","thrust","bash","guard","rally"]){await choose(id);await add()}}
  await planAll()
  for(let i=0;i<3;i++)await add()
  assert.ok(await p.locator(".skw-up").isDisabled())
  assert.match((await hud("skills")).points,/0$/)
  assert.ok(await p.locator(".skw-changes").evaluate(b=>b.scrollHeight<=b.clientHeight+1))
  await snap("all-points")
  await p.locator(".skw-reset").click()
  for(const id of ["skill1","cleave","guard","rally"]){await choose(id);await add()}
  await choose("cleave");await add()
  const draft=await hud("skills")
  assert.deepEqual(draft.plan,{"warrior.skill1":3,"warrior.cleave":2,"warrior.guard":1,"warrior.rally":1})
  assert.equal(node(draft,"cleave").rank,0)
  const from=node(draft,"cleave").box,to=(await slot(5)).box
  await p.mouse.move(from.x+12,from.y+12);await p.mouse.down()
  await p.mouse.move(to.x+15,to.y+15,{steps:18});await p.mouse.up();await wait(180)
  assert.ok(!(await slot(5)).skill)
  assert.equal((await sent()).length,0)
  await snap("plan")
  await confirm.evaluate(b=>{b.click();b.click()})
  await p.waitForFunction(()=>!__upclassHud.skills().pending&&__upclassHud.skills().nodes.some(n=>n.id==="warrior.cleave"&&n.rank===2))
  const results=await sent()
  assert.equal(results.length,1);assert.equal(results[0].spent,5);assert.ok(results[0].ok)
  assert.deepEqual((await hud("skills")).plan,{})
  assert.ok(await confirm.isDisabled())
  console.log("confirmed",results.length,results[0].spent,(await hud("skills")).points)
  await snap("confirmed")
  await drag("warrior.thrust",2)
  await drag("warrior.guard",3)
  await drag("warrior.bash",4)
  await close()
  await menu("bag")
  const str=p.locator(".v88-stat-btn.more").first()
  await str.waitFor()
  await snap("stats")
  const points=()=>p.locator(".v88-stat-left").innerText()
  const before=await points()
  await str.click();await str.click()
  console.log("stat plan",before,await points())
  {
   assert.equal(await p.locator(".v88-combat-row img").count(),7)
   assert.match(await p.locator(".v88-stat-confirm").evaluate(b=>getComputedStyle(b).backgroundImage),/btn-primary.png/)
   assert.ok(await p.locator(".v88-stat-confirm").isEnabled())
  }
  await snap("stats-plan")
  await p.locator(".v88-stat-reset").click()
  assert.equal(await points(),before)
  await str.click();await p.locator(".v88-stat-confirm").click();await wait(450)
  console.log("after stat",await points(),await p.locator(".v88-stat-value").allTextContents())
  await close()
  await p.reload();await ready()
  const ids=["warrior.skill1","warrior.thrust","warrior.guard","warrior.bash"]
  const checkSlots=async()=>{for(const [i,id] of ids.entries())assert.equal((await slot(i+1)).skill?.skillId,id)}
  await checkSlots()
  await snap("town")
  await snap("hotbar",{x:340,y:632,width:750,height:170})
  const reopened=await skills()
  assert.equal(node(reopened,"skill1").rank,3)
  assert.equal(node(reopened,"guard").rank,1)
  assert.equal(node(reopened,"cleave").rank,2)
  assert.equal(node(reopened,"rally").rank,1)
  assert.match(reopened.points,/4$/)
  console.log("reopened",reopened.points)
  {
   const selected=node(reopened,"guard")
   await click(selected.box)
   await wait(250)
   assert.equal(await p.locator(".skw-shortcut").count(),5)
   assert.ok(await p.locator(".skw-shortcut").evaluateAll(list=>list.every(b=>b.scrollWidth<=b.clientWidth+1)))
   assert.match(await p.locator(".skw-detail-ico img").getAttribute("src"),/skill-guard.png$/)
  }
  await snap("after-reload")
  await close()
  await menu("bag");await str.waitFor()
  assert.equal((await p.locator(".v88-stat-value").allTextContents())[0],"19")
  assert.match(await points(),/4/)
  assert.equal((await hud("layout")).percent,85)
  await close()
  await p.goto(p.url()+"&hud=50")
  await ready();await checkSlots()
  assert.equal((await hud("layout")).percent,50)
  await snap("hotbar-50",{x:340,y:632,width:750,height:170})
  for(const [w,h] of [[1366,768],[1920,1080]]){
    await p.setViewportSize({width:w,height:h})
    await p.goto(p.url().replace("hud=50","hud=85"))
    await ready();await checkSlots()
    const s=await skills()
    const f=s.frame,bar=(await slot(1)).box
    console.log(w,f,bar.y-f.y-f.h)
    assert.ok(f.x>=0&&f.y>=0&&f.x+f.w<=w+1&&f.y+f.h<=bar.y+1)
    await close();await menu("bag");await str.waitFor()
    const bounds=await p.locator(".v88-stat-btn").evaluateAll(nodes=>nodes.every(n=>{const b=n.getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight}))
    assert.ok(bounds);await close()
  }
  assert.deepEqual(errors,[])
  console.log("errors",errors.slice(0,8))
 }catch(e){if(p){console.log((await p.locator("body").innerText()).slice(0,150));await p.screenshot({path:path.join(dir,"debug.png")})}throw e}
 finally{await browser?.close();await vite?.close();srv.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
