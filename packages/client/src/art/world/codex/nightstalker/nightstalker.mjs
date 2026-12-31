// Generated from G5.155 with node previews/nightstalker-07/client.cjs
import * as A from "./archer.mjs"
const night=new URL('../../../../../../../previews/nightstalker-sop-01/idle-01.png',import.meta.url).href
const sources={night},state={bare:false,gait:"idle",range:0,result:"hit"}
// Same joints, boot contact surfaces and glove grip as the live Archer.
// Paths are in the approved idle-01 coordinates. Each mesh is painted once.
const art = {}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
  const img = new Image()
  img.src = url
  await img.decode()
  art[id] = img
}))
art.tailor = {}
const unit=299/795
const {joint,brush}=A,rad=Math.PI/180
A.cloth.dusk=['#19141d','#332b38','#493d48','#352c37','#211824']
A.leather.dusk=['#39201d','#704330','#a67354','#855037','#482821']
A.glove.dusk=['#29181c','#6c4234','#a37159','#704637','#362129']

const cut = (box,outline) => {
  const [x,y,w,h] = box
  const part = document.createElement('canvas')
  part.width=w
  part.height=h
  const ctx=part.getContext('2d')
  ctx.translate(-x,-y)
  ctx.clip(new Path2D(outline))
  ctx.drawImage(art.night,0,0)
  return (c,px,py,scale=unit)=>{
    c.drawImage(part,(x-px)*scale,(y-py)*scale,w*scale,h*scale)
  }
}


// Masks remain in source coordinates. The moving scarf tails sit behind both arms.
const hood=cut([340,70,555,545],'M340 70H894V460L793 453L788 462Q818 476 773 516Q749 585 711 604Q650 589 594 549L521 495L462 483L415 465L342 419Z')
const streamer=cut([140,510,283,309],'M141 511L347 535L316 566L365 572L336 630L373 610L375 620Q348 708 263 738Q211 751 188 812H140Z')
const back=cut([270,643,216,351],'M395 704L433 706L461 793L402 833L386 905Q355 932 347 983Q310 957 319 877L284 942Q268 889 319 799L288 812Q322 788 395 704Z')
const feathers=cut([298,451,318,207],'M310 512L383 488L375 467L432 471L486 494L543 514L579 544Q619 585 563 643L556 592L501 615L505 580L428 608L433 580L372 595L392 565L309 568L355 524Z')
const farFeathers=cut([717,490,158,176],'M800 500L868 532L855 619L795 597L792 631L752 596L732 617L728 605Q774 568 800 500Z')
const tunic=cut([509,545,310,392],'M546 807L756 796L811 879L724 925L683 835L641 928L512 880Z')
const buckle=cut([437,751,345,96],'M456 772L511 788L554 800L596 801L621 779L646 781L660 772L706 772L750 778L759 798L708 818L696 827L650 823L585 815L535 819L453 801Z')
const darts=cut([374,792,192,231],'M455 800L547 817L520 945L491 1008L460 1013L383 985L396 897L401 837L415 815L448 826Z')
const upperLimb=cut([866,588,196,155],'M867 589H1061V741L967 716Q988 674 897 636L874 625Z')
const lowerLimb=cut([877,737,196,162],'M980 754L1055 758V897H877V813L952 785Z')
const rail=cut([519,644,553,156],'M534 661L625 673L646 657L695 651L706 681L1046 729L1064 757L1031 778L948 782L883 774L866 740L821 744L784 773L661 751L602 719L530 693Z')
const trigger=cut([501,683,166,127],'M517 779Q512 745 538 704Q582 678 617 718Q670 729 655 756L632 765L603 793Q549 811 517 779Z')
const support=cut([769,732,131,109],'M775 788L789 752L810 751L825 739L851 737L882 751L889 789L879 815L831 833L781 813Z')
const nearFoot=cut([355,1004,221,229],'M400 1044L501 1017L572 1046L559 1119L570 1227H357V1087Z')
const farFoot=cut([646,993,282,241],'M652 1042L769 1010L838 1039L920 1142V1230H646Z')

