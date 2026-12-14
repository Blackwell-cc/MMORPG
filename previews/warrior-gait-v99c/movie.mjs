import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas,art,out } from './io.mjs';

import { village } from '../warrior-gear-v98/assets.mjs';
import { drawScene } from './stage.mjs';
import { profiles } from './gait.mjs';
const w=1280,h=720,fps=60,img=await art(),canvas=createCanvas(w,h),c=canvas.getContext('2d');
img.town=createCanvas(w,h);img.town.getContext('2d').drawImage(await village(),0,0,w,h);
const base={action:'walk',heading:'Warrior    ·    จังหวะก้าว V99c',caption:'เดิน   1×',view:'compare',dir:1,bits:15};
const walk=profiles.walk.period,jog=profiles.jog.period;
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'V99c-motion.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const done=once(ff,'close');
const clips=[
  [walk*4,1,{}],
  [walk*5,1,{view:'field',caption:'เดินในหมู่บ้าน   1×'}],
  [walk*2,.5,{view:'before',detail:true,caption:'เทียบจังหวะก้าว   0.5×'}],
  [jog*6,1,{action:'jog',view:'field',caption:'วิ่งเบา   1×'}],
  [jog*4,1,{action:'jog',view:'rig',dir:-1,bits:5,caption:'สลับอุปกรณ์   ·   กลับด้าน'}]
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
