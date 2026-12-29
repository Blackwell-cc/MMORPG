const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const out=path.resolve(process.argv[2]||__dirname);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:930}});
  await page.goto(pathToFileURL(path.join(out,'Mage-A.html')).href+'#capture');
  await page.waitForFunction(()=>!!window.review);
  const fps=60;
  const enc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'Mage-A.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true});
  const closed=once(enc,'close');
  try{
   for(let i=0;i<12*fps;i++){
    const data=await page.evaluate(t=>{review.paint(t,0,false,1);return document.getElementById('stage').toDataURL('image/jpeg',.98).split(',')[1]},i*1000/fps);
    if(!enc.stdin.write(Buffer.from(data,'base64')))await once(enc.stdin,'drain');
   }
  }finally{enc.stdin.end()}
  const [code]=await closed;
  if(code!==0)throw Error('ffmpeg exit '+code);
 }finally{await browser.close()}
})();
