import {actor,prepare} from '../archer-a-rig/rig.mjs'
import {player,arrow} from '../archer-a-rig/archery.mjs'
import {shaft,free} from '../archer-a-rig/shot.mjs'
import {release,wake,strike} from '../archer-a-rig/white-arrow.mjs'
import {draw as glade} from '../meadow-motion-v2/glade.mjs'
import {draw as forest} from '../meadow-motion-v2/forest.mjs'
import {draw as shell} from '../meadow-motion-v2/shell.mjs'
import {drawStun} from '../youngleaf-break/stun.mjs'
import {YOUNGLEAF_LOOKS,lookScale,lookFlip,RIG_MS} from '../../packages/client/src/art/world/youngleaf-look.ts'
import {MEADOW_01 as map} from '@upclass/shared/data/maps.ts'
import {scale,range,skeleton} from './motion.mjs'
const rigs={glade,forest,shell}

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
export async function loadImages(){
 const img={}
 await Promise.all(Object.entries({face:'face.png',parts:'parts.png',shield:'shield.png',
   shadow:'shadow.png',archer:'archer.png',
   ...Object.fromEntries(['hunter','mantles','scholar','atlas-jacket','atlas-sky','atlas-focus'].map(k=>[k,k+'.png'])),
   leaf:'art/youngleaf/concepts.png',mini:'art/v71/map/meadow-01.webp'
 }).map(async ([key,url])=>{
   const pic=new Image();pic.src=url;await pic.decode();img[key]=pic
 }))
 img.tailor=prepare(img)
 img.cells={}
 for(const key of Object.keys(YOUNGLEAF_LOOKS)){
   const look=YOUNGLEAF_LOOKS[key],cell=document.createElement('canvas')
   cell.width=cell.height=512
   cell.getContext('2d').drawImage(img.leaf,look.cell%3*512,Math.floor(look.cell/3)*512,512,512,0,0,512,512)
   img.cells[key]={look,cell}
 }
 return img
}
export function portrait(c,img,kit){
 c.clearRect(0,0,156,156)
 actor(c,img,'archer',kit,73,305,.7,1,false)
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
const origin={x:0,y:0,a:0}
function local(c,p,fn){
 c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(scale,scale);fn();c.restore()
}
function effects(c,s,fx){
 if(fx&&s.last&&s.time-s.last.at<135){
   local(c,s.last,()=>release(c,s.time-s.last.at,calm,origin))
 }
 for(const b of s.shots){
   local(c,b,()=>{
     c.translate(-shaft,0)
     const elapsed=s.time-b.at,d=b.d/scale
     if(fx&&!calm&&elapsed>0){
       const pointAt=t=>({x:(t-elapsed-free)*d/elapsed,y:0,a:0})
       wake(c,{elapsed,age:0},pointAt,{x:-d})
     }
     arrow(c,{arrow:origin,shot:free},fx)
   })
 }
 for(const pop of s.pops){
   const age=s.time-pop.at
   if(fx&&!pop.player&&age<(calm?112:310)){
     local(c,pop,()=>strike(c,{age},calm,origin))
   }
   c.save();c.textAlign='center';c.lineJoin='round';c.lineWidth=4
   c.font='22px Prompt';c.strokeStyle='#39221e'
   c.fillStyle=pop.player?'#ff9476':pop.broken?'#ffe57b':pop.shield?'#d6edff':'#fff6b8'
   c.globalAlpha=Math.min(1,(720-age)/240)
   const y=pop.y-42-Math.sqrt(age/720)*50,txt=pop.broken?'BREAK':(pop.player?'−':'')+pop.value
   c.strokeText(txt,pop.x,y);c.fillText(txt,pop.x,y);c.restore()
 }
}
export function paint(c,mini,art,img,cam,s,ui,dpr){
 const v=cam.worldView,h=s.hero,k=dpr*cam.zoom
 c.setTransform(k,0,0,k,-v.x*k,-v.y*k)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 art.update(v);art.drawGround(c,v);art.drawFlat(c,v)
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
   const r=skeleton(s)
   if(s.cast)player(ctx,img,{pose:r,gear:s.kit,x:h.x,y:h.y,k:scale,side:h.side})
   else actor(ctx,img,'archer',s.kit,h.x,h.y,scale,h.side,true,{pose:r})
   ctx.restore()
 }})
 list.sort((a,b)=>a.y-b.y)
 for(const item of list)item.draw(c)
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
