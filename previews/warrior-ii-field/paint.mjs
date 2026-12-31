import {advance,poseFor,paint as drawHero,swap,scale} from '../warrior-ii-motion/stage.js'
import {strike} from '../warrior-ii-motion/strike.js'
import {effects as slash,lingering,recoil} from '../warrior-ii-motion/effects.js'
import {styles} from './motion.mjs'
let previous
import {draw as glade} from '../meadow-motion-v2/glade.mjs'
import {draw as forest} from '../meadow-motion-v2/forest.mjs'
import {draw as shell} from '../meadow-motion-v2/shell.mjs'
import {drawStun} from '../youngleaf-break/stun.mjs'
import {YOUNGLEAF_LOOKS,lookScale,lookFlip,RIG_MS} from '../../packages/client/src/art/world/youngleaf-look.ts'
import {MEADOW_01 as map} from '@upclass/shared/data/maps.ts'

const rigs={glade,forest,shell}

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
export async function loadImages(){
 const img={}
 await Promise.all(['wolf','lion'].map(k=>document.getElementById(k).decode()).concat(
   Object.entries({leaf:'art/youngleaf/concepts.png',mini:'art/v71/map/meadow-01.webp'}).map(async ([k,path])=>{
     const image=new Image();image.src=path;await image.decode();img[k]=image
   })))
 img.cells={}
 for(const key of Object.keys(YOUNGLEAF_LOOKS)){
   const look=YOUNGLEAF_LOOKS[key],cell=document.createElement('canvas')
   cell.width=cell.height=512
   cell.getContext('2d').drawImage(img.leaf,look.cell%3*512,Math.floor(look.cell/3)*512,512,512,0,0,512,512)
   img.cells[key]={look,cell}
 }
 return img
}
export function portrait(c,img,style){
 c.clearRect(0,0,156,156)
 c.save();c.translate(65,278);c.scale(.65,.65)
 const id=styles[style].id
 drawHero(c,id,strike(id,0));c.restore()
}
function ring(c,x,y,w,h,color,thickness=3){
 c.save();c.strokeStyle=color;c.lineWidth=thickness
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.stroke();c.restore()
}
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}

