// G7.99. Start Vite on 18299 and optionally G7.98 on 18297 for --compare.
// UPCLASS_PLAYWRIGHT may point to an external Playwright installation.
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";

const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const dir=process.argv[2]||"../fit799-proof";
mkdirSync(dir,{recursive:true});
const heads=["fs-sun-band","ag-diadem","wb-diadem","cc-guard-helm","wt-guard-helm","ag-crest",
  "fs-solar-helm","cc-diadem","wt-diadem","hw-slate-helm","fs-ember-helm","hw-maple-helm",
  "hat.oak-guard","wb-crest","fs-slate-helm"];
const browser=await chromium.launch({channel:"msedge",headless:true});
const save=(file,data)=>writeFileSync(dir+"/"+file+".png",Buffer.from(data.split(",")[1],"base64"));

async function render(port,all) {
  const page=await browser.newPage();
  await page.addInitScript(()=>window.process={env:{}});
  await page.route("**/fit-review",r=>r.fulfill({contentType:"text/html",body:"<body></body>"}));
  await page.goto("http://127.0.0.1:"+port+"/fit-review");
  const results=await page.evaluate(async ({heads,all})=>{
    const art=f=>import("/src/art/world/"+f+".ts");
    const [{MageArt},{ArcherArt},{CharacterLook},{lookBits},{outfitReady},{noviceReady}]=await Promise.all([
      art("mage-art"),art("archer-art"),art("character-look"),import("/src/logic/warrior-look.ts"),
      art("outfit-layers"),import("/src/art/world/novice-outfit.mjs")]);
    const img={};
    for(const [k,v] of Object.entries({idle:"v62/warrior/idle.png",rig:"v99g/rig.png",wolfShield:"v93-extra/azure-wolf-shield.png",travelerShield:"v93-extra/traveler-shield.png"})){
      const a=new Image();a.src="/art/"+v;await a.decode();img[k]=a;
    }
    const mage=new MageArt(),archer=new ArcherArt();mage.set("mage",true);archer.set("archer",true);
    const canvas=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
    const portrait=canvas(388,524),ctx=portrait.getContext("2d",{willReadFrequently:true});
    const matrix=canvas(7*192,18*154),g=matrix.getContext("2d");
    const follow=canvas(1440,575),f=follow.getContext("2d");
    const shots=[],swatches=[];
    // Subpixel compositing can round a channel by one after the canvas is read.
    const read=()=>ctx.getImageData(0,0,388,310).data;
    const restored=(before)=>{
      const after=read();
      for(let j=0;j<before.length;j+=4){
        const a=before[j+3],b=after[j+3];
        if(Math.abs(a-b)>2)return false;
        for(let k=j;k<j+3;k++)if(Math.abs(before[k]*a-after[k]*b)>510)return false;
      }
      return true;
    };
    const styles=["M01:3:0",...Array.from({length:17},(_,i)=>{
      const j=i+1;return (j<9?"M0":"F0")+(1+j%9)+":"+(j*3)%10+":"+j%5;
    })];
    for(const [i,style] of styles.entries()){
      if(i&&!all)break;
      const look=new CharacterLook();look.set(style);
      const draw=async (role,gear)=>{
        const bits=lookBits(gear);
        for(let n=0;n<260;n++){
          ctx.clearRect(0,0,388,524);
          const shown=role==="archer"?archer.drawPortrait(ctx,img,bits,look.head,true):mage.drawPortrait(ctx,img,bits,role==="mage",look.head,true);
          if(shown&&look.head&&outfitReady(bits)&&noviceReady(bits,true))return;
          await new Promise(r=>setTimeout(r,24));
        }
        throw Error("Missing appearance "+style+" "+JSON.stringify(gear));
      };
      await draw("warrior",{});
      const bare=read();
      for(const [j,head] of heads.entries()){
        if(i&&j>=7)break;
        await draw("warrior",{head});
        if(i===0){
          const image=portrait.toDataURL();
          if(restored(bare))throw Error("Empty "+head);
          shots.push(image);
        }
        if(j<7){
          g.fillStyle=i%2?"#1d413a":"#102e29";g.fillRect(j*192,i*154,192,154);
          g.drawImage(portrait,16,0,368,296,j*192,i*154,192,154);
          if(!j){g.fillStyle="#fbd38c";g.font="bold 13px Tahoma";g.fillText(style.slice(0,3),6,i*154+145)}
        }
      }
      if(all){
        for(const role of ["mage","archer"]){
          await draw(role,{});
          const empty=read();
          for(const j of [0,1,2,5]){
            await draw(role,{head:heads[j]});
            if(restored(empty))throw Error("Missing "+role+" "+heads[j]);
          }
          await draw(role,{});
          if(!restored(empty))throw Error("Unequip "+role+" "+style);
        }
        if(i===0){
          for(const [j,index] of [3,6,4,1,2,5].entries()){
            await draw("warrior",{head:heads[index]});
            f.fillStyle=j%2?"#13342e":"#193d35";f.fillRect(j*240,0,240,575);
            f.drawImage(portrait,0,0,388,524,j*240,47,240,324);
            f.save();f.translate(j*240+182,385);f.scale(-1,1);f.drawImage(portrait,0,0,126,170);f.restore();
            f.fillStyle=index===6?"#93efca":"#ffdf99";f.font="bold 20px Tahoma";f.textAlign="center";
            f.fillText(["เขาล้อทอง","เขาสุริยัน · ตัวเทียบ","เชิงเทิน","กวางอำพัน","ฮูกตะวัน","เบิร์ชขาว"][j],j*240+120,39);
          }
        }
      }
      await draw("warrior",{});
      if(!restored(bare))throw Error("Unequip "+style);
      swatches.push(style);
    }
    return {shots,swatches,matrix:all&&matrix.toDataURL(),scale:all&&follow.toDataURL()};
  },{heads,all});
  return {page,results};
}

