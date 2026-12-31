const { chromium }=require("playwright"),{spawn}=require('node:child_process'),{once}=require('node:events'),path=require("node:path"),{pathToFileURL}=require("node:url");
const dir=process.argv[2]||__dirname, fx=process.argv.includes("--fx"), attack=fx||process.argv.includes("--attack");
(async()=>{
 const b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1440,height:810}});
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+(fx?'?fx#capture':attack?'?attack#capture':'?walk#capture'));
 await p.waitForFunction(()=>window.frame!==undefined);
 await p.addStyleTag({content:"aside,footer,.fx .review,.row .group,nav .group{display:none}nav{justify-content:center}#status{font-size:19px}.row{justify-content:center;margin-block:19px}canvas,.casting canvas{height:427px}nav{height:60px}article{padding:22px 0}article p{margin-top:6px}"});
 await p.evaluate(async()=>{await document.fonts.ready;window.dispatchEvent(new Event("resize"))});
 const ff=spawn("ffmpeg",["-v","error","-y","-f","image2pipe","-framerate","30","-vcodec","mjpeg","-i","-","-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","16","-preset","veryfast","-movflags","+faststart",path.join(dir,fx?"Mage-II-effects.mp4":attack?"Mage-II-attack.mp4":"Mage-II.mp4")],{windowsHide:true,stdio:["pipe","ignore","inherit"]});
 const end=once(ff,"close");
 // Effects reel: normal, clean comparison, slow motion, mirrored, miss, cancel.
 if(fx)await p.addStyleTag({content:".casting.fx canvas{height:396px}"})
 const fps=30, normal=1.65*fps*2, replay=normal*3
 const count=fx?Math.round(replay+1.5*normal):attack?Math.round(replay+normal/2):270
 for(let i=0;i<count;i++){
   if(fx){
     if(i===Math.round(normal/2)||i===normal)await p.evaluate(()=>document.getElementById("toggleFX").click())
     if(i===replay+Math.round(normal/2)||i===replay+normal)await p.evaluate(key=>{
       document.querySelector('[data-result="'+key+'"]').click()
     },i===replay+normal?"cancel":"miss")
   }
   if(attack&&(i===normal||i===replay)){
     await p.evaluate(mirror=>{
       document.getElementById("slow").click()
       if(mirror)document.getElementById("turn").click()
     },i===replay)
   }
   await p.evaluate(()=>window.frame(1/30));
   const buf=await p.screenshot({type:'jpeg',quality:96});
   if(!ff.stdin.write(buf))await once(ff.stdin,"drain");
 }
 ff.stdin.end();await b.close();console.log("mp4",await end);
})().catch(e=>{console.error(e);process.exit(1)})
