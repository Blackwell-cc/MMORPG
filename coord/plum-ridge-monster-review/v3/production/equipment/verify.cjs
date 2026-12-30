const fs=require("fs"),path=require("path"),{pathToFileURL}=require("url");
const jobs=["warrior","mage","archer","assassin","cleric"];
const ids=jobs.map(role=>Array.from({length:5},(_,i)=>`pr-${role}-${i}`));
const old=jobs.map(role=>Array.from({length:5},(_,i)=>`bp-${role}-${i}`));
const quick=process.argv.includes("--quick");
(async()=>{
  const {createServer}=await import(pathToFileURL(path.resolve("node_modules/vite/dist/node/index.js")).href);
  const server=await createServer({root:"packages/client",define:{"process.env":"{}"},logLevel:"error",server:{host:"127.0.0.1",port:5291,open:false}});
  let browser;
  try {
    await server.listen();
    browser=await require(process.env.UPCLASS_PLAYWRIGHT||"playwright").chromium.launch({channel:"chrome"});
    const page=await browser.newPage();
    page.on("pageerror",error=>console.error(error.message));
    await page.route("**/plum-test",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
    await page.addInitScript(()=>window.process={env:{}});
    await page.goto(server.resolvedUrls.local[0]+"plum-test");
    await page.exposeFunction("save",(name,data)=>fs.writeFileSync(path.join(__dirname,name),Buffer.from(data.split(",")[1],"base64")));
    const report=await page.evaluate(async({jobs,ids,old,quick})=>{
      const {paintCharacter}=await import("/src/ui/character-painter.ts");
      const {lookBits}=await import("/src/logic/warrior-look.ts");
      const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
      const slots=["head","body","legs","right-hand","left-hand"];
      const full=[],removed=[],report=[],errors=[];
      async function draw(i,sex,items){
        const gear=Object.fromEntries(slots.map((slot,k)=>[slot,items[k]]).filter(([,id])=>id));
        const canvas=mk(388,524);
        await paintCharacter(canvas,{job:jobs[i],appearance:sex+"01:3:0",gear});
        const data=canvas.getContext("2d").getImageData(0,0,388,524).data;
        let opacity=0;
        for(let n=3;n<data.length;n+=4)if(data[n]>127)opacity++;
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),x=>x.toString(16).padStart(2,"0")).join("");
        return {canvas,hash,code:lookBits(gear),opacity};
      }
      for(const sex of ["M","F"])for(let i=0;i<jobs.length;i++){
        const key=jobs[i]+"-"+sex;
        const complete=await draw(i,sex,ids[i]);
        full.push(complete.canvas);
        const seen=new Set([complete.hash]),codes=new Set([complete.code]);
        const variants=[];
        for(let k=0;k<5;k++){
          const off=ids[i].slice();off[k]=null;
          variants.push(off);
          if(k===1)removed.push((await draw(i,sex,off)).canvas);
        }
        variants.push(Array(5).fill(null));
        if(!quick)for(let mask=0;mask<31;mask++)variants.push(ids[i].map((id,index)=>mask&(1<<index)?id:old[i][index]));
        for(const items of variants){
          const result=await draw(i,sex,items);
          if(result.opacity<9000||codes.has(result.code)||seen.has(result.hash))errors.push({key,items,opacity:result.opacity,duplicateCode:codes.has(result.code),duplicateImage:seen.has(result.hash)});
          seen.add(result.hash);codes.add(result.code);
        }
        report.push({key,looks:seen.size,codes:codes.size,cases:variants.length+1});
      }
      async function sheet(images,name){
        const canvas=mk(5*300,2*426),ctx=canvas.getContext("2d");
        for(let i=0;i<images.length;i++){
          const x=i%5*300,y=Math.floor(i/5)*426;
          ctx.fillStyle="#263c36";ctx.fillRect(x,y,300,426);
          ctx.fillStyle="#435e54";ctx.fillRect(x+3,y+3,294,420);
          ctx.drawImage(images[i],x+4,y+4,292,394);
          ctx.fillStyle="#f0dfb0";ctx.font="20px Georgia";ctx.textAlign="center";ctx.fillText(jobs[i%5],x+150,y+415);
        }
        await save(name,canvas.toDataURL("image/jpeg",.95));
      }
      await sheet(full,"worn-review.jpg");
      await sheet(removed,"worn-without-coat.jpg");
      return {report,errors};
    },{jobs,ids,old,quick});
    fs.writeFileSync(path.join(__dirname,"fit-checks.json"),JSON.stringify(report,null,2)+"\n");
    console.log(JSON.stringify(report));
    if(report.errors.length)throw Error("Failed visual variants: "+report.errors.length);
  } finally {await browser?.close();await server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
