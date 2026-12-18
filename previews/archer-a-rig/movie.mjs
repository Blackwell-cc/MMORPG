import {mod,createCanvas,dir,img,out,save,requireTools,fabrics} from './io.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {loadImage}=requireTools('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(4,4)}
const {W,H,chapter,draw,seconds,start}=await mod('course')
const {prepare,letter,actor}=await mod('stage')
const {stride}=await mod('stride')
for(const k of fabrics)img[k]=await loadImage(dir+k+'.png')
img.bg=await loadImage(out+'field.webp')
img.tailor=prepare(img)
const cv=createCanvas(W,H+64),c=cv.getContext('2d')
function top(ctx,width,title,note){
 ctx.fillStyle='#123c36';ctx.fillRect(0,0,width,64)
 ctx.fillStyle='#e0b66e';ctx.fillRect(0,61,width,3)
 letter(ctx,'ARCHER',30,42,30,'#fff4d5','Georgia','left')
 ctx.fillStyle='#90a893';ctx.fillRect(205,14,1,33)
 letter(ctx,title,232,41,24,'#fff4dd','Prompt','left')
 letter(ctx,note,width-28,40,19,'#f2c377','Prompt','right')
}
function paint({s,title,note}){
 top(c,W,title,note);c.save();c.translate(0,64);draw(c,img,s);c.restore()
}
for(const [file,ms] of Object.entries({'rest-03':1240,'swap-armor':13000,'swap-stars':15600,'field-03':20760})){
 paint(chapter(ms));save(cv,file)
}
const board=createCanvas(1520,648),b=board.getContext('2d')
const bg=b.createLinearGradient(0,64,0,648)
bg.addColorStop(0,'#f5e5c6');bg.addColorStop(.57,'#fffaf0');bg.addColorStop(1,'#eddbb9')
b.fillStyle=bg;b.fillRect(0,64,1520,584)
top(b,1520,'นักล่าพงไพร','ขั้น 3   /   ชุด A รุ่น 03')
const labels=['ยืนพัก','ก้าวไปข้างหน้า','ขณะถ่ายน้ำหนัก','หันกลับ']
for(let i=0;i<4;i++){
 const x=190+i*380,s=start()
 s.ms=i*673;s.distance=[0,.45,.72,.08][i]*stride;s.walk=i>0;s.age=800
 if(i){b.fillStyle='#c3a67866';b.fillRect(i*380,94,1,521)}
 b.fillStyle='#b4935d';b.fillRect(x-164,563,328,1)
 actor(b,img,'archer',s.kits.archer,x,563,.945,i===3?-1:1,true,s)
 letter(b,labels[i],x,614,22)
}
save(board,'stride-03')
const joint=chapter(11340)
joint.s.guide=true;joint.title='ตรวจข้อและจุดจับ'
paint(joint);save(cv,'bones-03')
if(process.argv.includes('--clip')){
 const fps=30,frames=seconds*fps
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+(H+64),'-r',String(fps),'-i','pipe:0','-an','-codec:v','libx264','-crf','16','-pix_fmt','yuv420p','-preset','veryfast','-threads','3','-movflags','+faststart',out+'Archer-03.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const end=once(ff,'close')
 for(let i=0;i<frames;i++){
  paint(chapter(i*1000/fps))
  if(!ff.stdin.write(Buffer.from(c.getImageData(0,0,W,H+64).data.buffer)))await once(ff.stdin,'drain')
 }
 ff.stdin.end();if((await end)[0])throw Error('Video encoding failed')
 console.log(frames+' frames encoded')
}
