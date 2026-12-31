const marks=new Map(),events=[]
const tau=Math.PI*2
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'#8237ff00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function star(c,x,y,r){
 c.beginPath()
 for(let i=0;i<8;i++){
  const a=i*tau/8,d=i%2?r*.24:r
  c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
 }
 c.closePath();c.fillStyle='#fffae6';c.fill()
}
export function seal(c,t,calm){
 const f=Math.max(0,Math.min(1,t*8,(.7-t)*6))
 c.save();c.scale(1,.44);c.globalAlpha*=f*(calm?.55:.9)
 glow(c,0,0,118,'#b977ffbb')
 c.rotate(calm?0:t*1.6)
 for(const r of [65,74,85]){
  c.lineWidth=r===74?4:1.5;c.strokeStyle=r===74?'#dfc0ff':'#9568ff'
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
 for(let i=0;i<12;i++){
  c.rotate(tau/12);star(c,75,0,i%3?5:12)
 }
 c.restore()
}
function curve(c,x,y,dx,dy,bend,t,part,fade){
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx))
 const length=Math.hypot(dx,dy)
 c.lineCap='round';c.globalAlpha*=fade
 for(const [width,color] of [[15,'#8536f744'],[8,'#ad69ffaa'],[4,'#d2b8ff'],[1.7,'#ffffff']]){
  c.lineWidth=width;c.strokeStyle=color;c.beginPath()
  for(let i=0;i<=12;i++){
   const u=Math.max(0,t-part*(1-i/12))
   c.lineTo(length*u,Math.sin(u*Math.PI)*bend)
  }
  c.stroke()
 }
 c.translate(t*length,Math.sin(t*Math.PI)*bend)
 c.rotate(Math.atan2(bend*Math.PI*Math.cos(t*Math.PI),length))
 glow(c,0,0,22,'#b67fffef')
 c.beginPath();c.moveTo(11,0);c.lineTo(-14,-7);c.lineTo(-9,0);c.lineTo(-14,7);c.closePath()
 c.fillStyle='#fafaff';c.fill();c.strokeStyle='#8661f0';c.lineWidth=1;c.stroke()
 c.restore()
}
function arc(i){return i>=3?(i%2?-1:1)*32:[-15,0,15][i]}
export function bolt(c,b,remaining,calm){
 const dx=b.x-b.origin.x,dy=b.y-b.origin.y
 const traveled=Math.hypot(dx,dy),u=Math.max(.001,traveled/(traveled+Math.max(0,remaining)||1))
 curve(c,b.origin.x,b.origin.y,dx/u,dy/u,calm?0:arc(b.arrowIndex),u,calm?.3:.78,1)
}
export function trail(b,end){
 events.push({origin:b.origin,end,bend:arc(b.arrowIndex),at:performance.now(),fork:b.arrowIndex>=3})
}
export function record(e){
 const m=e.moon,now=performance.now()
 marks.delete(e.targetId)
 if(m.count)marks.set(m.to||e.targetId,{count:m.count,at:now})
 if(m.burst||m.to)events.push({burst:m.burst,to:m.to,at:now,x:m.x,y:m.y-32})
}
function disc(c,n,r){
 c.fillStyle='#221539';c.strokeStyle='#deb9ff';c.lineWidth=1.5
 c.beginPath();c.arc(0,0,r+3,0,tau);c.fill();c.stroke()
 c.fillStyle=n===3?'#fff6bf':'#f7ecff'
 c.beginPath();c.arc(0,0,r,0,tau);c.fill()
 if(n<3){
  c.save();c.clip();c.fillStyle='#221539'
  if(n===1){c.beginPath();c.arc(-r*.48,-r*.28,r*.93,0,tau);c.fill()}
  else c.fillRect(-r,-r,r,2*r)
  c.restore()
 }
}
export function paint(c,monsters,calm){
 const now=performance.now()
 for(let i=events.length-1;i>=0;i--){
  const e=events[i],t=(now-e.at)/(e.origin?(e.fork?490:260):530)
  if(t>=1){events.splice(i,1);continue}
  c.save()
  if(e.origin){
   const {origin:a,end:b}=e
   if(!calm)curve(c,a.x,a.y,b.x-a.x,b.y-a.y,e.bend,1,Math.min(1,1.4-t),(1-t)*.97)
   c.globalAlpha*=1-t
   glow(c,b.x,b.y,34,'#c899ffef');star(c,b.x,b.y,15*(1-t))
  }else if(e.burst){
   c.translate(e.x,e.y);c.globalAlpha*=1-t
   const r=16+(calm?25:103)*(1-(1-t)**3)
   glow(c,0,0,r+34,'#f0d5ff');c.strokeStyle='#dac1ff';c.lineWidth=4*(1-t)
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   for(let j=0;j<14;j++){c.rotate(tau/14);star(c,r*(.72+(j%3)*.14),0,5+j%4*2)}
   star(c,0,0,31*(1-t))
  }else{
   const m=monsters.get(e.to)
   if(m&&!calm)curve(c,e.x,e.y,m.wx-48-e.x,m.wy-54-e.y,-42,t,.45,1-t*t)
  }
  c.restore()
 }
}
export function labels(c,monsters,clock,calm,lowered){
 const now=performance.now()
 for(const [id,m] of marks){
  const a=monsters.get(id),age=(now-m.at)/1000
  if(!a||a.hp<=0||age>=6){marks.delete(id);continue}
  if(a.hidden)continue
  const y=a.y+(a.stunLook(clock)?52:lowered.has(a)?34:-a.barOffset())+8
  c.save();c.translate(a.x-59,y)
  const size=1.12+(calm?0:.34*Math.max(0,1-age*3))
  c.scale(size,size);c.globalAlpha*=Math.min(1,(6-age)*3)
  glow(c,0,0,39,m.count===3?'#ffe281fb':'#bd83ffed')
  disc(c,m.count,12)
  for(let j=0;j<3;j++){
   c.fillStyle=j<m.count?'#ffed99':'#463060';c.strokeStyle='#331945'
   c.beginPath();c.arc((j-1)*9,18,3.7,0,tau);c.fill();c.stroke()
  }
  if(m.count===3){star(c,16,-10,7);star(c,-17,5,4)}
  c.restore()
 }
}
