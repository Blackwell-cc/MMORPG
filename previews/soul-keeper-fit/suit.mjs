import {sleeveImage,stripImage} from './novice-item-fit.mjs'
import {displaySettings} from '../../logic/display-settings.ts'
let closeup=false
window.addEventListener('keydown',ev=>{
 if(ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey)return
 const key={F6:'head',F4:'body',F8:'cape',F9:'spirit',F10:'fx'}[ev.code]
 if(key){opt[key]=!opt[key];ev.preventDefault();ev.stopImmediatePropagation();return}
 if(ev.code==='F2'){
  const cam=window.__upclassGame?.scene.getScenes(true)[0]?.cameras.main
  if(!cam)return
  closeup=!closeup
  cam.setZoom(closeup?2.35:.805);cam.setFollowOffset(0,closeup?50:0)
  displaySettings.set({playerNames:!closeup});ev.preventDefault()
 }
},true)
const q=Math.PI/180,sin=Math.sin,cos=Math.cos,TAU=2*Math.PI
const set={},opt={body:true,head:true,cape:true,spirit:true,fx:true},states=new WeakMap()
let loaded=false
const load=n=>new Promise((resolve,reject)=>{const i=new Image;i.onload=()=>resolve(i);i.onerror=reject;i.src='/sk-'+n+'.png'})
const slice=(sheet,x,y,w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;a.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h);return a}
Promise.all(['set','limbs','wisp'].map(load)).then(([a,b,w])=>{
 for(const [key,rect] of Object.entries({head:[61,97,544,393],torso:[741,53,417,532],pad:[90,755,475,355],cape:[601,654,622,583]}))set[key]=slice(a,...rect)
 for(const [key,rect] of Object.entries({sleeve:[164,78,261,350],cuff:[630,74,281,337],glove:[1096,119,299,305],thigh:[97,540,362,400],shin:[648,526,226,432],boot:[1076,519,355,448]}))set[key]=slice(b,...rect)
 set.wisp=w; loaded=true
})
const save=(c,x,y,angle,paint)=>{c.save();c.translate(x,y);c.rotate(angle);paint();c.restore()}
function glow(c,x,y,r,rgb,power){
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=power
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba('+rgb+',.91)');g.addColorStop(.34,'rgba('+rgb+',.48)');g.addColorStop(1,'rgba('+rgb+',0)')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function glint(c,x,y,n,angle,color){
 save(c,x,y,angle,()=>{c.fillStyle=color;c.beginPath()
 for(let i=0;i<8;i++){let r=n*(i%2?.25:1);c.lineTo(r*cos(i*TAU/8),1.28*r*sin(i*TAU/8))}c.closePath();c.fill()})
}
function beam(c,x,y,r,pulse){
 glow(c,x,y,r*1.85,'162,63,250',.35+pulse*.45)
 glow(c,x,y,r*.72,'246,202,255',pulse*.62)
}
function limbs(c,r){
 for(const [b,near] of [[r.far,false],[r.near,true]]){
  c.save()
  const {hip,knee,ankle}=b
  c.beginPath();c.lineWidth=42;c.strokeStyle='#23192f';c.lineCap='round'
  c.moveTo(hip.x,hip.y);c.lineTo(knee.x,knee.y);c.lineTo(ankle.x,ankle.y);c.stroke()
  sleeveImage(c,set.shin,knee,ankle,{width:43,start:-15,end:2})
  save(c,hip.x,hip.y,(hip.a-90)*q,()=>{if(!near)c.scale(-1,1);c.drawImage(set.thigh,-36,-14,74,90)})
  // Boot cuff follows the shin; keep its toe and sole locked to the game's ankle.
  const sa=sin(ankle.a*q),ca=cos(ankle.a*q)
  const bx=ankle.x+sa*52, by=ankle.y-ca*52
  const dx=(knee.x*.78+ankle.x*.22-bx)*.84,dy=(knee.y*.78+ankle.y*.22-by)*.76
  stripImage(c,set.boot,(v,u)=>{
   const x=-33+u*86,y=-60+84*v,bend=Math.max(0,1-v/.72)
   return {x:ankle.x+ca*x-sa*y+dx*bend,y:ankle.y+sa*x+ca*y+dy*bend}
  },6)
  c.restore()
 }
 save(c,r.root.x,r.root.y,r.root.a*q,()=>{c.fillStyle='#2e173d';c.beginPath();c.ellipse(0,8,54,31,0,0,TAU);c.fill()})
}
function arms(c,r,side,pulse){
 const near=side==='right',b=r[side],a=b.shoulder,h=b.hand,e=b.elbow
 c.save();c.strokeStyle='#271731';c.lineWidth=32;c.lineCap='round';c.beginPath()
 c.moveTo(a.x,a.y);c.lineTo(e.x,e.y);c.lineTo(h.x,h.y);c.stroke()
 save(c,a.x,a.y,Math.atan2(e.y-a.y,e.x-a.x)-1.571+.31,()=>c.drawImage(set.sleeve,-30,-19,60,86))
 sleeveImage(c,set.cuff,e,h,{width:49,start:-10,end:3})
 if(opt.cape)save(c,a.x,a.y,r.chest.a*q+(near?.07:-.07),()=>{
   if(!near)c.scale(-1,1)
   c.drawImage(set.pad,-56,-29,87,62)
   if(opt.fx)beam(c,-21,14,10,pulse)
 })
 c.restore()
}
function clothes(r,t,pulse,layers){
 const body=opt.body?{
  legs:limbs,arm:(c,r,side)=>arms(c,r,side,pulse),
  hand:(c,side)=>{const b=r[side];c.save();c.rotate(-b.hand.a*q*.8+(b.elbow.a-90)*q*.6)
    if(side==='left')c.scale(-1,1);c.drawImage(set.glove,-25,-15,50,51);c.restore()},
  chest:(c,r)=>save(c,r.chest.x,r.chest.y,r.chest.a*q,()=>{
   c.drawImage(set.torso,-78,-126,154,185)
   if(opt.fx){beam(c,15,-58,26,pulse);glint(c,22,-67,3+pulse*3,t*.6,'#fff5ff')}
  })
 }:layers
 return {...body,head:opt.head?c=>{
   c.drawImage(set.head,-112,-221,215,153)
   if(opt.fx){glow(c,-69,-169,53,'157,62,253',.35+pulse*.28);glint(c,31,-121,4+3*pulse,t*.58,'#beffee')
    for(let i=0;i<3;i++){const u=(i/3+t*.57)%1;glint(c,-64+17*sin(5*u+t+i),-190-u*48,4*sin(Math.PI*u),t+i,'#ebcbff')}}
 }:undefined}
}
function mantle(c,r,t,s,pulse){
 const a=r.right.shoulder
 save(c,a.x+6,a.y-4,r.chest.a*q*.45,()=>{
  const k=s.stride,span=197+36*k+7*sin(2.45*t)
  // The top follows the shoulder immediately. Lower sections trail with increasing delay.
  stripImage(c,set.cape,(u,v)=>{
   const x=(v-.87)*span-u*(22+46*k)+u*u*12*sin(t*3.1-3*u)
   const y=u*(220-46*k)-18+u*u*(13*sin(t*3.5-4*u)+6*sin(t*5.5-3*v))
   return {x,y:y+12*k*x/span}
  },10)
  if(!opt.fx)return
  for(let j=0;j<9;j++){
   const u=(t*(.48+(j%3)*.09)+j*.173)%1
   const x=-80-u*(123+70*k)+sin(j*7+2*t)*18,y=62+j%3*35+23*sin(j*3+t*2.6)-u*41
   c.save();c.globalAlpha*=sin(u*Math.PI)*.9;glow(c,x,y,12,'122,82,212',.75)
   glint(c,x,y,(2+j%4)*1.12,t+j,j%2?'#9fffea':'#f2cbff');c.restore()
  }
 })
}
function follower(c,r,t,s,face,pulse){
 const k=s.stride,angle=s.turn
 const x=face*(cos(angle)*(193+8*sin(t*1.83)+43*k)-s.lag)
 const y=-270+sin(t*3.15)*13+5*sin(t*1.31+.3)+k*16-224*sin(angle)
 if(opt.fx){
   glow(c,x,y,88,'121,63,200',.35+.28*pulse)
   for(let i=0;i<6;i++){
    const p=(t*.69+i/6)%1
    const X=x-17-48*p-37*k*p+12*cos(i*3+t),Y=y+51+22*p+16*sin(i*4+2*t)
    glint(c,X,Y,5.4*sin(p*Math.PI),t+i,i%2?'#ffdeff':'#b8fff9')
   }
 }
 save(c,x,y,.07*sin(t*2.9)+.12*k,()=>c.drawImage(set.wisp,-58,-58,116,116))
 s.wisp={x:x*face,y}
}
export function keeper(c,parts,layers,r,t,moving,face,draw,kit,v,x,y){
 let s=states.get(v)
 if(!s){s={time:t,stride:0,lag:0,turn:face>0?0:Math.PI,x:v.wx};states.set(v,s)}
 const dt=Math.min(.08,Math.max(0,t-s.time)),mix=1-Math.exp(-dt*8)
 s.stride+=((moving?1:0)-s.stride)*mix
 s.lag+=(Math.max(-19,Math.min(19,(v.wx-s.x)/Math.max(.003,dt)*.15))-s.lag)*mix
 s.turn+=((face>0?0:Math.PI)-s.turn)*(1-Math.exp(-dt*4.1));s.x=v.wx;s.time=t
 const pulse=.5+.5*sin(3.15*t)
 window.sk={r,now:t,moving,face,x,y,kit,novice:v.novice,wx:v.wx,wy:v.wy,loaded,opt,pulse,state:s,m:c.getTransform(),cv:c.canvas}
 if(!loaded||(!opt.body&&!opt.head&&!opt.spirit&&!opt.cape))return false
 c.save();c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 const behind=sin(s.turn)>.29
 if(opt.spirit&&behind)follower(c,r,t,s,face,pulse)
 if(opt.cape)mantle(c,r,t,s,pulse)
 draw(c,{...parts,outfit03:clothes(r,t,pulse,layers)},'warrior',kit,r,0,0,1,1)
 if(opt.spirit&&!behind)follower(c,r,t,s,face,pulse)
 c.restore()
 return true
}
