// Timed to server events. Only the server chooses targets and resolves hits.
const effects=[]
const life={echo:410,echoHit:850,lunar:310,cast:730,fuse:500,spark:270,burn:450,trap:3000,drain:960,armed:5000}
export function receive(e){
 if(e.kind==='ranks'){ranks=e.ranks;sync();return}
 if(e.kind==='finish'||e.kind==='armed')for(const a of effects)if(a.kind==='armed')a.end=0
 const me=scene?.rangedPlayer()
 effects.push({...e,start:performance.now(),origin:me&&{x:me.x,y:me.y-46},end:e.duration||(e.kind==="cast"&&e.i===2?920:0)||(e.kind==='lunar'&&e.j===5?650:life[e.kind])||620})
}
const violet='#b789ff',ember='#ff603d',thorn='#57ffd5'
function title(c,a,text,color){
 c.font='bold 18px sans-serif';c.textAlign='center';c.lineJoin='round'
 c.strokeStyle='#1c0e33';c.lineWidth=5;c.strokeText(text,a.x,a.y)
 c.fillStyle=color;c.fillText(text,a.x,a.y)
}
function moonBow(c,x,y,angle,s){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
 glow(c,0,0,48,'#a878ffce')
 for(const sign of [-1,1]){
  c.save();c.scale(1,sign)
  c.beginPath();c.moveTo(-21,0);c.lineTo(8,-6);c.quadraticCurveTo(10,-18,-17,-35)
  c.quadraticCurveTo(19,-24,16,0);c.closePath()
  c.fillStyle='#311357';c.fill();c.strokeStyle='#debaff';c.lineWidth=2;c.stroke()
  c.beginPath();c.moveTo(-17,-35);c.lineTo(-27,0);c.stroke()
  c.restore()
 }
 star(c,9,0,14);c.restore()
}
function shards(c,a,r,t,color,n){
 c.save();c.translate(a.x,a.y);glow(c,0,0,r*.75,color+'bd')
 for(let i=0;i<n;i++){
  c.rotate(tau/n)
  const d=r*(1-(1-t)**3)*(.62+.19*(i%3))
  c.fillStyle=color;c.beginPath();c.moveTo(d+20,0);c.lineTo(d-12,-4);c.lineTo(d-36,0);c.lineTo(d-12,4);c.fill()
  star(c,d,0,9*(1-t))
 }
 c.restore()
}
function ray(c,a,b,color,t,bend){
 c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
 const d=Math.hypot(b.x-a.x,b.y-a.y)
 for(const [width,ink] of [[16,color+'55'],[7,color],[2,'#fff8df']]){
  c.lineWidth=width;c.strokeStyle=ink;c.beginPath()
  for(let j=0;j<=10;j++){
   const u=Math.max(0,t-.42+j*.042)
   c.lineTo(d*u,Math.sin(Math.PI*u)*bend)
  }
  c.stroke()
 }
 c.translate(d*t,Math.sin(Math.PI*t)*bend)
 glow(c,0,0,30,color);star(c,0,0,13);c.restore()
}
function briar(c,a,t,angle,size){
 c.save();c.translate(a.x,a.y);c.rotate(angle)
 c.scale(size,Math.min(1,t*4)*size)
 c.beginPath();c.moveTo(-7,1);c.bezierCurveTo(24,-22,-32,-34,12,-66)
 c.quadraticCurveTo(-1,-42,15,-41);c.lineTo(4,-36);c.quadraticCurveTo(25,-4,6,1)
 c.fillStyle='#15574d';c.fill();c.strokeStyle=thorn;c.lineWidth=2;c.stroke()
 star(c,12,-66,6);c.restore()
}
// Two copies of the live equipped rig. Fade them before the final crescent.
export function twins(c,id,side,unit,render){
 if(id!==scene?.link.sessionId)return
 const cast=effects.find(e=>e.kind==='cast'&&e.i===2)
 if(!cast)return
 const t=(performance.now()-cast.start)/920
 if(t>=1)return
 for(const sign of [-1,1]){
  c.save();c.translate(-side*43/unit,sign*64/unit)
  c.globalAlpha*=.52*Math.min(1,t*6,(1-t)*6)
  render()
  c.restore()
 }
}
export function drawFX(c,monsters,calm){
 const me=scene?.rangedPlayer()
 if(!me)return
 const now=performance.now(),foot={x:me.x,y:me.y},hero={x:me.x,y:me.y-45}
 for(let k=effects.length-1;k>=0;k--){
  const e=effects[k],ms=now-e.start,t=ms/e.end
  if(!e.end||t>=1){effects.splice(k,1);continue}
  const {kind,i,j,center,at,points}=e,a=e.origin||hero,m=monsters.get(e.target)
  const dst=m?{x:m.wx,y:m.wy-29}:at||center
  const n=calm?5:13
  c.save();c.globalAlpha*=Math.min(1,(1-t)*3)*(calm?.68:1)
  if(kind==='echo'){
   const x=a.x+(a.x<dst.x?38:-38),y=a.y-56
   moonBow(c,x,y,Math.atan2(dst.y-y,dst.x-x),.85+.28*Math.sin(t*Math.PI))
   if(t>.22)curve(c,x,y,dst.x-x,dst.y-y,calm?0:dst.x>x?-61:61,(t-.22)/.78,.68,1)
   else star(c,x,y,22)
  }else if(kind==='echoHit'){
   if(t<.6)shards(c,at,72,t/.6,violet,n)
  }else if(kind==='cast'||kind==='night'){
   const color=i===3||i===5?ember:i===6||i===8?thorn:violet
   if(ms<680){
    c.save();c.translate(foot.x,foot.y);seal(c,ms/1000,calm)
    for(let l=0;l<n;l++)glow(c,58*Math.sin(l*4),-(ms/6+l*45)%105,14,color+'bc')
    c.restore()
   }
   if(kind==='night'){
    for(let l=0;l<2;l++){
     const angle=(calm?.25:ms/430)+l*Math.PI
     c.save();c.translate(hero.x+59*Math.cos(angle),hero.y+26*Math.sin(angle))
     glow(c,0,0,28,violet);disc(c,1,8);c.restore()
    }
   }else if(i===3||i===6)ray(c,a,dst,color,Math.min(1,ms/(275+e.travel)),-18)
  }else if(kind==='lunar'){
   if(j===5){
    shards(c,center,175,t,violet,n)
    c.translate(center.x,center.y-30);c.rotate(-.8+t*.9);c.scale(1,.52)
    c.beginPath();c.arc(0,0,150,-2.8,.34);c.bezierCurveTo(15,-132,-116,-44,-141,-50)
    c.fillStyle='#ece3ff';c.fill();c.strokeStyle=violet;c.lineWidth=5;c.stroke()
   }else{
    for(const sign of [-1,1])moonBow(c,a.x-(a.x<center.x?15:-15),a.y+sign*64,Math.atan2(center.y-a.y-sign*62,center.x-a.x),.88)
    if(points.length)for(let l=-1;l<=1;l++){
     const b=points[(l+1+j)%points.length],y=a.y+l*62
     curve(c,a.x,y,b.x-a.x,b.y-y,l*36,Math.min(1,t*1.7),.52,.86)
    }
   }
  }else if(kind==='fuse'||kind==='burn'){
   glow(c,dst.x,dst.y,kind==='burn'?25:28+32*t,ember)
   star(c,dst.x,dst.y-t*14,12)
  }else if(kind==='spark'){
   for(const b of points)ray(c,e.from,b,ember,t,-45)
  }else if(kind==='blast'||kind==='rain'){
   if(kind==='blast'||j===3)shards(c,center,160,t,ember,n*2)
   else{
    const src={x:center.x,y:center.y-164}
    glow(c,src.x,src.y,77,'#ff2c56');c.fillStyle='#49112a';c.beginPath();c.arc(src.x,src.y,33,0,tau);c.fill()
    for(let l=0;l<n;l++)ray(c,src,{x:center.x+Math.cos(l*4+j)*148,y:center.y+Math.sin(l*5)*88},ember,Math.min(1,t*1.6),-10)
   }
  }else if(kind==='trap'||kind==='garden'){
   c.save();c.translate(center.x,center.y);c.scale(1,.75);glow(c,0,0,kind==='trap'?175:220,'#13dc9c95')
   for(let l=0;l<n;l++){
    c.rotate(tau/n)
    briar(c,{x:110+18*(l%3),y:0},t,.6,.69)
   }
   c.restore()
   if(j===4){
    shards(c,center,185,t,thorn,n)
    c.translate(center.x,center.y);c.rotate(.6*t)
    for(let l=0;l<9;l++){
     c.rotate(tau/9);c.beginPath();c.ellipse(56,0,52,15,0,0,tau)
     c.fillStyle='#974fffa6';c.fill();c.strokeStyle='#a7ffdc';c.lineWidth=3;c.stroke()
    }
   }
  }else if(kind==='spines'){
   for(const b of points)briar(c,{x:b.x,y:b.y+29},t,-.36,1)
  }else if(kind==='drain'){
   if(t<.55)ray(c,e.from,hero,thorn,t/.55,-43)
   glow(c,hero.x,hero.y,50,'#4bff93ae')
   title(c,{x:hero.x,y:hero.y-74-t*17},'+'+e.hp+' HP   +'+e.mp+' MP','#9affd8')
  }else if(kind==='armed'||kind==='finish'){
   const b=kind==='armed'?hero:at
   c.translate(b.x,b.y);c.rotate(calm?0:t*3)
   c.strokeStyle='#ffe38d';c.lineWidth=3
   for(let l=0;l<4;l++){c.rotate(tau/4);c.beginPath();c.arc(0,0,41,-.34,.34);c.stroke();star(c,40,0,7)}
  }
  c.restore()
 }
}

// Keep the passive cue clear of both monster numbers and damage over the player.
export function echoCaption(c,local,calm){
 const now=performance.now()
 const e=effects.findLast(a=>a.kind==='echoHit')
 if(!e)return
 const t=(now-e.start)/e.end
 if(t>=1)return
 c.save();c.translate(local.x,local.y+52-(calm?0:8*t));c.globalAlpha*=Math.min(1,(1-t)*4)
 glow(c,0,-6,52,'#621bba99')
 title(c,{x:14,y:0},names[1],'#ffed96')
 c.translate(-41,-7);disc(c,1,9)
 c.restore()
}
