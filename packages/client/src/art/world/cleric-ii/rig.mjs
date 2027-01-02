import {createGait,scale} from './stride.mjs'
import {at, RAD, solve} from '../codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
import {sample} from './attack.mjs'
import {layers} from './layers.mjs'
export {scale}
const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,u)=>a+(b-a)*u
const smooth=t=>t*t*(3-2*t)
const point=(p,q,u)=>({x:mix(p.x,q.x,u),y:mix(p.y,q.y,u),a:mix(p.a,q.a,u)})
const masks=new Map()
function path(s){if(!masks.has(s))masks.set(s,new Path2D(s));return masks.get(s)}
function place(c,p,fn){
 c.save();c.translate(p.x,p.y);c.rotate(p.a*RAD);fn();c.restore()
}
function paint(c,d,col,width=2.4,stroke='#301923'){
 const p=path(d)
 c.fillStyle=col;c.fill(p)
 if(width){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function link(c,a,b,w,palette){
 const d=Math.hypot(a.x-b.x,a.y-b.y)
 place(c,{...a,a:Math.atan2(b.y-a.y,b.x-a.x)/RAD},()=>{
  const g=c.createLinearGradient(0,-w/2,0,w/2)
  palette.forEach((v,i)=>g.addColorStop(i/(palette.length-1),v))
  c.fillStyle=g;c.lineWidth=2.6;c.strokeStyle='#29151c'
  c.beginPath();c.roundRect(-w*.42,-w/2,d+w*.84,w,w*.44);c.fill();c.stroke()
 })
}
const leather=['#362028','#754535','#ab7060','#663a31','#321d26']
const silk=[['#704625','#cf9437','#fff8df','#fffefa','#c68436'],['#231522','#563646','#79545a','#49313d','#1b121c']]
const rest=solve()
export function createRig(images){
 const common=createGait(), outfit={body:false,legs:false,main:false,off:false}
 let time=0,weight=0,travel=0,pendulum=0,angularVelocity=0,dir=1,last,brake
 function advance(dt,move,distance=242*dt){
  time+=dt
  if(move){dir=move;travel+=distance*dir}
  if(!move&&common.moving)brake=last
  weight=clamp(weight+dt*(move?6:-6))
  common.advance(dt,move,distance)
  const raw=common.poseFor(),r={...raw}
  if(!move&&brake&&weight>0){
   for(const k of ['chest','root','neck','head'])r[k]=point(raw[k],brake[k],smooth(weight))
  }
  for(const key of ['near','far']){
   const f=key==='far',l=r[key]={},v=move?raw[key]:brake?.[key]??rest[key]
   for(const j of ['hip','knee','ankle'])l[j]=point(rest[key][j],v[j],move?1:smooth(weight))
   // The open stance closes into a forward stride. Toe roll follows the planted ankle.
   l.ankle.x+=(f?2:5)*(1-smooth(weight))
   l.ankle.y=mix(-22,l.ankle.y,smooth(weight))
  }
  // Damped pendulum driven by the pole's motion, with some follow-through at a stop.
  const swing=(r.far.ankle.x-r.near.ankle.x)/170*smooth(weight)
  const target=Math.sin(time*2.85)*3+smooth(weight)*7-4*swing
  angularVelocity+=(96*(target-pendulum)-9*angularVelocity)*dt
  pendulum+=angularVelocity*dt
  last=r
 }
 advance(0,0)
 function pose(id,ms=0){
  const cast=sample(id,ms)
  const t=time,m=smooth(weight),ch=last.chest,wave=Math.sin(t*2.05+id*.6)
  const push=(last.far.ankle.x-last.near.ankle.x)/170*m
  const body={...ch,y:ch.y-2*wave,a:ch.a*(id?.91:.78)}
  const legs={}
  if(cast){
   body.x+=cast.x;body.y+=cast.y;body.a+=cast.tilt
   const s=solve({x:cast.x*.68,y:-151+cast.y,near:[-52,-22,0],far:[51+cast.step,-24-cast.lift,-cast.lift*.62]})
   // Transfer leg weight to the live stride without interrupting the arm clock.
   for(const k of ['near','far']){
    legs[k]={...s[k]}
    if(m)for(const j of ['hip','knee','ankle'])legs[k][j]=point(s[k][j],last[k][j],m)
   }
  }
  const mount=(i,[x,y],a=0)=>{const l=layers[i];return at(body,(x-l.x)*l.s,151+(y-l.floor)*l.s,a-body.a)}
  const anchor=mount(id,layers[id].neck,last.head.a*.78+wave*.75)
  if(cast)anchor.a+=cast.nod
  if(outfit.body)anchor.y+=id?8:-7
  const right=mount(id,layers[id].grip,-m*(id?7:6)+push*3+wave*1.2)
  right.x-=m*(id?6:4)+push*13+5
  right.y-=m*(id?12:11)+Math.abs(push)*4+wave
  const shoulder=mount(id,layers[id].shoulder,body.a)
  let joint
  if(cast&&id){
   // Class I upper arm and forearm angles. Blend into the illustrated neutral grip.
   const amount=cast.blend
   const turn=amount*Math.max(0,cast.tilt)/17
   shoulder.x+=turn*26;shoulder.y+=turn*6
   joint=at({...shoulder,a:cast.gx},50,0,cast.gy-cast.gx)
   const hand=at(joint,47,0)
   right.x=mix(right.x,hand.x,amount);right.y=mix(right.y,hand.y,amount)
   right.a=mix(right.a,cast.roll,amount)
   joint=point(point(right,shoulder,.48),joint,amount)
   joint.y+=10*(1-amount)
  }else if(cast){
   right.x+=cast.gx;right.y+=cast.gy;right.a+=cast.roll
   shoulder.x+=Math.max(0,cast.gx)*.24
  }
  // Roll about the staff tip in idle and lift it clear of the ground in motion.
  const staff=layers[outfit.main?1-id:id],a=right.a*RAD
  const tip=staff.s*((staff.floor-staff.grip[1])*Math.cos(a)+(staff.x===366?13:24)*Math.sin(a))
  right.y=Math.min(right.y,-tip-3-m*9)
  const left=mount(id,layers[id].tome,body.a*.5-push*4+wave)
  left.x+=7*push;left.y-=m*12
  if(cast){
   left.x+=cast.bx;left.y+=cast.by;left.a+=cast.pitch
  }
  const elbow=joint??point(right,shoulder,.48)
  if(!joint)elbow.y+=10+5*push+clamp((cast?.gx??0)/90)*30
  const rear=at(body,44,-71),crook=point(rear,left,.48)
  crook.y+=id&&cast?7+cast.blend*(8+Math.max(0,cast.by+55)*.1):7
  return {...last,...legs,body,m,anchor,right,left,shoulder,elbow,rear,crook,mount,push,cast,
   trail:wave*1.3+m*(id?15:11)+push*4+(cast?.trail??0),
   sway:pendulum+(cast?.sway??0)}
 }
 // Art-space sockets, shared by the hanging lamp drawing and the projectile.
 function lampFrame(r,p,id){
  const hook=at(r.right,(213-p.grip[0])*p.s,(123-p.grip[1])*p.s)
  const swing=Math.min(r.right.a+4,r.sway+r.right.a*.65)
  return {...hook,a:r.cast&&id?mix(swing,r.sway,r.cast.blend):swing}
 }
 function source(id,r){
  const wand=outfit.main?1-id:id,p=layers[wand]
  return wand?at(lampFrame(r,p,id),0,(194-123)*p.s):
   at(r.right,(209-p.grip[0])*p.s,(99-p.grip[1])*p.s)
 }
 function draw(c,id,r,opts={}){
  const {right,left,body,anchor,m,mount}=r
  const slot=k=>outfit[k]?1-id:id
  const coat=slot('body'),boots=slot('legs'),wand=slot('main'),book=slot('off')
  const b=layers[coat],p=layers[wand],l=layers[book]
  const torso=[b.x,b.floor-151/b.s]
  function cut(i,key,j,origin,sz=layers[i].s){
   const d=typeof key==='number'?layers[i].boots[key]:layers[i][key]
   place(c,j,()=>{c.scale(sz,sz);c.translate(-origin[0],-origin[1]);c.clip(path(d));c.drawImage(images[i],0,0)})
  }
  c.save();c.lineJoin='round'
  // Slot painters run in rig order. Returning true replaces only this attachment.
  const replace=opts.replacePart
  if(!replace?.('cape')){
   const capeTop=mount(coat,b.robe,body.a*.35+r.trail)
   place(c,capeTop,()=>{
    // Continuous fabric underneath the staff and legs.
    c.scale(1+.08*m,1-.16*m-Math.max(0,r.cast?.trail??0)*.0045)
    const g=c.createLinearGradient(-136,79,115,102)
    ;(coat?['#461020','#a02546','#3d1525','#200f1c','#7d1635','#2e1625']:['#f4bd87','#fff8e1','#cf947a','#fff0cb','#fdf2d6','#9e583b']).forEach((v,i)=>g.addColorStop(i/5,v))
    if(coat){
     paint(c,'M-12 2Q-34 75 -101 94Q-151 111 -153 153L-126 136L-124 146Q-86 121 -66 117Q-134 157 -133 197L-101 175L-110 205Q-74 174 -44 190L-21 179Q19 216 59 205L68 190 104 205 100 187 126 198Q140 172 126 146L148 162Q152 117 105 83L52 17Z',g)
     paint(c,'M-14 39Q-77 111 -129 124Q-85 106 -69 118L-88 133Q-20 114 0 73M-116 179L-74 150 -79 164 -46 136 -35 99Z','#34111fa8',0)
     paint(c,'M-72 167Q-29 127 -9 71L68 92 110 185 61 170Q31 196 -23 173Z','#40101d',1.4)
     paint(c,'M-115 177Q-52 117 -23 80L-37 145 -71 183 -54 150Z','#b3244599',0)
     paint(c,'M64 81Q136 132 124 189L100 155 104 179 73 152Z','#8e1b37',1.7)
     paint(c,'M81 118L109 149 105 140 115 149 103 116Z','#d1435966',0)
     paint(c,'M-146 138Q-142 117 -111 108L-133 121Z M-125 182L-113 159 -87 148Z','#cc466577',0)
    }else{
     paint(c,'M-4 2Q-32 74 -100 102Q-149 125 -139 156Q-135 168 -112 174L-101 160Q-49 195 3 182Q53 204 87 176L110 187 147 161Q119 104 81 63L62 6Z',g)
     paint(c,'M-133 157Q-118 139 -82 165Q-18 120 33 133L112 171Q73 200 24 179Q-25 169 -52 182L-104 154 -112 173Z','#824730',1.7)
     paint(c,'M-140 148Q-125 129 -87 152Q-64 163 -51 165L-51 179Q-119 140 -139 157ZM103 169L139 148 146 161 110 185Z','#e2a23b',1.1,'#915121')
     paint(c,'M-116 118Q-66 96 -17 50Q-68 108 -83 138Q-98 124 -116 118M103 118L132 151 109 161Z','#fff7dd',0)
     paint(c,'M-68 147Q-69 136 -63 129L-59 129 -55 135 -62 131 -67 149Q-75 130 -87 134L-80 131 -74 133 -79 126 -72 126 -69 105 -64 124 -67 132 -73 136Z','#e0a139',1,'#b1621c')
     paint(c,'M82 67Q125 121 121 154L103 166 94 155Z','#fff6d3',0)
     paint(c,'M-126 121Q-85 110 -66 87Q-74 108 -126 121Z','#d18c5e75',0)
    }
   })
  }
  function leg(key){
   if(replace?.(key))return
   const {hip,knee,ankle}=r[key]
   link(c,hip,knee,47,leather);link(c,knee,ankle,44,leather)
   const i=key==='far'||m>.08?1:0
   const k=layers[boots]
   const toe={...ankle}
   if(i===1)toe.x-=3
   if(m>0&&key==='far')toe.y+=m*3
   place(c,toe,()=>{
    paint(c,'M-21 -14L-22 -42Q-4 -47 22 -43L24 -18Q12 -27 -4 -22Z',boots?'#472e32':'#704439',1.8)
    paint(c,'M-23 -34Q-10 -42 18 -37L23 -29Q-7 -34 -21 -25Z',boots?'#755049':'#935841',1.7)
   })
   cut(boots,i,toe,k.foot[i],i===1?(boots?.69:.72):k.s)
  }
  leg('far')
  // Rear sleeve, pelvis and the near leg sit under the front panels.
  const {rear,crook}=r
  if(!replace?.('back')){
   if(r.cast){
    link(c,rear,crook,40,silk[coat])
    link(c,crook,left,33,silk[coat])
   }else link(c,rear,left,36,silk[coat])
   place(c,body,()=>paint(c,'M-52 -54L43 -50 70 22 50 58 -45 61 -72 44Z',coat?'#39222c':'#242044'))
  }
  leg('near')
  if(!replace?.('body')){
   const tail={...body,a:body.a*.48+m*4+r.push*3,y:body.y-9*m}
   cut(coat,'bib',tail,torso)
   if(!coat)cut(coat,'hem',tail,torso)
   place(c,body,()=>paint(c,'M-58 -77L-5 -104 50 -83 55 -28 52 36 9 38 -15 36 -54 52Z',coat?'#47303a':'#eee0cf'))
   cut(coat,'body',body,torso)
   if(coat)cut(coat,'hem',{...body,a:body.a+r.push*2},torso)
   // Sleeve follows shoulder and elbow. Glove and pole share an invariant grip.
   link(c,r.shoulder,r.elbow,40,silk[coat])
   link(c,r.elbow,right,29,leather)
   const aim=r.cast?r.elbow:right
   const sleeve={...r.shoulder,a:Math.atan2(aim.y-r.shoulder.y,aim.x-r.shoulder.x)/RAD-Math.atan2(b.grip[1]-b.shoulder[1],b.grip[0]-b.shoulder[0])/RAD}
   if(r.cast&&!id)sleeve.a=Math.max(-74,Math.min(47,(sleeve.a+540)%360-180))
   cut(coat,'arm',sleeve,b.shoulder)
   const cuff=point(right,r.elbow,.64);cuff.a=r.cast?Math.atan2(r.elbow.y-right.y,r.elbow.x-right.x)/RAD:sleeve.a
   cut(coat,'cuff',cuff,b.wrist)
   place(c,anchor,()=>{
    paint(c,'M-21 -10L17 -8 14 9 -13 10Z',id===coat?(id?'#21151b':'#2a2a56'):'#ab6551')
    if(id)paint(c,'M-73 -13Q-96 5 -77 21Q-60 17 -33 29L-9 11 4 -3Z','#342435')
   })
  }
  if(!replace?.('head')){
   cut(id,'head',anchor,layers[id].neck)
   if(id)place(c,anchor,()=>{
    c.scale(layers[id].s,layers[id].s);c.translate(-362,-248)
    c.clip(path('M251 219L283 214 344 249 346 276 316 278 269 272 242 271Z'))
    c.drawImage(images[id],0,0)
   })
  }
  if(!replace?.('collar')){
   cut(coat,'plume',body,torso)
   if(id&&!coat)place(c,anchor,()=>paint(c,'M-79 0Q-73 15 -42 16L-7 19 -33 3Z','#372231',1.6))
   place(c,id===coat?anchor:body,()=>{
    const origin=id===coat?b.neck:torso
    c.scale(b.s,b.s);c.translate(-origin[0],-origin[1])
    c.clip(path(coat?'M335 241L371 244 403 251 425 249 403 285 376 283 344 268Z':'M337 231L376 240 413 242 411 270 349 271Z'))
    c.drawImage(images[coat],0,0)
   })
  }
  if(!opts.empty){
   if(r.cast&&!opts.hideBook&&!replace?.('book')){
    cut(book,'book',left,l.tome)
    cut(book,'fingers',left,l.tome)
   }
   if(!replace?.('staff')){
    if(!opts.hideStaff)cut(wand,'staff',right,p.grip)
    if(wand&&!opts.hideStaff){
     cut(wand,'lamp',lampFrame(r,p,id),[213,123])
   }
   cut(wand,'glove',right,p.grip)
   }
   const stockBook=!r.cast&&!opts.hideBook&&!replace?.('book')
   if(stockBook)cut(book,'book',left,l.tome)
   if(opts.hideBook)cut(wand,'glove',left,p.grip)
   if(stockBook)cut(book,'fingers',left,l.tome)
  }else{
   for(const [j,angle] of [[right,0],[left,-38]]){
    place(c,{...j,a:j.a+angle},()=>{
     paint(c,'M-14 -13Q1 -24 14 -13L16 7Q10 21 -9 16Q-18 10 -14 -13Z','#4b2926')
     cut(wand,'glove',{x:0,y:0,a:0},p.grip)
    })
   }
  }
  if(opts.bones){
   c.lineWidth=2.2;c.strokeStyle='#1adeee';c.fillStyle='#ffe373'
   for(const chain of [[r.near.ankle,r.near.knee,r.near.hip,body,r.far.hip,r.far.knee,r.far.ankle],[right,r.elbow,r.shoulder,anchor,rear,crook,left]]){
    c.beginPath();for(const v of chain)c.lineTo(v.x,v.y);c.stroke()
    for(const v of chain){c.beginPath();c.arc(v.x,v.y,4.6,0,7);c.fill();c.stroke()}
   }
  }
  c.restore()
 }
 return {advance,pose,draw,source,outfit,get face(){return dir},get travel(){return travel}}
}
