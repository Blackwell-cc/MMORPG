// Shared blade renderer. Only an explicit server contact may start a field impact.
function makeVenom(combo){
 const [up,sweep,down]=combo.beats
 const cuts=[['right',up-58,up+46,up,0],['left',sweep-72,sweep+41,sweep,1],['right',down-65,down+70,down,2]]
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
 // Taper both ends of the ribbon along each cut.
 const history=new Map()
 function blade(ms,arm){
  const key=ms*2+(arm==='left'?1:0)
  if(Number.isInteger(ms)&&history.has(key))return history.get(key)
  const r=combo.sample(ms),p=combo.tip(r,arm)
  const v={x:p.x,y:p.y}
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
 // Directional wake on the approved dagger trajectory. No collision or damage logic.
 function trail(c,t,[hand,start,end,beat,i]){
  if(t<=start||t>=end+105)return
  const fin=i===2,flat=i===1
  const flow=sat((t-start)/55),fade=sat((t-end)/105)
  const from=Math.max(start,t-124),to=Math.min(t,end)
  const pts=[]
  for(let n=0;n<=48;n++){
   const u=n/48,p={...blade(from+(to-from)*u,hand)}
   const w=Math.sin(Math.PI*u)**.88,lag=(1-u)*flow
   // Stretch the spent portion of the wake only. The live point stays on the tip.
   if(flat){
    p.x-=lag*79;p.y+=lag*11-w*6*flow
    p.u=0;p.v=-1
   }else{
    p.x-=(fin?34:48)*lag;p.y+=(fin?-33:34)*lag
    p.u=1;p.v=(fin?-.25:.22)*(1-u)
   }
   const spikes=Math.max(0,1-Math.abs(u-.31)*18)+.66*Math.max(0,1-Math.abs(u-.58)*30)
   pts.push({...p,w,taper:w**.78,barb:w*(1+.5*spikes)})
  }
  c.save();c.globalAlpha=flow*(1-fade)**1.45
  const width=(fin?1.08:flat?.96:1)*(.32+.68*flow)
  const ink=(base,tip)=>{
   const a=pts[0],b=pts.at(-1),g=c.createLinearGradient(a.x,a.y,b.x,b.y)
   g.addColorStop(0,base+'22');g.addColorStop(.38,base);g.addColorStop(.87,tip);return g
  }
  const band=(o,w,col,arr=pts)=>strip(c,arr,o*width,w*width,col)
  band(-10,58,'#8417f22c')
  band(-17,41,'#31054fdb',pts.map(p=>({...p,w:p.barb})))
  band(-18,35,ink('#440288','#9d24fd'))
  band(-18,27,ink('#8721eb','#dc88ff'))
  band(-11,24,'#220e42')
  band(-5,20,ink('#38085b','#699800'))
  band(-3,17,ink('#528a17','#98ff00'))
  band(1,10,ink('#a9fc0c','#e4ff63'))
  band(5,4,ink('#d8ff80','#ffffff'))
  band(17,1.8,'#b7ff55')
  band(-42,1.5,'#efacff')
  band(31,1.1,'#abf93d')
  for(let j=0;j<10;j++){
   const p=pts[3+j*4],d=(j%3?1:-1)*(25+rand(beat+j)*44)
   const x=p.x+p.u*d,y=p.y+p.v*d
   drop(c,x,y,flat?0:fin?1.2:-1.2,1.2+rand(j+39)*3,j%3===0)
  }
  const p=pts.at(-1)
  glow(c,p.x,p.y,44,'#bfff50ce')
  star(c,p.x,p.y,19,t*.004,'#ffffdc')
  c.restore()
 }
 function drop(c,x,y,a,s,dark){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
  c.beginPath();c.moveTo(-3.2,0)
  c.bezierCurveTo(-1,-.23,.82,-2,1,0)
  c.bezierCurveTo(.82,2,-1,.23,-3.2,0)
  c.fillStyle=dark?'#9e29ef':'#aafa0c';c.fill()
  c.strokeStyle=dark?'#4d0d81':'#42780c';c.lineWidth=.19;c.stroke()
  c.fillStyle=dark?'#ffbaff':'#ffffbc';c.beginPath();c.ellipse(.04,-.29,.57,.18,-.14,0,TAU);c.fill();c.restore()
 }
 function ray(c,x,y,a,len,w,color){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color
  c.beginPath();c.moveTo(-.16*len,0);c.lineTo(.08*len,w);c.lineTo(len,0);c.lineTo(.11*len,-w);c.fill()
  c.restore()
 }
 // Two hooked fangs snap shut over the last contact.
 function bite(c,x,y,p){
  c.save();c.translate(x,y);c.rotate(-.33+p*.18)
  const r=.75+Math.sin(sat(p*1.6)*Math.PI)*.32
  c.scale(r,r)
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(11*(1-p),11*p)
   c.beginPath();c.moveTo(21,-93)
   c.quadraticCurveTo(123,-39,24,65)
   c.quadraticCurveTo(74,-24,21,-93)
   c.fillStyle='#41065e';c.strokeStyle='#b354ff';c.lineWidth=5;c.stroke();c.fill()
   c.beginPath();c.moveTo(40,-71);c.quadraticCurveTo(101,-14,24,65)
   c.quadraticCurveTo(78,-19,40,-71)
   c.fillStyle='#bfff21';c.fill()
   c.strokeStyle='#efff9a';c.lineWidth=2;c.stroke()
   c.restore()
  }
  c.restore()
 }
 function impact(c,t,h){
  const age=t-h.ms,fin=h.i===2,p=sat(age/(fin?188:118)),k=1-p
  const {x,y}=h,axis=[-1.24,-.09,.94][h.i]
  c.save()
  if(k>0){
   c.globalAlpha=k**.8
   glow(c,x,y,fin?139:96,'#8e14fdef')
   if(fin)bite(c,x+79+p*28,y+6,p)
   glow(c,x,y,fin?85:55,'#c3fe18ed')
   for(const sign of [0,Math.PI]){
    const a=axis+sign,length=(fin?169:124)*(sign?.66:1)*(.8+.37*Math.sin(Math.PI*p))
    ray(c,x,y,a,length*1.12,16*k,'#4a0064d0')
    ray(c,x,y,a,length*1.07,11*k,'#c05dff')
    ray(c,x,y,a,length,8*k,'#aaff01')
    ray(c,x,y,a,length*.93,3.5*k,'#ffffec')
    ray(c,x,y,a+1.31,length*.58,6*k,'#deff6d')
   }
   star(c,x,y,(fin?52:36)*k,axis+.34,'#fffeda')
  }
  for(let j=0;j<(fin?32:21);j++){
   const n=j+39*h.i,q=sat(age/(119+rand(n+101)*121))
   if(q===1)continue
   const a=rand(n)*4-2+(h.i-1)*.26
   const d=(45+(fin?159:128)*(1-(1-q)**2))*(.78+.29*rand(n+17))
   const tx=x+d*Math.cos(a),ty=y+Math.min(d*Math.sin(a)+42*q*q,(-y+8)*(1-(1-q)**3)+40)
   c.globalAlpha=(1-q)**.68*(j%2?sat(q*6):1)
   if(j%2)drop(c,tx,ty,a+q*q*.7,(fin?1.1:.88)*(2+rand(n)*4)*(1-q*.4),j%3===0)
   else ray(c,tx,ty,a,(16+rand(n+80)*56)*(1-q),j%3?2.8:5,j%3?'#caff32':'#c965ff')
  }
  c.restore()
 }
 function blades(c,t,behind){
  for(const cut of cuts)if((cut[4]===1)===behind)trail(c,t,cut)
 }
 return {blade,cuts,blades,impact}
}
// Review target only.
const venom=(()=>{
 const {blade,cuts,blades,impact}=makeVenom(combo)
 const sat=v=>Math.max(0,Math.min(1,v))
 const TAU=2*Math.PI
 const tint=document.createElement('canvas')
 tint.width=art.slime.width;tint.height=art.slime.height
 const tc=tint.getContext('2d')
 tc.drawImage(art.slime,0,0);tc.globalCompositeOperation='source-in'
 tc.fillStyle='#eeffac';tc.fillRect(0,0,tint.width,tint.height)
 const time=(t,mode)=>mode==='cancel'&&t>combo.guard?Math.max(0,combo.guard-(t-combo.guard)*.92):t
 // A contact is a single event per beat, including the downstroke.
 const hits=combo.beats.map((ms,i)=>{
  const {x,y}=blade(ms,cuts[i][0])
  return {ms,i,x,y}
 })
 const events=(t,mode)=>mode==='hit'?hits.filter(h=>t>=h.ms&&t-h.ms<240):[]
 function enemy(c,t,mode,lit){
  const last=events(t,mode).at(-1),age=last?t-last.ms:400
  const strength=last?.i===2?1.55:1
  const push=Math.sin(Math.PI*sat(age/185)**.62)*strength
  const squash=Math.sin(Math.PI*sat(age/118)*2)*(1-sat(age/118))*strength
  const x=(mode==='miss'?555:309)+push*31
  const hop=push*(last?.i===1?4:23)
  c.save()
  c.drawImage(art.shadow,x-140,-24,291,60)
  c.translate(x,-hop)
  c.rotate(push*.13)
  c.scale(1+.11*squash,1-.135*squash+.023*Math.sin(t*TAU/combo.loop))
  c.drawImage(art.slime,-175,-342,350,350)
  if(lit&&age<108){c.globalAlpha=.39*(1-age/108)**1.4;c.drawImage(tint,-175,-342,350,350)}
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
