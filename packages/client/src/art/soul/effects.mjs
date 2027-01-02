import {glyph,halo} from './execution-fx.mjs'
const tau=2*Math.PI,clamp=v=>Math.max(0,Math.min(1,v)),out=x=>1-(1-clamp(x))**3
const star='M0 -9L2 -2L8 0L2 2L0 9L-2 2L-8 0L-2 -2Z'
const shard='M0 -13L5 -2L2 9L-4 13L-5 0Z'
function line(c,pts,w,color){
 c.beginPath();for(const p of pts)c.lineTo(...p)
 c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function rune(c,x,y,r,a,ink,calm){
 c.save();c.translate(x,y);c.scale(1,.44)
 c.globalAlpha*=clamp(a/110)*clamp((790-a)/335)
 c.scale(r/75,r/75);halo(c,98,'#270e3cee',ink+'77')
 if(!calm)c.rotate(a*.0016)
 for(const radius of [57,70]){
  c.beginPath();c.arc(0,0,radius,0,tau);c.strokeStyle=ink;c.lineWidth=2;c.stroke()
 }
 for(let j=0;j<8;j++){
  c.rotate(tau/8)
  line(c,[[-10,55],[0,76],[10,55]],2,ink)
  line(c,[[0,36],[0,51]],1.8,'#fff1de')
  c.save();c.translate(0,64);c.scale(.55,.65);glyph(c,star,'#ffffef');c.restore()
 }
 c.restore()
}
// Connected phalanges, joint bulbs and a separate opposable thumb.
// The wrist rises through the portal, fingers close on the server hit.
function bone(c,x,y,X,Y,w){
 c.save();c.translate(x,y)
 c.rotate(Math.atan2(Y-y,X-x))
 const d=Math.hypot(Y-y,X-x)
 c.scale(d/16,w/8)
 glyph(c,'M0 -4Q-4 -1 0 3L3 4Q8 2 13 4Q19 5 17 0Q18 -5 13 -4Q7 -2 0 -4Z','#b6a0cd','#271434',1.8)
 glyph(c,'M0 -3Q9 -1 14 -3Q17 -3 15 0L3 1Q-1 1 0 -3Z','#fff3d4')
 c.restore()
}
function claw(c,x,y,sign,age,calm){
 const up=out((age-72)/238),release=clamp((age-1510)/350)
 const grip=out((age-220)/175)*(1-release)
 c.save();c.translate(x,y+5)
 c.scale(sign,1)
 c.globalAlpha*=clamp((age-69)/90)*(1-release)
 c.beginPath();c.rect(-100,-115,200,121);c.clip()
 c.translate(-43-10*(1-grip),6+44*(1-up)+42*release)
 if(!calm){c.shadowColor='#ac51ff';c.shadowBlur=7}
 c.rotate(grip*.12);c.scale(.84,.72)
 bone(c,1,6,-9,-25,9);bone(c,10,5,0,-23,8)
 glyph(c,'M-13 -19L-18 -38L-7 -48L10 -41L13 -28L2 -16Z','#533374','#251138',2)
 c.shadowBlur=0
 for(let j=0;j<4;j++){
  const px=-16+j*8,py=-37-(j===1?6:j===2?4:0)
  bone(c,-9+j*4,-21,px,py,7)
  const first=px+2+(j-1)*3+grip*4,dy=py-14+grip*4+j
  const mid=first+4+grip*9,top=dy-11+grip*(11+j)
  bone(c,px,py,first,dy,7);bone(c,first,dy,mid,top,6)
  bone(c,mid,top,mid+8,top-6+grip*14,5)
 }
 bone(c,1,-17,15,-18,9);bone(c,15,-18,23,-28,8);bone(c,23,-28,22+8*grip,-35,6)
 c.restore()
}
function grave(c,x,y,age,calm,front){
 const fade=clamp((1880-age)/340)
 c.save();c.globalAlpha*=fade
 if(!front){
  c.save();c.translate(x,y);c.scale(1,.39)
  halo(c,96,'#180529','#9c33eca8')
  c.beginPath();c.ellipse(0,0,61*out(age/180),34,0,0,tau)
  c.fillStyle='#1f0c31';c.fill();c.lineWidth=3;c.strokeStyle='#dc9aff';c.stroke()
  for(let j=0;j<9;j++){
   c.rotate(tau/9);line(c,[[29,0],[54,5],[61,-4],[83,0]],3,'#381345')
  }
  c.restore()
  rune(c,x,y,73,age,'#e8b2ff',calm)
 }else{
  for(const s of [-1,1])claw(c,x,y,s,age,calm)
  const f=clamp((age-270)/440)
  if(f>0&&f<1){
   c.save();c.translate(x,y-22);c.globalAlpha*=1-f
   halo(c,58,'#fff7ea','#bd43ff95')
   for(let i=0;i<11;i++){c.rotate(tau/11);line(c,[[20+26*f,0],[38+57*f,0]],2,'#f7c6ff')}
   c.restore()
  }
  if(!calm)for(let j=0;j<12;j++){
   const u=((age+j*91)%740)/740
   c.save();c.translate(x+Math.sin(j*7)*52,y+9-74*u)
   c.globalAlpha*=Math.sin(u*Math.PI)
   c.scale(.33,.54);glyph(c,star,'#ffe6ff','#b654ff',1);c.restore()
  }
 }
 c.restore()
}
function moon(c,x,y,face,age,calm){
 if(age<170||age>730)return
 const a=out((age-170)/390),f=clamp((age-360)/330)
 c.save();c.translate(x,y);c.scale(face,1)
 c.globalAlpha=clamp((age-170)/132)*(1-f)
 // Draw an eclipse whose lit rim collapses towards the vessel.
 c.translate(32+a*70-f*93,-18-a*21)
 c.rotate(.74-a*1.22-f*.6)
 c.scale(.34+a*.66-f*.44,.46+a*.54)
 if(!calm){c.shadowColor='#ff1821';c.shadowBlur=14}
 glyph(c,'M-79 -126C165 -138 206 87 -68 109C79 71 135 -55 -79 -126Z','#961333c9','#ff425a',3)
 glyph(c,'M-79 -126C160 -131 194 83 -68 109C105 73 137 -75 -79 -126Z','#ff4350')
 glyph(c,'M-70 -125C144 -136 212 80 -68 109C182 66 141 -120 -70 -125Z','#fff8ce')
 c.shadowBlur=0
 for(let j=0;j<13&&!calm;j++){
  c.save()
  const t=j*.208-1.22
  c.translate(Math.cos(t)*(133+18*Math.sin(j*7)),Math.sin(t)*125)
  c.rotate(t);c.scale(.5,.92);glyph(c,star,'#fff1bd','#ff4a37');c.restore()
 }
 c.restore()
}
function spirit(c,x,y,lamp,age,i){
 const turn=clamp((age-110)/360),back=clamp((age-635)/335),lane=(i%3-1)*23
 const at=q=>{
  const v=Math.sin(clamp(turn-q)*Math.PI/2)*Math.cos(clamp(back-q)*Math.PI/2)
  return [lamp.x+(x-lamp.x)*v,lamp.y+(y-lamp.y)*v+Math.sin(v*Math.PI)*(lane+(back?-7:-39))]
 }
 const pts=Array.from({length:10},(_,i)=>at(i*.033))
 c.save();c.globalAlpha*=clamp((age-80)/110)*clamp((1140-age)/180)
 line(c,pts,9,'#2375ffa6');line(c,pts,3,'#a7fbff')
 c.translate(...pts[0]);halo(c,25,'#fff','#24ebffac')
 glyph(c,'M0 -16Q17 -3 6 8Q0 13 -7 8Q-15 1 -4 -5L-5 0Q3 -5 0 -16','#c4fffd','#00849e')
 line(c,[[-4,1],[-3,5]],2,'#111a56');line(c,[[4,1],[3,5]],2,'#111a56');c.restore()
}
function label(c,x,y,text,color){
 c.save();c.font='bold 15px Prompt,sans-serif';c.textAlign='center'
 c.lineWidth=4;c.strokeStyle='#241732';c.strokeText(text,x,y)
 c.fillStyle=color;c.fillText(text,x,y);c.restore()
}
// Keep the cast below the nameplate. Split the helix around the actor
// so the rising sparks pass behind the cloak and reappear at the lamp.
function ritual(c,h,lamp,t,e,front,calm){
 const ward=e.id==='ward',age=t-e.at,p=clamp(age/e.channel)
 const finish=e.finished?clamp((t-e.finished)/390):0
 const ink=ward?'#bf80ff':'#fc325e',light=ward?'#f3dfff':'#ffc473'
 const fade=clamp(age/150)*(1-finish)
 const drift=calm?0:age*.0018
 c.save();c.globalAlpha*=fade
 if(!front){
  c.save();c.translate(h.x,h.y+2);c.scale(1,.435)
  const r=calm?77:45+32*out(age/340)+finish*20
  c.scale(r/77,r/77)
  halo(c,105,ward?'#311345e0':'#3e081eef',ink+'84')
  c.save();c.rotate(-drift)
  for(let i=0;i<8;i++){
   c.rotate(tau/8)
   line(c,[[0,53],[-8,62],[0,71],[8,62],[0,53]],1.65,ink)
   line(c,[[0,40],[0,53]],1.4,light)
   line(c,[[-24,58],[0,43],[24,58]],1.5,light)
  }
  c.restore()
  for(const radius of [49,71,78]){
   c.beginPath();c.arc(0,0,radius,0,tau)
   c.strokeStyle=radius===71?light:ink;c.lineWidth=2;c.stroke()
  }
  c.beginPath();c.arc(0,0,82,-Math.PI/2,tau*p-Math.PI/2)
  c.lineWidth=3.5;c.strokeStyle='#fffbe5';c.stroke()
  c.rotate(tau*p)
  c.translate(0,-82);halo(c,19,'#fff',ink+'bb');glyph(c,star,'#fff')
  c.restore()
  const g=c.createLinearGradient(0,h.y+5,0,h.y-106)
  g.addColorStop(0,ink+'aa');g.addColorStop(.48,ink+'55');g.addColorStop(1,ink+'00')
  c.fillStyle=g
  for(let i=-3;i<=3;i++){
   const ht=(70+37*Math.cos(i*1.8+drift*3))*out(p*2.2)
   c.fillRect(h.x+i*16-3,h.y-ht,6,ht)
  }
 }
 for(let j=0;j<14;j++){
  const a=tau*j/14+drift
  if((Math.sin(a)>0)!==front)continue
  const f=calm?(j%7)/7:((age+j*143)%800)/800
  const radius=69-22*f
  c.save();c.globalAlpha*=Math.sin(Math.PI*f)
  c.translate(h.x+Math.cos(a)*radius,h.y+Math.sin(a)*26-f*94)
  const g=c.createLinearGradient(0,-4,0,30)
  g.addColorStop(0,light);g.addColorStop(1,ink+'00')
  line(c,[[0,0],[0,26]],2,g)
  halo(c,12,'#fff',ink+'88')
  c.scale(.45,.75);glyph(c,star,'#ffffe7');c.restore()
 }
 if(front){
  c.save();c.translate(lamp.x,lamp.y)
  halo(c,15+22*p,'#fff',ink+'bd')
  c.rotate(drift);c.scale(.5+p*.55,.5+p*.55);glyph(c,star,'white');c.restore()
  if(e.finished){
   for(let i=0;i<8;i++){
    c.save();c.translate(h.x,h.y-43);c.rotate(tau*i/8)
    c.translate(0,32+out(finish)*48)
    if(ward)bone(c,-6,0,6,0,6)
    else glyph(c,shard,ink,light)
    c.restore()
   }
  }
 }
 c.restore()
}
export function effects(c,u,calm,t,h,mobs,s,front){
 const lamp=h.lampPoint??{x:h.x-25,y:h.y-24}
 c.save();c.lineCap=c.lineJoin='round'
 for(const e of s.events){
  const a=t-e.at,k=e.id
  if(e.channel){ritual(c,h,lamp,t,e,front,calm);continue}
  if(!front&&a<790&&!['seeker','rend','break'].includes(k))
   rune(c,h.x,h.y,76,a,['edge','hook','crescent'].includes(k)?'#ff6259':k==='recall'?'#79ecff':'#cc8eff',calm)
  if(front&&k==='crescent'){
   moon(c,h.x,h.y,e.face,a,calm)
   // The shockwave folds back into the lantern once the blade has hooked.
   if(a>365&&a<725){
    const f=(a-365)/360
    c.save();c.globalAlpha=Math.sin(Math.PI*f)
    const x=h.x+e.face*196,y=h.y-36
    const pt=v=>[x+(lamp.x-x)*v,y+(lamp.y-y)*v+Math.sin(Math.PI*v)*34]
    const pts=Array.from({length:16},(_,j)=>pt(clamp(f-j*.023)))
    line(c,pts,8,'#8d0026aa');line(c,pts,4,'#ff214a');line(c,pts,1.75,'#ffdfab')
    c.translate(...pts[0]);halo(c,24,'#ffebce','#ff1643aa');glyph(c,star,'#fff')
    c.restore()
   }
  }
  if(front&&k==='break'&&a<560){
   for(let i=0;i<14;i++){
    c.save();c.translate(e.x/u,e.y/u-28);c.rotate(tau*i/14)
    c.translate(0,210*out(a/555));c.globalAlpha=1-a/560;bone(c,0,0,0,19,8);c.restore()
   }
  }
  for(const [i,l] of e.links.entries()){
   const m=!l.lost&&mobs.get(l.id),x=m?m.x:l.x/u,y=m?m.y:l.y/u
   if(k==='grasp'){grave(c,x,y,a,calm,front);continue}
   if(!front)continue
   if(k==='recall')spirit(c,x,y-23,lamp,a,i)
   if(k==='hook'&&a<710){
    c.save();c.translate(h.x,h.y-45);c.globalAlpha=clamp((710-a)/225)
    const dx=x-h.x,dy=y-h.y+24,d=Math.hypot(dx,dy)*out(a/290)
    c.rotate(Math.atan2(dy,dx))
    for(let j=0;j<d;j+=12){
     c.beginPath();c.ellipse(j,0,8,j%24?2:5,0,0,tau)
     c.lineWidth=4;c.strokeStyle='#49142b';c.stroke();c.lineWidth=2;c.strokeStyle='#ffbf78';c.stroke()
    }
    c.translate(d,0);glyph(c,'M-6 -4L1 -22Q39 -4 4 24Q15 3 -6 -4Z','#ef364a','#ffe7ae',2);c.restore()
   }
   const since=t-l.beats.at(-1)
   if(since<295&&k!=='rend'){
    c.save();c.translate(x,y-22);c.globalAlpha=1-since/295;halo(c,44,'#fff',k==='recall'?'#4af1ffab':'#ff434bbd')
    c.scale(2,3);glyph(c,star,'#fff6d4');c.restore()
   }
  }
 }
 for(const id of ['ward','edge','cycle']){
  if(!s[id])continue
  const n=id==='ward'?6:3
  for(let j=0;j<n;j++){
   const a=j*tau/n+(calm?.42:t*.003),z=Math.sin(a)
   if((z>0)!==front)continue
   c.save();c.translate(h.x+Math.cos(a)*64,h.y-37+z*23)
   if(id==='ward'){
    c.rotate(.4*Math.cos(a));halo(c,31,'#fff','#c79bff7a')
    glyph(c,'M-12 -15L0 -21L12 -15L10 8L0 17L-10 8Z','#48216bab','#eddfff',2)
    bone(c,-5,-10,5,6,6);bone(c,5,-10,-5,6,6)
   }else{
    c.rotate(a);halo(c,26,'#fff',id==='edge'?'#f51340b8':'#41c5ff98')
    glyph(c,shard,id==='edge'?'#ff5056':'#7afffd','#fff')
   }
   c.restore()
  }
 }
 if(front){
  for(const id of s.marks){
   const m=mobs.get(id)
   if(m){c.save();c.translate(m.x+30,m.y-48);c.rotate(.7);bone(c,0,-10,0,10,7);bone(c,-10,0,10,0,7);c.restore()}
  }
  for(const v of s.alerts){
   const age=t-v.at,a=clamp(age/960)
   if(v.id==='soul'){
    const x=v.x/u,y=v.y/u-25
    c.save();c.translate(x+(lamp.x-x)*a,y+(lamp.y-y)*a-58*Math.sin(a*Math.PI))
    halo(c,21,'#efffff','#22bbff9f');glyph(c,star,'white');c.restore()
   }
   const txt={cycle:'+'+v.n+' MP',scent:'+'+v.n+' HP',will:'วิญญาณ +1',miss:'พลาด',finish:'คมเคียวทมิฬ'}[v.id]
   if(txt)label(c,v.x!=null?v.x/u:h.x-60,(v.y!=null?v.y/u:h.y)-64-27*a,txt,v.id==='scent'?'#88ffad':'#c8faff')
  }
 }
 c.restore()
}
