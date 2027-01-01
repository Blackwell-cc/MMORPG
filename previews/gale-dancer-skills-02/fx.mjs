import {clamp} from './rules.mjs'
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
function knife(c,x,y){
 c.save();c.translate(x,y);c.rotate(.17)
 c.fillStyle='#321953';c.strokeStyle=ice;c.lineWidth=1.6
 c.beginPath();c.moveTo(0,14);c.lineTo(-8,-11);c.lineTo(-5,-23);c.lineTo(6,-23);c.lineTo(9,-12);c.closePath()
 c.fill();c.stroke()
 line(c,[[0,-39],[0,-22]],'#5a235a',6)
 line(c,[[0,-39],[0,-22]],violet,2)
 line(c,[[-13,-27],[-7,-22],[7,-22],[13,-27]],mint,2.7)
 gem(c,0,-10,.03,1,ice);gem(c,0,-39,.05,.38,violet)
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
export function draw(c,p,unit,calm,time,pose,shadow,thread,cage,buffed,sparks){
 const rel=(q,dy=0)=>[(q.x-p.wx)/unit,(q.y-p.wy)/unit+dy]
 let dash=false
 if(shadow){
   const ms=time-shadow.time,[x,y]=rel(shadow.start),side=Math.cos(shadow.angle)<0?-1:1
   dash=ms<192&&!shadow.stopped
   c.save();c.translate(x,y);c.globalAlpha*=clamp((4000-ms)/470)
   if(ms<700||shadow.empowered&&ms<1010){
     const w=ms<590?ms:ms-310
     c.save();c.globalAlpha*=.48
     c.fillStyle='#3d1967';c.beginPath();c.ellipse(0,0,93,38,0,0,TAU);c.fill();c.restore()
     seal(c,calm?0:w/400,87,violet)
   }else seal(c,calm?0:ms/1500,34,violet)
   const hit=shadow.empowered&&ms>=470?ms-310:ms
   const swing=hit>=100&&hit<=537
   c.save()
   c.globalAlpha*=swing?.98:ms<720?.84:.57
   c.filter='grayscale(1) brightness(.8) sepia(1) saturate(5) hue-rotate(217deg)'
   c.shadowColor='#b460ff';c.shadowBlur=calm?0:6
   pose(swing?130+(hit-100)*1.12:0,0,0,hit===ms?side:-side,swing)
   c.restore()
   if(!calm)for(let j=0;j<6;j++){
     const u=(ms/870+j/6)%1
     gem(c,Math.sin(j*14+u*3)*39,-94*u,-.3,.66*Math.sin(u*Math.PI),violet)
   }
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
 if(thread){
   const age=time-thread.time,a=rel(thread.anchor,-22)
   c.save();c.globalAlpha*=clamp((2250-age)/260)
   tether(c,a,[0,-35],calm?0:time,thread.empowered&&age>1920?2:1)
   knife(c,...a)
   if(thread.empowered&&age>1940)slash(c,(age-1940)/330,1,calm)
   c.restore()
 }
 if(cage){
   const age=time-cage.time,t=clamp((age-560)/260),v=clamp((age-795)/550)
   const verts=cage.poly.map(q=>rel(q))
   const x=p.wx-cage.start.x,y=p.wy-cage.start.y,k=Math.max(1,Math.hypot(x,y)/155)*unit
   verts[0][0]+=x/k;verts[0][1]+=y/k
   const center=[0,1].map(i=>verts.reduce((a,q)=>a+q[i]/3,0))
   c.save();c.translate(...center)
   if(age<830){
     const pts=verts.map(([x,y])=>[(x-center[0])*(1-.9*t*t),(y-center[1])*(1-.9*t*t)])
     c.fillStyle='#43176c50';line(c,pts,'#24205e',7,true);c.fill()
     for(let j=0;j<3;j++){
       const a=pts[j],b=pts[(j+1)%3]
       tether(c,a,b,calm?0:time)
       knife(c,a[0],a[1]-5-80*(1-clamp(age/205)))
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
 return dash
}
