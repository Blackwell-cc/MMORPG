import {aim,shot,release,arrive,cancel,interval,destination} from './motion.mjs'
const tau=Math.PI*2, clamp=v=>Math.max(0,Math.min(1,v))
const rad=(c,x,y,w,h,fill)=>{
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill()
}
function glow(c,x,y,r,b='0,180,255',a=1){
 if(r<=0)return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 for(const [v,d] of [[0,1],[.26,.72],[.52,.26],[1,0]])g.addColorStop(v,'rgba('+b+','+(a*d)+')')
 rad(c,x,y,r,r,g)
}
function flare(c,x,y,r,angle){
 c.save();c.translate(x,y);c.rotate(angle)
 c.beginPath();c.moveTo(0,-r)
 for(let i=0;i<4;i++){c.quadraticCurveTo(.09*r,-.09*r,r,0);c.rotate(Math.PI/2)}
 c.closePath();c.fillStyle='#eaffff';c.fill();c.restore()
}
function charge(c,r,t,calm){
 if(t<225||t>=625)return
 const v=clamp((t-225)/275), fade=clamp((625-t)/125)
 const a=Math.min(1,v*1.7)*fade
 c.save();c.translate(r.crystal.x,r.crystal.y)
 c.globalAlpha*=a
 c.globalCompositeOperation='lighter'
 glow(c,0,0,31+v*47,'0,114,255',calm?.4:.58)
 glow(c,0,0,14+v*23,'23,235,237',.87)
 if(!calm){
   for(let i=0;i<10;i++){
     const b=i*2.4+v*1.5,f=(v*1.9+i*.37)%1
     const s=64-47*f, x=Math.cos(b)*s,y=Math.sin(b)*s
     glow(c,x,y,8,'0,146,255',.85)
     rad(c,x,y,1+f*2,1+f*2,'#9afffa')
   }
   for(let i=0;i<2;i++){
     c.beginPath();c.ellipse(0,0,56-22*v,39-11*v,-.5,t/60+Math.PI*i,t/60+Math.PI*i+1.65)
     c.strokeStyle='#3be9fa';c.lineWidth=2;c.stroke()
   }
 }
 if(t>437){
   const strength=Math.sin(clamp((t-437)/160)*Math.PI)
   flare(c,0,0,(calm?20:43)*strength,.3)
 }
 c.restore()
}
// A compact bolide with a pearly leading edge and broken blue ribbons.
// The trail is analytic, so scrubbing or skipping a frame leaves no stale vertices.
function comet(c,loc,t,calm){
 const travel=(t-release)*1.94
 c.save();c.translate(loc.x,loc.y);c.rotate(aim)
 c.beginPath();c.rect(-travel-10,-98,travel+98,196);c.clip()
 c.save();c.scale(1,.44);glow(c,-68,0,138,'7,95,255',.73);c.restore()
 glow(c,-3,0,63,'34,164,255',.85)
 const ramp=c.createLinearGradient(-190,0,16,0)
 ;['#104eff00','#1269fb8f','#03cbff','#00ffd6','#f8ffff'].forEach((color,i)=>ramp.addColorStop(i/4,color))
 const fill=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))}
 const wave=5*Math.sin(t*.031)
 fill('M-211 2 Q-148 -5 -125 -12 L-139 -5 Q-80 -4 -35 -18 C18 -39 34 6 7 18 Q-4 26 -44 17 L-79 11 L-65 18 L-130 6Z',ramp)
 fill('M-115 1 L-75 -7 L-85 -2 Q-51 -6 -22 -16 C22 -32 27 14 -2 16 Q-13 18 -28 13 L-65 6 L-53 10Z','#4ffff5')
 fill('M-72 1 L-31 -5 L-42 -5 Q-1 -23 9 -6 Q20 12 -11 12 L-34 6 L-27 5Z','#f3fffc')
 fill('M-146 -14 L-99 -20 L-115 -15 L-57 -18 L-123 -10Z M-109 22 L-62 19 L-75 23Z','#6bfff8ad')
 if(!calm){
  c.globalCompositeOperation='lighter'
  glow(c,-15,0,41,'36,190,240',.7)
  c.beginPath();c.moveTo(-13,8);c.quadraticCurveTo(-37,14,-73,6);c.lineTo(-92,wave-4);c.lineTo(-86,wave+2)
  c.quadraticCurveTo(-134,4-wave,-176,wave)
  c.lineWidth=2.4;c.strokeStyle='#62f5ff';c.stroke()
  for(let i=0;i<18;i++){
    const s=(t*.0025+i*.618)%1
    const x=-65-193*s,y=(Math.sin(i*42)+.31*Math.sin(t*.02+i))*(14+s*13)
    c.save();c.globalAlpha*=1-s*s
    glow(c,x,y,12-3*s,i%2?'0,124,255':'0,220,237',.76)
    if(i%4===3)flare(c,x,y,7,Math.PI/4)
    else rad(c,x,y,2+6*(1-s),1.9+i%3,'#79fff5')
    c.restore()
  }
 }
 c.restore()
}
function impact(c,t,calm){
 const f=clamp((t-arrive)/260)
 if(!f||f===1)return
 c.save();c.translate(destination.x,destination.y)
 c.globalAlpha*=1-f*f;c.globalCompositeOperation='lighter'
 glow(c,0,0,94,'0,110,255',1-f)
 if(!calm)flare(c,0,0,74*(1-f)**2,.25)
 for(let i=0;i<(calm?5:13);i++){
    const theta=i*2.4,radial=(32+Math.sqrt(f)*(57+i%4*13))
    const x=Math.cos(theta)*radial,y=Math.sin(theta)*radial*.81+19*f*f
    glow(c,x,y,14,'0,191,255',.85)
    if(i%3)rad(c,x,y,4,4,'#9afffc')
    else flare(c,x,y,11,.15+i)
 }
 c.restore()
}
export function lights(c,r,s){
 if(!s.fx||s.result==='cancel'&&s.ms>=cancel)return
 for(let i=0;i<s.count;i++){
   const t=s.ms-i*interval
   charge(c,r,t,s.calm)
   const v=shot(t,s.result)
   if(v)comet(c,v,t,s.calm)
   if(s.result==='hit')impact(c,t,s.calm)
 }
}