import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const out=path.resolve("coord/quest-world-qa/local/open-maps");
const meta=JSON.parse(fs.readFileSync(path.join(out,"active.json"),"utf8"));
if(!meta.url.startsWith("http://127.0.0.1:5207/"))throw Error("Local QA only");
const {chromium}=createRequire(process.env.UPCLASS_QA_PLAYWRIGHT??"D:/CodexData/.codex/worktrees/visual-team-v71/MMORPG/previews/npc-motion-v71/package.json")("playwright");
const browser=await chromium.launch({executablePath:process.env.UPCLASS_QA_CHROME??"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--mute-audio","--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
const results=[];
const onlyMap=process.argv.find(arg=>arg.startsWith("--map="))?.slice(6);
const suffix=process.argv.includes("--town-ready")?"-town-ready":onlyMap?"-"+onlyMap:"";
const fixtures=[...meta.keys].sort((a,b)=>Number(b.mapId==="town-01")-Number(a.mapId==="town-01"));
let next=0;
async function run(fixture){
 const context=await browser.newContext({viewport:{width:1366,height:768}});
 await context.addInitScript(k=>{localStorage.setItem("upclass.playerKey",k);setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit()},150)},fixture.key);
 const page=await context.newPage(),errors=[],loadedQuestArt=new Set();
 page.on("response",response=>{if(response.ok()&&response.url().includes("/art/quest-signs-v2/"))loadedQuestArt.add(new URL(response.url()).pathname);});
 page.on("pageerror",e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 const prefix=fixture.mapId+"-"+fixture.stage;
 const shot=label=>page.screenshot({path:path.join(out,prefix+"-"+label+".jpg"),type:"jpeg",quality:78});
 const expectedPin=(p)=>({left:p.x*100/fixture.world.width,top:p.y*100/fixture.world.height});
 async function checkMap(kind,p){
  await page.evaluate(()=>__upclass.worldMap.open());
  const percent=expectedPin(p);
  await page.waitForFunction(({kind,percent})=>[...document.querySelectorAll(".wmap-quest-pin."+kind)].some(el=>Math.abs(parseFloat(el.style.left)-percent.left)<.03&&Math.abs(parseFloat(el.style.top)-percent.top)<.03),{kind,percent},{timeout:15000});
  await page.waitForFunction(({kind,percent})=>[...document.querySelectorAll(".wmap-quest-pin."+kind)].some(el=>{
   const style=getComputedStyle(el),glyph={accept:"!",report:"?",survey:"\u2315"}[kind];
   return Math.abs(parseFloat(el.style.left)-percent.left)<.03&&Math.abs(parseFloat(el.style.top)-percent.top)<.03&&el.textContent===glyph&&style.animationName==="none"&&style.backgroundColor==="rgba(0, 0, 0, 0)"&&style.borderTopWidth==="0px";
  }),{kind,percent},{timeout:15000});
  await page.waitForTimeout(250);
  return percent;
 }
 async function worldMarkerOnScreen(isSurvey){
  const p=await page.evaluate(({isSurvey,point})=>{
   const scene=__upclass.scene,cam=scene.cameras.main;
   if(isSurvey){
    const at=scene.world.surveySpot();
    return at&&{x:(at.x-cam.worldView.x)*cam.zoom,y:(at.y-at.height-20-cam.worldView.y)*cam.zoom};
   }
   const mark=scene.world.questMarkHits.find(h=>Math.abs(h.x-point.x)<3&&h.y<point.y);
   return mark&&{x:(mark.x-cam.worldView.x)*cam.zoom,y:(mark.y-cam.worldView.y)*cam.zoom};
  },{isSurvey,point:fixture.point});
  assert.ok(p,prefix+" world marker");
  return p;
 }
 async function clickWorld(isSurvey){
  const p=await worldMarkerOnScreen(isSurvey);
  await page.mouse.click(p.x,p.y);
 }
 try{
  await page.goto(meta.url,{timeout:90000});
  await page.waitForFunction(({mapId,questId})=>globalThis.__upclass?.scene?.mapId===mapId&&!document.querySelector("#arrival")&&__upclass.mainQuest().view?.questId===questId,fixture,{timeout:120000});
  await page.waitForTimeout(1000);
  const view=await page.evaluate(()=>__upclass.mainQuest().view);
  const expectedKind=fixture.stage==="offer"?"accept":fixture.stage==="ready"?"report":"survey";
  await page.waitForFunction(({point,kind})=>__upclass.scene.hud.minimap?.questPins?.some(p=>p.kind===kind&&p.mapId===point.mapId&&Math.hypot(p.x-point.x,p.y-point.y)<.01),{point:fixture.point,kind:expectedKind});
  assert.equal(view.questId,fixture.questId);
  if(fixture.stage==="survey"){
   assert.equal(view.status,"active");
   assert.equal(view.objective.target.mapId,fixture.mapId);
   const spot=await page.evaluate(()=>__upclass.scene.world.surveySpot());
   assert.ok(spot?.height>0&&Math.hypot(spot.x-fixture.point.x,spot.y-fixture.point.y)<=140,prefix+" visible prop");
  }else{
   assert.equal(view.status,fixture.stage==="ready"?"ready":"available");
   assert.ok(await page.evaluate(p=>__upclass.scene.world.questMarkHits.some(h=>Math.abs(h.x-p.x)<3&&h.y<p.y),fixture.point),prefix+" NPC mark");
  }
  const artPath="/art/quest-signs-v2/"+expectedKind+".png";
  for(let i=0;i<20&&![...loadedQuestArt].some(p=>p.endsWith(artPath));i++)await page.waitForTimeout(100);
  assert.ok([...loadedQuestArt].some(p=>p.endsWith(artPath)),prefix+" world art loaded");
  await shot("world");
  if(process.argv.includes("--motion")&&fixture.mapId==="town-01"){
   const p=await worldMarkerOnScreen(false);
   const clip={x:Math.max(0,Math.round(p.x-110)),y:Math.max(0,Math.round(p.y-53)),width:220,height:212};
   const dir=path.join(out,prefix+"-motion");fs.mkdirSync(dir,{recursive:true});
   for(let i=0;i<14;i++){
    await page.screenshot({path:path.join(dir,String(i).padStart(2,"0")+".png"),clip});
    await page.waitForTimeout(100);
   }
  }
  const percent=await checkMap(fixture.stage==="offer"?"accept":fixture.stage==="ready"?"report":"survey",fixture.point);
  await shot("map");
  await page.evaluate(()=>__upclass.worldMap.close());
  await clickWorld(fixture.stage==="survey");
  if(fixture.stage==="offer"||fixture.stage==="ready"){
   await page.waitForFunction(()=>__upclass.town.dialog().open);
   for(let i=0;i<8&&!(await page.locator(".tdlg-act").isVisible());i++)await page.locator(".tdlg-next").click();
   await page.locator(".tdlg-act").click();
   if(fixture.stage==="ready"){await page.waitForFunction(id=>__upclass.mainQuest().view.completedQuestIds?.includes(id),fixture.questId);return {mapId:fixture.mapId,stage:fixture.stage,questId:fixture.questId,point:fixture.point,percent,submitted:true,errors,ok:true};}
   await page.waitForFunction(()=>document.querySelector(".qo-accept"));
   await page.locator(".qo-accept").click();
   await page.waitForFunction(()=>__upclass.mainQuest().view.status==="active");
   return {mapId:fixture.mapId,stage:fixture.stage,questId:fixture.questId,point:fixture.point,percent,accepted:true,errors,ok:true};
  }
  const start=Date.now();
  await page.waitForFunction(()=>__upclass.mainQuest().view.status==="ready",null,{timeout:20000});
  const ms=Date.now()-start;
  // Wait begins just after the click; survey is still validated by the server's four-second timer.
  assert.ok(ms>=3200,prefix+" survey duration: "+ms);
  const result=await page.evaluate(()=>__upclass.mainQuest().view);
  assert.equal(result.npc.mapId,fixture.contact.mapId);
  assert.ok(Math.hypot(result.npc.x-fixture.contact.x,result.npc.y-fixture.contact.y)<.01);
  if(result.npc.mapId===fixture.mapId){
   await checkMap("report",result.npc);
   await shot("ready-map");
  }
  return {mapId:fixture.mapId,stage:fixture.stage,questId:fixture.questId,point:fixture.point,percent,surveyMs:ms,readyContact:result.npc,readyMapChecked:result.npc.mapId===fixture.mapId,errors,ok:true};
 }catch(e){
  await shot("failed").catch(()=>{});
  return {mapId:fixture.mapId,stage:fixture.stage,questId:fixture.questId,errors,error:String(e),ok:false};
 }finally{await context.close();}
}
try{
 const workers=Array.from({length:2},async()=>{
  while(next<fixtures.length){
   const fixture=fixtures[next++];
   const result=await run(fixture);
   if(result.errors.length)result.ok=false;
   results.push(result);
   console.log(result.mapId,result.stage,result.ok?"PASS":"FAIL",result.error??"");
   fs.writeFileSync(path.join(out,"browser-progress"+suffix+".json"),JSON.stringify(results,null,2));
  }
 });
 await Promise.all(workers);
 const report={ok:results.every(r=>r.ok)&&results.length===meta.keys.length,total:results.length,passed:results.filter(r=>r.ok).length,results:results.sort((a,b)=>a.mapId.localeCompare(b.mapId)||a.stage.localeCompare(b.stage))};
 fs.writeFileSync(path.join(out,"browser-report"+suffix+".json"),JSON.stringify(report,null,2));
 if(!report.ok)process.exitCode=1;
}finally{await browser.close();}
