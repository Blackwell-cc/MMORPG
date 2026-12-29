const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright'),{pathToFileURL}=require('url'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1380,height:990}});
 p.on('pageerror',e=>console.error(e.message));
 await p.goto(pathToFileURL(__dirname+'/board.html').href+'?export');await p.evaluate(()=>window.ready);
 const total=await p.evaluate(()=>review.duration);
 const sheet=await p.evaluate(()=>{
 const board=document.createElement('canvas');board.width=1600;board.height=1848;
 const ctx=board.getContext('2d');ctx.fillStyle='#0b2221';ctx.fillRect(0,0,1600,1210);
 ctx.fillStyle='#ffdfa1';ctx.font='bold 36px Tahoma';ctx.fillText('อสูรโพรงไม้บรรพกาล',28,56);ctx.font='bold 19px Tahoma';ctx.fillText('UPCLASS ONLINE   /   HOLLOWWOOD     •     02',1100,50);
 for(let i=0;i<8;i++){
 let tm=review.cuts[i]+review.peaks[i]+[.62,.12,.31,.27,.34,.29,.41,1.56][i];
 review.draw(tm);
 const x=24+i%2*785,y=80+Math.floor(i/2)*440;
 ctx.save();ctx.beginPath();ctx.roundRect(x,y,767,427,13);ctx.clip();
 ctx.drawImage(document.getElementById('canvas'),0,78,1280,644,x,y,767,386);
 ctx.fillStyle='#081b1dda';ctx.fillRect(x,y+382,767,49);
 ctx.font='bold 23px Tahoma';ctx.fillStyle='#ffce7d';ctx.fillText('0'+(i+1),x+17,y+412);ctx.fillStyle='white';ctx.fillText(review.names[i],x+74,y+412);ctx.restore();
 }
 return board.toDataURL('image/jpeg',.93).split(',')[1]});
 fs.writeFileSync('review.jpg',Buffer.from(sheet,'base64'));
 await p.evaluate(()=>review.draw(23.03));await p.screenshot({path:'check.png'});
 for(const [i,offset] of [[3,-.19],[5,-.24],[6,.28],[4,.14],[1,-.15],[7,1.6]]){
 const data=await p.evaluate(([i,offset])=>{review.draw(review.cuts[i]+review.peaks[i]+offset);return document.getElementById('canvas').toDataURL('image/jpeg',.94).split(',')[1]},[i,offset]);
 fs.writeFileSync('check'+i+'.jpg',Buffer.from(data,'base64'))}
 if(!process.argv.includes('--video'))return;
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','5','-preset','fast','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','Hollowwood.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(ff,'close');
 for(let k=0;k<Math.round(total*30);k++){
 const b=await p.evaluate(k=>{review.draw(k/30);return document.getElementById('canvas').toDataURL('image/jpeg',.96).split(',')[1]},k);
 if(!ff.stdin.write(Buffer.from(b,'base64')))await once(ff.stdin,'drain');if(k%240===0)console.log('frame',k)}
 ff.stdin.end();if((await done)[0])throw Error('ffmpeg failed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
