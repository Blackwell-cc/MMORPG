import {flake} from '../mage-ii-field/frost-fx.mjs'
import {twins,calamity} from './mastery.mjs'

const tau=2*Math.PI,clamp=n=>Math.max(0,Math.min(1,n))
const fire='#ff530d',ice='#149aff',gold='#ffe055',cyan='#94ffff'
const tuft=new Path2D('M0 13 C-14 11 -15 1 -9 -9 Q-9 -3 -6 -3 C-7 -13 3 -14 -1 -25 Q10 -17 7 -6 Q11 -7 11 -12 C17 -1 13 12 0 13')
const gem=new Path2D('M0 -22 L11 -3 7 9 0 15 -7 9 -11 -3Z')
const shine=new Path2D('M0 -1 Q.09 -.09 .68 0 Q.09 .09 0 1 Q-.09 .09 -.68 0 Q-.09 -.09 0 -1')
function glow(c,x,y,r,col){
 const gr=c.createRadialGradient(x,y,0,x,y,r)
 gr.addColorStop(0,'#ffffeb');gr.addColorStop(.22,col);gr.addColorStop(1,col+'00')
 c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r)
}
function star(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=col;c.fill(shine);c.restore()
}
function jewel(c,x,y,cold,size,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 const path=cold?gem:tuft
 const gr=c.createLinearGradient(0,-19,0,13)
 gr.addColorStop(0,cold?'#ffffff':gold);gr.addColorStop(.5,cold?'#26eaff':fire)
 gr.addColorStop(1,cold?'#1652ee':'#c22009')
 c.fillStyle=gr;c.fill(path);c.lineWidth=1.3;c.strokeStyle=cold?cyan:gold;c.stroke(path)
 if(cold){
  c.fillStyle='#fff';c.fill(new Path2D('M0 -22 L-4 2 -11 -3Z M-4 2 L7 9 0 15Z M0 -22 L11 -3 7 -1Z'))
  c.strokeStyle='#e3ffff';c.stroke(new Path2D('M0 -22 L7 -1 -4 2 0 15'))
 }else{
  c.translate(0,4);c.scale(.64,.65);c.fillStyle=gold;c.fill(path)
  c.translate(0,4);c.scale(.57,.6);c.fillStyle='#fff';c.fill(path)
 }
 c.restore()
}
// Draw the rear half before painting the actual rig. Feet are the common anchor.
export function orbit(c,m,t,back,calm){
 if(t>=m.until)return
 const age=twins.duration-(m.until-t)
 const radius=90*(.45+.55*clamp(age/330))
 const pos=a=>[Math.cos(a)*radius,-64+Math.sin(a)*32+Math.cos(a)*10]
 c.save();c.globalAlpha*=clamp((m.until-t)/320)
 c.lineCap='round'
 for(let i=0;i<2;i++){
  const a=age/(calm?610:315)+i*Math.PI,bright=i?cyan:gold,col=i?ice:fire
  for(let j=20;j>0;j--){
   const b=a-j*.078
   if((Math.sin(b+.039)<0)!==back)continue
   const [x,y]=pos(b),k=1-j/21
   c.beginPath();c.moveTo(x,y);c.lineTo(...pos(b+.08))
   c.lineWidth=11*k;c.strokeStyle=col+'87';c.stroke()
   c.lineWidth=4*k;c.strokeStyle=bright;c.stroke()
   c.lineWidth=1.6*k;c.strokeStyle='white';c.stroke()
   if(j%4===1&&!calm)star(c,x,y+12*Math.sin(b+j),6*k,bright)
  }
  if((Math.sin(a)<0)!==back)continue
  const [x,y]=pos(a)
  glow(c,x,y,32,col);jewel(c,x,y,i,1+.08*Math.sin(age*.014),Math.sin(a)*.32)
  star(c,x+7,y-9,7,'white')
 }
 c.restore()
}
function burst(c,x,y,t,r,cold,calm){
 if(t<0||t>=1)return
 const col=cold?ice:fire,light=cold?cyan:gold
 c.save();c.translate(x,y);c.globalAlpha*=(1-t)**1.35
 const span=r*(1-(1-t)**3)
 c.save();c.scale(1,.57);glow(c,0,0,r*.9,col)
 c.beginPath();c.arc(0,0,span,0,tau)
 c.strokeStyle=col+'77';c.lineWidth=20;c.stroke()
 c.strokeStyle=light;c.lineWidth=4;c.stroke();c.restore()
 const n=calm?6:r>150?24:12
 for(let j=0;j<n;j++){
  const a=j*tau/n,d=span*(.76+.24*Math.sin(17*j))
  const dx=Math.cos(a)*d,dy=Math.sin(a)*d*.58-r*.27*Math.sin(t*Math.PI)
  if(j%2)star(c,dx,dy,r*.11,light)
  else jewel(c,dx,dy,cold,r/180,a+1.5)
 }
 c.restore()
}
function catastrophe(c,z,age,calm){
 const r=calamity.radius,u=clamp(age/650),v=clamp((age-1120)/630)
 c.save();c.translate(z.x,z.y)
 c.save();c.scale(1,.65);c.globalAlpha*=.65*(1-v)
 glow(c,0,0,r*1.16,age<650?ice:fire)
 for(let j=0;j<12;j++){
  c.rotate(tau/12);c.strokeStyle=j%2?'#ccffff':'#89ebff';c.lineWidth=2
  c.beginPath();c.moveTo(0,0);c.lineTo(60,17);c.lineTo(111,-4);c.lineTo(180+25*Math.sin(j),19);c.stroke()
 }
 c.restore()
 for(let j=0;j<16;j++){
  const a=j*tau/16,x=Math.cos(a)*r*.81,y=Math.sin(a)*r*.5
  const k=clamp((age-18*j)/160)*(1-v)
  if(k<=0)continue
  c.save();c.translate(x,y);c.rotate(.48*Math.cos(a))
  c.scale(1,1.7);c.globalAlpha*=.8*k
  jewel(c,0,-25*k,true,k*(1.35+.6*Math.sin(j*13)))
  c.restore()
 }
 burst(c,0,0,age/550,r,true,calm)
 if(age<650){
  c.save();c.translate(-186*(1-u*u),-415*(1-u*u));c.rotate(-.43)
  for(let j=4;j>=0;j--){
   c.save();c.globalAlpha*=1-j*.2;glow(c,0,-25*j,89-j*8,fire);c.restore()
  }
  jewel(c,0,0,false,3.15);star(c,0,5,32,'white');c.restore()
 }else{
  burst(c,0,0,(age-650)/560,r*1.02,false,calm)
  if(v>0){
   burst(c,0,0,v,r*1.25,true,calm)
   c.globalAlpha*=1-v
   for(let j=-4;j<=4;j++){
    const x=j*46,y=-Math.sin(v*Math.PI*.65)*(190-Math.abs(j)*28)
    glow(c,x,y,58,j%2?ice:fire);jewel(c,x,y,j%2,1.65,j*.13)
   }
  }
 }
 c.restore()
}
export function masteryFX(c,s,tip,calm){
 const {mastery:m,hero:p,time:t}=s
 c.save()
 if(m.ultimate)catastrophe(c,m.ultimate,t-m.ultimate.at,calm)
 for(const shot of m.shots){
  const u=clamp((t-shot.at)/shot.duration),cold=shot.ice
  for(let j=7;j>=0;j--){
   const k=clamp(u-j*.045)
   const x=shot.from.x+(shot.x-shot.from.x)*k,y=shot.from.y+(shot.y-36-shot.from.y)*k-50*Math.sin(Math.PI*k)
   glow(c,x,y,20-j*2,cold?ice:fire)
   if(!j)jewel(c,x,y,cold,.8,Math.sign(x-shot.from.x)*1.75)
  }
 }
 for(const e of m.fx){
  const age=t-e.at
  if(e.type==='nova')burst(c,e.x,e.y,age/760,136,false,calm)
  else if(e.type==='shard'||e.type==='spark')burst(c,e.x,e.y-30,age/390,57,e.type==='shard',calm)
  else if(e.type==='twins'){
   const u=clamp(age/990)
   c.save();c.translate(p.x,p.y);c.globalAlpha*=1-u*u
   for(let i=0;i<16;i++){
    const a=i*tau/16+u,x=96*Math.cos(a),y=38*Math.sin(a)-u*(122+37*Math.cos(i*9))
    star(c,x,y,13,i%2?cyan:gold)
   }
   for(let i=0;i<2;i++){
    const a=u*3+i*Math.PI
    c.beginPath();c.ellipse(0,0,100,38,0,a,a+3)
    c.strokeStyle=i?ice:fire;c.lineWidth=6;c.stroke();c.strokeStyle='white';c.lineWidth=2;c.stroke()
   }
   c.restore()
  }else if(e.amount>0){
   c.save();c.globalAlpha*=clamp((1030-age)/280)
   c.font='bold 17px sans-serif';c.lineWidth=4;c.textAlign='center';c.strokeStyle='#082541'
   const mp=e.type==='mana',x=p.x+(mp?84:-84),y=p.y-96-age*.045
   const text=(mp?'MP +':'โล่ +')+e.amount
   c.strokeText(text,x,y);c.fillStyle=mp?'#7cedff':'#fff';c.fillText(text,x,y);c.restore()
  }
 }
 c.translate(p.x,p.y)
 if(m.shield>0&&t<m.shieldUntil){
  c.beginPath();c.ellipse(0,-62,77,78,0,0,tau)
  c.fillStyle='#65e8ff19';c.fill();c.strokeStyle='#45ceff8a';c.lineWidth=6;c.stroke()
  c.strokeStyle='#d2ffff';c.lineWidth=1.8;c.stroke()
  for(let i=0;i<6;i++){
   const a=i*tau/6+(calm?0:t*.00075)
   flake(c,77*Math.cos(a),-62+78*Math.sin(a),7)
  }
 }
 orbit(c,m,t,false,calm)
 c.restore()
}
