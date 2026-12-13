import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas,art,out } from './io.mjs';
import { writeFileSync } from 'node:fs';
import { village } from '../warrior-gear-v98/assets.mjs';
import { drawScene } from './stage.mjs';
import { rise } from './rise.mjs';
const w=1280,h=720,fps=30,img=await art(),canvas=createCanvas(w,h),c=canvas.getContext('2d');
img.town=createCanvas(w,h);img.town.getContext('2d').drawImage(await village(),0,0,w,h);
const base={action:'rise',heading:'Warrior    ·    ท่าใหม่  ตวัดจันทร์',caption:'ชุดเดิม    /    โครงเดียวกัน',view:'rig',dir:1,bits:15};
drawScene(c,img,{...base,ms:935});
writeFileSync(out+'V99-rig.png',canvas.toBuffer('image/png'));
if(process.argv.includes('--still'))process.exit(0);
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'V99-motion.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const done=once(ff,'close');
const clips=[
  [2.24,{caption:'ท่าปกติ   1×'}],
  [4.48,{caption:'ดูข้อต่อแบบช้า   0.5×'}],
  [4.48,{view:'compare',caption:'ชุดเริ่มต้น  /  หมาป่าคราม   0.5×'}],
  [2.24,{view:'compare',dir:-1,caption:'กลับด้าน   1×'}],
  [4.48,{caption:'สลับชุดกลางท่า   0.5×',mix:true}]
];
for(const [duration,opts] of clips){
  const frames=Math.round(duration*fps);
  for(let i=0;i<frames;i++){
    const t=i/frames,ms=t*rise.duration;
    const bits=opts.mix?[0,1,3,7,15][Math.min(4,Math.floor(t*6))]:15;
    drawScene(c,img,{...base,...opts,ms,bits});
    if(!ff.stdin.write(Buffer.from(c.getImageData(0,0,w,h).data.buffer)))await once(ff.stdin,'drain');
  }
}
ff.stdin.end();const [status]=await done;
if(status)throw Error('ffmpeg exit '+status);
console.log('render complete');
