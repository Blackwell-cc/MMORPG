// G6.48. Fixed-step, single-player rehearsal. Nothing here writes to the game server.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=(a,v,u,w=0)=>({x:a.x+v.x*u-v.y*w,y:a.y+v.y*u+v.x*w})
const vector=(a,b)=>{const d=dist(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}}
function local(a,v,b){return [(b.x-a.x)*v.x+(b.y-a.y)*v.y,(b.y-a.y)*v.x-(b.x-a.x)*v.y]}
const styles=[
 ['เห็นแล้วไล่','ตรวจจับ 360 px • เร่งจาก 120 เป็น 390 px/วิ','วิ่งตัดออกข้างเมื่อเห็นทางลมสีทอง','#fbd066'],
 ['ไหมเหนี่ยวรั้ง','โดนไหมแล้วเดินช้าลง 15% นาน 1.2 วิ ไม่ทบกัน','ออกข้างพัดหรืออ้อมไปด้านหลัง','#bbef6b'],
 ['ก้ามช็อก','หนีบกลางแนวทำให้สตัน 0.65 วิ ขอบโดนเฉพาะดาเมจ','หลบออกข้างเมื่อเข็มเปลี่ยนเป็นสีแดง','#ff9875'],
 ['เสียงสะท้อน','คลื่นเสียง 2 รอบ ห่างกัน 0.55 วิ ไม่มีดีบัฟ','ออกจากแนวคลื่น หรือพุ่งสวนผ่านคลื่น','#68e1ff'],
 ['เขางัดธรณี','ยกเขางัดหินเป็นสองแนวโค้ง ปิดเข้าหากันที่เป้า','ออกจากจุดบรรจบ หรือถอยลงช่องว่างกลางแนว','#ffbf67'],
 ['รอยว่าวสะบั้น','มังกรพุ่งผ่านตัว แล้วคมลมวิ่งซ้ำตามริบบิ้นแดง','หลบข้างเส้นแดงก่อนคมลมซ้ำ 0.65 วิ','#67efcf']
]
const STEP=1/120, mid=344, width=900
function start(i,demo=true,scale=1){
 const m=specs[i],p=m.profiles[1],offset=[155,122,102,149,149,152][i]
 const hero={x:450-offset,y:mid,hp:1000,face:1,run:0,slow:0,stun:0,cd:0,slash:0,dash:0,cool:0}
 const mob={x:450+offset,y:mid,hp:p.hp,shield:p.shield,break:0,face:-1}
 return {i,demo,hero,mob,m,p,scale,t:0,ready:demo?.68:.44,cast:null,signals:[],hits:[],cycles:0,events:[],over:false,keys:{},trail:[]}
}
function free(s,x,y){
 if(x<60||x>840||y<112||y>468)return false
 return !atlas.scenes[s.i].blocks.some(b=>b.r?Math.hypot(x-b.x,y-b.y)<b.r+16:Math.abs(x-b.x)<b.w/2+16&&Math.abs(y-b.y)<b.h/2+16)
}
function move(s,h,v,d){let x=clamp(h.x+v.x*d,62,838),y=clamp(h.y+v.y*d,114,466)
 if(free(s,x,h.y))h.x=x;if(free(s,h.x,y))h.y=y}
