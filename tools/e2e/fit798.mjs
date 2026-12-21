// Run against the client dev server on 18298. Draw the same rigs as the game.
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const dir=process.argv[2]||"../fit798-proof";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:"msedge",headless:true});
try{
const page=await browser.newPage();
await page.addInitScript(()=>window.process={env:{}});
await page.route("**/fit-review",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
await page.goto("http://127.0.0.1:18298/fit-review");
const results=await page.evaluate(async styles=>{
 const art=f=>import("/src/art/world/"+f+".ts");
 const [{MageArt},{ArcherArt},{CharacterLook},{lookBits},{outfitReady},{noviceReady}]=await Promise.all([art("mage-art"),art("archer-art"),art("character-look"),import("/src/logic/warrior-look.ts"),art("outfit-layers"),import("/src/art/world/novice-outfit.mjs")]);
 const img={};
 for (const [k,v] of Object.entries({idle:"v62/warrior/idle.png",rig:"v99g/rig.png",wolfShield:"v93-extra/azure-wolf-shield.png",travelerShield:"v93-extra/traveler-shield.png"})){
  const a=new Image();a.src="/art/"+v;await a.decode();img[k]=a;
 }
 const mage=new MageArt(),archer=new ArcherArt();mage.set("mage",true);archer.set("archer",true);
 const canvas=document.createElement("canvas");canvas.width=388;canvas.height=524;
 const c=canvas.getContext("2d",{willReadFrequently:true});
 const heads=["fs-sun-band","cc-diadem","wt-diadem","ag-diadem","wb-diadem","hw-slate-helm","cc-guard-helm","fs-solar-helm","wt-guard-helm","fs-ember-helm","hw-maple-helm","hat.oak-guard","wb-crest","ag-crest","fs-slate-helm"];
 const cases=heads.map(head=>["warrior",{head}]);
 for(const role of ["warrior","mage","archer"])cases.push([role,{}]);
 cases.push(["warrior",{"left-hand":"fs-tide-wall",body:"cc-coat"}],["warrior",{"right-hand":"wb-saber",legs:"fs-slate-legs"}]);
 const output={};
 for(const style of styles){
  const look=new CharacterLook();look.set(style);
  const names=["รัดเกล้าเงาตะวัน","รัดเกล้าจ้าวขบวน","รัดเกล้าผู้ส่งสัญญาณ","หน้ากากกวางอำพัน","หน้ากากฮูกตะวัน","หมวกเกราะเกล็ดผา","หมวกเกราะเขาล้อทอง","หมวกเกราะเขาสุริยัน","หมวกเกราะเชิงเทิน","หมวกเกราะแผงใบเพลิง","หมวกเกราะยอดเมเปิล","หมวกเกราะอัศวินโอ๊ก","หมวกพรานรวงทอง","ฮู้ดเบิร์ชขาว","เกล็ดศิลาเขาทอง · เดิม","Warrior · มือเปล่า","Mage · มือเปล่า","Archer · มือเปล่า","เฉพาะโล่","เฉพาะดาบ"];
  const board=document.createElement("canvas");board.width=1400;board.height=1090;
  const g=board.getContext("2d");g.fillStyle="#10352e";g.fillRect(0,0,1400,1090);
  g.font="bold 15px Tahoma";g.textAlign="center";g.fillStyle="#ffdc96";
  for(const [j,[role,gear]] of cases.entries()){
   const bits=lookBits(gear);
   for(let n=0;n<260;n++){
    c.clearRect(0,0,388,524);
    const shown=role==="archer"?archer.drawPortrait(c,img,bits,look.head,true):mage.drawPortrait(c,img,bits,role==="mage",look.head,true);
    if(shown&&look.head&&outfitReady(bits)&&noviceReady(bits,true))break;
    if(n===259)throw Error("Not ready "+style+" "+j);
    await new Promise(r=>setTimeout(r,24));
   }
   const x=j%5*280,y=Math.floor(j/5)*250;
   if(j<15)g.drawImage(canvas,16,0,368,318,x+2,y,276,238);
   else g.drawImage(canvas,0,0,388,524,x+25,y+5,230,310);
   g.fillStyle="#10352e";g.fillRect(x,y+(j<15?216:306),280,28);g.fillStyle="#ffdc96";
   g.fillText(names[j],x+140,y+(j<15?239:325));
  }
  output[style.slice(0,3)]=board.toDataURL().split(",")[1];
 }
 return output;
},(process.argv[3]||"M01:3:0").split(","));
for(const [name,png] of Object.entries(results))writeFileSync(dir+"/"+name+".png",Buffer.from(png,"base64"));
console.log("Rendered",Object.keys(results).length,"styles");
}finally{await browser.close()}
