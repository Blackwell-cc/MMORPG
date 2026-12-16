import './assets.mjs'
import {img,out,mod,createCanvas} from './io.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {base,duration,range,scaleRow}=await mod('stage')
const cv=createCanvas(1280,764),c=cv.getContext('2d')
const plan=[
 {},{count:3},{speed:.25},{fx:false},{speed:.25,fx:false},
 {side:-1,result:'miss',dark:true},{result:'cancel'},{count:3,side:-1}
]
const length=s=>Math.ceil(duration(s.count)*.06/(s.speed||1))+27
const gifFrames=plan.slice(0,2).reduce((n,s)=>n+length(s),0)
const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x764','-r','60','-i','pipe:0',
 '-filter_complex','[0:v]trim=end_frame='+gifFrames+',crop=1280:576:0:0,fps=25,scale=880:396:flags=lanczos,split[x][y];[x]palettegen=stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[g]',
 '-map','[g]','-loop','0',out+'Mage-Prism.gif','-map','0:v','-an','-c:v','libx264','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',out+'Mage-Prism.mp4'],
 {stdio:['pipe','ignore','inherit'],windowsHide:true})
const closed=once(proc,'close')
let n=0
for(const cfg of plan){
 const s={...base,speed:1,...cfg}
 let pixels,previous=-1
 for(let i=0;i<length(s);i++,n++){
  s.ms=Math.max(0,Math.min(duration(s.count),(i-12)*1000/60*s.speed))
  if(previous!==s.ms){
    range(c,img,s,true)
    scaleRow(c,img,s,576)
    pixels=Buffer.from(c.getImageData(0,0,1280,764).data.buffer)
    previous=s.ms
  }
  if(!proc.stdin.write(pixels))await once(proc.stdin,'drain')
 }
 console.log(n,'frames',cfg)
}
proc.stdin.end()
if((await closed)[0])throw Error('video encoding')
console.log('PASS',n,'frames')
