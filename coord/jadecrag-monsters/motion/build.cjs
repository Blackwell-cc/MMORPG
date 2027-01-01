const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const {buildSync}=require('esbuild');
const {chromium}=require('playwright-core');
const dir=__dirname;
const profiles=JSON.parse(fs.readFileSync(path.join(dir,'../profiles.json'),'utf8'));
const measures=JSON.parse(fs.readFileSync(path.join(dir,'../scale-checks.json'),'utf8')).monsters;
const asset=file=>`data:image/${file.endsWith('.jpg')?'jpeg':'png'};base64,${fs.readFileSync(path.join(dir,'assets',file)).toString('base64')}`;
const pack={species:profiles.models.map(({name,lo,hi,windup,period,reach,profiles})=>({name,lo,hi,windup,period,reach,profiles:[{stunMs:profiles[0].stunMs}]})),measures:measures.map(({width,height,ratio})=>({width,height,ratio})),hero:asset('warrior.png'),mobs:Array.from({length:6},(_,i)=>asset(`mob-${i+1}.png`)),fields:Array.from({length:6},(_,i)=>asset(`field-${i+1}.jpg`))};
const bundle=buildSync({entryPoints:[path.join(dir,'viewer.mjs')],bundle:true,write:false,format:'esm',target:'es2022'}).outputFiles[0].text;
const html=fs.readFileSync(path.join(dir,'template.html'),'utf8').replace('__PACK__',JSON.stringify(pack)).replace('__BUNDLE__',()=>bundle);
const output=path.join(dir,'review.html');fs.writeFileSync(output,html);

(async()=>{
  const { STATES, MOTION, contacts, duration, phase, pose, vertex }=await import('./model.mjs');
  let poses=0, triangles=0,minArea=Infinity;
  for(const [i,spec] of pack.species.entries()){
    const hits=contacts(spec,i);assert.ok(hits.at(-1)+MOTION[i].recovery<spec.period);
    for(const [index,hit] of hits.entries())assert.equal(phase(spec,i,'attack',hit),`contact ${index+1}`);
    for(const state of STATES){
      const times=[0,...Array.from({length:Math.ceil(duration(spec,i,state)/40)},(_,n)=>Math.min(duration(spec,i,state),40*n)),...(state==='attack'?hits:[])];
      for(const t of times){const p=pose(spec,i,state,t);assert.ok(Number.isFinite(p.x+p.y+p.sx+p.sy+p.angle+p.alpha));assert.ok(p.alpha>=0&&p.alpha<=1&&p.sx>0&&p.sy>0);poses++;
        for(let y=0;y<24;y++)for(let x=0;x<24;x++){
          const a=vertex(x/24,y/24,p), b=vertex((x+1)/24,y/24,p),c=vertex(x/24,(y+1)/24,p),d=vertex((x+1)/24,(y+1)/24,p);
          for(const [v,w,z] of [[a,b,c],[b,d,c]]){const area=(w[0]-v[0])*(z[1]-v[1])-(w[1]-v[1])*(z[0]-v[0]);assert.ok(area>0,`mesh folded: ${spec.name} ${state} ${t}`);minArea=Math.min(minArea,area);triangles++;}
        }
      }
    }
  }
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1840,height:1060}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(output).href);await page.waitForFunction(()=>window.motionReady,{timeout:30000});
    await page.locator('#pause').click();
    await page.evaluate(()=>window.jadecrag.render(700,'attack',-1,-1));
    await page.locator('canvas').screenshot({path:path.join(dir,'attack-preview.jpg'),type:'jpeg',quality:94});
    for(const i of [0,1,2,3,4,5]){
      const {state,phase:label}=await page.evaluate(({i,time})=>window.jadecrag.render(time,'attack',i,1)[0],{i,time:pack.species[i].windup});assert.equal(state,'attack');assert.equal(label,'contact 1');
    }
    // Render every video frame at a fixed timestamp so slow software WebGL
    // cannot drop attack poses or the second contact in the two-hit actions.
    await page.locator('#focus').selectOption('-1');await page.locator('#state').selectOption('demo');
    const total=await page.evaluate(()=>window.jadecrag.total);
    const fps=24,frameCount=Math.ceil(total*fps/1000);
    const videoFile=path.join(dir,'motion-review.mp4');
    const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',videoFile],{stdio:['pipe','ignore','inherit']});
    const finished=once(encoder,'close');
    try {
      for(let start=0;start<frameCount;start+=8){
        const frames=await page.evaluate(({start,count,fps,total})=>Array.from({length:count},(_,n)=>{
          window.jadecrag.render(Math.min(total-1,(start+n)*1000/fps),'demo',-1,-1);
          return document.querySelector('canvas').toDataURL('image/jpeg',.92).split(',')[1];
        }),{start,count:Math.min(8,frameCount-start),fps,total});
        for(const frame of frames)if(!encoder.stdin.write(Buffer.from(frame,'base64')))await once(encoder.stdin,'drain');
      }
      encoder.stdin.end();
      const [code]=await finished;assert.equal(code,0);
    } catch(error){encoder.stdin.destroy();encoder.kill();throw error;}
    assert.equal(errors.length,0,errors.join('\n'));
    const video={width:1800,height:830,fps,frameCount,durationMs:frameCount*1000/fps};
    const visual=await page.evaluate(()=>({fragments:window.jadecrag.fragmentCounts,measures:window.jadecrag.measures}));
    assert.ok(visual.fragments[0]>=6&&visual.fragments[2]>=3&&visual.fragments[5]>=3);
    const checks={visual,species:pack.species.map((s,i)=>({name:s.name,contacts:contacts(s,i),cycle:s.period,breakMs:s.profiles[0].stunMs})),poses,triangles,minPositiveTriangleArea:minArea,video,bytes:fs.statSync(videoFile).size,errors,scope:'offline preview; visual action only; no runtime spawn, damage or game save changes'};
    fs.writeFileSync(path.join(dir,'motion-checks.json'),JSON.stringify(checks,null,2)+'\n');console.log(JSON.stringify(checks,null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