function cue(s,actor,text,color='#ffe290'){s.signals.push({x:actor.x,y:actor.y,text,color,t:s.t})}
function begin(s){
 const {mob:b,hero:h,m,i}=s
 const d=dist(b,h),v=d?vector(b,h):{x:b.face,y:0}
 const range=[380,315,275,495,clamp(d,160,410),Math.min(540,d+158)][i]
 const a=s.cast={x:b.x,y:b.y,v,d,range,t:0,w:m.windup/1000,hit:new Set(),path:[]}
 b.face=v.x<=0?-1:1;s.cycles++
 if(i===4)for(let k=0;k<=8;k++)for(let j of [-1,1]){
  if(k===8&&j===1)continue
  const u=k/8;a.path.push({...point(a,v,44+(range-44)*u,j*75*Math.sin(Math.PI*u)),at:.08*k})
 }
 if(i===5){let end=range;for(let q=0;q<=range;q+=4){const p=point(a,v,q);if(!free(s,p.x,p.y)){end=Math.max(0,q-4);break}}a.range=end}
 s.events.push({type:'lock',time:s.t})
}
function impact(s,a,n,stun=false){
 if(a.hit.has(n))return
 a.hit.add(n)
 const {hero:h,i,p}=s
 if(h.dash>0){cue(s,h,'หลบ!','#bbfff2');return}
 const damage=n?p.echo:p.hit;h.hp=Math.max(0,h.hp-damage)
 if(i===1)h.slow=1.2
 if(stun)h.stun=.65
 s.hits.push({t:s.t,n,x:h.x,y:h.y,damage})
 s.events.push({type:'hit',time:s.t,n,damage,stun:h.stun,slow:h.slow})
 if(!h.hp)s.over='แพ้'
}
function updateCast(s,dt){
 const {i,mob:b,hero:h,m}=s,a=s.cast
 a.t+=dt;const u=a.t-a.w,r=a.range
 if(u<0)return
 const [x,y]=local(a,a.v,h),ay=Math.abs(y)
 if(i===0){
  const prev=a.progress||0
  a.progress=Math.min(390*u,Math.max(0,a.d-42));move(s,b,a.v,a.progress-prev)
  if((u<=a.d/390||u<.012)&&dist(b,h)<=66&&ay<=52)impact(s,a,0)
 }else if(i===1){
  if(u<.13&&x>=0&&Math.atan2(ay,x)<=.55&&dist(h,a)<=r)impact(s,a,0)
 }else if(i===2){
  if(u<.11&&x>=0&&x<=r&&ay<=85)impact(s,a,0,ay<=40)
 }else if(i===3){
  for(const n of [0,1]){
   const f=u-n*.55
   if(f>=0&&f<r/670&&x>=0&&x<=r&&Math.abs(x-f*670)<22&&ay<=82)impact(s,a,n)
  }
 }else if(i===4){
  for(const p of a.path)if(u>=p.at&&u<p.at+.14&&dist(h,p)<=37)impact(s,a,0)
 }else{
  const q=Math.min(u/.42,1),pos=point(a,a.v,r*q)
  b.x=pos.x;b.y=pos.y
  if(u<=.42&&x>=0&&x<=r&&Math.abs(x-r*q)<22&&ay<=54)impact(s,a,0)
  if(u>=.65&&u<1.07&&x>=0&&x<=r&&Math.abs(x-r*(u-.65)/.42)<22&&ay<=54)impact(s,a,1)
 }
 if((i===0&&u<=a.d/390)||(i===5&&u<.42))s.trail.push({x:b.x,y:b.y,t:s.t})
 if(u>[a.d/390+.18,.55,.6,1.56,1.04,1.37][i]){
  s.ready=Math.max(.32,m.period/1000-a.t);s.cast=null
 }
}
function tick(s,dt=STEP){
 if(s.over)return
 s.t+=dt
 const {hero:h,mob:b,i,keys:k}=s
 for(const key of ['dash','cool','stun','slow','slash','cd'])h[key]=Math.max(0,h[key]-dt)
 s.hits=s.hits.filter(o=>s.t-o.t<.8);s.signals=s.signals.filter(o=>s.t-o.t<.76);s.trail=s.trail.filter(o=>s.t-o.t<.21)
 if(h.stun)h.run=false
 if(!s.demo&&!h.stun){
  let dx=(+!!k.d)-(+!!k.a),dy=(+!!k.s)-(+!!k.w)
  if(!dx&&!dy&&s.target&&dist(h,s.target)>4){let v=vector(h,s.target);dx=v.x;dy=v.y}
  const len=Math.hypot(dx,dy)||1;let v={x:dx/len,y:dy/len}
  if(k.shift&&!h.cool){h.dv=dx||dy?v:{x:0,y:h.y>290?-1:1};h.dash=.16;h.cool=1.65}
  k.shift=false
  h.run=!!(dx||dy||h.dash)
  if(h.run){move(s,h,h.dash?h.dv:v,dt*(h.dash?860:210*(h.slow?.85:1)));if(dx)h.face=Math.sign(dx)}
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
     b.break=s.m.stun/1000;s.cast=null;s.ready=.5;cue(s,{x:b.x,y:b.y-35},'เกราะแตก','#8af1ff')
    }
   }
  }
 }
 if(b.break){b.break=Math.max(0,b.break-dt);if(!b.break)b.shield=s.p.shield;return}
 if(s.cast)updateCast(s,dt)
 else{
  s.ready-=dt
  const d=dist(b,h),reach=[360,285,250,420,409,380][i]
  b.face=h.x<b.x?-1:1
  if(s.ready<=0&&!(s.demo&&s.cycles)){
   if(d<=reach)begin(s)
   else if(!s.demo&&i!==0)move(s,b,vector(b,h),dt*120)
  }
 }
}
