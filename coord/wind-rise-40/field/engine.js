// G6.48. Fixed-step, single-player rehearsal. Nothing here writes to the game server.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=(a,v,u,w=0)=>({x:a.x+v.x*u-v.y*w,y:a.y+v.y*u+v.x*w})
const vector=(a,b)=>{const d=dist(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}}
function local(a,v,b){return [(b.x-a.x)*v.x+(b.y-a.y)*v.y,(b.y-a.y)*v.x-(b.x-a.x)*v.y]}
const styles=[
 ['ลมเร่งล่า','เห็นผู้เล่นแล้ววิ่งเข้าหาทันที เร็วกว่าเดินปกติ 3.25 เท่า','พุ่งหลบตอนเมล็ดเข้ามาใกล้','#fbd066'],
 ['กัดให้เหนื่อย','กัดโดนจึงติดเหนื่อย เดินช้าลง 15% นาน 1.2 วินาที','ถอยตอนเห็นหนอนอ้าปาก','#bbef6b'],
 ['ก้ามหนีบ','โดนเต็มก้ามจะสตัน 0.65 วินาที','ถอยออกเมื่อปูยกก้ามขึ้น','#ff9875'],
 ['กระดิ่งสะท้อน','กระดิ่งแกว่งสองจังหวะ ห่างกัน 0.55 วินาที','ขยับออกด้านข้างตอนกระดิ่งแกว่ง','#9ccfd5'],
 ['งัดเขา','เข้าประชิดแล้วขวิดให้ถอยหลัง','อ้อมข้างตอนแกะก้มเขา','#ffbf67'],
 ['โฉบวกกลับ','มังกรโฉบผ่านแล้ววกกลับมาซ้ำที่เดิม','ก้าวออกข้างหลังมังกรผ่านไปครั้งแรก','#90d6b2']
]
const STEP=1/120, mid=344, width=900
function start(i,demo=true,scale=1){
 const m=specs[i],p=m.profiles[1],offset=[155,112,112,149,128,145][i]
 const hero={x:450-offset-(demo&&i===0?100:0),y:mid,hp:1000,face:1,run:0,slow:0,stun:0,cd:0,slash:0,dash:0,cool:0}
 const mob={x:450+offset,y:mid,hp:p.hp,shield:p.shield,break:0,face:-1}
 return {i,demo,hero,mob,m,p,scale,t:0,ready:0,cast:null,signals:[],hits:[],cycles:0,events:[],over:false,keys:{}}
}
function free(s,x,y){
 if(x<60||x>840||y<112||y>468)return false
 return !atlas.scenes[s.i].blocks.some(b=>b.r?Math.hypot(x-b.x,y-b.y)<b.r+16:Math.abs(x-b.x)<b.w/2+16&&Math.abs(y-b.y)<b.h/2+16)
}
function move(s,h,v,d){let x=clamp(h.x+v.x*d,62,838),y=clamp(h.y+v.y*d,114,466)
 if(free(s,x,h.y))h.x=x;if(free(s,h.x,y))h.y=y}