// Both wrists follow a single rigid weapon frame. Solve the two arm chains
// independently and keep the far elbow behind the vest.
function carry(r,dist,pace,weight,time){
  const stride=2*Math.PI*dist/(A.profiles[pace].stride*A.scale)
  const shift=Math.sin(stride)*weight
  const a=r.chest.a*.42+2*shift+Math.sin(time*.002)*.65
  const x=r.chest.x-66*unit+weight*9+shift*3
  const y=r.chest.y-67*unit+weight*2+Math.sin(stride*2)*3*weight
  const ca=Math.cos(a*rad),sa=Math.sin(a*rad)
  function bend(arm,dx,dy){
    const hand={x:x+unit*(dx*ca-dy*sa),y:y+unit*(dy*ca+dx*sa),a}
    const s=arm.shoulder,u=hand.x-s.x,v=hand.y-s.y,len=Math.hypot(u,v)
    const theta=Math.atan2(v,u)+Math.acos(Math.min(1,(len*len+50*50-47*47)/(100*len)))
    s.a=theta/rad
    const e=arm.elbow={x:s.x+50*Math.cos(theta),y:s.y+50*Math.sin(theta)}
    e.a=Math.atan2(hand.y-e.y,hand.x-e.x)/rad
    arm.hand=hand
  }
  bend(r.right,0,0)
  bend(r.left,264,37)
  r.crossbow=true
}
function drawGrips(c,r,kind){
  joint(c,r.right.hand,()=>{
    const {p,g}=brush(c)
    p('M-15 -10L13 -7L41 -6L147 4L146 16L15 4L-14 3Z',g(50,-9,48,11,'#3d2118','#b87943','#543325'),'#241618',2.5)
    p('M118 -46L34 -27L119 49',null,'#27151c',4)
    p('M118 -46L34 -27L119 49',null,'#ffe4bd',1.6)
    upperLimb(c,569,746)
    lowerLimb(c,569,746)
    rail(c,569,746)
    if(kind==='dusk')trigger(c,569,746)
    else A.fist(c,{hand:{x:0,y:0,a:-58}},kind,true,false)
  })
  joint(c,r.left.hand,()=>{
    if(kind==='dusk')support(c,833,783)
    else A.fist(c,{hand:{x:0,y:0,a:-76}},kind,true,true)
  })
}
function nightFace(c,r){
  // The hair normally hidden under the cowl uses the shared Archer base.
  A.hunter(c,art,r)
  if(r.blink<.4){
    const {p,g}=brush(c)
    for(const [x,y,w,tilt] of [[14,-31,10,10],[54,-30,5.8,-22]]){
      c.save();c.translate(x,y);c.scale(w/10,1)
      p('M-10 '+(-7-tilt*.18)+'L10 '+(-7+tilt*.18)+'Q10 10 0 11Q-11 10 -10 -7Z',g(0,-7,0,11,'#39200d','#94651a','#ffdf5b'),'#322119',1.2)
      p('M-3 -6L4 -4Q4 4 0 5Q-4 4 -3 -6Z','#211618',null)
      p('M2 -5a2 2 0 1 0 .1 0','#fff',null)
      c.restore()
    }
  }
}
function blink(c,r){
  if(r.blink<=.02)return
  const {f,p,g}=brush(c)
  c.save();c.globalAlpha*=r.blink
  f('M-6 -41Q15 -39 33 -31L31 -19L0 -20Z M46 -32L62 -41L59 -19L45 -19Z',g(0,-40,0,-19,'#ffcd9f','#ffe0bd'))
  p('M-3 -32Q12 -21 29 -30M48 -29Q55 -25 60 -34',null,'#31171b',3.4)
  c.restore()
}
function mask(c,r,night){
  hood(c,635,495)
  if(!night){
    // Keep the original green irises underneath the shared dark cowl.
    c.save()
    const {p,g}=brush(c)
    for(const [x,y,w,a] of [[20,-29,7.2,.2],[52,-29,4.4,-.42]]){
      c.save();c.translate(x,y);c.scale(w/7.2,1)
      p('M-7 '+(-6-7*a)+'L7 '+(-6+7*a)+'Q7 8 0 8Q-7 8 -7 -6Z',g(0,-6,0,8,'#25231e','#526047','#a4ac76'),'#211719',.9)
      p('M-2 -5L3 -4Q3 2 0 4Q-3 3 -2 -5Z','#14181b',null)
      p('M2 -4a1.6 1.6 0 1 0 .1 0','#fff',null)
      c.restore()
    }
    c.restore()
  }
  blink(c,r)
}
function tails(c,r){
  joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    c.translate(-65,-99)
    c.rotate((r.fold*.35+r.cape*.38+r.lean*9+Math.sin(r.clock*.004)*2)*rad)
    p('M55 -31Q-2 -15 -43 11L-39 29Q-30 15 -17 29L44 -2Z',g(0,-16,9,27,'#46101a','#ca243e','#540f1e'))
    streamer(c,444,551)
  })
}
function cape(c,r){
  joint(c,r.chest,()=>{
    c.rotate((r.cape*.65+r.fold*.2)*rad)
    const {p,g}=brush(c)
    p('M-56 -105Q-90 -70 -94 -36L-81 7L-70 29L-64 47L28 42L15 -95Z',g(-114,-42,-61,-11,'#493950','#201729','#14111b'))
    p('M-64 -95Q-76 -53 -110 -14L-92 -19L-103 9L-55 29L-23 40L-29 -86Z',g(-80,-99,-62,-40,'#231823','#413548','#281d2b'),'#1b1016',2)
    back(c,635,812)
  })
}
function chest(c,r){
  joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    p('M-52 -87L-17 -122L14 -126L52 -85L45 -25L62 18L33 37L16 23L-8 39L-58 18L-44 -23Z',g(-40,-80,41,-15,'#211725','#52404c','#2d2430','#1a1421'))
    p('M-29 -90L-18 -140H19L32 -83Z',g(0,-134,0,-100,'#783c2d','#ffbf90','#4f2731'))
    p('M-53 -110Q0 -134 37 -115L49 -75L7 -48L-51 -73Z',g(0,-106,0,-48,'#2b2131','#432e44','#261725'))
    p('M-36 -97L16 -48L2 -7M35 -87L-11 -37',null,'#22141a',9)
    p('M-36 -97L16 -48L2 -7M35 -87L-11 -37',null,g(4,-90,2,-20,'#806059','#efd4be','#916a58'),5)
    p('M-14 -66L-4 -76L5 -66L-5 -56Z',g(-5,-76,-5,-55,'#ecd3bd','#a17867'),'#261720',2.6)
    tunic(c,635,812)
    p('M-61 -15L54 -14L56 0L-66 3Z',g(-56,-13,36,2,'#3b211d','#8e5844','#432623'))
    buckle(c,635,812)
    const sway=(r.near.hip.a-90)*.28
    c.translate(-51,-5);c.rotate(sway*rad)
    darts(c,499,799)
  })
}
function arm(c,r,j){
  const b=r[j]
  A.under(c,b)
  joint(c,b.shoulder,()=>{
    const {p,g}=brush(c)
    p('M-12 -20H32Q37 2 32 20H-12Q-29 0 -12 -20Z',g(4,-20,6,20,'#241725','#493c4a','#211821'))
    p('M26 -20Q34 1 26 20L35 20Q44 0 35 -20Z',g(29,-20,31,20,'#7b5750','#ebc6ad','#674742'),'#28171a',2)
  })
  if(r.gloves!=='dusk')A.sleeve(c,b,r.gloves)
  else joint(c,b.elbow,()=>{
    const {p,g}=brush(c)
    const leather=g(0,-19,0,20,...A.glove.dusk)
    p('M-15 -17Q-36 2 -17 16L-10 11L-7 -15Z',g(-23,-15,-14,12,'#815d50','#eed0ad','#503535'),'#241720',2.6)
    p('M0 -19Q-21 -15 -17 9Q-14 18 -3 19L45 15L45 -14Z',leather,'#25161b',3)
    p('M5 -19Q-6 -4 4 18L19 18Q8 -3 20 -18Z M29 -17Q19 2 29 17L36 16Q28 2 37 -16Z',leather,'#351e1b',2)
  })
}
function clothes(c,r){
  joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    p('M-72 -103Q-49 -123 -11 -113Q33 -131 68 -94L49 -61L26 -85L-21 -80Z',g(0,-116,2,-76,'#2a1c27','#53445b','#211722'),'#281923',2.5)
    farFeathers(c,644,815)
    feathers(c,635,803)
  })
}
function legs(c,r){
  for(const leg of [r.far,r.near]){
    A.trouser(c,leg,'dusk')
    joint(c,leg.knee,()=>{
      const {p,g}=brush(c)
      p('M-23 -9L20 -9L24 54L-23 55Z',g(-26,4,23,8,'#231b29','#54404d','#231924'))
      p('M-27 -14Q0 -7 26 -14L27 0Q0 8 -27 0Z',g(-28,0,27,2,'#59413f','#bd9684','#f4dbca','#74534c'),'#25151d',2.6)
    },-90)
    // In motion both toes point along positive rig X. The actor handles facing.
    // Keep the original front-view boot at rest, and keep the existing far ankle.
    if(leg===r.near && state.gait!=='idle'){
      const ankle=leg.ankle
      // Limit toe drop by the clearance above the planted sole (22 rig units).
      const clearance=Math.max(0,-ankle.y-22)
      const pitch=Math.min(ankle.a,32,Math.asin(Math.min(1,clearance/60))/rad)
      joint(c,{...ankle,a:pitch},()=>{
        c.scale(.94,1)
        farFoot(c,732,1154)
      })
    }else joint(c,leg.ankle,()=>{
      if(leg===r.near)nearFoot(c,464,1154)
      else farFoot(c,732,1149)
    })
  }
}
function layersFor(bits,night,r){
  const layers={}
  if(bits&2)Object.assign(layers,{chest,arm,clothes})
  if(bits&4)layers.legs=legs
  if(r.crossbow)Object.assign(layers,{twoHands:true,bow(){}})
  if(state.bare)layers.chest=(c,r)=>joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    p('M-21 -78L-20 -135L19 -132L22 -79Z',g(0,-120,2,-97,'#b46b54','#ffcca9'))
    p('M-57 10L-50 -85Q-44 -102 -23 -103Q0 -83 24 -103Q45 -102 52 -85L58 11Q3 27 -57 10Z',g(-57,-66,52,-74,'#9d6b53','#fff0cb','#deb993','#90624e'))
    p('M-24 -100Q0 -79 25 -100M-55 2Q0 16 54 2',null,'#84533d',3)
  })
  return {...art,outfit03:layers,customHead:bits&1||night?{
    back(){},front:c=>bits&1?mask(c,r,night):nightFace(c,r)
  }:null}
}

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

