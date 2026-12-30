// The Drake shot is an independent animation, in ms. The shared actor still
// owns joints, leg IK, shirt, boots, hair, gloves, bow hand and arrow art.
const {at}=A
const duration=800, loose=402, free=440
const lerp=(a,b,t)=>a+(b-a)*t
function ramp(t,a,b){const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f)}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)/rad
const pt=(x,y,a=0)=>({x,y,a})
function key(t,x,y,lean,nod,upper,lower,tilt,foot=51,lift=0,toe=0){
  return [t,{x,y,lean,nod,off:[upper-lean,lower-upper,tilt-lean],far:[foot,-24-lift,toe]}]
}
const rest=t=>key(t,0,-151,0,0,50.25,12.75,-.8)
const beats=[
  rest(0),
  key(56,-9,-145,-6,7,34,-44,4,54,4,-5),
  key(108,-11,-135,-9,11,54,-72,14,76,18,-13),
  key(163,0,-124,5,-1,94,-61,24,91,0,0),
  key(194,10,-121,9,-7,97,-62,23,91),
  key(245,15,-129,7,-4,46,-53,8,91),
  key(312,6,-134,-2,8,4,-13,-3,91),
  key(365,2,-134,-5,10,1,-10,-2,91),
  key(loose,2,-134,-5,10,1,-10,-2,91),
  key(free,3,-134,-4,9,1,-10,-2,91),
  key(485,16,-127,9,-10,2,-18,-11,91),
  key(546,14,-129,7,-8,8,-13,-4,91),
  key(610,7,-136,2,0,21,-9,4,91),
  key(689,-3,-144,-2,2,49,0,8,72,11,-6),
  key(760,-1,-150,-1,1,52,13,1),
  rest(duration)
]
const restDepth=12
const tip=(upper,flex)=>at(pt(0,upper?-23:22,upper?-flex:flex),-restDepth,upper?-114:96)
const lengthAt=(flex,d)=>dist(pt(-d,-24),tip(true,flex))+dist(pt(-d,-24),tip(false,flex))
const cord=lengthAt(0,restDepth)
function tensionFor(d){
  let a=0,b=68
  for(let i=0;i<22;i++){
    const m=(a+b)*.5
    if(lengthAt(m,d)>cord)a=m
    else b=m
  }
  return (a+b)*.5
}
function loadDepth(t){
  if(t<loose)return 12+22*ramp(t,158,194)+130*ramp(t,194,310)+14*ramp(t,310,366)
  if(t<free)return 12+166*Math.cos(Math.PI*.5*(t-loose)/(free-loose))
  return 12-7*Math.sin(.18*(t-free))*Math.exp(-(t-free)/26)*(1-ramp(t,510,568))
}
function attach(r,d,bone){
  const flex=bone?tensionFor(d):A.tension(d)
  const [top,bottom]=bone?[tip(true,flex),tip(false,flex)]:A.ends(flex)
  const hand=r.left.hand
  r.string={top,bottom,x:-d,y:-24,flex}
  r.serving=at(hand,-d,-24)
  r.nock=at(hand,top.x,top.y)
  r.tail=at(hand,bottom.x,bottom.y)
}
function base(t,bone){
  const r=A.solve(A.track(beats,t))
  const load=ramp(t,185,310)*(1-ramp(t,free,532))
  // Rotate the shoulder girdle into the shot. Preserve arm lengths.
  for(const j of Object.values(r.left))j.x+=14*load
  r.neck.x-=13*load
  r.head.x-=13*load
  const reach=ramp(t,100,168)*(1-ramp(t,207,262))
  r.right.shoulder.x+=20*reach-7*load
  r.right.shoulder.y-=8*load
  const d=loadDepth(t)
  attach(r,bone?d:9+(d-12)*139/166,bone)
  return r
}
const onCord=h=>at(h,-13,4,-h.a)
function pullArm(r,t,bone){
  const s=r.right.shoulder, place=onCord(base(194,bone).serving)
  const hold=onCord(base(loose,bone).serving)
  const home=pt(-79.05,-145.03,8.75)
  const grip=[
    [0,home],[47,pt(-119,-207,-26)],[90,pt(-123,-265,-38)],
    [116,pt(-136,-236,-23)],[150,pt(-61,-166,12)],[194,place],
    [loose,hold],[464,pt(-96,-254,-20)],[513,pt(-109,-230,-26)],
    [600,pt(-118,-189,-22)],[705,pt(-94,-157,2)],[800,home]
  ]
  const path=A.track(grip.map(([time,p])=>[time,{x:p.x,y:p.y,lean:p.a}]),t)
  const h=t>=194&&t<=loose?onCord(r.serving):pt(path.x,path.y,path.lean)
  // Elbow travels out towards the camera during nocking, then pulls back
  // level with the shaft. Project the two arm segments separately.
  const points=[[0,-71.7,-191.4],[50,-111,-185],[91,-149,-222],
    [120,-152,-204],[154,-69,-164],[194,-9,-170],[240,-18,-158],
    [278,-48,-183],[320,-82,-219],[370,-93,-230],[402,-93,-230],
    [472,-117,-224],[535,-93,-193],[600,-85,-185],[709,-82,-194],[800,-71.7,-191.4]]
  const v=A.track(points.map(([ms,x,y])=>[ms,{x,y}]),t)
  let e=pt(v.x,v.y)
  // Constrain the projected elbow to the intersection of the two reach discs.
  if(dist(s,h)>97)Object.assign(h,at({...s,a:angle(s,h)},97,0),{a:h.a})
  for(let i=0;i<12;i++){
    for(const [j,l] of [[h,47],[s,50]])if(dist(e,j)>l)e=at({...j,a:angle(j,e)},l,0)
  }
  e.a=angle(e,h)
  s.a=angle(s,e)
  r.right={shoulder:s,elbow:e,hand:h}
}
function drakePose(t,bone){
  const r=base(t,bone)
  pullArm(r,t,bone)
  r.shot=t
  r.blink=0
  r.cape=-9*ramp(t,0,155)+12*ramp(t,161,338)-17*ramp(t,410,495)+16*ramp(t,500,681)-2*ramp(t,680,800)
  r.fold=10*Math.sin((t-33)/52)*ramp(t,0,86)*(1-ramp(t,565,800))
  r.open=ramp(t,loose,430)*(1-ramp(t,528,651))
  if(t>=194&&t<free)r.arrow={...r.serving}
  else if(t>=90&&t<194){
    r.arrow={...at({...r.right.hand,a:0},13,-4),a:lerp(66,23,ramp(t,92,194)),projection:lerp(.28,1,ramp(t,90,188))}
  }
  return r
}
function poseFor(t,drake,bone){
  const start=drake?free:355, durationMs=drake?duration:640
  const age=Math.min(t,durationMs)
  const ms=age<355?444*age/355:444+356*(age-355)/285
  const r=drake?drakePose(age,bone):A.shot(ms)
  if(!drake&&bone){
    attach(r,-r.string.x,true)
    if(ms>=195&&ms<444)r.arrow={...r.serving}
  }
  if(t>=start){
    const launch=drake?base(free,bone).serving:A.shot(444).serving
    const speed=drake?(bone?166:139)*Math.PI/76:139*Math.PI/88*444/355
    const flight=Math.min(t-start,(state.range-211-launch.x)/speed)
    r.arrow={x:launch.x+speed*flight,y:launch.y+Math.tan(launch.a*rad)*speed*flight+.00036*flight*flight,a:launch.a+flight*.006}
  }
  r.clock=t;r.lean=0
  return r
}
function boneBow(c,r){
  const {p,g}=brush(c)
  const {top,bottom,x,y,flex}=r.string
  c.save()
  c.globalAlpha*=1-.72*ramp(flex,5,25)
  p('M'+top.x+' '+top.y+'L'+x+' '+y,null,'#392418',2.25)
  c.restore()
  p('M'+x+' '+y+'L'+bottom.x+' '+bottom.y,null,'#2b1a13',3.2)
  p('M'+x+' '+y+'L'+bottom.x+' '+bottom.y,null,'#e0b56a',1)
  p('M-8 -27H8V27H-8Z',g(-8,0,8,0,'#2a1917','#955c3b','#2a1311'))
  for(const upper of [true,false]){
    c.save()
    const pivot=upper?-23:22
    c.translate(0,pivot)
    c.rotate((upper?-flex:flex)*rad)
    c.translate(0,-pivot)
    c.transform(1,0,upper?-.057:.057,1,0,0)
    ;(upper?bowUpper:bowLower)(c,942,767,.373)
    c.restore()
  }
}
function projected(c,j,to,len,fn){
  c.save()
  c.translate(j.x,j.y);c.rotate(j.a*rad)
  c.scale(Math.max(.23,Math.min(1,dist(j,to)/len)),1)
  c.rotate(-j.a*rad);c.translate(-j.x,-j.y)
  fn();c.restore()
}
function aimingArm(c,r,j){
  if(j!=='right')return arm(c,r,j)
  const b=r.right
  const a=r.chest.a+12*ramp(r.shot,12,90)-18*ramp(r.shot,98,180)+16*ramp(r.shot,198,328)-10*ramp(r.shot,514,740)
  projected(c,b.shoulder,b.elbow,50,()=>{
    A.under(c,b,'upper')
    joint(c,b.shoulder,()=>{
      const {p,g,brass}=brush(c)
      p('M-9 -20Q-25 0 -9 20L24 20Q31 0 24 -20Z',g(0,-20,0,20,'#24171d','#5c403d','#23161c'))
      p('M12 -20Q19 0 12 20L19 20Q26 0 19 -20Z',brass(18,-19,18,20),'#3d1d10',2)
    })
  })
  joint(c,{...b.shoulder,a},()=>skull(c,511,636))
}
function forearm(c,r){
  const b=r.right
  const {e,g}=brush(c)
  e(b.elbow.x,b.elbow.y,16,16,g(b.elbow.x-12,b.elbow.y-10,b.elbow.x+10,b.elbow.y+11,'#986048','#472c24'),'#281416',3)
  projected(c,b.elbow,b.hand,47,()=>{
    A.under(c,b,'lower')
    A.sleeve(c,b,r.gloves)
    joint(c,b.elbow,()=>{
      const {p,g}=brush(c)
      p('M-7 -19Q-14 0 -7 19L1 19Q-5 0 1 -19Z',g(0,-19,0,19,'#523027','#bb8468','#5e3729'),'#311b18',2.8)
    })
  })
}
function shoot(c,t,drake,bits){
  const r=poseFor(t,drake,bits&16)
  r.gloves=bits&8?'dragon':'bark'
  const kit={...A.defaults.archer,wrists:r.gloves}
  const img=layersFor(bits,drake,r)
  if(bits&2){
    // Keep the quiver against the shoulder. The cloth takes the larger arc.
    const swing=r.cape*.94+r.fold*.3
    const quiverAngle=Math.min(3,Math.max(-3,swing*.23))
    c.save()
    c.translate(0,-Math.max(0,-r.chest.a-quiverAngle-7)*1.55)
    // Exclude the tiny bit of the original headband above the arrow fletching.
    const pivot=pt(r.chest.x,r.chest.y,r.chest.a+quiverAngle)
    const clip=new Path2D()
    clip.rect(-600,-600,1200,1200)
    for(const [i,[x,y]] of [[265,447],[380,447],[380,469],[331,489],[308,521],[297,551],[265,551]].entries()){
      const p=at(pivot,(x-638)*.401,(y-832)*.401)
      if(i===0)clip.moveTo(p.x,p.y)
      else clip.lineTo(p.x,p.y)
    }
    clip.closePath()
    c.clip(clip,'evenodd')
    cape(c,{...r,fold:0,cape:quiverAngle/.94})
    c.restore()
    joint(c,r.neck,()=>brush(c).p('M-29 -8Q11 -15 33 0L24 24L-18 27Z','#212050','#271824',3))
    // The quiver stays on the back even while the shoulder rotates forward.
    joint(c,r.chest,()=>{
      const {p,g}=brush(c)
      c.rotate(quiverAngle*rad)
      p('M-98 -70L-73 -88L-26 -45L-51 -24Z',g(-83,-44,-58,-74,'#351e1a','#79432b','#352120'),'#291517',3)
      p('M-87 -59L-65 -81L-60 -76L-82 -54Z','#c3863b','#472618',2)
      p('M-74 -48L-51 -67L-48 -64L-71 -45Z','#d3a566','#462318',2)
    })
    img.outfit03.arm=aimingArm
  }
  if(bits&16)img.outfit03.bow=boneBow
  A.actor(c,img,'archer',kit,0,0,1,1,false,{
    pose:r, drawHand:A.fingers,
    arrow(ctx,p){
      if(bits&2)forearm(ctx,p)
      A.arrow(ctx,p,false)
    }
  })
  return r
}
