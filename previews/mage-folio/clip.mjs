import './assets.mjs'
import {img,out,mod,createCanvas} from './io.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {sequence,panel,field,banner}=await mod('stage')
const cv=createCanvas(1280,800),c=cv.getContext('2d')
const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x800','-r','60','-i','pipe:0',
 '-filter_complex','[0:v]select=lt(t\\,7.35)+between(t\\,11.03\\,12.55),setpts=N/(60*TB),crop=1280:640:0:0,fps=20,scale=840:420:flags=lanczos,split[x][y];[x]palettegen[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[g]',
 '-map','[g]','-loop','0',out+'Mage-Folio.gif','-map','0:v','-an','-c:v','libx264','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',out+'Mage-Folio.mp4'],
 {stdio:['pipe','ignore','inherit'],windowsHide:true})
const closed=once(proc,'close')
for(let i=0;i<1200;i++){
 const s=sequence(i/60)
 c.save();c.translate(0,622);field(c,img,s);c.restore()
 c.save();c.translate(0,63);panel(c,img,s);c.restore()
 banner(c,1280,s.title,s.note)
 c.fillStyle='#ffe3aa';c.fillRect(0,639,1280,2)
 c.textAlign='right';c.font='600 19px Prompt';c.fillStyle='#fff6db';c.shadowColor='#0c2137';c.shadowBlur=6
 c.fillText('กล้อง 100%',1248,774);c.shadowBlur=0
 const pixels=Buffer.from(c.getImageData(0,0,1280,800).data.buffer)
 if(!proc.stdin.write(pixels))await once(proc.stdin,'drain')
 if(i%300===0)console.log(i,'/ 1200')
}
proc.stdin.end()
if((await closed)[0])throw Error('video encoding')
console.log('PASS 1200 frames')
