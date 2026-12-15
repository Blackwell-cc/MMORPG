// Offline review only. Reuse the approved project painters and native map projection.
import {mkdirSync,writeFileSync} from 'node:fs'
import {art,project,createCanvas} from '../warrior-rig-v99/io.mjs'
import {dress} from '../warrior-rig-v99b/wardrobe.mjs'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
import {scale as world} from '../warrior-gait-v99c/gait.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
import {sample,paintMage} from './mage.mjs'
import {paintSeal,paintLight} from './light.mjs'
import {times} from './motion.mjs'
import {jewel,TAU} from '../warrior-play-v99f/ink.mjs'
export {createCanvas,world,project}
export const out=project+'coord/screens-mage-class1/'
export const source=project+'art/proposals/mage-class1/'
for(const dir of [out,source])mkdirSync(dir,{recursive:true})
export const zoom=cameraScale(100),actual=world*zoom
const images=await art()
const point=Object.fromEntries(['A','B','C'].map(k=>[k,sample(k,times[2]).points.light]))
export const names={W:'Warrior',A:'นักเวทเดินทาง',B:'นักเวทแห่งหอสมุด',C:'นักเวทแห่งพงไพร'}
export function person(c,k,x,y,s,{t=0,lit=false,shadow=true,wolf=false,face=1,calm=false}={}){
  c.save();c.translate(x,y);c.scale(s*face,s)
  c.imageSmoothingQuality='high'
  if(shadow)c.drawImage(images.shadow,-171,-34,355,69)
  if(k==='W')dress(c,images,evaluate('idle',0),wolf?15:0)
  else{
    const frame=sample(k,t)
    if(lit)paintSeal(c,t,frame,calm)
    paintMage(c,frame)
    if(lit)paintLight(c,t,{...frame,origin:point[k]},calm)
  }
  c.restore()
}
export function silhouette(c,k,x,y,s,t=0){
  const w=2*Math.ceil(330*s),h=Math.ceil(537*s)
  const layer=createCanvas(w,h),g=layer.getContext('2d')
  person(g,k,w/2,h-6,s,{shadow:false,t})
  g.globalCompositeOperation='source-in';g.fillStyle='#1b3030';g.fillRect(0,0,w,h)
  c.drawImage(layer,x-w/2,y-h+6)
}
export function text(c,value,x,y,px,color,align='center',family='Prompt',weight=600){
  c.save();c.fillStyle=color;c.font=weight+' '+px+'px "'+family+'"'
  c.textAlign=align;c.fillText(value,x,y);c.restore()
}
export const forest='#163f38',gold='#f5cb7c',paper='#fff2cd'
export function bg(c,w,h){
  const base=c.createRadialGradient(w*.51,h*.44,120,w*.5,h*.38,w*.65)
  base.addColorStop(0,'#fff9e7');base.addColorStop(.64,'#f6eed8');base.addColorStop(1,'#d9d8bb')
  c.fillStyle=base;c.fillRect(0,0,w,h)
  c.save();c.globalAlpha=.28
  for(let j=0;j<2;j++){
    c.save()
    c.translate(j?w:0,h);c.scale(j?-1:1,1)
    for(let i=0;i<5;i++){
      c.rotate(.18)
      const d=104+i%3*47
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-35,-d*.75,0,-d);c.quadraticCurveTo(26,-d*.64,0,0)
      c.fillStyle=i%2?'#97af87':'#afba88';c.fill()
      c.strokeStyle='#f9fad9';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-d*.88);c.stroke()
    }
    c.restore()
  }
  c.restore()
}
export function rule(c,x,y,w,col){
  c.fillStyle=col;c.fillRect(x-w/2,y,w,1.5)
  for(const dx of [-w/2,w/2])jewel(c,x+dx,y,6,col)
}
export function title(c,w,heading,sub,code){
  c.fillStyle=forest;c.fillRect(0,0,w,97)
  c.fillStyle='#0e2e2c';c.fillRect(0,91,w,6)
  c.fillStyle=gold;c.fillRect(0,93,w,2)
  c.save();c.translate(66,47);c.lineWidth=1.6;c.strokeStyle=gold
  c.beginPath();c.arc(0,0,22,0,TAU);c.stroke()
  for(let i=0;i<4;i++){c.rotate(Math.PI/2);jewel(c,22,0,6,gold)}
  jewel(c,0,0,19,paper);c.restore()
  text(c,'MAGE',110,65,51,paper,'left','Georgia',700)
  c.fillStyle='#527365';c.fillRect(295,24,1.5,46)
  text(c,heading,325,45,28,paper,'left')
  text(c,sub,326,73,17,'#bcdbce','left','Prompt',500)
  text(c,'UPCLASS  ONLINE',w-44,44,23,gold,'right','Georgia',700)
  text(c,'CLASS  01     /     '+code,w-45,69,15,'#c5ddc9','right')
}
export const accents={W:'#625046',A:'#304f84',B:'#8a3547',C:'#206450'}
export function label(c,k,x,y,size=29){
  text(c,k==='W'?'Warrior   ·   V99g':k+'   '+names[k],x,y,size,accents[k])
}
export function save(sheet,name){writeFileSync(out+name+'.png',sheet.toBuffer('image/png'))}