function painter(c){const contact=292,launch={x:0,y:0}
function flare(x,y,radius,col,alpha=1){
  if(alpha<=0||radius<=0)return
  const g=c.createRadialGradient(x,y,0,x,y,radius)
  g.addColorStop(0,col+'ff');g.addColorStop(.32,col+'8a');g.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=alpha;c.fillStyle=g
  c.fillRect(x-radius,y-radius,radius*2,radius*2);c.restore()
}
function jewel(x,y,w,h,a,color){
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(w,0);c.lineTo(0,h);c.lineTo(-w,0);c.lineTo(0,-h)
  c.fillStyle=color;c.fill();c.restore()
}
function glitter(x,y,size,a){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
  c.fillStyle='#fffff4'
  c.fill(new Path2D('M0 -1Q.045 -.06 .72 0Q.045 .06 0 1Q-.045 .06 -.72 0Q-.045 -.06 0 -1'))
  c.restore()
}
// A tapered arc with a dark violet back edge and a pearl cutting edge.
function crescent(x,y,angle,w,h,power){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);c.globalAlpha*=power
  c.fillStyle='#461777'
  c.fill(new Path2D('M-1 -1 C.44 -.7 .48 .63 -1 1 C.1 .62 .1 -.61 -1 -1'))
  c.fillStyle='#b28aff'
  c.fill(new Path2D('M-1 -1 C.43 -.68 .37 .65 -1 1 C.21 .5 .06 -.68 -1 -1'))
  c.fillStyle='#fffaff'
  c.fill(new Path2D('M-1 -1 C.27 -.68 .37 .57 -1 1 C.13 .48 .05 -.64 -1 -1'))
  c.restore()
}
function lightShot(r){
  const {age:t,flash,charge}=r
  if(charge>0){
    // Trace the moving limbs, meeting at the tip of the loaded dart.
    joint(c,r.right.hand,()=>{
      c.globalAlpha*=charge
      c.shadowColor='#b37bff';c.shadowBlur=12
      c.strokeStyle='#fceeff';c.lineWidth=2
      c.stroke(new Path2D('M117 -46 Q160 -48 178 -10 M120 49 Q165 51 182 5'))
      flare(179,-9,31,'#bc74ff')
      glitter(179,-9,12+charge*11,.12)
      for(const s of [-1,1]){
        const u=1-charge
        jewel(180-55*u,-10+s*u*41,4,2,.6*s,'#ffe9ff')
      }
    })
  }
  if(flash>0){
    // The muzzle pulse is detached from the wrist before the kick.
    const u=(t-fire)/(302-fire)
    c.save();c.translate(launch.x+shaft,launch.y)
    c.globalAlpha*=flash
    flare(8,0,96,'#6025b7',.88);flare(13,0,60,'#e386fe')
    c.shadowColor='#894cff';c.shadowBlur=10
    crescent(15+36*u,0,-.09,51+20*u,56+37*u,1)
    crescent(2+25*u,0,.08,34,40+35*u,.74)
    jewel(52,0,93,4,0,'#f5afff');jewel(51,0,78,2,0,'#fff')
    glitter(17,0,51,-.18)
    for(let j=0;j<14;j++){
      const a=j*2.4, v=(28+93*u)*(.64+(j%4)*.13)
      jewel(13+v*.68*Math.cos(a),v*Math.sin(a),j%3?5:11,1.6,a,j%3?'#eee0ff':'#ff5486')
    }
    c.restore()
  }
  if(r.flight)wake(r)
}
function wake(r){
  const t=r.age
  const tip=r.flight.x+shaft
  const end=state.result==='miss'?438:contact
  const fade=1-ramp(t,end,end+92)
  if(!fade)return
  const len=Math.min(tip-launch.x-shaft,264)*fade
  c.save();c.translate(tip,launch.y);c.globalAlpha*=fade
  c.scale(len/264,1)
  // Ink wake and the fine red thread of the scarf.
  const {p,g}=brush(c)
  p('M-267 -8 Q-203 8 -164 -6 Q-133 -18 -68 -10 L-3 0 Q-70 11 -138 9 Q-222 -4 -267 -8',g(-266,0,0,0,'#39145400','#311348','#6f33be','#fff8ff'),null)
  c.shadowColor='#ab59ff';c.shadowBlur=10
  p('M-252 11 C-153 26 -132 -25 -27 -4 C-135 -19 -158 31 -252 11','#cf87ff',null)
  p('M-232 -20 C-165 -22 -153 20 -51 7 C-163 26 -155 -22 -232 -20','#ef4276',null)
  p('M-264 0L-12 -3L-3 1L-102 3Z','#f2dcff',null)
  for(let i=0;i<14;i++){
    const f=(i*.618+(t-free)*.003)%1
    const y=Math.sin(i*37)*f*30
    jewel(-f*260,y,3+7*f,1.15,-y*.004,i%3?'#dec5ff':'#ff779e')
  }
  c.restore()
}
function lightTip(r){
  if(!r.flight)return
  const t=r.age
  if(t<contact||state.result==='miss'){
    c.save();c.translate(r.flight.x+shaft,launch.y)
    c.globalAlpha*=1-ramp(t,373,430)
    flare(-7,0,38,'#af62ff')
    jewel(-18,0,36,4,0,'#b399ff');jewel(-18,0,31,2,0,'#fff')
    glitter(-3,0,15,.12)
    c.restore()
  }
  if(!r.hit)return
  const dt=t-contact, u=dt/248
  const spread=1-(1-u)**3, fade=1-ramp(u,.32,1)
  c.save();c.translate(state.range,launch.y)
  c.globalAlpha*=fade
  flare(0,0,115,'#230b41',.96)
  flare(0,0,91,'#7923cb',.9)
  for(let i=0;i<24;i++){
    const a=i*2.4+.35
    const length=26+spread*(42+(i*19)%81)
    const x=Math.cos(a)*length,y=Math.sin(a)*length+33*u*u
    const w=3+(i%5)*3*(1-u)
    jewel(x,y,w,w*.22,a+u*.5,i%3===0?'#fa487b':i%2?'#311541':'#c284ff')
    jewel(x,y,w*.69,.85,a+u*.5,'#ffe8ff')
    if(i%5===0)glitter(x*.73,y*.73,7,.4)
  }
  c.shadowBlur=14;c.shadowColor='#b160ff'
  const size=40+spread*67
  crescent(size*.7,0,-.42-u*.7,size*.93,size,1)
  crescent(-size*.56,2,Math.PI-.46-u*.7,size*.77,size*.79,.85)
  c.rotate(-.52)
  const cut=1-ramp(dt,14,124)
  c.globalAlpha*=cut
  jewel(0,0,124,11,0,'#c03578')
  jewel(0,0,135,4,0,'#ffdaed')
  jewel(0,0,87,6,Math.PI/2,'#bb9cff')
  flare(0,0,42,'#fcdfff')
  glitter(0,0,49,.03)
  c.restore()
}

