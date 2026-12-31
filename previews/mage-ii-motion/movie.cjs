const { chromium }=require("playwright"),{spawn}=require('node:child_process'),{once}=require('node:events'),path=require("node:path"),{pathToFileURL}=require("node:url");
const dir=process.argv[2]||__dirname;
(async()=>{
 const b=await chromium.launch({channel:"chrome"}),p=await b.newPage({viewport:{width:1440,height:810}});
 await p.goto(pathToFileURL(path.join(dir,'Mage-II.html')).href+'#capture');
 await p.waitForFunction(()=>window.frame!==undefined);
 await p.addStyleTag({content:"aside,footer,.row .group,nav .group{display:none}nav{justify-content:center}#status{font-size:19px}.row{justify-content:center;margin-block:19px}canvas{height:427px}nav{height:60px}article{padding:22px 0}article p{margin-top:6px}"});
 await p.evaluate(async()=>{await document.fonts.ready;window.dispatchEvent(new Event("resize"))});
 const ff=spawn("ffmpeg",["-v","error","-y","-f","image2pipe","-framerate","30","-vcodec","mjpeg","-i","-","-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","16","-preset","veryfast","-movflags","+faststart",path.join(dir,"Mage-II.mp4")],{windowsHide:true,stdio:["pipe","ignore","inherit"]});
 const end=once(ff,"close");
 for(let i=0;i<270;i++){
   await p.evaluate(()=>window.frame(1/30));
   const buf=await p.screenshot({type:'jpeg',quality:96});
   if(!ff.stdin.write(buf))await once(ff.stdin,"drain");
 }
 ff.stdin.end();await b.close();console.log("mp4",await end);
})().catch(e=>{console.error(e);process.exit(1)})