try{
  const {page,results}=await render(18299,true);
  assert.equal(results.swatches.length,18);
  save("styles",results.matrix);save("scale",results.scale);
  console.log("Rendered",results.swatches.length,"styles on all three roles and checked removal");
  if(process.argv.includes("--compare")){
    const {results:old}=await render(18297,false);
    for(const [i,id] of heads.entries())assert.equal(results.shots[i]!==old.shots[i],i<6,id);
    console.log("6 changed and 9 unchanged on M01");
    const board=await page.evaluate(async ({after,before})=>{
      const canvas=Object.assign(document.createElement("canvas"),{width:1656,height:948});
      const c=canvas.getContext("2d");c.fillStyle="#0b231f";c.fillRect(0,0,1656,948);
      const label=(text,x,y,size,color,align="center")=>{
        c.textAlign=align;c.font="bold "+size+"px Tahoma";c.fillStyle=color;c.fillText(text,x,y);
      };
      label("UPCLASS   /   EQUIPMENT     •     G7.99",36,46,18,"#f4c878","left");
      label("เครื่องสวมหัวทั้ง 6 ชิ้น",34,102,41,"#fff2cf","left");
      label("Warrior    •    M01    /    มุมยืนและขนาดตัวละครเท่ากัน",1620,99,21,"#b3d3c5","right");
      const titles=["รัดเกล้าเงาตะวัน","หน้ากากกวางอำพัน","หน้ากากฮูกตะวัน","หมวกเกราะเขาล้อทอง","หมวกเกราะเชิงเทิน","ฮู้ดเบิร์ชขาว"];
      for(let j=0;j<6;j++){
        const x=32+(j%3)*536,y=134+Math.floor(j/3)*398;
        c.save();c.translate(x,y);
        c.beginPath();c.roundRect(0,0,519,380,20);c.fillStyle="#163931";c.fill();c.clip();
        c.fillStyle="#1c453a";c.fillRect(259,0,260,380);
        c.fillStyle="#214b40";c.fillRect(0,0,519,60);
        label("0"+(j+1),23,39,19,"#f6c777","left");label(titles[j],259,41,24,"#fff2d5");
        for(const [k,url] of [before[j],after[j]].entries()){
          const im=new Image();im.src=url;await im.decode();
          c.drawImage(im,38,0,312,310,1+k*259,72,258,256);
          label(k?"หลังปรับ":"ก่อนปรับ",129+k*259,361,20,k?"#9df1c5":"#c1d5ca");
        }
        c.restore();
      }
      return canvas.toDataURL();
    },{before:old.shots.slice(0,6),after:results.shots.slice(0,6)});
    save("comparison",board);
  }
}finally{await browser.close()}