return {lightShot,lightTip}}
// The server owns the lock, firing beat, moving projectile and actual hit victim.
const brushes=new WeakMap()
function fx(c){
  if(!brushes.has(c))brushes.set(c,painter(c))
  return brushes.get(c)
}
function aimWeapon(r,angle,t){
  const h=r.right.hand
  const tilt=Math.max(-37,Math.min(37,angle))*ramp(t,40,125)*(1-ramp(t,free,315))
  // Rotate the rail about the trigger. The other hand follows the sliding grip.
  const dx=r.left.hand.x-h.x,dy=r.left.hand.y-h.y
  h.a+=tilt
  solve(r.left,{...point({...h,a:tilt},dx,dy),a:h.a})
}
export function body(c,pose,images,k,side,ms,casting,moving,weight,now,calm,walked,bits=31){
  if(!Number.isInteger(bits)||bits<0||bits>31)throw RangeError('Nightstalker appearance mask')
  const swap=!(bits&8)
  c.save()
  c.scale(side*k,k)
  c.lineCap=c.lineJoin='round'
  c.imageSmoothingQuality='high'
  if(images.shadow?.naturalWidth)c.drawImage(images.shadow,-171,-34,355,69)
  // Archer poseAt maps the server beat to 444/800. Match it to step 04's 196/560.
  const t=ms<=444?ms*free/444:free+(ms-444)*(duration-free)/356
  const crossbow=!!(bits&16)
  const r=!crossbow?{...pose}:casting?poseFor(t,swap):{...pose,right:{...pose.right,shoulder:{...pose.right.shoulder}},left:{...pose.left,shoulder:{...pose.left.shoulder}}}
  if(casting&&crossbow){
    if(moving){
      const dx=pose.root.x-r.root.x,dy=pose.root.y-r.root.y
      for(const j of new Set([r.root,r.chest,r.neck,r.head,...Object.values(r.right),...Object.values(r.left)])){
        j.x+=dx;j.y+=dy
      }
      r.near=pose.near;r.far=pose.far
    }
    aimWeapon(r,pose.elevation||0,t)
  }else if(crossbow){
    carry(r,walked,'jog',weight,now*1000)
    r.stroke=0;r.t=0
  }
  state.gait=moving?'jog':'idle'
  const kit={...A.defaults.archer,wrists:swap?'bark':'dusk','left-hand':'bow'}
  Object.assign(r,{clock:now*1000,lean:weight,gloves:kit.wrists})
  if(bits&2&&!images.outfit03?.chest)cape(c,r)
  if(bits&1&&!images.outfit03?.head)tails(c,r)
  // The unhooded head samples the client's loaded Archer face texture.
  if(!(bits&1))art.archer=images.archer
  const layers=layersFor(bits,true,r)
  const gear=images.outfit03
  const img={...images,...layers,tailor:images.tailor}
  if(gear){
    if(gear.chest)Object.assign(img.outfit03,{chest:gear.chest,arm:gear.arm,clothes:undefined})
    if(gear.legs)img.outfit03.legs=gear.legs
    if(gear.head&&images.customHead)img.customHead=images.customHead
  }
  if(!crossbow&&casting)A.actor(c,img,'archer',kit,0,0,1,1,false,{pose:r,drawHand:A.fingers,arrow:(ctx,p)=>A.arrow(ctx,p,false)})
  else A.actor(c,img,'archer',kit,0,0,1,1,false,{pose:r,drawHand:crossbow?shotGrips:undefined})
  if(crossbow&&casting&&t<free&&!calm){
    fx(c).lightShot({age:t,charge:ramp(t,73,fire)*(1-ramp(t,fire,free)),right:r.right})
  }
  c.restore()
}
export function muzzle(c,dt,calm){
  if(dt<0||dt>=106)return
  c.save()
  // Live Archer launch origin is the serving. Shift to the crossbow muzzle.
  c.translate(48-shaft,0)
  if(calm)c.globalAlpha*=.42
  fx(c).lightShot({age:free+dt,flash:1-ramp(dt,0,106)})
  c.restore()
}
export function flight(c,distance,calm){
  // The client translates to the leading point of the server projectile.
  const length=shaft+distance
  const r={flight:{x:distance},age:free+Math.min(distance/5,95)}
  c.save();c.translate(-length,0)
  if(!calm)fx(c).lightShot(r)
  c.translate(distance,0);bolt(c);c.translate(-distance,0)
  fx(c).lightTip(r)
  c.restore()
}
export function impact(c,dt,calm){
  if(dt<0||dt>=248)return
  if(calm){c.scale(.65,.65);c.globalAlpha*=.72;dt*=2.2}
  fx(c).lightTip({flight:{x:-shaft},age:292+dt,hit:true})
}

export {A as rig}
