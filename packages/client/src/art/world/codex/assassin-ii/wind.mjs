import {at,clamp,flight,prep} from './motion.mjs'
const tau=2*Math.PI
function feather(c,x,y,a,k){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
 const g=c.createLinearGradient(-14,0,17,2)
 g.addColorStop(0,'#008ebb');g.addColorStop(.5,'#3fffe4');g.addColorStop(1,'#efffff')
 c.beginPath();c.moveTo(-13,4);c.quadraticCurveTo(-11,0,-8,-2);c.lineTo(-5,-1);c.lineTo(-7,-3)
 c.bezierCurveTo(0,-10,11,-5,18,-8);c.quadraticCurveTo(10,1,3,2);c.lineTo(5,-1);c.quadraticCurveTo(-3,6,-13,4)
 c.fillStyle=g;c.fill();c.strokeStyle='#d0fffe';c.lineWidth=.7;c.stroke()
 c.beginPath();c.moveTo(-17,8);c.quadraticCurveTo(-7,-2,14,-6);c.lineWidth=1.2;c.stroke()
 c.restore()
}
function blade(c,x,y,a,r,width){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r*.6)
 for(const [fill,n] of [['#00afcc77',2],['#26ffe1',1],['#fff',.48]]){
   c.beginPath();c.moveTo(-.84,.6);c.bezierCurveTo(.65,1.3,1.65,-.4,.45,-1)
   c.bezierCurveTo(1.65-width*n,-.4,.65-width*n,1.3-width*n,-.84,.6)
   c.fillStyle=fill;c.fill()
 }
 c.restore()
}
export function wind(c,unit,p,cast,ms,calm,pose,impacts,time,full,diving){
 const rel=q=>[(q.x-p.wx)/unit,(q.y-p.wy)/unit]
 if(cast){
   const path=cast.path,t=clamp((ms-prep)/flight),dir=path.side
   const pos=u=>rel(at(path,u)),[ox,oy]=pos(0)
   const fade=clamp((670-ms)/370),angle=Math.atan2(path.dy,path.dx)
   if(!calm&&ms<400){
     c.save();c.translate(ox,oy);c.scale(1,.42);c.rotate(ms*.005*dir);c.globalAlpha*=clamp((400-ms)/180)
     const r=31+17*clamp(ms/90)
     c.strokeStyle='#74ffeb';c.lineWidth=1.7
     for(const radius of [r,r*.8]){c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()}
     for(let i=0;i<8;i++){c.rotate(tau/8);c.fillStyle='#e3ffff';c.beginPath();c.moveTo(r-13,0);c.lineTo(r+7,-4);c.lineTo(r,4);c.fill()}
     c.restore()
   }
   if(!calm&&diving){
     for(const delay of [108,59]){
       if(ms<prep+delay)continue
       const [x,y]=pos((ms-delay-prep)/flight)
       c.save();c.globalAlpha*=.29*(1-delay/175)*clamp((390-ms)/100)
       pose(ms-delay,x,y);c.restore()
     }
   }
   if(t&&fade){
     c.save();c.globalAlpha*=fade*(calm?.55:1);c.lineCap='round'
     for(const lane of [-1,1]){
       for(const [size,color] of [[19,'#0096ce39'],[10,'#21e5ce88'],[5,'#66fff2'],[1.8,'#fff']]){
         c.beginPath()
         for(let i=0;i<=32;i++){
           const u=t*i/32, [x,y]=pos(u)
           const spread=Math.sin(Math.PI*u)
           const sx=x-Math.sin(angle)*lane*spread*15,sy=y-31-spread*(14+lane*19)
           if(!i)c.moveTo(sx,sy);else c.lineTo(sx,sy)
         }
         c.strokeStyle=color;c.lineWidth=size;c.stroke()
       }
     }
     c.restore()
   }
   if(!calm)for(let i=0;i<17;i++){
     const u=(i*.618)%1,v=(ms-prep-flight*u)/(580+90*(i%3))
     if(v<0||v>=1)continue
     const [x,y]=pos(u),a=i*2.38
     c.save();c.globalAlpha*=Math.sin(Math.PI*Math.sqrt(v))
     feather(c,x+Math.cos(a)*(19+47*v),y-30+Math.sin(a)*(23+52*v)-70*v+58*v*v,a+v*dir*3,.47+.22*(i%4))
     c.restore()
   }
   if(diving)pose(ms,0,0)
   if(t&&ms<460){
     c.save();c.globalAlpha*=clamp((460-ms)/175)*(calm?.46:1)
     blade(c,0,-35,angle+dir*(t*3.8-2.1),75,.24)
     if(!calm)blade(c,0,-34,angle+dir*(t*3.8-2.65),61,.18)
     c.restore()
   }
 }
 for(const m of impacts){
   const [x,y]=rel(m),v=(time-m.start)/510
   if(v<0||v>=1)continue
   c.save();c.translate(x,y-26);c.globalAlpha*=1-v
   const r=14+38*Math.sqrt(v)
   const g=c.createRadialGradient(0,0,1,0,0,r)
   g.addColorStop(0,'white');g.addColorStop(.28,'#73ffe3ac');g.addColorStop(1,'#03bec500')
   c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
   for(let j=0;j<(calm?4:9);j++){
     c.rotate(tau/(calm?4:9))
     const l=(j%2?.62:1)*r
     c.beginPath();c.moveTo(l*.24,0);c.lineTo(l,-2);c.lineTo(l*1.45,0);c.lineTo(l,2)
     c.fillStyle=j%2?'#51ffe3':'#fff';c.fill()
   }
   c.restore()
 }
 if(full)for(let i=-1;i<=1;i++)feather(c,i*17,-110+5*Math.abs(i)+(calm?0:3*Math.sin(time/170+i)),i*.63-1.2,.69)
}
