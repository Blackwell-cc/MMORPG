// Distances are in rig units, timing follows the approved attack clocks.
// Coordinates in this module are mirrored once, around the centre of the lane.
export const caster=-239, target=373, contact=655, cancelAt=250
const pi=Math.PI,tau=2*pi,clamp=t=>Math.min(1,Math.max(0,t))
const out=t=>1-(1-clamp(t))**3
export function poseTime(ms,scenario){
 if(scenario!=='cancel'||ms<cancelAt)return ms
 const t=clamp((ms-cancelAt)/235)
 return cancelAt*(1-t*t*(3-2*t))
}
export function flight(id,shot,t){
 const u=clamp((t-shot.release)/(contact-shot.release))
 // The curse bends up before diving. A miss clears the target and fades in the air.
 const x=shot.x+(target-shot.x)*u
 const y=shot.y+((shot.miss?-302:-84)-shot.y)*u-(id?83:18)*4*u*(1-u)
 return {x,y,u}
}
function at(c,x,y,rotation,draw){
 c.save();c.translate(x,y);c.rotate(rotation);draw();c.restore()
}
function path(c,d,fill,line,width=2){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
}
function halo(c,x,y,r,rgb,alpha=1){
 if(r<=0||alpha<=0)return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [s,a] of [[0,1],[.24,.69],[.59,.21],[1,0]])g.addColorStop(s,'rgba('+rgb+','+a*alpha+')')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function ring(c,r,color,w=2,start=0,len=tau){
 c.beginPath();c.arc(0,0,r,start,start+len);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function star(c,h,w,color){
 c.save();c.scale(w,h)
 path(c,'M0 -1 Q.04 -.06 1 0 Q.04 .06 0 1 Q-.04 .06 -1 0 Q-.04 -.06 0 -1Z',color)
 c.restore()
}
function rays(c,h,w,color){
 // A narrow flare leaves the target and seal readable beneath it.
 star(c,h,w*.17,color)
 star(c,h*.13,w,color)
}
function feather(c,k){
 c.scale(k,k)
 path(c,'M0 0 Q-10 -26 -47 -24 L-35 -18 L-45 -19 Q-37 -12 -26 -10 L-32 -9 Q-21 -3 0 0Z','#fffce2','#ffd669',1.3)
 path(c,'M0 0 Q-14 -10 -37 -20',null,'#f6bf49',1.6)
}
function sun(c,k,spin){
 c.save();c.scale(k,k)
 ring(c,47,'#ffbd3a',3);ring(c,51,'#fffaba',1.5)
 for(let j=0;j<12;j++)at(c,0,0,spin+j*pi/6,()=>{
  ring(c,58,'#ffed99',2,-.16,.32)
  if(j%3===0)path(c,'M-7 -49 L0 -79 7 -49 0 -36Z','#fffbd1','#f4a31f',2)
  else path(c,'M-3 -53 L0 -64 3 -53 0 -48Z','#fff6a4')
 })
 c.restore()
}
function eye(c,k){
 c.save();c.scale(k,k)
 path(c,'M-41 0 Q-6 -40 41 0 Q6 40 -41 0Z','#1c071d','#ff3359',4)
 path(c,'M-32 0 Q-4 -28 32 0 Q4 28 -32 0Z','#ff1345','#ff9470',2)
 path(c,'M0 -15 L7 0 0 15 -7 0Z','#fffad7')
 c.restore()
}
function link(c,x,y,a,k){
 at(c,x,y,a,()=>{
  c.scale(1,k)
  const d='M-7 -5H7 A5 5 0 0 1 7 5H-7 A5 5 0 0 1 -7 -5Z'
  path(c,d,null,'#210e29',7);path(c,d,null,'#fa3763',3)
  path(c,'M-7 -5H6',null,'#ffd6b6',1.6)
 })
}
function charge(c,id,ms,release,p,cancel){
 const fall=cancel?1-clamp((ms-cancelAt)/100):1
 const t=clamp((ms-release+235)/235)
 if(!t||!fall)return
 at(c,p.x,p.y,0,()=>{
  c.globalAlpha*=fall*t
  halo(c,0,0,56+37*t,id?'252,8,53':'255,188,32',.89)
  for(let j=0;j<8;j++){
   const u=(j*.371+t*1.5)%1,r=15+(1-u)*62
   at(c,0,0,j*2.4+(id?-t:t)*1.2,()=>at(c,0,-r,.1,()=>{
    c.globalAlpha*=Math.sin(u*pi)
    star(c,11,5,id?'#ff547d':'#fffcc4')
   }))
  }
  if(id){
   ring(c,26+8*t,'#ff3955',2,ms*.02,4)
   eye(c,.28+.33*t)
  }else{
   sun(c,.24+.37*t,t)
   star(c,23+16*t,23+24*t,'#fffee2')
  }
 })
}
function muzzle(c,id,age){
 const t=age/208
 if(t<0||t>=1)return
 c.save();c.globalAlpha*=(1-t)**1.4
 halo(c,0,0,109,id?'249,10,42':'255,177,0')
 if(!id){
  sun(c,.73+.68*out(t),.2+t*.55)
  for(const side of [-1,1])for(let j=0;j<3;j++)at(c,0,side*8,side*(.66-j*.34+t*.29),()=>{
   c.scale(1,side);feather(c,1.87-.31*j)
  })
  rays(c,108,153,'#fffff5')
 }else{
  for(let j=0;j<6;j++)at(c,0,0,j*pi/3+t*.9,()=>{
   c.translate(0,-15-45*out(t))
   path(c,'M-20 4 Q5 -21 34 -9 Q5 -11 0 6Z','#380625','#ff2b4f',2.6)
  })
  eye(c,1.14)
 }
 c.restore()
}
function bolt(c,id,shot,time,track=flight){
 const {x,y,u}=track(id,shot,time)
 const age=time-shot.release
 const opacity=shot.miss?clamp((1.06-u)*5):1
 c.save();c.globalAlpha*=opacity
 // Each ribbon samples the projectile's past path, never the moving hand.
 for(let j=-1;j<=1;j++){
  const pts=[]
  for(let k=0;k<=20;k++){
   const v=k/20,q=track(id,shot,time-v*Math.min(163,age))
   const off=j*Math.sin(v*7-time*.018)*(id?28:16)*Math.sin(v*pi)
   pts.push([q.x,q.y+off,(1-v)*(j?4:id?16:10)])
  }
  const ribbon=new Path2D()
  for(const [px,py,r] of pts)ribbon.lineTo(px,py+r)
  for(const [px,py,r] of pts.reverse())ribbon.lineTo(px,py-r)
  const g=c.createLinearGradient(pts[0][0]-.1,0,x,0)
  g.addColorStop(0,id?'#90023300':'#f4bd2400')
  g.addColorStop(.48,id?(j?'#eb0c58a0':'#230721dc'):(j?'#ffc038bb':'#fff7beea'))
  g.addColorStop(1,id?(j?'#ff1e52':'#2d0425'):(j?'#ffbd26':'#fffac4'))
  c.fillStyle=g;c.fill(ribbon)
 }
 at(c,x,y,0,()=>{
  halo(c,0,0,94,id?'240,7,70':'255,173,22',.92)
  if(id){
   for(let j=0;j<3;j++)at(c,0,0,j*tau/3-time*.012,()=>{
    path(c,'M-50 -5 Q-35 -52 15 -38 L-6 -29 Q-33 -32 -50 -5Z','#260822','#ff2159',2.5)
   })
   eye(c,.95)
  }else{
   for(const side of [-1,1])for(let j=0;j<3;j++)at(c,-4,0,side*(.22-j*.19+.18*Math.cos(time*.035)),()=>{
    c.scale(1,side);feather(c,1.75-.28*j)
   })
   star(c,37,68,'#fffedf')
   path(c,'M-17 0L0 -11 32 0 0 11Z','#ccfcff','#fff',3)
  }
 })
 c.restore()
}
function dawnImpact(c,t){
 const fade=1-t,spread=out(t)
 halo(c,0,0,181*fade+32,'255,167,21',.91)
 c.save();c.globalAlpha*=fade
 sun(c,.6+1.24*spread,t*.43)
 for(let j=0;j<9;j++){
  const a=(j+.54)*tau/9,r=32+(80+36*Math.cos(5*j))*spread
  at(c,Math.cos(a)*r,Math.sin(a)*r*.8+18*t*t,a+2.5+t*2,()=>feather(c,(1.4-.3*t)*(j%2?.74:1)))
 }
 for(let j=0;j<14;j++){
  const a=2.4*j,r=48+spread*(65+j%4*18)
  at(c,Math.cos(a)*r,Math.sin(a)*r,0,()=>star(c,18*fade,11*fade,'#fffbac'))
 }
 c.globalAlpha*=clamp(1.6-t*3)
 halo(c,0,0,90,'255,250,174')
 c.translate(0,-27)
 rays(c,204,166,'#ffbc24')
 rays(c,186,147,'#fffbe4')
 star(c,62,45,'#fff')
 at(c,0,0,.785,()=>rays(c,112,112,'#fffac8'))
 c.restore()
}
function duskImpact(c,t){
 const snap=clamp(t/.21),burst=out((t-.24)/.76)
 halo(c,0,0,166,'250,0,56',1-t)
 c.save();c.globalAlpha*=1-t*t
 for(let j=0;j<2;j++)at(c,0,0,j?-.7:.7,()=>{
  for(let k=-6;k<=6;k++){
   const side=Math.sign(k)
   link(c,k*19+side*(burst*85),side*((1-snap)*64+burst*19*Math.sin(k*14)),burst*k,k%2?.45:1)
  }
 })
 for(let j=0;j<12;j++)at(c,0,0,j*tau/12+.6*t,()=>{
  const r=34+(j%3*24+68)*burst
  c.translate(0,-r)
  c.scale(1-t*.62,1-t*.62)
  path(c,'M-9 12L4 -57 9 -10 4 18Z','#230a23','#fd214c',3)
  path(c,'M4 -49L8 -12 3 -4Z','#ff986d')
 })
 for(let j=0;j<8;j++)at(c,0,0,j*tau/8+.14,()=>{
  const length=114+32*Math.sin(j*7)+burst*25
  path(c,'M-1 -34 L-7 -83 1 -'+length+' 0 -86 7 -72Z','#ed164d')
  path(c,'M0 -54 L0 -'+length,null,'#ff976c',1.7)
 })
 halo(c,0,0,85,'53,1,27',.94)
 eye(c,1.4-.64*burst)
 if(t<.56)at(c,0,0,-.7,()=>{
  c.globalAlpha*=Math.sin(pi*t/.56)
  star(c,22,191,'#ff143c');star(c,8,161,'#ffe1b1')
 })
 c.restore()
}
// Field shots follow the actual room projectile. Only the tail is reconstructed.
export function fieldBolt(c,id,distance,age){
 const tail=Math.min(188,distance)
 const track=(_,shot,t)=>({x:-tail*clamp((age-t)/Math.min(163,Math.max(1,age))),y:0,u:0})
 bolt(c,id,{release:0},age,track)
}
export {charge,muzzle,dawnImpact,duskImpact}
export function paintScene(c,id,img,shot,ms,source,release,scenario,enabled){
 const impact=shot&&!shot.miss&&ms>=contact
 const t=impact?clamp((ms-contact)/438):0
 const kick=impact?Math.sin(pi*Math.min(t*3,1))*(1-t):0
 const bounce=impact?Math.sin(pi*t*4)*(1-t)**3:0
 at(c,target+kick*20,0,kick*.11,()=>{
  c.scale(1+.21*bounce,1-.23*bounce)
  c.filter=enabled&&kick>.1?'brightness('+(1+kick*.98)+')':'none'
  c.drawImage(img,-126,-231,252,252)
 })
 if(!enabled)return
 c.save();c.lineJoin='round';c.lineCap='round'
 if(!shot)charge(c,id,ms,release,source,scenario==='cancel')
 else{
  at(c,shot.x,shot.y,0,()=>muzzle(c,id,ms-release))
  if(ms>=release&&ms<contact)bolt(c,id,shot,ms)
  if(impact&&t<1)at(c,target,-84,0,()=>id?duskImpact(c,t):dawnImpact(c,t))
 }
 c.restore()
}