export function pick(s,p){
 if(!p)return
 let best=null,d=Infinity
 for(const t of s.targets){
   if(!t.hp)continue
   const look=YOUNGLEAF_LOOKS[t.kind],height=448*scale*look.topVsWarrior
   const v=Math.hypot((p.x-t.x)/Math.max(36,height*.62),(p.y-t.y+height/2)/(height/2+11))
   if(v<1&&v<d){d=v;best=t}
 }
 return best
}
function meter(c,x,y,w,h,p,color){
 c.fillStyle='#392523';c.beginPath();c.roundRect(x-w/2-2,y-2,w+4,h+4,4);c.fill()
 c.fillStyle=color
 if(p>0){c.beginPath();c.roundRect(x-w/2,y,p*w,h,2);c.fill()}
}
function warning(c,a,time){
 const shape=a.area
 if(!shape||time>=a.resolvesAt)return
 const t=(time-a.startedAt)/(a.resolvesAt-a.startedAt)
 c.save();c.translate(shape.x,shape.y);c.rotate(shape.angle||0)
 c.beginPath()
 if(shape.shape==='rect')c.rect(0,-shape.width/2,shape.length,shape.width)
 else if(shape.shape==='cone'){
   c.moveTo(0,0);c.arc(0,0,shape.radius,-shape.spread/2,shape.spread/2);c.closePath()
 }else if(shape.shape==='circle')c.arc(0,0,shape.radius,0,Math.PI*2)
 else if(shape.shape==='ellipse')c.ellipse(0,0,shape.radius,shape.radius*shape.yScale,0,0,Math.PI*2)
 c.fillStyle='rgba(244,65,35,'+(.13+.21*t)+')';c.fill()
 c.lineWidth=2.5;c.strokeStyle='#ff9c6b';c.stroke();c.restore()
}
function animation(t,time){
 if(!t.hp)return ['death',Math.min(1,(time-t.dead)/RIG_MS.death)]
 if(t.mode==='windup'&&t.wind)return ['windup',(time-t.wind.startedAt)/(t.wind.resolvesAt-t.wind.startedAt)]
 const since=t.wind?time-t.wind.resolvesAt:Infinity
 if(since>=0&&since<150)return ['attack',since/150]
 if(time-t.hurt<RIG_MS.hurt)return ['hurt',(time-t.hurt)/RIG_MS.hurt]
 if(since>=150&&since<330)return ['recover',(since-150)/180]
 return t.moving?['move',time/RIG_MS.move%1]:['idle',(time/RIG_MS.idle+t.x*.002)%1]
}
function drawTarget(c,img,t,s,chosen){
 const {look,cell}=img.cells[t.kind], [ax,ay]=look.anchor
 const factor=lookScale(look,448*scale),rig=rigs[look.family]
 const [act,part]=animation(t,s.time)
 c.save();c.translate(t.x,t.y)
 if(t.hp){c.fillStyle='#20251666';c.beginPath();c.ellipse(0,0,30,9,0,0,Math.PI*2);c.fill()}
 c.scale(lookFlip(look,t.facing)?-factor:factor,factor);c.translate(-ax,-ay)
 if(t.stunUntil>s.time)drawStun(c,cell,look.key,(s.time/1300)%1,rig,calm)
 else rig(c,cell,look.key,act,part)
 c.restore()
 if(!t.hp)return
 const y=t.y-448*scale*look.topVsWarrior-16
 if(chosen||t.hp<t.maxHp||t.shield<t.shieldMax||t.mode==='windup'){
   meter(c,t.x,y,68,6,t.hp/t.maxHp,'#ff8560')
   if(t.shield>0)meter(c,t.x,y+8,68,4,t.shield/t.shieldMax,'#dde5f2')
 }
 if(chosen||t.mode==='windup'){
   const danger=t.mode==='windup'
   c.save();c.translate(t.x,y-8+Math.sin(s.time*.008)*2)
   c.fillStyle=danger?'#ff7750':'#fff1a2';c.strokeStyle='#4b2516';c.lineWidth=2.5
   c.beginPath();c.moveTo(0,0);c.lineTo(-10,-12);c.lineTo(10,-12);c.closePath();c.fill();c.stroke()
   c.restore()
 }
}
function effects(c,s,fx){
 for(const pop of s.pops){
   const age=s.time-pop.at
   if(fx&&!calm&&!pop.player&&age<150){
     const t=age/150
     c.save();c.translate(pop.x,pop.y);c.globalAlpha=1-t
     for(let i=0;i<7;i++){
       c.rotate(Math.PI*2/7)
       c.fillStyle=i%2?'#fffde2':'#ffc164'
       c.beginPath();c.moveTo(7+18*t,-2);c.lineTo((pop.index===2?31:21)+18*t,0)
       c.lineTo(7+18*t,2);c.fill()
     }
     c.restore()
   }
   c.save();c.translate(pop.player?0:(pop.index-1)*15,0);c.textAlign='center';c.lineJoin='round';c.lineWidth=4
   c.font=pop.index===2?'26px Prompt':'21px Prompt';c.strokeStyle='#39221e'
   c.fillStyle=pop.player?'#ff9476':pop.broken?'#ffe57b':pop.shield?'#d6edff':'#fff6b8'
   c.globalAlpha=Math.min(1,(720-age)/240)
   const y=pop.y-(pop.player?42:70)-Math.sqrt(age/720)*50,txt=pop.broken?'BREAK':(pop.player?'−':'')+pop.value
   c.strokeText(txt,pop.x,y);c.fillText(txt,pop.x,y);c.restore()
 }
}
export function paint(c,mini,art,img,cam,s,ui,dpr){
 const v=cam.worldView,h=s.hero,k=dpr*cam.zoom
 const {id,range,frames}=styles[s.style]
 const frame=s.cast?(s.time-s.cast.start)*.06:0
 const fx=ui.fx&&s.cast
 if(previous!==s){
   const dt=previous&&s.revision===previous.revision?Math.max(0,(s.time-previous.time)/1000):0
   const distance=dt?Math.abs(s.walked-previous.walked):0
   advance(dt,s.moving?h.side:0,distance)
   previous=s
 }
 for(const slot of Object.keys(swap))swap[slot]=s.kit[slot]!==s.style
 c.setTransform(k,0,0,k,-v.x*k,-v.y*k)
 if(fx&&!calm&&s.cast.landed[frames[2]]){
   c.scale(scale*h.side,scale);recoil(c,id,frame);c.scale(h.side/scale,1/scale)
 }
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 art.update(v);art.drawGround(c,v);art.drawFlat(c,v)
 if(ui.fx)for(const mark of s.scars){
   if(s.cast?.id===mark.action)continue
   c.save();c.translate(mark.x,mark.y);c.scale(scale*mark.side,scale)
   lingering(c,mark.id,(s.time-mark.at)*.06,calm)
   c.restore()
 }
 const list=art.depthSortables(v,h,s.time)
 if(ui.range){
   c.save();c.setLineDash([12,10]);ring(c,h.x,h.y,range,range,'#fff9b2dd');c.restore()
 }
 if(s.goal){
   const {x,y}=s.goal
   ring(c,x,y,17,8,'#ffffc7');dot(c,x,y,4,'#fffad6')
 }
 const focus=pick(s,ui.point)
 for(const t of s.targets){
   if(t.x<v.x-90||t.x>v.right+90||t.y<v.y-20||t.y>v.bottom+120)continue
   if(t.wind)warning(c,t.wind,s.time)
   const chosen=t.id===s.lock
   if(chosen||focus===t){
     ring(c,t.x,t.y,41,15,chosen?'#ffe47e':'#ade8fd',3)
     ring(c,t.x,t.y,45,18,'#583d28a0',1.4)
   }
   list.push({y:t.y,draw:ctx=>drawTarget(ctx,img,t,s,chosen)})
 }
 list.push({y:h.y,draw(ctx){
   ctx.save()
   if(!h.hp)ctx.globalAlpha=.45
   if(s.time-h.hurt<130&&!calm)ctx.filter='brightness(1.6)'
   ctx.translate(h.x,h.y);ctx.scale(scale*h.side,scale)
   ctx.fillStyle='#14171c66';ctx.beginPath();ctx.ellipse(0,0,143,31,0,0,Math.PI*2);ctx.fill()
   if(fx)slash(ctx,id,frame,s.cast.landed,calm,false)
   drawHero(ctx,id,s.cast?strike(id,frame):poseFor(id))
   ctx.restore()
 }})
 list.sort((a,b)=>a.y-b.y)
 for(const item of list)item.draw(c)
 if(fx){
   c.save();c.translate(h.x,h.y);c.scale(scale*h.side,scale)
   slash(c,id,frame,s.cast.landed,calm,true);c.restore()
 }
 effects(c,s,ui.fx)
 if(mini.canvas.offsetWidth){
   const m=mini.canvas.width/map.width
   mini.drawImage(img.mini,0,0,320,180)
   mini.fillStyle='#2228144d';mini.fillRect(0,0,320,180)
   mini.strokeStyle='#fff5bc';mini.lineWidth=2
   mini.strokeRect(v.x*m,v.y*m,v.width*m,v.height*m)
   for(const t of s.targets)if(t.hp)dot(mini,t.x*m,t.y*m,t.id===s.lock?6:3.5,t.id===s.lock?'#ff644a':'#ffba66')
   dot(mini,h.x*m,h.y*m,9,'#132c33');dot(mini,h.x*m,h.y*m,6,'#6ffff1')
 }
}
