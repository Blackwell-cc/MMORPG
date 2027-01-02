// All coordinates relative to the feet, in the same space as the depth-sorted rig.
const tau=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),ink='#20162d'
const cache=new Map()
function path(c,d,color,stroke=ink,w=2){
 let p=cache.get(d)
 if(!p){p=new Path2D(d);cache.set(d,p)}
 if(color){c.fillStyle=color;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
}
function circle(c,x,y,r,fill,stroke,width=1){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function glow(c,x,y,r,center,edge){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,center);g.addColorStop(.52,edge);g.addColorStop(1,'#5910df00')
 circle(c,x,y,r,g)
}
function shade(c,y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 return g
}
export function portal(c,x,y,t,r,calm){
 const main=r>50,duration=main?1.56:1.01
 if(t<0||t>duration)return
 const alpha=clamp(t*7)*clamp((duration-t)*2.65)
 c.save();c.translate(x,y);c.globalAlpha=alpha
 c.save()
 const k=r/100*(calm?1:1-Math.pow(1-clamp(t*4.2),3))
 c.scale(k,k*.54)
 c.rotate(calm?0:t*(main?.64:-1.5))
 glow(c,0,0,130,'#080511','#18052fe8')
 circle(c,0,0,94,'#10041dba','#8d2afa',5)
 c.lineJoin='round'
 c.shadowColor='#b42aff';c.shadowBlur=calm?0:7
 for(const radius of [94,77,71,39])circle(c,0,0,radius,null,'#efcaff',main?1.45:3)
 for(let i=0;i<8;i++){
  c.rotate(tau/8)
  path(c,'M0 -71L50 50L-71 0',null,'#ac69ff',1.6)
  path(c,'M0 -105L6 -94L0 -81L-6 -94Z','#7121c7','#f3d8ff',2)
  if(main)path(c,'M11 -90L18 -86L12 -81L17 -79M22 -87L22 -78L29 -82L29 -76M32 -83L33 -76',null,'#ecc9ff',1.8)
 }
 c.rotate(calm?0:-2*t)
 for(let i=0;i<4;i++){
  c.rotate(tau/4)
  path(c,'M-48 -91Q-10 -118 48 -94Q-5 -110 -48 -91','#d6a4ff',null)
 }
 c.restore()
 if(!calm){
  const height=main?115:75
  for(let i=0;i<24;i++){
   const angle=i*2.4+t*.46,z=(t*(1+i%4*.25)+i*.37)%1
   const dx=Math.cos(angle)*r*.88,dy=Math.sin(angle)*r*.46
   c.globalAlpha=alpha*Math.sin(z*Math.PI)
   const top=dy-z*height
   if(i%3===0){
    c.fillStyle=shade(c,top,dy-top,'#8f25ff00','#b860ff66','#e3abff')
    c.beginPath();c.moveTo(dx-4,dy);c.lineTo(dx+2,top);c.lineTo(dx+4,dy);c.fill()
   }
   glow(c,dx,top,7,'#eccaff','#9c36fa55')
   circle(c,dx,top,i%2?1.4:1,'#fff8ff')
  }
  if(!main)for(let i=0;i<10;i++){
   const a=i*2.4,z=clamp((t-.12)*1.5)
   c.globalAlpha=alpha*(1-z)
   c.save();c.translate(Math.cos(a)*(12+30*z),Math.sin(a)*16-34*z*(1-z)*(2+i%3));c.rotate(a+t*8)
   path(c,'M-3 -3L3 -2L4 1L-1 4L-4 1Z','#6c505f',ink,1)
   c.restore()
  }
 }
 c.restore()
}
// Authored joint positions in demo units. The four original ImageGen cutouts
// keep their proportions. All articulation happens around joints.
import sheet from './skeleton-b.png?url'
const art=new Image()
art.src=sheet
const parts={
 head:[89,66,465,447,305,486],
 chest:[792,54,305,548,939,365],
 blade:[219,663,193,552,319,1092],
 boot:[756,801,349,308,890,1090]
}
function piece(c,part,x,y,height,angle=0){
 // (G18.169) The page opens without this picture; the soldier appears once it has arrived.
 if(!art.naturalWidth)return
 const [sx,sy,w,h,ax,ay]=part,k=height/h
 c.save()
 c.translate(x,y);c.rotate(angle)
 c.drawImage(art,sx,sy,w,h,(sx-ax)*k,(sy-ay)*k,w*k,h*k)
 c.restore()
}
function joint(c,x,y,endX,endY,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(endX,endY)
 c.lineWidth=width+3;c.strokeStyle='#251729';c.stroke()
 c.lineWidth=width;c.strokeStyle='#c2a58c';c.stroke()
 c.lineWidth=width*.46;c.strokeStyle='#fff4db';c.stroke()
}
const ease=t=>{const x=clamp(t);return x*x*(3-2*x)}
export function soldier(c,x,y,now,u,calm){
 const t=(now-u.born)/1000,up=1-Math.pow(1-clamp(t/.55),2)
 const age=u.swing!=null?(now-u.swing)/1000:2
 const wind=ease(age/.145)-ease((age-.145)/.1)
 const slash=ease((age-.14)/.125)-ease((age-.29)/.225)
 const stride=u.walk&&!calm?Math.sin(u.step/14):0
 const bob=calm?0:Math.abs(stride)*2.2+Math.sin(now*.004+u.id)*.72
 const recoil=clamp(1-(now-(u.hurt??-1000))/165)
 c.save();c.translate(x,y)
 c.globalAlpha*=clamp((u.until-now)/550)
 c.save();c.scale(1,.34);circle(c,0,0,22.5,'#190d245e');c.restore()
 if(up<1){c.beginPath();c.rect(-90,-135,180,138);c.clip()}
 c.translate(0,(1-up)*88)
 const scale=.91*.9
 c.scale(u.face*scale,scale)
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.lineJoin=c.lineCap='round'
 const hip=slash*4-wind*2
 for(const side of [1,-1]){
  const foot=side*(10+stride*10+slash*3)
  const lift=Math.min(0,stride*side*8)
  const knee=(foot+side*8+hip)/2+3-lift*.42
  joint(c,hip+side*8,-27-bob,knee,-17+lift,6)
  joint(c,knee,-17+lift,foot,-9+lift,5)
  piece(c,parts.boot,foot,lift,14.5,-lift*.023*side)
 }
 c.translate(hip,-25-bob)
 c.rotate(.16*slash-.09*wind-.16*recoil+.055*Math.abs(stride))
 const fistX=22-wind*8+slash*9+stride*3,fistY=-6-wind*21+slash*3-stride*4
 joint(c,8,-13,17,-6-12*wind,4)
 joint(c,17,-6-12*wind,fistX,fistY,4.5)
 const elbow=-19+stride*3-slash*3
 joint(c,-7,-13,elbow,-3,5)
 joint(c,elbow,-3,elbow+1,4-4*slash,5)
 circle(c,elbow+1,4-4*slash,5.1,'#dfbb94',ink,1.8)
 c.save();c.translate(elbow+1,3-4*slash);path(c,'M-5 0L0 3L5 0',null,'#936449',1.3);c.restore()
 piece(c,parts.chest,0,0,40)
 piece(c,parts.head,1,-18,41,.05*slash-.075*wind)
 piece(c,parts.blade,fistX,fistY,42,.94-1.22*wind+1.13*slash)
 if(age>.16&&age<.408){
  c.globalAlpha*=Math.sin(Math.PI*(age-.16)/.248)
  c.shadowColor='#ac35ff';c.shadowBlur=calm?0:7
  path(c,'M15 -57Q97 -22 38 17Q87 -22 15 -57','#b356ff','#f7dbff',1.2)
  path(c,'M33 -46Q90 -17 44 15Q84 -19 33 -46','#fff',null)
 }
 c.restore()
 if(up>=1){
  c.save();c.translate(x,y+5)
  c.fillStyle='#271432';c.fillRect(-15,0,30,5)
  c.fillStyle=now-u.hurt<200?'#ff726d':'#cb95ff';c.fillRect(-14,1,28*u.hp/u.max,3);c.restore()
 }
}
