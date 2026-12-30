// Run from the repository root. Read the game's placed objects and tiles directly.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),build=require('esbuild').buildSync;
const dir=__dirname+'/',out=dir+'local/',art='packages/client/public/art/',map='bell-pines-01/';
fs.mkdirSync(out,{recursive:true});
const data=file=>'data:image/'+path.extname(file).slice(1)+';base64,'+fs.readFileSync(file).toString('base64');
const layout=require(path.resolve('packages/shared/src/data/bell-pines.generated.ts')).PINES_BASE;
const manifest=JSON.parse(fs.readFileSync(art+map+'manifest.json'));
const spots=[
 [5580,3510,'แนวสนข้างหอคู่','หอยเกราะลูกสน','36–37',.56],
 [5805,1334,'บ้านคนเฝ้าป่า','หัวขวานหงอนเพลิง','37–38',.69],
 [1598,2910,'บ่อสนเอน','ปลาครีบเข็มสน','38–39',.62],
 [5490,2960,'ลานศิลาวงปี','แมงมุมยางอำพัน','39–40',.65],
 [2870,1978,'ซุ้มระฆังเก่า','เต่าระฆังโบราณ','40–42',1.04],
 [4664,524,'ป่าสนช่องเขาเหนือ','แมวป่าเขี้ยวรากสน','42–43',1.16]
];
const encode=s=>Buffer.from(s.split(',')[1],'base64');
async function scene(page,[x,y],i){
 const w=1344,h=756,left=x-w/2,top=y-480;
 const sprites=manifest.sprites;
 const intersects=(sx,sy,sw,sh)=>sx<left+w&&sy<top+h&&sx+sw>left&&sy+sh>top;
 const commands=[];
 for(const t of manifest.tiles)if(intersects(t.x,t.y,t.worldWidth,t.worldHeight))commands.push({x:t.x,y:t.y,s:t});
 for(const layer of ['water','deck','depth']){
  for(const p of layout.props.filter(p=>sprites[p.id].layer===layer).sort((a,b)=>a.y-b.y)){
   const s=sprites[p.id],k=s.worldHeight/s.cell[1];
   if(intersects(p.x-(p.flip?s.worldWidth-s.anchor[0]*k:s.anchor[0]*k),p.y-s.anchor[1]*k,s.worldWidth,s.worldHeight))commands.push({...p,s});
  }
 }
 const files=Object.fromEntries([...new Set(commands.map(p=>p.s.file))].map(f=>[f,data(art+map+f)]));
 return page.evaluate(async({commands,files,left,top,w,h})=>{
  let cv=document.createElement('canvas');cv.width=w*1.5;cv.height=h*1.5;let c=cv.getContext('2d');c.scale(1.5,1.5);c.translate(-left,-top);c.imageSmoothingQuality='high';
  for(const key of Object.keys(files)){let im=new Image();im.src=files[key];await im.decode();files[key]=im}
  for(const {s,x,y,flip} of commands){
   c.save();c.translate(x,y);if(flip)c.scale(-1,1);
   if(s.shadow){
    c.save();c.scale(...s.shadow);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#05100bc9');g.addColorStop(1,'#05100b00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
   }
   let k=s.worldHeight/s.cell[1];c.drawImage(files[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth+(s.layer?0:.55),s.worldHeight+(s.layer?0:.55));c.restore();
  }
  return cv.toDataURL('image/webp',.91)
 },{commands,files,left,top,w,h});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1480,height:1000}});page.on('pageerror',console.error);
 const backgrounds=[];
 for(const [i,spot] of spots.entries()){
  let file=out+'map-'+spot[0]+'-'+spot[1]+'.webp';
  if(!fs.existsSync(file)||process.argv.includes('refresh'))fs.writeFileSync(file,encode(await scene(page,spot,i)));
  backgrounds.push(data(file));
 }
 const pack={spots,backgrounds,overview:data('previews/bell-pines/overview.jpg'),sheet:data(dir+'monsters-v1.png'),face:data(art+'v62/warrior/idle.png'),parts:data(art+'v99g/rig.png')};
 const script=build({entryPoints:[dir+'play.js'],bundle:true,write:false,format:'iife',minify:false}).outputFiles[0].text;
 fs.writeFileSync(dir+'watch.html',fs.readFileSync(dir+'template.html','utf8').replace('/*PLAY*/',()=> 'const pack='+JSON.stringify(pack)+';\n'+script));
 await page.goto(require('node:url').pathToFileURL(dir+'watch.html').href);
 await page.waitForFunction(()=>window.ready,{},{timeout:10000});
 console.log(await page.evaluate(()=>window.checks));
 for(const key of ['scale','regions','contact'])fs.writeFileSync((key==='contact'?out:dir)+key+'.jpg',encode(await page.evaluate(k=>window.preview(k),key)));
 await page.evaluate(()=>{window.exporting=true;video(5,.05)});
 fs.writeFileSync(out+'review.jpg',encode(await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.96))));
 if(process.argv.includes('video'))await movie(page);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
async function movie(page){
 const {spawn}=require('node:child_process'),{once}=require('node:events');
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','24','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','fast','-movflags','+faststart',dir+'passives.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const result=once(proc,'exit');
 try{
  await page.evaluate(()=>window.exporting=true);
  for(let i=0;i<6;i++){
   for(let k=0;k<120;k+=8){
    const frames=await page.evaluate(([id,start])=>{
     const imgs=[];for(let f=start;f<start+8;f++){video(id,f/24);imgs.push(document.querySelector('canvas').toDataURL('image/jpeg',.94))}return imgs
    },[i,k]);
    for(const frame of frames)if(!proc.stdin.write(encode(frame)))await once(proc.stdin,'drain');
   }
   console.log('encoded',i+1)
  }
 }finally{proc.stdin.end()}
 if((await result)[0]!==0)throw Error('ffmpeg');
}