function cue(s,actor,text,color='#fff6de'){s.signals.push({x:actor.x,y:actor.y,text,color,t:s.t})}
// Approach, physical contact and recovery run at the same fixed step in demo and play.
const approach=[360,84,97,420,108,380]
const gait=[390,120,135,120,143,145]
const flySpeed=560
function begin(s){
 const {mob:b,hero:h,m,i}=s
 const d=dist(b,h),v=d?vector(b,h):{x:b.face,y:0}
 const a=s.cast={x:b.x,y:b.y,v,d,t:0,w:m.windup/1000,hit:new Set()}
 b.face=v.x<=0?-1:1;s.cycles++
 if(i===5){
  // At the original target, the out-and-back distance is 2 × 182.
  a.range=0
  for(let q=0;q<=d+182;q+=2){
   const p=point(a,v,q)
   if(!free(s,p.x,p.y))break
   a.range=q
  }
  a.turn=a.range/flySpeed
  // Allow the same time to turn when the edge shortens the flight.
  a.rest=Math.max(0,.65-2*(a.range-d)/flySpeed)
 }
 s.events.push({type:'attack',time:s.t})
}
function impact(s,a,n,stun=false){
 if(a.hit.has(n))return
 a.hit.add(n)
 const {hero:h,i,p}=s
 if(h.dash>0){cue(s,h,'หลบ');return}
 const damage=n?p.echo:p.hit;h.hp=Math.max(0,h.hp-damage)
 if(i===1)h.slow=1.2
 if(stun){h.stun=.65;h.slash=0;h.run=false}
 if(i===4)h.push={...a.v,left:.24}
 s.hits.push({t:s.t,n,x:h.x,y:h.y,damage})
 s.events.push({type:'hit',time:s.t,n,damage,stun:h.stun,slow:h.slow})
 if(!h.hp)s.over='แพ้'
}
function finish(s){
 s.ready=Math.max(.32,s.m.period/1000-s.cast.t)
 s.cast=null
}
function updateCast(s,dt){
 const {i,mob:b,hero:h}=s,a=s.cast
 a.t+=dt
 const u=a.t-a.w
 if(u<0)return
 if(i===0){
  const d=dist(b,h)
  // Follow the running target until the last stride, then commit.
  if(!a.finalStep&&d>0)a.v=vector(b,h)
  if(d<116)a.finalStep=true
  b.face=a.v.x<=0?-1:1
  if(!a.hit.size){
   const delta=local(b,a.v,h)
   if(delta[0]>=0)move(s,b,a.v,Math.min(dt*gait[0],Math.max(0,d-66)))
   if(dist(b,h)<=67&&delta[0]>=0){impact(s,a,0);a.contact=u}
   if(delta[0]<0||u>1.6)finish(s)
  }else{
   // Replant both feet a short step away after contact.
   move(s,b,a.v,-dt*220*Math.max(0,1-(u-a.contact)/.30))
   if(u-a.contact>.30)finish(s)
  }
 }else if(i===1||i===2||i===4){
  // A bite or a clamp resolves only at the instant of jaw closure.
  if(!a.closed){
   a.closed=true
   const [x,y]=local(b,a.v,h)
   const within=dist(b,h)<=approach[i]+(i===2?9:4)
   if(within&&x>=0&&Math.abs(y)<=[0,35,52,0,48][i])
    impact(s,a,0,i===2&&Math.abs(y)<=26)
  }
  if(u>.34)finish(s)
 }else if(i===3){
  const [x,y]=local(a,a.v,h)
  for(const n of [0,1]){
   const f=u-n*.55
   if(f>=0&&f<495/670&&x>=0&&x<=495&&Math.abs(x-f*670)<16&&Math.abs(y)<=74)impact(s,a,n)
  }
  if(u>1.32)finish(s)
 }else{
  const back=u>=a.turn+a.rest
  const travel=back?Math.max(0,a.range-(u-a.turn-a.rest)*flySpeed):Math.min(a.range,u*flySpeed)
  const p=point(a,a.v,travel)
  b.x=p.x;b.y=p.y;b.face=(a.v.x<=0?-1:1)*(back?-1:1)
  if((u<a.turn||back)&&dist(b,h)<=54)impact(s,a,+back)
  if(back&&travel===0)finish(s)
 }
}
function tick(s,dt=STEP){
 if(s.over)return
 s.t+=dt
 const {hero:h,mob:b,i,keys:k}=s
 for(const key of ['dash','cool','stun','slow','slash','cd'])h[key]=Math.max(0,h[key]-dt)
 s.hits=s.hits.filter(o=>s.t-o.t<.8);s.signals=s.signals.filter(o=>s.t-o.t<.76)
 if(h.push){
  move(s,h,h.push,dt*720*h.push.left/.24)
  if((h.push.left-=dt)<=0)h.push=null
 }
 if(s.demo&&i===0){
  h.run=s.t<.26
  if(h.run)move(s,h,{x:1,y:0},dt*walkSpeed(h))
 }
 // Demonstrate the actual movement penalty after the bite.
 if(s.demo&&i===1&&s.hits.length&&s.t-s.hits[0].t>.11)h.fleeUntil=s.hits[0].t+1.43
 if(s.demo&&h.fleeUntil){
  h.run=s.t<h.fleeUntil
  if(h.run){h.face=-1;move(s,h,{x:-1,y:0},dt*walkSpeed(h))}
 }
 if(h.stun)h.run=false
 if(!s.demo&&!h.stun&&!h.push){
  let dx=(+!!k.d)-(+!!k.a),dy=(+!!k.s)-(+!!k.w)
  if(!dx&&!dy&&s.target&&dist(h,s.target)>4){let v=vector(h,s.target);dx=v.x;dy=v.y}
  const len=Math.hypot(dx,dy)||1;let v={x:dx/len,y:dy/len}
  if(k.shift&&!h.cool){h.dv=dx||dy?v:{x:0,y:h.y>290?-1:1};h.dash=.16;h.cool=1.65}
  k.shift=false
  h.run=!!(dx||dy||h.dash)
  if(h.run){move(s,h,h.dash?h.dv:v,dt*(h.dash?860:walkSpeed(h)));if(dx)h.face=Math.sign(dx)}
  if(k.space&&!h.cd&&!h.dash){
    h.face=b.x<h.x?-1:1;h.slash=.32;h.cd=.46;h.cut=false
  }
  if(h.slash<=.205&&h.slash>0&&!h.cut){
   h.cut=true
   if(dist(b,h)<180&&(b.x-h.x)*h.face>=-12){
    const dealt=Math.round(324*(b.break?1+s.m.bonus/100:1))
    b.hp=Math.max(0,b.hp-dealt);cue(s,b,'−'+dealt)
    if(!b.hp){s.over='ชนะ';s.cast=null;return}
    if(!b.break&&(b.shield=Math.max(0,b.shield-200))===0){
     b.break=s.m.stun/1000;s.cast=null;s.ready=.5;cue(s,{x:b.x,y:b.y-35},'เกราะแตก')
    }
   }
  }
 }
 if(b.break){b.walk=false;b.break=Math.max(0,b.break-dt);if(!b.break)b.shield=s.p.shield;return}
 b.walk=false
 if(!s.cast){
  s.ready-=dt
  const d=dist(b,h)
  b.face=h.x<b.x?-1:1
  if(s.ready>0||(s.demo&&s.cycles))return
  if(d<=approach[i])begin(s)
  else if(i!==0){
   b.walk=true;move(s,b,vector(b,h),dt*gait[i])
  }
 }
 if(s.cast)updateCast(s,dt)
}
const demoDuration=[2,3.5,2.75,2.5,2.75,2.5]
function walkSpeed(h){return 210*(h.slow?.85:1)}
