import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas,art,out } from './io.mjs';
import { writeFileSync } from 'node:fs';
import { village } from '../warrior-gear-v98/assets.mjs';
import { drawScene } from './stage.mjs';
import { cycle,motion } from './motion.mjs';
const w=1280,h=720,fps=60,img=await art(),canvas=createCanvas(w,h),c=canvas.getContext('2d');
img.town=createCanvas(w,h);img.town.getContext('2d').drawImage(await village(),0,0,w,h);
const base={action:'walk',heading:'Warrior    ·    จังหวะก้าว V99b',caption:'เดิน   1×',view:'before',dir:1,bits:15};
drawScene(c,img,{...base,ms:320});
writeFileSync(out+'V99b-frame.png',canvas.toBuffer('image/png'));
drawScene(c,img,{...base,ms:0,action:'idle',heading:'Warrior    ·    รองเท้าบูต',caption:'เปรียบเทียบรอยต่อที่ข้อเท้า',detail:true});
writeFileSync(out+'V99b-detail.png',canvas.toBuffer('image/png'));
if(process.argv.includes('--still'))process.exit(0);
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'V99b-motion.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const done=once(ff,'close');
const clips=[
  [cycle*4,1,{}],
  [1450,1,{action:'idle',detail:true,heading:'Warrior    ·    รองเท้าบูต',caption:'ดูรอยต่อที่ข้อเท้า'}],
  [cycle*2,.5,{detail:true,caption:'ขยายเท้า   0.5×'}],
  [cycle*4,1,{view:'field',caption:'เดินในฉาก   1×'}],
  [motion.rise.duration,1,{action:'rise',caption:'ตวัดจันทร์   1×'}],
  [motion.rise.duration,.5,{action:'rise',view:'compare',caption:'เทียบสองชุด   0.5×'}],
  [cycle*3,1,{view:'solo',dir:-1,caption:'กลับด้าน   1×'}]
];
for(const [length,speed,opts] of clips){
  const frames=Math.round(length*fps/1000/speed);
  for(let i=0;i<frames;i++){
    drawScene(c,img,{...base,...opts,ms:i*length/frames});
    if(!ff.stdin.write(Buffer.from(c.getImageData(0,0,w,h).data.buffer)))await once(ff.stdin,'drain');
  }
}
ff.stdin.end();const [status]=await done;
if(status)throw Error('ffmpeg exit '+status);
console.log('render complete');
