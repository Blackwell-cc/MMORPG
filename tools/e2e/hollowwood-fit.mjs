// Run against the local Vite client, from the repository root. Does not access player saves.
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {mkdirSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT || "playwright");
const b=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT ? {channel:"msedge"} : {});
const dir=resolve(process.argv[2]??"coord/hollowwood-fit-v2");
mkdirSync(dir,{recursive:true});
try {
const p=await b.newPage({viewport:{width:1200,height:1122}});
const entry="/@fs/"+resolve("packages/shared/src/data/items.ts").replaceAll("\\","/");
await p.route('**/fit-check',route=>route.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#f9edce"></body>'}));await p.goto("http://127.0.0.1:18202/fit-check");
p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,100))});
await p.evaluate(async entry=>{
const load=f=>import("/src/art/world/"+f+".ts");
const {ArcherArt}=await load("archer-art"),{MageArt}=await load("mage-art"),{lookBits}=await import("/src/logic/warrior-look.ts"),{outfitReady}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/outfit-layers.ts')).name);
const img={};for(const [k,v] of Object.entries({idle:'v62/warrior/idle.png',rig:'v99g/rig.png',wolfShield:'v93-extra/azure-wolf-shield.png'})){const i=new Image();i.src='/art/'+v;await i.decode();img[k]=i}
const m=new MageArt(),a=new ArcherArt(); a.set('archer',true); m.set('mage',true);
const ids={f:'hw-fin-collar',m:'hw-scarlet-mantle',b:'hw-burr-knees',s:'hw-silk-knot',c:'hw-moss-crown'};
const {ITEM}=await import(entry);Object.assign(ids,{x:ITEM.travelerOutfit,y:ITEM.travelerPants,h:ITEM.leatherCap});
window.drawCheck=async (kind,code,c)=>{
const bits=lookBits({head:ids[code[0]],body:ids[code[1]],legs:ids[code[2]]});
for(let n=0;n<180;n++){
 if(outfitReady(bits)){
 if(kind===2){if(a.drawPortrait(c,img,bits))return}
 else if(m.drawPortrait(c,img,bits,kind===1))return;}
 await new Promise(ok=>setTimeout(ok,40))}
throw Error("loading "+code);
};
},entry);
const stats=await p.evaluate(async ()=>{
  const cv=document.createElement("canvas");
  cv.width=388;cv.height=524;
  let c;
  const samples=new Map();
  const digest=(y,h)=>{
    const pixels=c.getImageData(0,y,388,h).data;
    if(h===524) {
      let n=0;
      for(const v of pixels)n=(Math.imul(n,31)+v)|0;
      return n;
    }
    const group=samples.get(h)??[];
    // Hair and back accessories can change subpixel coverage on the Archer.
    // Compare the entire boot sample exactly. Else use mean absolute channel error < 0.5.
    const found=group.findIndex(old=>{
      let error=0;
      for(let i=0;i<pixels.length;i++){
        error+=Math.abs(pixels[i]-old[i]);
        if (error>(y===451 ? 0 : pixels.length*.5))return false;
      }
      return true;
    });
    if(found!==-1)return found;
    group.push(pixels);samples.set(h,group);return group.length-1;
  };
  const checks=[];
  for(const kind of [0,1,2]){
    samples.clear();
    const variants=new Set(),boots=new Map(),heads=new Map(),bodies=new Map();
    for(const head of "-hc")for(const shirt of "-xfm")for(const legs of "-ybs"){
      c=cv.cloneNode().getContext("2d",{willReadFrequently:true});
      await window.drawCheck(kind,head+shirt+legs,c);
      variants.add(digest(0,524));
      const crown=digest(0,182), upper=digest(0,300);
      if(heads.has(head)&&heads.get(head)!==crown)throw Error("head changed "+kind+head+shirt+legs);
      if(bodies.has(head+shirt)&&bodies.get(head+shirt)!==upper)throw Error("upper changed "+kind+head+shirt+legs);
      heads.set(head,crown);
      bodies.set(head+shirt,upper);
      // Archer's default cape sits behind his boots, compare with the SAME shirt.
      if(legs!=="-"){
        const sole=digest(451,72);
        if(boots.has(shirt)&&boots.get(shirt)!==sole)throw Error("boot changed "+kind+head+shirt+legs);
        boots.set(shirt,sole);
      }
    }
    checks.push([variants.size,boots.size,new Set(heads.values()).size,new Set(bodies.values()).size]);
  }
  return checks;
});
console.log("per class: unique outfits, shirt states with pixel-identical 03/10/15 boot rows, head variants, upper variants",stats);
if(stats.some(([a,b,c,d])=>a!==48||b!==4||c!==3||d!==12))throw Error("equipment isolation");
for(const [name,codes,labels] of [
  ["fitted",["hxy","cfb","cms"],["03","Lv.10","Lv.15"]],
  ["separate",["c--","-f-","--b","-m-","--s"],["Crown","Fin  ·  Lv.10","Burr  ·  Lv.10","Maple  ·  Lv.15","Silk  ·  Lv.15"]],
  ["mixed",["hfs","hmb","cxb","cmy"],["10 + 15","15 + 10","03 + 10","15 + 03"]]
]){
  await p.setViewportSize({width:320*codes.length,height:1398});
  await p.evaluate(async ({codes,labels})=>{
    document.body.style="margin:0;background:#122e2b;font:600 21px system-ui;color:#ffdf9c;";
    document.body.innerHTML="";
    const grid=document.createElement("div");
    grid.style="display:grid;grid-template-columns:repeat("+codes.length+",320px);text-align:center";
    document.body.append(grid);
    for(const label of labels){
      const el=document.createElement('div');el.textContent=label;el.style="line-height:54px";grid.append(el);
    }
    for(const kind of [0,1,2])for(const code of codes){
      const cell=document.createElement("div");
      cell.style="position:relative;background:radial-gradient(#fff9e7,#f3dfb6);border-radius:18px;margin:5px;height:438px;overflow:hidden";
      grid.append(cell);
      const el=document.createElement("div");
      el.style="position:absolute;top:10px;left:18px;font-size:16px;color:#57442a";
      el.textContent=["Warrior","Mage","Archer"][kind];
      cell.append(el);
      const cv=document.createElement("canvas");cv.width=388;cv.height=524;
      cv.style="display:block;width:310px;margin:10px auto";
      cell.append(cv);
      await window.drawCheck(kind,code,cv.getContext("2d"));
    }
  },{codes,labels});
  await p.screenshot({path:resolve(dir,name+".png")});
}
} finally {await b.close()}
