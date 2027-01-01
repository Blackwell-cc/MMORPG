// Shared blade renderer. Only an explicit server contact may start a field impact.
function makeWind(combo){
 const [up,sweep,cross]=combo.beats
 const cuts=[
  ['right',up-64,up+49,up,0],['left',sweep-76,sweep+47,sweep,1],
  ['left',cross-66,cross+55,cross,2],['right',cross-65,cross+52,cross,2]
 ]
 const sat=v=>Math.max(0,Math.min(1,v))
 const TAU=2*Math.PI
 const rand=i=>{const a=Math.sin(i*12.9898+4.276)*43758.545;return a-Math.floor(a)}
 function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function star(c,x,y,r,angle,color){
  c.save();c.translate(x,y);c.rotate(angle)
  c.fillStyle=color;c.beginPath();c.moveTo(-r,0)
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,0,-r);c.rotate(Math.PI/2)}
  c.fill();c.restore()
 }
 // Resample each blade independently. The bright leading edge stays on its tip.
 // Offset the inside of the ribbon toward the grip, taper both ends.
 const history=new Map()
 function blade(ms,arm){
  const key=ms*2+(arm==='left'?1:0)
  if(Number.isInteger(ms)&&history.has(key))return history.get(key)
  const r=combo.sample(ms),p=combo.tip(r,arm),h=r[arm].hand
  const v={x:p.x,y:p.y,u:(p.x-h.x)/113,v:(p.y-h.y)/113}
  if(Number.isInteger(ms))history.set(key,v)
  return v
 }
 function strip(c,points,offset,width,color){
  c.beginPath()
  for(const side of [-1,1]){
   for(let n=0;n<points.length;n++){
    const p=points[side>0?points.length-1-n:n],d=offset*p.taper+width*p.w*side
    c.lineTo(p.x+p.u*d,p.y+p.v*d)
   }
  }
  c.closePath();c.fillStyle=color;c.fill()
 }
 function trail(c,t,[hand,start,end,beat,i]){
  const age=t-end
  if(t<=start||age>=127)return
  const from=Math.max(start,t-133),to=Math.min(t,end)
  const f=sat((t-start)/52)*(1-sat(age/127))**1.3
  const pts=[]
  for(let n=0;n<=40;n++){
   const u=n/40,ms=from+(to-from)*u,p={...blade(ms,hand)}
   const w=Math.sin(Math.PI*u)**1.18
   // A shallower, stretched edge on the horizontal left-hand sweep.
   if(i===1){
    // The silk wake lifts into the plane of the outstretched arm.
    const lag=(1-u)*sat((t-start)/68)
    p.y-=lag*98;p.x-=lag*42;p.u=0;p.v=-.78
   }
   if(i===2){
    // Breadth at the tail separates the two mirrored strikes.
    p.x+=32*(1-u)*sat((t-start)/64)
    p.u*=.69;p.v*=.69
   }
   pts.push({...p,w,taper:w**.68})
  }
  c.save();c.globalAlpha=f
  const size=i===2?1.08:.88
  strip(c,pts,-29,47*size,'#1bcfda22')
  strip(c,pts,-13,39*size,'#22efda32')
  strip(c,pts,-12,26*size,'#008d9b94')
  strip(c,pts,-5,17*size,'#25fadbca')
  strip(c,pts,2,8*size,'#b5fff9')
  strip(c,pts,4,4*size,'#ffffff')
  strip(c,pts,21,1.85,'#8ffff3')
  strip(c,pts,-32,2,'#ffdc86')
  strip(c,pts,-43,1.3,'#64fff0')
  for(let j=0;j<9;j++){
   const p=pts[4+j*4],offset=(j%2?1:-1)*(28+rand(beat+j)*49)
   const x=p.x+p.u*offset,y=p.y+p.v*offset
   star(c,x,y,2+rand(j+39)*5,.15+t*.003,j%3?'#bafff8':'#ffda72')
  }
  const p=pts.at(-1)
  glow(c,p.x,p.y,53,'#49ffedb0')
  star(c,p.x,p.y,17,beat*.1+t*.005,'#fffede')
  c.restore()
 }
 // Split-vane feathers with a fine gilt quill. Understated during the recovery.
 function feather(c,x,y,rot,s){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s)
  c.beginPath();c.moveTo(-16,2);c.quadraticCurveTo(-9,-8,1,-6)
  c.lineTo(-2,-3);c.lineTo(5,-6);c.quadraticCurveTo(10,-6,18,-9)
  c.quadraticCurveTo(11,1,6,2);c.lineTo(7,-1);c.lineTo(2,4);c.quadraticCurveTo(-6,8,-16,2)
  const g=c.createLinearGradient(-10,6,9,-9)
  g.addColorStop(0,'#1bb8b1');g.addColorStop(.62,'#b3fff6');g.addColorStop(1,'#fffad7')
  c.fillStyle=g;c.fill()
  c.strokeStyle='#fff3be';c.lineWidth=1.15
  c.beginPath();c.moveTo(-21,3);c.quadraticCurveTo(-1,2,14,-7);c.stroke()
  c.restore()
 }
 function ray(c,x,y,a,len,w,color){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color
  c.beginPath();c.moveTo(-.16*len,0);c.lineTo(.08*len,w);c.lineTo(len,0);c.lineTo(.11*len,-w);c.fill()
  c.restore()
 }
 function impact(c,t,h){
  const age=t-h.ms,fin=h.i===2,p=sat(age/(fin?212:142)),k=1-p
  const {x,y}=h
  c.save()
  if(k>0){
   c.globalAlpha=k**.8
   glow(c,x,y,fin?138:92,'#21e9ffba')
   glow(c,x,y,fin?79:57,'#fffca5ee')
   const lines=fin?[.77,-.77]:h.i===0?[-1.31]:[-.11]
   for(const a of lines)for(const sign of [0,Math.PI]){
    const length=(fin?200:130)*(sign?.52:1)*(.72+.45*Math.sin(Math.PI*p))
    ray(c,x,y,a+sign,length,16*k,'#03e5ef98')
    ray(c,x,y,a+sign,length,8*k,'#abfff4')
    ray(c,x,y,a+sign,length,3.6*k,'#ffffff')
   }
   star(c,x,y,(fin?55:37)*k,.18+age*.002,'#fffed4')
  }
  for(let j=0;j<(fin?26:15);j++){
   const n=j+30*h.i,a=rand(n)*4.2-2.1,q=sat(age/(130+rand(n+101)*125))
   const d=(20+(fin?224:148)*(1-(1-q)**2))*(.48+.62*rand(n+17))
   c.globalAlpha=(1-q)**.82
   ray(c,x+d*Math.cos(a),y+d*Math.sin(a)+48*q*q,a,(12+rand(n+80)*40)*(1-q),j%3?3:4.5,j%3?'#ffdb7c':'#dcfffc')
  }
  for(let j=0;j<(fin?6:3);j++){
   const n=j+8*h.i,q=sat(age/(252+rand(n+60)*98))
   const a=(j%2?1:-1)*(.48+rand(n+90)*1.45),d=(40+(fin?168:123)*(1-(1-q)**2))
   c.globalAlpha=Math.sin(q*Math.PI)**.62
   feather(c,x+Math.cos(a)*d,y+Math.sin(a)*d+q*q*62,a+q*3.6,(fin?1.15:.86)*(.63+rand(n)*.49))
  }
  c.restore()
 }
 function blades(c,t,behind){
  for(const cut of cuts)if((cut[4]===1)===behind)trail(c,t,cut)
 }
 return {blade,cuts,blades,impact}
}
// Review target only.
const wind=(()=>{
 const {blade,cuts,blades,impact}=makeWind(combo)
 const sat=v=>Math.max(0,Math.min(1,v))
 const TAU=2*Math.PI
 const tint=document.createElement('canvas')
 tint.width=art.slime.width;tint.height=art.slime.height
 const tc=tint.getContext('2d')
 tc.drawImage(art.slime,0,0);tc.globalCompositeOperation='source-in'
 tc.fillStyle='#fffbd9';tc.fillRect(0,0,tint.width,tint.height)
 const time=(t,mode)=>mode==='cancel'&&t>combo.guard?Math.max(0,combo.guard-(t-combo.guard)*.92):t
 // A contact is a single event per beat, including the two-blade finish.
 const hits=combo.beats.map((ms,i)=>{
  const r=combo.sample(ms),hand=i===1?'left':'right',a=r[hand].hand,b=combo.tip(r,hand)
  const f=i===0?.93:i===1?.62:.56
  return {ms,i,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
 })
 const events=(t,mode)=>mode==='hit'?hits.filter(h=>t>=h.ms&&t-h.ms<350):[]
 function enemy(c,t,mode,lit){
  const last=events(t,mode).at(-1),age=last?t-last.ms:400
  const strength=last?.i===2?1.55:1
  const push=Math.sin(Math.PI*sat(age/185)**.62)*strength
  const squash=Math.sin(Math.PI*sat(age/118)*2)*(1-sat(age/118))*strength
  const x=(mode==='miss'?507:328)+push*31
  const hop=push*(last?.i===1?4:23)
  c.save()
  c.drawImage(art.shadow,x-140,-24,291,60)
  c.translate(x,-hop)
  c.rotate(push*.13)
  c.scale(1+.11*squash,1-.135*squash+.023*Math.sin(t*TAU/combo.loop))
  c.drawImage(art.slime,-176,-344,352,352)
  if(lit&&age<108){c.globalAlpha=.53*(1-age/108)**1.4;c.drawImage(tint,-176,-344,352,352)}
  c.restore()
 }
 function paint(c,t,mode,behind=false){
  if(mode==='cancel')return
  blades(c,t,behind)
  if(behind)return
  for(const h of events(t,mode))impact(c,t,h)
 }
 return {paint,time,events,enemy,blade,cuts,hits}
})()
