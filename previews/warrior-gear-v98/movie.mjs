import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { data,createCanvas,Path2D,sources,out } from './data.mjs';
import { village,initFonts } from './assets.mjs';
import { createStage } from './scene.mjs';
import { createLook } from './gear.mjs';
globalThis.Path2D=Path2D;
initFonts();
const fps=30,w=1280,h=720;
const canvas=createCanvas(w,h),c=canvas.getContext('2d');
const images=await sources(),town=await village();
images.town=createCanvas(w,h);images.town.getContext('2d').drawImage(town,0,0,w,h);
const stage=createStage(data,images,createLook(createCanvas,images,data));
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'V98-motion.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const done=once(ff,'close');
const clips=[
  ['idle',4.5,1,t=>[0,1,3,7,15][Math.floor(t/.9)],t=>['ชุดเริ่มต้น','เปลี่ยนเสื้อ','เพิ่มกางเกง','เพิ่มดาบ','เพิ่มโล่   ·   ครบ 4 ชิ้น'][Math.floor(t/.9)]],
  ['walk',3.3,1,15,'เดิน   ·   1×'],
  ['combo',1.5,1,15,'คอมโบ 3 จังหวะ   ·   1×'],
  ['sweep',1.2,1,15,'ดาบกวาด   ·   1×'],
  ['combo',2.97,.5,t=>t<1?3:t<1.9?7:15,'สลับดาบและโล่กลางคอมโบ   ·   0.5×'],
  ['sweep',2.37,.5,15,'ดาบกวาด   ·   0.5×'],
  ['idle',1.9,1,t=>t<1?31:15,t=>t<1?'ลองหมวกหนังแยกชิ้น':'หมาป่าคราม   ·   ครบ 4 ชิ้น']
];
for(const [mode,seconds,speed,gear,caption] of clips){
  for(let i=0;i<Math.round(seconds*fps);i++){
    const t=i/fps;
    const value=v=>typeof v==='function'?v(t):v;
    stage.draw(c,{mode,ms:t*1000*speed,bits:value(gear),title:'Warrior    ·    ห้องลองชุด V98',caption:value(caption)});
    if(!ff.stdin.write(Buffer.from(c.getImageData(0,0,w,h).data.buffer)))await once(ff.stdin,'drain');
  }
}
ff.stdin.end();
const [status]=await done;
if(status!==0)throw new Error('ffmpeg failed '+status);
console.log('V98 motion ready');
