// Real client renderer, fixed animation clock. No connection to a player database.
import {createRequire} from "node:module";
import {createServer} from "vite";
import {mkdirSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const server=await createServer({root:process.cwd()+"/packages/client",configFile:false,
  optimizeDeps:{noDiscovery:true,include:[]},cacheDir:process.cwd()+"/node_modules/.vite-sunscythe",
  define:{"process.env":'{"UPCLASS_HOLLOWWOOD":"1","UPCLASS_WEST_FIELDS":"1"}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},
  server:{host:"127.0.0.1",port:0,hmr:false,fs:{allow:[process.cwd()]}}});
await server.listen();
const b=await chromium.launch({channel:"chrome"});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
 await p.goto(server.resolvedUrls.local[0]+"playtest/queen-fit.html");
 await p.waitForFunction(()=>window.fitState?.().loaded);
 const dir="node_modules/queen-qa/";
 mkdirSync(dir,{recursive:true});
 await p.screenshot({path:dir+"equipment.png"});
 await p.evaluate(async root=>{
   const {QueenView}=await import("/src/art/world/queen-view.ts");
   const {QUEEN_ID,QUEEN_MOVES,QUEEN_LOOT}=await import("/@fs/"+root+"/packages/shared/src/data/queen.ts");
   const {UNIT}=await import("/src/art/world/units.ts");
   const load=async src=>{const img=new Image();img.src=src;await img.decode();return img};
   const view=new QueenView(QUEEN_ID,QUEEN_ID);
   const bg=await load("/@fs/"+root+"/previews/forest-stairs-private/field.jpg");
   await Promise.all(QUEEN_LOOT.map(item=>load("/art/queen-loot/"+item.id+".png")));
   await load("/art/queen/queen.png");
   const cv=document.createElement("canvas");cv.width=1280;cv.height=800;
   cv.style="position:fixed;inset:0;z-index:100";
   document.body.append(cv);
   const c=cv.getContext("2d");
   view.setHp(280000,280000);
   const x=1172,y=2920;
   view.moveTo(x,y,0);
   const paint=now=>{
     c.save();c.drawImage(bg,640-x,530-y+1892);c.translate(640-x,530-y);c.scale(UNIT,UNIT);
     view.draw(c,{},now);c.restore();
   };
   paint(0);paint(1.95);paint(4);
   for(let i=1;i<=25;i++){view.moveTo(x+i,y,4+i/60);view.mode="chase";paint(4+i/60)}
   view.moveTo(x,y,5);view.mode="idle";
   paint(5);
   for(const [i,h] of [[6,190000],[10,100000]]){
     view.setHp(h,280000);paint(i);paint(i+1.65);paint(i+3.6)
   }
   window.pose=(index,offset)=>{
     const m=QUEEN_MOVES[index],now=20+index*10;
     view.moveTo(x,y,now);
     view.windup(now,"queen."+m.id,{shape:"circle",radius:0,x,y,queen:{index,length:464,angle:Math.PI,marks:[{x:x-310,y},{x:x+310,y}]}});
     const d=offset/1000;
     if(index===2)view.moveTo(x-464*Math.min(1,Math.max(0,d/.52)),y,now+d);
     paint(now+m.windupMs/1000+d);
   };
   window.finish=()=>{view.mode="stunned";paint(70);paint(71);view.deadAt=76;paint(76);paint(78);paint(78.7)};
 },process.cwd().replaceAll("\\","/"));
 for(const i of [0,1,2,3,4]){
   for(const d of [-790,-120,80,275,620]){
     await p.evaluate(([i,d])=>window.pose(i,d),[i,d]);
     if(d===-120||d===275)await p.screenshot({path:dir+i+"-"+d+".jpg"});
   }
 }
 await p.evaluate(()=>window.finish());
 if(errors.length)throw Error(errors.join(", "));
 console.log("Queen: arrival, walk, phases, 5 warnings and impacts, stun, death, 13 icons OK");
}finally{await b.close();await server.close()}
