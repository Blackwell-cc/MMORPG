// QA montage using OakView and the meadow's terrain. No player connections.
import {createRequire} from "node:module";
import {createServer} from "vite";
import {mkdirSync,writeFileSync} from "node:fs";
import {spawn} from "node:child_process";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const server=await createServer({root:process.cwd()+"/packages/client",configFile:false,
  optimizeDeps:{noDiscovery:true,include:[]},cacheDir:process.cwd()+"/node_modules/.vite-oak-v3",
  define:{"process.env":'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},
  server:{host:"127.0.0.1",port:0,hmr:false,fs:{allow:[process.cwd()]}}});
await server.listen();
const b=await chromium.launch({channel:"chrome"});
const dir="node_modules/oak-qa";
mkdirSync(dir,{recursive:true});
try {
 const p=await b.newPage();
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(server.resolvedUrls.local[0]+"art/oakheart/king.webp");
 await p.evaluate(async root=>{
   const {OakView}=await import("/src/art/world/oak-view.ts");
   const {UNIT}=await import("/src/art/world/units.ts");
   const {OAK_ID,OAK_NAME,OAK_MOVES,OAK_COMBAT}=await import("/@fs/"+root+"/packages/shared/src/data/oakheart.ts");
   const load=async src=>{const img=new Image();img.src=src;await img.decode();return img};
   const view=new OakView(OAK_ID,OAK_ID);
   await load("/art/oakheart/king.webp");
   const canvas=document.createElement("canvas");canvas.width=960;canvas.height=540;
   const c=canvas.getContext("2d"),bg=canvas.cloneNode(),g=bg.getContext("2d");
   const ox=900,oy=1210;g.scale(.8,.8);
   for(const x of [0,1,2])for(const y of [1,2]){
     const tile=await load("/art/v64/ground/"+x+"-"+y+".webp");
     g.drawImage(tile,960*x-ox,720*y-oy,960,720);
   }
   const hp=OAK_COMBAT.maxHp,roll=OAK_COMBAT.dashMs/1000;
   view.setHp(hp,hp);view.faceRight=true;
   let move=-1;
   window.render=i=>{
     const t=i/30;
     const v=t<2? -1:t<4?0:t<7?1:t<10?2:t<13.6?3:t<17.6?4:5;
     const z=Math.max(0,Math.min(1,(t-8.25)/roll));
     const x=1228+Math.min(102,Math.max(0,(t-1)*102))+424*z,y=1640;
     view.moveTo(x,y,t);
     if(move!==v){
       move=v;
       if(v>=0&&v<4){
         const m=OAK_MOVES[v];
         const area=v===0?{shape:"cone",x,y,radius:m.reach,angle:0,spread:m.angleDeg*Math.PI/180}
           :v===2?{shape:"rect",x,y,length:424,width:m.width,angle:0}
           :{shape:"circle",x:v===3?x-242:x,y,radius:m.radius};
         if(v===3)view.setHp(hp*.39,hp);
         view.windup(t,"oak."+m.id,area);
       }
       if(v===4)view.serverHit(t,{broke:true,stunLeftMs:4000});
       if(v===5)view.setHp(0,hp);
     }
     view.setMode(v===5?"dead":v===4?"stunned":v<0?t<1?"idle":"chase":"windup",t);
     view.tick(t);
     c.drawImage(bg,0,0);c.save();c.scale(.8,.8);c.translate(-ox,-oy);
     c.scale(UNIT,UNIT);view.draw(c,{},t);c.restore();
     const wash=c.createLinearGradient(0,0,0,90);
     wash.addColorStop(0,"#071c1af2");wash.addColorStop(1,"#071c1a00");c.fillStyle=wash;c.fillRect(0,0,960,90);
     c.fillStyle="#fff4cd";c.font="bold 23px Tahoma";c.textAlign="left";c.fillText(OAK_NAME+"   /   Lv. 12",25,42);
     c.textAlign="right";c.fillStyle="#e5ff9a";
     c.fillText(v===-1?"ปรากฏตัวและเคลื่อนที่":v===5?"ล้มลง":v===4?"โล่แตก   ·   4 วินาที":OAK_MOVES[v].name,932,42);
     return canvas.toDataURL("image/jpeg",.92).split(",")[1];
   };
 },process.cwd().replaceAll("\\","/"));
 const encoder=spawn("ffmpeg",["-loglevel","error","-y","-f","image2pipe","-framerate","30","-c:v","mjpeg","-i","-","-an","-c:v","libx264","-threads","3","-preset","veryfast","-crf","19","-pix_fmt","yuv420p","-movflags","+faststart",dir+"/oak.mp4"],{stdio:["pipe","ignore","inherit"]});
 const finish=once(encoder,"close");
 try{
   for(let i=0;i<561;i++){
     const frame=Buffer.from(await p.evaluate(i=>window.render(i),i),"base64");
     if([161,241,255,350,369,412].includes(i))writeFileSync(dir+"/"+i+".jpg",frame);
     if(!encoder.stdin.write(frame))await once(encoder.stdin,"drain");
   }
 }finally{encoder.stdin.end()}
 if((await finish)[0]||errors.length)throw Error("capture failed "+errors);
 console.log("OakView • 561 frames");
} finally {await b.close();await server.close()}
