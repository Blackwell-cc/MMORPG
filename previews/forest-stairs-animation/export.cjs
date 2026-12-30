const {chromium}=require(process.env.UPCLASS_PLAYWRIGHT||'playwright'),{pathToFileURL}=require('url'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:1380,height:990}});
 p.on('pageerror',e=>console.error(e.message));
 await p.goto(pathToFileURL(__dirname+'/board.html').href+'?export');await p.evaluate(()=>window.ready);
 const total=await p.evaluate(()=>review.duration);
 const sheet=await p.evaluate(()=>{
 const board=document.createElement('canvas');board.width=1560;board.height=2080;
 const g=board.getContext('2d');g.fillStyle='#0b2221';g.fillRect(0,0,1560,2080);
 g.fillStyle='#ffdfa1';g.font='bold 36px Tahoma';g.fillText('ราชินีเคียวเมเปิลชาด',28,58);g.font='bold 19px Tahoma';g.fillText('UPCLASS ONLINE    /    FOREST STAIRS     •    03',1045,51);
 review.settings(true,false);
 for(let i=0;i<10;i++){
 const tm=review.cuts[i]+review.peaks[i]+[.22,.04,.09,.235,.22,.11,.15,.19,.32,.38][i];
 review.draw(tm);
 const x=26+i%2*763,y=87+Math.floor(i/2)*397;
 g.save();g.beginPath();g.roundRect(x,y,745,380,13);g.clip();
 g.drawImage(document.getElementById('canvas'),95,62,1170,645,x,y,745,360);
 g.fillStyle='#183933';g.fillRect(x,y+334,745,46);
 g.font='bold 22px Tahoma';g.fillStyle='#ffce7d';g.fillText(String(i+1).padStart(2,'0'),x+19,y+365);g.fillStyle='white';g.fillText(review.names[i],x+73,y+365);
 g.fillStyle='#e5d699';g.font='18px Tahoma';g.fillText(review.cuts[i].toFixed(1)+' s',x+660,y+365);g.restore();
 }
 review.settings(true,true);
 return board.toDataURL('image/jpeg',.93).split(',')[1]});
 fs.writeFileSync('review.jpg',Buffer.from(sheet,'base64'));
 const shot=await p.evaluate(()=>{review.draw(review.cuts[7]+review.peaks[7]+.17);return cv.toDataURL('image/jpeg',.96).split(',')[1]});
 fs.writeFileSync('ultimate.jpg',Buffer.from(shot,'base64'));
 if(!process.argv.includes('--video'))return;
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','5','-preset','veryfast','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','Scarlet-Maple-Queen.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(ff,'close');
 for(let k=0;k<Math.round(total*30);k++){
 const b=await p.evaluate(k=>{review.draw(k/30);return document.getElementById('canvas').toDataURL('image/jpeg',.96).split(',')[1]},k);
 if(!ff.stdin.write(Buffer.from(b,'base64')))await once(ff.stdin,'drain');if(k%240===0)console.log('frame',k)}
 ff.stdin.end();if((await done)[0])throw Error('ffmpeg failed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
