const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const {mkdirSync}=require("node:fs");
const boar=process.env.PRACTICE_BOSS==="boar";
const guardian=process.env.PRACTICE_BOSS==="guardian";
const host="http://127.0.0.1:"+(Number(process.env.OAK_PORT||(boar?2696:guardian?2695:2694))+2700);
const dir=boar?"node_modules/boar-qa/":guardian?"node_modules/guardian-qa/":"node_modules/oak-qa/";
mkdirSync(dir,{recursive:true});
(async()=>{
const b=await chromium.launch({channel:"chrome",args:["--disable-background-timer-throttling"]});
const p=await b.newPage({viewport:{width:1366,height:768}});
p.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,145))});
p.on("pageerror",e=>console.log("error",e.message));
p.on("console",msg=>{if(msg.type()==="error"||msg.type()==="warning")console.log(msg.text().slice(0,150))});
try{
 const read=()=>fetch(host+"/oak-state").then(r=>r.json());
 await p.goto(host,{waitUntil:"domcontentloaded",timeout:90000});
 for(let i=0;i<110;i++){
   await p.waitForTimeout(1000);
   if(i%8===0)console.log("boot",i,(await p.locator("body").innerText()).slice(0,160));
   const s=await read();
   if(s.player && s.ready===s.size-1 && (await p.evaluate(()=>!!window.__upclassGame)))break;
 }
 await p.waitForTimeout(16000);
 console.log("start",await read());
 await p.screenshot({path:dir+"start.jpg"});
 for(let t=0;t<72;t++){
   const state=await read();
   if(t===16)await p.keyboard.press("7");
   if(t===25)await p.keyboard.press("2");
   if(state.engaged===0 && t%4===0)await p.mouse.click(+(process.env.HIT_X||(boar?888:guardian?910:888)),+(process.env.HIT_Y||(boar?300:guardian?323:269)));
   if(t===12||t===34||t===70){console.log("status",JSON.stringify(state));await p.screenshot({path:dir+t+".jpg"});}
   await p.waitForTimeout(250);
 }
 const s=await read();
 if(!s.engaged||s.engaged!==s.size)throw Error("Not all fighters engaged");
 if(s.hp>=s.max||s.shield>=s.shieldMax)throw Error("No damage");
 if(process.env.OAK_RESET==="1"){
   await p.locator("#toggle").click();await p.locator("#size").selectOption("3");await p.locator("#phase").selectOption("3");
   await p.locator("#reset").click();await p.waitForTimeout(6000);console.log("reset",await read());
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});