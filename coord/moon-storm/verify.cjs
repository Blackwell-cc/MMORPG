// Run from repo root with Playwright and Chrome. Uses the real game renderer.
const fs=require('fs');(async()=>{
 const {createServer}=await import("vite");
 const v=await createServer({root:"packages/client",define:{"process.env":"{}"},logLevel:"error",server:{host:"127.0.0.1",port:5297,open:false}});
 let b;
 try{
 await v.listen();b=await require("playwright").chromium.launch({channel:"chrome"});
 const p=await b.newPage();
 p.on("pageerror",e=>console.error(e));p.on("response",r=>{if(r.status()>=400)console.error(r.status(),r.url())});
 await p.route("**/qa",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
 await p.addInitScript(()=>window.process={env:{}});
 await p.goto(v.resolvedUrls.local[0]+"qa");
 await p.exposeFunction("save",(file,url)=>fs.writeFileSync("coord/moon-storm/"+file,Buffer.from(url.split(",")[1],"base64")));
 await p.evaluate(async()=>{
 const {paintCharacter}=await import("/src/ui/character-painter.ts");
 const {lookBits}=await import("/src/logic/warrior-look.ts");
 const jobs=["warrior","mage","archer","assassin","cleric"],slots=["head","body","legs","right-hand","left-hand"];
 const codes=new Set();
 for(const set of ["mm-eclipse","tp-stormseal","mixed"]){
 const out=document.createElement("canvas");out.width=970;out.height=524;const g=out.getContext("2d");g.fillStyle="#20403d";g.fillRect(0,0,970,524);
 for(let f=0;f<2;f++)for(let i=0;i<5;i++){
 const job=jobs[i],gear=Object.fromEntries(slots.map((s,k)=>[s,(set==="mixed"?((k+f)%2?"mm-eclipse":"tp-stormseal"):set)+"-"+job+"-"+k]));
 const bits=lookBits(gear);
 if(!Number.isSafeInteger(bits)||bits===0||(!f&&codes.has(bits)))throw Error("Unexpected appearance "+bits);
 codes.add(bits);
 const canvas=document.createElement("canvas");canvas.width=388;canvas.height=524;
 await paintCharacter(canvas,{job,appearance:(f?"F":"M")+"01:3:0",gear});
 g.drawImage(canvas,194*i,262*f,194,262);
 }
 await window.save(set+".png",out.toDataURL());
 }
 });
 }finally{await b?.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})