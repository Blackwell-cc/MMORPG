// Nightstalker 01 · milliseconds and local Archer rig units. One mechanical shot.
const duration=560, fire=170, free=196, pitch=7, stroke=85, shaft=146
function ramp(t,a,b){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
// Wrist frame. The loaded rail sits seven degrees above the stock axis.
function motion(t){
  const brace=ramp(t,0,42)-ramp(t,42,115)
  const aim=ramp(t,31,125)-ramp(t,268,365)
  const kick=ramp(t,free,226)-ramp(t,226,305)
  const pump=ramp(t,316,427)-ramp(t,429,523)
  const dip=ramp(t,280,354)-ramp(t,368,477)
  const settle=ramp(t,428,491)-ramp(t,491,duration)
  const x=-66*unit+29*aim-9*brace-18*kick+14*dip-6*pump
  const y=-151-67*unit-46*aim+6*brace-4*kick-13*dip-6*settle
  const a=-pitch*aim+4*brace-8*kick+13*dip-4*settle
  return {aim,brace,kick,pump,dip,settle,x,y,a}
}
function point(origin,x,y){
  const a=origin.a*rad
  return {x:origin.x+x*Math.cos(a)-y*Math.sin(a),y:origin.y+y*Math.cos(a)+x*Math.sin(a)}
}
const launch=point(motion(free),34,-27)
// Accelerate the bolt on the rail until it leaves the string.
function release(t){
  const u=Math.min(1,Math.max(0,(t-fire)/(free-fire)))
  return u*u*(1-ramp(t,316,427))
}
function solve(arm,hand){
  const s=arm.shoulder,dx=hand.x-s.x,dy=hand.y-s.y,len=Math.hypot(dx,dy)
  const a=Math.atan2(dy,dx)+Math.acos(Math.min(1,(len*len+50*50-47*47)/(100*len)))
  s.a=a/rad
  const e=arm.elbow={x:s.x+50*Math.cos(a),y:s.y+50*Math.sin(a)}
  e.a=Math.atan2(hand.y-e.y,hand.x-e.x)/rad
  arm.hand=hand
}
function poseFor(t,swap=false){
  const kit={...A.defaults.archer,wrists:swap?'bark':'dusk','left-hand':'bow'}
  const r=A.skeleton({kit,time:0,moving:false,walked:0,gait:'walk'},0)
  const m=motion(t),{aim,brace,kick,pump,dip,settle,x,y,a}=m
  const tilt=6*aim-3*brace-7*kick+4*dip-2*settle
  const shift=5*aim-3*brace-7*kick+3*dip
  const sink=3*aim+3*brace+4*dip
  const pivot={...r.chest,a:tilt}
  for(const j of [r.neck,r.right.shoulder,r.left.shoulder,r.chest]){
    const pos=point(pivot,j.x-pivot.x,j.y-pivot.y)
    j.x=pos.x+shift;j.y=pos.y+sink
  }
  r.chest.a+=tilt
  r.neck.a+=2.3*aim-3*kick+3*dip
  r.head=point(r.neck,0,-87)
  r.blink=0
  r.cape+=6*aim-5*kick-5*dip
  r.fold+=16*(ramp(t,60,160)-ramp(t,243,342))-11*(ramp(t,255,305)-ramp(t,310,426))
  solve(r.right,{x,y,a})
  const slide=20*pump
  solve(r.left,{...point(m,264*unit-slide,37*unit-slide*Math.tan(pitch*rad)),a})
  Object.assign(r,{kit,clock:0,lean:0,crossbow:true,gloves:kit.wrists,t,stroke:release(t)})
  if(t>=free){
    const advance=stroke+(t-free)*(state.range-shaft+7-launch.x-stroke)/(292-free)
    r.flight={x:Math.min(launch.x+advance,state.range-shaft+7),y:launch.y,a:0}
  }
  return r
}
function bolt(c){
  const {p,g}=brush(c)
  p('M0 -2H128V2H0Z',g(0,-2,0,2,'#e8bb7a','#855030'),'#2d1e28',1.6)
  p('M0 -1L-3 -7L18 -6L28 0L18 5L-3 6Z','#aa263c','#33151c',1.6)
  p('M1 -1L22 0L1 1Z','#f1ad80',null)
  p('M118 -4L126 -4L122 -8L146 0L122 8L126 4H118Z',g(0,-6,0,6,'#c3b1a8','#fff5da','#706170','#544556'),'#291b26',1.8)
  p('M126 0H141L126 3Z','#756778',null)
}
function shotGrips(c,r,kind){
  joint(c,r.right.hand,()=>{
    const {p,g}=brush(c)
    p('M-15 -10L13 -7L41 -6L147 4L146 16L15 4L-14 3Z',g(50,-9,48,11,'#3d2118','#b87943','#543325'),'#241618',2.5)
    const nock=point({x:34,y:-27,a:pitch},stroke*r.stroke,0)
    const flex=6*r.stroke
    const top=point({x:166,y:0,a:flex},-48,-46)
    const bottom=point({x:166,y:0,a:-flex},-47,49)
    const cord='M'+top.x+' '+top.y+'L'+nock.x+' '+nock.y+'L'+bottom.x+' '+bottom.y
    p(cord,null,'#27151c',4)
    p(cord,null,'#ffe4bd',1.6)
    for(const [part,sign] of [[upperLimb,1],[lowerLimb,-1]]){
      c.save();c.translate(166,0);c.rotate(sign*flex*rad);c.translate(-166,0)
      part(c,569,746);c.restore()
    }
    rail(c,569,746)
    if(r.t<free||r.t>=427){
      const feed=r.t<free?0:1-ramp(r.t,427,476)
      joint(c,{...nock,a:pitch},()=>{c.translate(8*feed,0);c.scale(1,1-.92*feed);bolt(c)})
    }
    if(kind==='dusk')trigger(c,569,746)
    else A.fist(c,{hand:{x:0,y:0,a:-58}},kind,true,false)
  })
  joint(c,r.left.hand,()=>{
    if(kind==='dusk')support(c,833,783)
    else A.fist(c,{hand:{x:0,y:0,a:-76}},kind,true,true)
  })
}
