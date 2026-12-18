import {mod,createCanvas,dir,img,out,requireTools,fabrics} from './io.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {loadImage}=requireTools('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(4,4)}
const {W,H}=await mod('archery')
const {prepare,letter}=await mod('stage')

for(const key of fabrics)img[key]=await loadImage(dir+key+'.png')
img.bg=await loadImage(out+'field.webp')
img.tailor=prepare(img)
function header(c,w,title,right){
 c.fillStyle='#113c36';c.fillRect(0,0,w,64)
 c.fillStyle='#e0b66e';c.fillRect(0,61,w,3)
 letter(c,'ARCHER',29,42,30,'#fff3d9','Georgia','left')
 c.fillStyle='#7da298';c.fillRect(206,14,1,34)
 letter(c,title,230,41,23,'#fff9e9','Prompt','left')
 letter(c,right,w-26,40,19,'#f4c583','Prompt','right')
}
const cv=createCanvas(W,H+64),c=cv.getContext('2d')

export {W,H,cv,c,letter,img,header}
export async function movie(paint,name,chapters){
 const fps=60
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+(H+64),'-r',String(fps),'-i','pipe:0','-an','-codec:v','libx264','-crf','16','-pix_fmt','yuv420p','-preset','veryfast','-threads','3','-movflags','+faststart',out+name+'.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const endProc=once(ff,'close')
 let frames=0
 for(const {seconds,delay=175,rate=1,...scene} of chapters){
  for(let i=0;i<Math.round(fps*seconds);i++){
   paint({...scene,time:(i*1000/fps-delay)*rate,rate})
   if(!ff.stdin.write(Buffer.from(c.getImageData(0,0,W,H+64).data.buffer)))await once(ff.stdin,'drain')
   frames++
  }
 }
 ff.stdin.end();if((await endProc)[0])throw Error('Video encoding failed')
 console.log(name,frames)
}
