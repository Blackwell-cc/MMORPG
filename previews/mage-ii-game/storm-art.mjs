// Two ribbons wind around the same axis. Split by depth and leave the
// core open so the pack and its health bars remain readable.
import {storm} from './storm.mjs'
const tau=2*Math.PI,sat=x=>Math.max(0,Math.min(1,x))
const hues=[
 ['#9e1428','#ff4414','#ff9923','#ffe76d','#fffde2'],
 ['#202ca8','#146cf9','#28ceff','#93faff','#f0ffff']
]
const star=new Path2D('M0 -1 Q.08 -.09 .74 0 Q.08 .09 0 1 Q-.08 .09 -.74 0 Q-.08 -.09 0 -1')
const ember=new Path2D('M-1 0Q-.8 -1 .35 -.93L.1 -.58Q1 -.84 2.8 -.27Q1 -.38 .88 .19L1.6 .36Q.63 .34 .2 .73Q-.75 1 -1 0')
const ice=new Path2D('M-1 0L.16 -.61L1.48 .04L.12 .58Z')
function halo(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function mote(c,x,y,r,a,k,light=false){
 const h=hues[k]
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 if(light){
  c.fillStyle=h[4];c.fill(star)
 }else if(k){
  c.lineWidth=.10;c.strokeStyle=h[4];c.fillStyle=h[1];c.fill(ice);c.stroke(ice)
  c.beginPath();c.moveTo(-1,0);c.lineTo(.16,-.61);c.lineTo(1.48,.04);c.fillStyle=h[3];c.fill()
  c.beginPath();c.moveTo(-1,0);c.lineTo(.12,.58);c.lineTo(.25,0);c.fillStyle=h[2];c.fill()
 }else{
  c.fillStyle=h[1];c.fill(ember);c.scale(.72,.55);c.fillStyle=h[3];c.fill(ember)
  c.scale(.52,.52);c.fillStyle=h[4];c.fill(ember)
 }
 c.restore()
}
// Tapered wind strokes with a white edge on the leading side.
function band(c,points,k,strength){
 const h=hues[k]
 if(points.length<2)return
 c.save()
 c.globalAlpha*=strength
 for(const [off,wide,col] of [[0,1.3,h[0]+'99'],[0,1,h[1]],[-.17,.67,h[2]],[-.35,.36,h[3]],[-.47,.11,h[4]]]){
  c.beginPath()
  for(const sign of [-1,1]){
   for(let j=0;j<points.length;j++){
    const p=points[sign<0?j:points.length-1-j]
    c.lineTo(p.x+p.nx*p.r*(off+wide*sign),p.y+p.ny*p.r*(off+wide*sign))
   }
  }
  c.closePath();c.fillStyle=col;c.fill()
 }
 c.restore()
}
function funnel(c,t,spin,k,height,calm,back){
 let group=[]
 const push=()=>{band(c,group,k,back?.69:1);group=[]}
 for(let i=0;i<=112;i++){
  const u=i/112,a=spin+k*Math.PI+u*tau*1.42
  const d=Math.sin(a),side=Math.cos(a)
  const r=(45+139*u*u+8*Math.sin(12*u-7*t))*height
  const x=r*side+Math.sin(5*t-u*6)*12*height
  const y=(17-246*u)*height+d*r*.31
  const width=(9+19*u+3.5*Math.sin(44*u-13*t))*(.45+.55*Math.sin(Math.PI*u))*height*sat((1-u)*16)
  const point={x,y,nx:.25*side,ny:1,r:width}
  if((d<0)!==back){if(group.length){group.push(point);push()}continue}
  group.push(point)
  if(i%(calm?14:7)===0){
   mote(c,x,y-6,width*.83,a+Math.PI/2,k,i%21===0)
   if(!calm)halo(c,x,y,46*height,hues[k][2]+'70')
  }
 }
 push()
}
function swirl(c,a,r,k,strength){
 const arc=[]
 for(let i=0;i<=42;i++){
  const u=i/42,b=a+u*2.86,d=r*(1-.56*u)
  arc.push({x:d*Math.cos(b),y:d*.53*Math.sin(b),nx:Math.cos(b),ny:.53*Math.sin(b),r:Math.sin(u*Math.PI)*7.5})
 }
 band(c,arc,k,strength)
}
function finish(c,p,calm){
 c.save();c.globalAlpha*=1-p
 const f=1-(1-p)**3
 for(let k=0;k<2;k++){
  halo(c,0,-48,245*(.4+f),hues[k][2]+'85')
  swirl(c,p*2+k*Math.PI,60+225*f,k,1)
 }
 for(let i=0;i<(calm?12:38);i++){
  const a=i*2.4,r=(74+(i*47)%167)*f,x=Math.cos(a)*r,y=Math.sin(a)*r*.57-68*Math.sin(p*Math.PI)
  const k=i%2
  c.strokeStyle=hues[k][3];c.lineWidth=1+i%4
  c.beginPath();c.moveTo(x*.48,y*.48-36);c.lineTo(x,y);c.stroke()
  mote(c,x,y,(6+i%13)*(1-p*.54),a+Math.PI,k,i%5===0)
 }
 mote(c,0,-36,99*(1-p)**3,.14,0,true)
 c.restore()
}
export function drawStorm(c,s,tip,calm){
 if(s.cast?.storm&&!s.cast.sent){
  const phase=(s.time-s.cast.start)/380
  for(let k=0;k<2;k++)mote(c,tip.x+24*Math.cos(phase*6+k*Math.PI),tip.y+16*Math.sin(phase*6+k*Math.PI),13,phase*6,k)
 }
 const z=s.storm
 if(!z)return
 const age=s.time-z.at,t=age/1000,spin=t*(calm?3:8)
 const end=storm.windup+3*storm.interval,burst=sat((age-end)/510)
 const height=(1-(1-sat(age/320))**3)*(1-sat((age-end+110)/260))
 const pulse=z.beat?sat((age-storm.windup-(z.beat-1)*storm.interval)/storm.interval):1
 c.save();c.translate(z.x,z.y)
 c.save();c.scale(1,.55);halo(c,0,0,260,'#132044ab');halo(c,0,0,144,'#8feaff77');c.restore()
 c.save();c.globalAlpha=1-burst
 for(let k=0;k<2;k++){
  swirl(c,spin+k*Math.PI,storm.radius,k,.8)
  swirl(c,spin+1.57+k*Math.PI,storm.radius*.82,k,.48)
 }
 // Converging sparks spiral inward from the actual pull radius.
 for(let i=0;i<(calm?18:48);i++){
  const u=(i*.381+t*1.53)%1,a=i*2.4+spin*.4+u*1.7,r=(1-u)*storm.radius
  mote(c,r*Math.cos(a),r*.57*Math.sin(a)-u*32,3+6*Math.sin(u*Math.PI),a-.61,i%2,i%4===0)
 }
 c.restore()
 if(height>0){
  c.save()
  c.scale(height,height)
  const fog=c.createLinearGradient(-165,0,165,0)
  const cold=spin%(2*Math.PI)>Math.PI
  for(const [u,color] of [[0,'#12ceff00'],[.18,'#009aff99'],[.45,'#3556de99'],[.55,'#ae164796'],[.82,'#ff6a00b0'],[1,'#ff921100']]){
   fog.addColorStop(cold?1-u:u,color)
  }
  c.fillStyle=fog
  c.beginPath();c.moveTo(-184,-244);c.quadraticCurveTo(-57,-135,-43,0)
  c.lineTo(43,0);c.quadraticCurveTo(57,-135,184,-244)
  c.bezierCurveTo(133,-205,-133,-205,-184,-244);c.fill()
  for(let i=0;i<18;i++){
   const u=(t*1.1+i*.17)%1
   const a=spin+i*2.4+u*4
   c.globalAlpha=.7*Math.sin(u*Math.PI)
   halo(c,(54+117*u*u)*Math.cos(a),-u*240,54,hues[i%2][2]+'aa')
  }
  c.restore()
  for(const back of [true,false]){
   for(let k=0;k<2;k++){
    const a=spin+k*Math.PI
    if(back)halo(c,Math.cos(a)*64,-110*height,146*height,hues[k][1]+'66')
    funnel(c,t,spin,k,height,calm,back)
   }
  }
  for(let i=0;i<(calm?12:32);i++){
   const u=(i*.618+t*1.26)%1,a=spin+i*2.4,r=(60+137*u)*height
   const x=Math.cos(a)*r,y=Math.sin(a)*r*.28-u*265*height
   mote(c,x,y,(11+i%13)*Math.sin(Math.PI*u),a+2,i%2,i%5===0)
   if(!calm&&i%3===0){
    c.strokeStyle=hues[i%2][3];c.lineWidth=1.6
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(Math.cos(a-.35)*r,y+10-Math.cos(a)*20,Math.cos(a-.8)*r,y+27-Math.cos(a)*32)
    c.stroke()
   }
  }
 }
 if(pulse<1){
  c.save();c.globalAlpha=1-pulse
  for(let k=0;k<2;k++)swirl(c,spin+k*Math.PI,60+142*Math.sqrt(pulse),k,1)
  mote(c,0,-30,65*(1-pulse),.25,z.beat%2,true);c.restore()
 }
 if(z.beat===4)finish(c,burst,calm)
 c.restore()
}
