const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
async function test(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(3500)
  await p.context().setOffline(true)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
  await p.goto(pathToFileURL(path.resolve(process.argv[2],"index.html")).href)
  const tab=i=>p.locator("nav b").nth(i).click()
  const bounds=async()=>{
   const bad=await p.locator("#window").evaluate(el=>{
    const b=el.getBoundingClientRect()
    const result=b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight?["window"]:[]
    for(const x of el.querySelectorAll(".row,.sample,.inside,nav b,article,section,.pref,.keyhint,.volume,footer")){
     if(x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+2)result.push([x.tagName,x.className,x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight])
    }
    return result
   })
   assert.deepEqual(bad,[])
  }
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[1366,768],[1920,1080]]){
   await p.setViewportSize({width,height})
   await tab(0)
   const slider=p.locator(".hud input")
   await slider.press("Home")
   let prior=0
   for(let v=50;v<=110;v+=5){
    if(v>50)await slider.press("ArrowRight")
    assert.equal(await p.locator("output").innerText(),v+"%")
    const box=await p.locator(".tray").last().boundingBox()
    assert.ok(box.width>prior);prior=box.width
    await bounds()
   }
   await slider.press("Home")
   await p.reload();assert.equal(await slider.inputValue(),"50")
   await p.locator(".ok").click()
   await p.locator("body>button").click()
   assert.equal(await slider.inputValue(),"50")
   await p.locator(".reset").click();assert.equal(await slider.inputValue(),"85")
   await tab(1);await bounds()
   await p.locator(".volume input").nth(2).press("Home")
   await p.keyboard.press("F7")
   assert.equal(await p.locator(".toggle").getAttribute("aria-checked"),"false")
   await p.keyboard.press("F7")
   assert.equal(await p.locator(".volume input").nth(2).inputValue(),"0")
   await p.locator(".test").click()
   await p.locator(".reset").click()
   await tab(2);await bounds()
   await tab(3);await bounds()
   const toggles=p.locator(".toggle")
   for(let i=0;i<3;i++){
    await toggles.nth(i).click()
    assert.equal(await p.locator(".target.no-name").count(),+(i>=0))
    assert.equal(await p.locator(".target.no-ring").count(),+(i>=1))
    assert.equal(await p.locator(".dodge").isHidden(),i>=2)
   }
   await p.locator(".reset").click()
   await p.keyboard.press("Escape");await p.locator("body>button").click()
   console.log(width,height,"4 tabs / 13 sizes / persistence / reset / F7 / switches OK")
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
