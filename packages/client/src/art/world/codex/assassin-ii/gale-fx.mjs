import feather from './feather.png?url'
import {clamp,THROW,CHANT} from './motion.mjs'
const TAU=Math.PI*2,ice='#64ffe8',violet='#cd86ff',mint='#efffff'
const line=(c,pts,color,width,close=false)=>{
 c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
 if(close)c.closePath()
 c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function shine(c,r,color){
 const f=c.createRadialGradient(0,0,1,0,0,r)
 f.addColorStop(0,'#fff');f.addColorStop(.22,color);f.addColorStop(1,color+'00')
 c.fillStyle=f;c.fillRect(-r,-r,2*r,2*r)
}
function gem(c,x,y,a,size,color){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
 c.beginPath();c.moveTo(-3,0);c.lineTo(0,-17);c.lineTo(3,0);c.lineTo(0,8);c.closePath()
 c.fillStyle=color;c.fill();line(c,[[0,-14],[0,4]],mint,1);c.restore()
}
// Keep the cage blades and server contact geometry at their original scale.
const threadScale=.70
const blade=new Image()
blade.src=feather
function knife(c,x,y,height=82,angle=.14,buried=.74){
 c.save();c.translate(x,y);c.rotate(angle)
 const w=height*2/3
 if(blade.naturalWidth)c.drawImage(blade,0,0,blade.naturalWidth,blade.naturalHeight*buried,-w/2,-height*buried,w,height*buried)
 else gem(c,0,-height*.4,Math.PI,height/28,ice)
 c.restore()
}
function plant(c,x,y,ms,calm){
 c.save();c.translate(x,y);c.scale(threadScale,threadScale)
 const u=clamp(ms/370),fall=clamp(ms/68)
 c.fillStyle='#150c24ac';c.beginPath();c.ellipse(0,1,23,5,0,0,TAU);c.fill()
 knife(c,0,0,100,.13+(calm?0:.14*Math.sin(u*22)*(1-u)**3),1-.26*fall)
 for(let j=0;j<9;j++){
   c.fillStyle=['#59372c','#98643a','#c99557'][j%3]
   c.beginPath();c.ellipse((j-4)*3,Math.sin(j*9),3,2.5,j*.7,0,TAU);c.fill()
 }
 if(u<1){
   c.globalAlpha*=1-u
   seal(c,.4,21+42*u,ice)
   if(!calm){
     shine(c,40,ice)
     for(let j=0;j<13;j++){
       const a=TAU*j/13
       gem(c,Math.cos(a)*u*45,Math.sin(a)*u*15-38*Math.sin(Math.PI*u),a+u,.55,j%3?ice:'#ad7f4c')
     }
   }
 }
 c.restore()
}
function castRing(c,u,ms,rad,col,calm){
 c.save()
 const a=calm?0:ms/480
 const size=rad*(.55+.45*Math.sin(Math.PI*u/2))
 c.save();c.scale(1,.43)
 const haze=c.createRadialGradient(0,0,0,0,0,size*1.26)
 haze.addColorStop(0,'#221c5480');haze.addColorStop(.71,col+'70');haze.addColorStop(1,col+'00')
 c.fillStyle=haze;c.fillRect(-2*size,-2*size,4*size,4*size)
 c.rotate(-a*.8)
 for(let i=0;i<2;i++){
   c.rotate(Math.PI/3)
   const points=[0,1,2].map(j=>[Math.cos(j*TAU/3)*size*.87,Math.sin(j*TAU/3)*size*.87])
   line(c,points,col,2,true)
 }
 c.restore()
 seal(c,a,size,col);seal(c,-a,size*.54,mint)
 if(!calm)for(let j=0;j<22;j++){
   const b=j*2.4+a,v=(ms/810+j*.31)%1
   c.save();c.globalAlpha*=Math.sin(v*Math.PI)*(.54+.46*u)
   const x=Math.cos(b)*size*(.9-.48*v),y=Math.sin(b)*size*.41-v*(52+65*u)
   line(c,[[x,y],[x+5,y+30]],col+'66',2)
   gem(c,x,y,.19,.42+.38*u,j%3?col:mint)
   c.restore()
 }
 c.restore()
}
function seal(c,a,size,col){
 c.save();c.scale(size,size*.43);c.rotate(a)
 for(const [r,w] of [[1,.026],[.86,.012]]){
   c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 for(let j=0;j<8;j++){
   c.rotate(TAU/8)
   line(c,[[.72,-.19],[1.06,0],[.72,.19],[.83,0]],j%2?col:mint,.024,true)
 }
 c.restore()
}
function slash(c,v,dir,calm){
 if(v<0||v>1)return
 c.save();c.translate(0,-36);c.scale(dir,1)
 c.globalAlpha*=clamp((1-v)*1.8)*clamp(v*10)*(calm?.7:1)
 c.rotate(-.38+v*.65)
 for(const [w,col] of [[32,'#310668c0'],[19,'#ae4cff'],[11,'#f0affe'],[5,'#ffffff']]){
   c.beginPath();c.moveTo(-113,-22)
   c.bezierCurveTo(-59,50,97,57,116,-28)
   c.bezierCurveTo(88,45-w,-54,53-w,-113,-22)
   c.fillStyle=col;c.fill()
 }
 if(!calm)for(let j=0;j<14;j++){
   const a=j*.43
   gem(c,Math.cos(a)*(58+71*v),Math.sin(a)*(29+40*v),a+1.45,.5+.6*v,j%2?violet:ice)
 }
 c.restore()
}
function tether(c,a,b,time,scale=1){
 line(c,[a,b],'#331475a0',10*scale)
 line(c,[a,b],violet,5*scale)
 line(c,[a,b],mint,1.6*scale)
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
 for(let j=0;j<4;j++){
   const u=(j*.25+time/530)%1
   gem(c,a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1]),angle+1.57,.7*scale,ice)
 }
}
export function draw(c,p,unit,calm,time,pose,shadow,thread,cage,buffed,sparks,casting){
 const rel=(q,dy=0)=>[(q.x-p.wx)/unit,(q.y-p.wy)/unit+dy]
 let dash=false
 if(shadow){
   const ms=time-shadow.time,[x,y]=rel(shadow.start),side=Math.cos(shadow.angle)<0?-1:1
   dash=ms<192&&!shadow.stopped
   c.save();c.translate(x,y);c.globalAlpha*=clamp((4000-ms)/470)
   const follow=shadow.strike?time-shadow.strike.time:Infinity
   if(ms<700||shadow.empowered&&ms<1010||follow<495){
     const w=follow<495?follow:ms<590?ms:ms-310
     c.save();c.globalAlpha*=.48
     c.fillStyle='#3d1967';c.beginPath();c.ellipse(0,0,93,38,0,0,TAU);c.fill();c.restore()
     seal(c,calm?0:w/400,87,violet)
   }else seal(c,calm?0:ms/1500,34,violet)
   const hit=shadow.strike?follow+150:shadow.empowered&&ms>=470?ms-310:ms
   const swing=hit>=100&&hit<=537
   c.save()
   c.globalAlpha*=swing?.98:ms<720?.84:.57
   c.filter='grayscale(1) brightness(.8) sepia(1) saturate(5) hue-rotate(217deg)'
   c.shadowColor='#b460ff';c.shadowBlur=calm?0:6
   pose(swing?130+(hit-100)*1.12:0,0,0,shadow.strike?.side??(hit===ms?side:-side),swing)
   c.restore()
   if(!calm)for(let j=0;j<6;j++){
     const u=(ms/870+j/6)%1
     gem(c,Math.sin(j*14+u*3)*39,-94*u,-.3,.66*Math.sin(u*Math.PI),violet)
   }
   if(shadow.strike)slash(c,(follow-68)/395,shadow.strike.side,calm)
   slash(c,(ms-218)/395,side,calm)
   if(shadow.empowered)slash(c,(ms-528)/430,-side,calm)
   c.restore()
   if(ms<400&&!calm){
     c.save();c.globalAlpha*=.7*clamp((400-ms)/260)
     for(let j=0;j<3;j++)line(c,[[x,y-18-j*14],[0,-24-j*14]],j===1?violet:'#edcfff',3-j)
     c.restore()
   }
   if(dash)pose(60+ms*1.64,0,0,side)
 }
 if(casting){
   const ms=time-casting.time,u=clamp(ms/casting.duration)
   const side=Math.cos(casting.angle)<0?-1:1,throwing=casting.skill===2
   const col=casting.skill===7?violet:ice
   if(!throwing)castRing(c,u,ms,78,col,calm)
   pose(u*390,0,0,side,false,throwing?'throw':'chant')
   if(!throwing){
     c.fillStyle='#1b163e';c.fillRect(-34,32,68,6)
     c.fillStyle=col;c.fillRect(-33,33,66*u,4)
     gem(c,-33+66*u,35,0,.38,mint)
   }
 }
 if(thread){
   const age=time-thread.time-THROW,a=rel(thread.anchor)
   c.save();c.globalAlpha*=clamp((2250-age)/260)
   if(age<0){
     const u=1+age/275,dir=Math.cos(thread.angle)<0?-1:1
     const arc=v=>[32*dir*(1-v)+a[0]*v,-58*(1-v)+a[1]*v-66*Math.sin(v*Math.PI)]
     if(u>=0){
       if(!calm){
         const tail=Array.from({length:10},(_,i)=>arc(Math.max(0,u-i*.035)))
         line(c,tail,'#37128dbb',11);line(c,tail,ice,5);line(c,tail,mint,2)
       }
       const [x,y]=arc(u)
       c.translate(x,y-40*u*threadScale)
       c.scale(threadScale,threadScale)
       c.rotate(calm?0:dir*(u-1)*TAU)
       knife(c,0,40,80,.13,1)
     }
   }else{
     tether(c,[a[0]+4*threadScale,a[1]-32*threadScale],[0,-35],calm?0:time,thread.empowered&&age>1920?2:1)
     plant(c,...a,age,calm)
   }
   if(thread.empowered&&age>1940)slash(c,(age-1940)/330,1,calm)
   c.restore()
 }
 if(cage){
   const age=time-cage.time-CHANT,t=clamp((age-560)/260),v=clamp((age-795)/550)
   const verts=cage.poly.map(q=>rel(q))
   const x=p.wx-cage.start.x,y=p.wy-cage.start.y,k=Math.max(1,Math.hypot(x,y)/155)*unit
   verts[0][0]+=x/k;verts[0][1]+=y/k
   const center=[0,1].map(i=>verts.reduce((a,q)=>a+q[i]/3,0))
   c.save();c.translate(...center)
   if(age<0){
     const u=clamp(1+age/CHANT)
     castRing(c,u,age+CHANT,154/unit,violet,calm)
     c.globalAlpha*=u
     const points=verts.map(([x,y])=>[(x-center[0])*u,(y-center[1])*u])
     line(c,points,'#eacaff',2,true)
     for(const [x,y] of points)gem(c,x,y,Math.PI,1.4,violet)
   }else if(age<830){
     const pts=verts.map(([x,y])=>[(x-center[0])*(1-.9*t*t),(y-center[1])*(1-.9*t*t)])
     c.fillStyle='#43176c50';line(c,pts,'#24205e',7,true);c.fill()
     for(let j=0;j<3;j++){
       const a=pts[j],b=pts[(j+1)%3]
       tether(c,a,b,calm?0:time)
       const drop=clamp(age/210)
       knife(c,a[0],a[1]-95*(1-drop*drop),82,.09,1-.26*clamp((age-210)/48))
       if(!calm)line(c,[a,[a[0],a[1]-94]],'#dfa4ffae',3)
     }
     seal(c,calm?0:time/255,83*(1-t*.7),ice)
   }
   if(age>740){
     c.globalAlpha*=1-v
     shine(c,calm?47:134,violet)
     for(let j=0;j<(calm?6:cage.empowered?28:15);j++){
       const a=j*2.4,r=(j%2?138:196)*Math.sqrt(v)
       gem(c,r*Math.cos(a),r*Math.sin(a)*.76,a+1.57,2*(1-v)+.42,j%3?violet:ice)
     }
     slash(c,clamp((age-740)/505),1,calm)
     if(cage.empowered)slash(c,(age-867)/492,-1,calm)
   }
   c.restore()
 }
 if(buffed){
   c.save();c.globalAlpha*=.85
   for(let j=0;j<3;j++){
     const a=(calm?0:time/258)+j*TAU/3
     gem(c,Math.cos(a)*52,-39+Math.sin(a)*23,a+.9,.91,j%2?violet:ice)
   }
   c.restore()
 }
 for(const fx of sparks){
   const v=clamp((time-fx.start)/650),col=fx.i===1||fx.i===7||fx.kind===5?violet:ice
   c.save();c.translate(...rel(fx));c.globalAlpha*=1-v
   if(fx.kind===3)seal(c,v*1.72,47+29*v,ice)
   c.translate(0,-24)
   shine(c,fx.kind?42:25,col)
   if(fx.split)for(const sign of [-1,1]){
     c.save();c.translate(sign*25*v,-37-24*v);c.scale(sign,1);c.rotate(.7*v)
     c.fillStyle='#f4eaff';c.strokeStyle='#4c236d';c.lineWidth=2
     c.beginPath();c.moveTo(0,-8);c.lineTo(22,-25);c.quadraticCurveTo(28,8,0,19)
     c.lineTo(5,6);c.lineTo(0,-1);c.closePath();c.fill();c.stroke()
     line(c,[[4,-4],[14,-8],[18,-16]],'#e84973',3)
     line(c,[[6,3],[16,-1]],'#361843',4);c.restore()
   }
   if(!calm)for(let j=0;j<9;j++){
     const a=j*TAU/9
     if(fx.kind===3||fx.kind===6)gem(c,Math.cos(a)*44,-100*v+Math.sin(a)*22,0,1.15,col)
     else gem(c,Math.cos(a)*v*53,Math.sin(a)*v*51,a+1.5,.9,col)
   }
   c.restore()
 }
 return dash||!!casting
}
