import {actor} from '../mage-folio/rig.mjs'
import {charge,comet,impact} from '../mage-prism/fx.mjs'
import {aim,destination,arrive} from '../mage-prism/motion.mjs'
import {draw as monster} from '../meadow-motion-v2/glade.mjs'
import {YOUNGLEAF_LOOKS} from '../../packages/client/src/art/world/youngleaf-look.ts'
import {map,scale,range,release} from './field.mjs'

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
export async function loadImages(){
 const img={}
 await Promise.all(Object.entries({face:'face.png',parts:'parts.png',shield:'shield.png',
   shadow:'shadow.png',leaf:'art/youngleaf/concepts.png',mini:'art/v71/map/meadow-01.webp'
 }).map(async ([key,url])=>{
   const pic=new Image();pic.src=globalThis.mageURL?.(url)??url;await pic.decode();img[key]=pic
 }))
 img.cells=['leaf-slime','puffcap'].map(key=>{
   const look=YOUNGLEAF_LOOKS[key],cell=document.createElement('canvas')
   cell.width=cell.height=512
   cell.getContext('2d').drawImage(img.leaf,look.cell*512,0,512,512,0,0,512,512)
   return {look,cell}
 })
 return img
}
export function portrait(c,img,kit){
 c.clearRect(0,0,156,156)
 actor(c,img,'mage',kit,{mode:'idle',ms:0},72,310,.71,1)
}
function ring(c,x,y,w,h,color,thickness=3){
 c.save();c.strokeStyle=color;c.lineWidth=thickness
 c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.stroke();c.restore()
}
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}
function drawTarget(c,img,t,s){
 const {look,cell}=img.cells[t.kind], [ax,ay,height]=look.anchor
 const factor=448*scale*look.heightVsWarrior/height
 const hurt=(s.time-t.hurt)/310
 c.save();c.translate(t.x,t.y)
 c.fillStyle='#2c301e55';c.beginPath();c.ellipse(0,0,t.radius+5,9,0,0,Math.PI*2);c.fill()
 c.scale(t.x<s.hero.x?-factor:factor,factor);c.translate(-ax,-ay)
 monster(c,cell,look.key,hurt<1?'hurt':'idle',hurt<1?hurt:(s.time/1520+t.x*.001)%1)
 c.restore()
}
function effects(c,s,fx){
 for(const b of s.shots){
   if(!fx){dot(c,b.x,b.y,5,'#f4ffcd');continue}
   c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx)-aim);c.scale(scale,scale)
   comet(c,{x:0,y:0},release+b.d/scale/1.94,calm);c.restore()
 }
 if(fx)for(const pop of s.pops){
   c.save();c.translate(pop.x,pop.y);c.scale(scale,scale);c.translate(-destination.x,-destination.y)
   impact(c,arrive+s.time-pop.at,calm);c.restore()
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
 const focus=s.cast?s.select(s.cast.to):ui.point&&s.select(ui.point)
 for(const t of s.targets){
   if(t.x<v.x-90||t.x>v.right+90||t.y<v.y-20||t.y>v.bottom+120)continue
   if(t===focus||t===s.summon){
     ring(c,t.x,t.y,t.radius+9,13,t===focus?'#fff6bc':'#b0f8e3')
     ring(c,t.x,t.y,t.radius+12,16,'#634930aa',1.4)
   }
   list.push({y:t.y,draw:ctx=>drawTarget(ctx,img,t,s)})
 }
 list.push({y:h.y,draw(ctx){
   const p=s.pose,r=actor(ctx,img,'mage',s.kit,p,h.x,h.y,scale,h.side)
   if(s.cast&&s.staff&&ui.fx){
     ctx.save();ctx.translate(h.x,h.y);ctx.scale(scale*h.side,scale)
     charge(ctx,r,p.ms,calm);ctx.restore()
   }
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
   for(const t of s.targets)dot(mini,t.x*m,t.y*m,3.5,'#ffba66')
   dot(mini,h.x*m,h.y*m,9,'#132c33');dot(mini,h.x*m,h.y*m,6,'#6ffff1')
 }
}
