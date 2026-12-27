import {execFileSync} from "node:child_process";
import {root,id} from "../shadowveil-pavilion/roads.mjs";
import {render,url,decode,read,write} from "../six-fields/common.mjs";
const layout=read(root+"layout.json"),manifest=read(root+"manifest.json");
const W=1060,H=660;
const views=[{name:"mirror",x:7031-W/2,y:2670-H/2},{name:"grove",x:4180-W/2,y:3508-H/2}];
const old=f=>"data:image/webp;base64,"+execFileSync("git",["show",(process.env.GROUND_BASE_REF??"7bb2f959")+":"+root+f],{maxBuffer:4*1024*1024}).toString("base64");
await render(async page=>{
 for(const view of views){
  const visible=(x,y,w,h)=>x<view.x+W&&x+w>view.x&&y<view.y+H&&y+h>view.y;
  const tiles=manifest.tiles.filter(t=>visible(t.x,t.y,t.worldWidth,t.worldHeight));
  const props=layout.props.filter(p=>{
    const s=manifest.sprites[p.id],k=s.worldHeight/s.cell[1];
    return visible(p.x-s.anchor[0]*k,p.y-s.anchor[1]*k,s.worldWidth,s.worldHeight);
  });
  const art=Object.fromEntries([...new Set(props.map(p=>manifest.sprites[p.id].file))].map(f=>[f,url(root+f)]));
  const ground=tiles.map(t=>({...t,before:old(t.file),after:url(root+t.file)}));
  const output=await page.evaluate(async ({view,W,H,ground,props,sprites,art})=>{
    const make=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
    const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
    const imgs=Object.fromEntries(await Promise.all(Object.entries(art).map(async([k,v])=>[k,await load(v)])));
    const canvases=[];
    for(const mode of ["before","after"]){
      const out=make(W,H),c=out.getContext("2d");
      c.translate(-view.x,-view.y);
      for(const t of ground)c.drawImage(await load(t[mode]),t.x,t.y,t.worldWidth,t.worldHeight);
      for(const layer of ["water","deck","depth"])for(const p of props.filter(p=>sprites[p.id].layer===layer).sort((a,b)=>a.y-b.y)){
        const s=sprites[p.id],k=s.worldHeight/s.cell[1];
        c.save();c.translate(p.x,p.y);if(p.flip)c.scale(-1,1);
        if(s.shadow){c.save();c.scale(...s.shadow);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"#05100bc9");g.addColorStop(1,"#05100b00");c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();}
        c.drawImage(imgs[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);c.restore();
      }
      canvases.push(out);
    }
    const comp=make(W*2+30,H+65),c=comp.getContext("2d");
    c.fillStyle="#102329";c.fillRect(0,0,comp.width,comp.height);
    c.font="bold 27px Tahoma";c.fillStyle="#e9e5d6";c.fillText("พื้นเดิม",8,40);
    c.fillStyle="#a5dec5";c.fillText("พื้นใหม่ · Image Gen",W+22,40);
    c.drawImage(canvases[0],5,60);c.drawImage(canvases[1],W+25,60);
    return {comp:comp.toDataURL("image/jpeg",.95),after:canvases[1].toDataURL("image/jpeg",.95)};
  },{view,W,H,ground,props,sprites:manifest.sprites,art});
  write("previews/shadowveil-ground-detail/compare-"+view.name+".jpg",decode(output.comp));
  write("previews/shadowveil-ground-detail/scene-"+view.name+".jpg",decode(output.after));
 }
});
console.log("Two before/after scene views composed from exact world art and prop coordinates at 1:1 world scale.");
