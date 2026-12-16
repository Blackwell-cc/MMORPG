// G15.18 · Verify the shipped SettingsWindow independently of a world, account or server.
const {chromium}=require("playwright"),esbuild=require("esbuild")
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const client=path.resolve(__dirname,"../../packages/client"),pub=path.join(client,"public")
const js=esbuild.buildSync({stdin:{resolveDir:client,contents:`
 import { SettingsWindow } from "./src/ui/hud-windows.ts"
 let scale=85
 window.panel=new SettingsWindow(document.body,()=>scale,v=>scale=v,undefined,{
   box:{x:540,y:883,w:674,h:176},paint:()=>{}
 })
 window.panel.open()
`},bundle:true,alias:{'@upclass/shared':path.resolve(client,'../shared/src')},write:false,define:{"import.meta.env":"{}","import.meta.env.BASE_URL":'"/"'}}).outputFiles[0].text
async function test(){
 const browser=await chromium.launch({channel:"chrome"})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(2500)
  page.on("pageerror",e=>errors.push(e.message))
  await page.route("**/*",r=>{
   const u=new URL(r.request().url()),file=path.resolve(pub,"."+decodeURIComponent(u.pathname))
   if(u.origin==="http://ui.local"&&u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><html lang="th"><meta charset="utf-8"><style>@font-face{font-family:Prompt;font-weight:500;src:url(/art/v62/fonts/Prompt-Medium.ttf)}@font-face{font-family:Prompt;font-weight:600;src:url(/art/v62/fonts/Prompt-SemiBold.ttf)}body{margin:0;position:absolute;inset:0}</style><body></body></html>'})
   if(u.origin==="http://ui.local"&&file.startsWith(pub+path.sep)&&fs.existsSync(file))return r.fulfill({path:file})
   errors.push(u.pathname);return r.abort()
  })
  await page.goto("http://ui.local/")
  await page.addScriptTag({content:js})
  assert.deepEqual(errors,[])
  await page.evaluate(()=>document.fonts.ready)
  const read=()=>page.evaluate(()=>window.panel.read())
  for(const [width,height] of [[1366,768],[1920,1080]]){
   await page.setViewportSize({width,height})
   await page.locator('[data-tab=screen]').click()
   const slider=page.locator("#set-hud-range")
   await slider.press("Home")
   const base=(await read()).frame
   let last=0
   for(let v=50;v<=110;v+=5){
    if(v>50)await slider.press("ArrowRight")
    const state=await read()
    assert.equal(state.value,v)
    assert.deepEqual(state.samples.map(s=>s.percent),[85,v])
    assert.ok(state.samples[1].w>last)
    last=state.samples[1].w
    assert.deepEqual(state.frame,base)
   }
   await page.locator(".set-reset").click()
   assert.equal((await read()).value,85)
   for(const tab of ["screen","sound","controls","gameplay"]){
    await page.locator("[data-tab="+tab+"]").click()
    const state=await read(),b=state.frame
    assert.equal(state.tab,tab);assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=width&&b.y+b.h<=height)
    const outside=await page.locator(".hwin-settings button:visible,.hwin-settings input:visible").evaluateAll((els,frame)=>els.filter(e=>{
     const r=e.getBoundingClientRect()
     return r.left<frame.x-1||r.top<frame.y-1||r.right>frame.x+frame.w+1||r.bottom>frame.y+frame.h+1
    }).map(e=>e.className),b)
    assert.deepEqual(outside,[])
   }
   console.log(width,height,"SettingsWindow: 13 levels, 4 tabs and reset OK")
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
