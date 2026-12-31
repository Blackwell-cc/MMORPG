import * as A from "../archer/archer.mjs"
import drakeUrl from "./idle.png?url"
const sources={drake:drakeUrl},state={bare:false}
// Same joints, boot contact surfaces and glove grip as the live Archer.
// Paths are in the approved idle-02 coordinates. Each mesh is painted once.
const art = {}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
  const img = new Image()
  img.src = url
  await img.decode()
  art[id] = img
}))
art.tailor = {}
A.cloth.scaleMail = ['#271b21','#4b3230','#594140','#402c2c','#24191f']
A.leather.scaleMail = ['#381e1a','#694239','#a46b50','#85533e','#422420']
A.glove.dragon = ['#241315','#4d2c28','#875347','#50312b','#27171a']

const cut = (box,outline) => {
  const [x,y,w,h] = box
  const part = document.createElement('canvas')
  part.width=w
  part.height=h
  const ctx=part.getContext('2d')
  ctx.translate(-x,-y)
  ctx.clip(new Path2D(outline))
  ctx.drawImage(art.drake,0,0)
  return (c,px,py,scale=.401)=>{
    c.drawImage(part,(x-px)*scale,(y-py)*scale,w*scale,h*scale)
  }
}
const tail = cut([175,80,351,335],'M176 80H521V237L445 329L418 358Q400 380 338 384L300 396L265 405L247 412H175Z')
const hair = cut([369,68,520,492],'M520 155L530 70H880L849 311Q858 391 882 408L826 553H698Q637 554 598 523L607 546L536 535L450 550L437 486L407 477L395 437Q420 440 432 412L444 388L427 359L430 313L439 272L451 237L480 211Z')
const ribbon = cut([210,332,234,220],'M209 428Q269 399 338 388Q401 385 425 352L429 391L397 449L365 475L292 546L210 541Z')
const band = cut([422,298,392,120],'M427 334Q443 355 473 350L479 359L528 334L601 341L623 306L646 342Q706 348 803 345L807 396Q750 405 636 400L621 415L605 397Q499 393 473 366L440 385L426 369Z')
const arrows = cut([278,463,218,263],'M277 463L368 468L404 480L443 523L462 559L421 592L443 607L390 691L373 662L350 630L279 602Z')
const mantle = cut([500,528,317,173],'M517 552Q545 523 628 553Q722 577 746 547Q805 566 766 659Q749 701 658 665L567 626Z')
const vest = cut([453,549,419,446],'M540 554L754 582L796 616L773 672L772 716L812 829L851 876L867 955L789 918Q774 954 738 991L655 926L614 957L603 916L557 916L502 929L456 951L498 869L519 774L563 690L545 635Z')
const pouch = cut([492,727,315,153],'M565 738L768 741L788 755L795 798L628 806L602 878L503 862L517 777L551 761Z')
const skull = cut([382,533,263,206],'M389 688Q392 644 438 608L427 593L467 572L455 554Q522 524 567 575L614 613Q669 673 570 723L547 732Q530 687 481 696L453 726L412 728Z')
const bowUpper = cut([851,315,242,405],'M872 315H1090V711L921 716L900 683L905 407Q870 418 862 382L865 350Z')
const bowLower = cut([847,812,225,338],'M904 848L923 818L964 816L1071 867V1149H894L891 1134Q848 1099 877 1068L903 1053Z')
const {joint,brush}=A
const rad = Math.PI/180
function drakeFace(c,r,bandOn){
  const {p,g,f}=brush(c)
  p('M-94 -116Q-93 -78 -147 -42Q-133 -44 -121 -52Q-138 -35 -150 -35Q-107 -24 -76 -53L-64 -86Z',g(-110,-62,-100,-39,'#443339','#241920'),'#1a1015',3)
  f('M-100 -85Q-97 -66 -89 -50L-68 -42L-70 -88Z','#291d22')
  c.save()
  c.translate(-72,-125)
  c.rotate((r.fold*.34+Math.sin(r.clock*.003)*2.4)*rad)
  tail(c,458,223)
  c.restore()
  hair(c,638,535)
  if(!bandOn){
    c.save()
    c.scale(.401,.401)
    c.translate(-638,-535)
    p('M417 331Q495 356 581 281Q599 262 645 259Q733 311 730 339Q752 314 789 311L805 398Q765 381 740 417Q712 395 643 391L641 432L600 391Q575 409 541 401L549 389Q480 421 422 389L431 379Z',g(511,300,546,407,'#775755','#513a40','#21191f'),'#21151b',9)
    f('M455 377Q519 364 582 317Q546 358 493 372L512 361Z M624 290Q691 313 713 344L689 341L715 373Q650 342 624 290Z','#af8e8559')
    p('M510 401Q589 382 613 323M643 392L641 346M740 413Q704 359 658 347M741 394Q754 362 790 353',null,'#25171e',6)
    c.restore()
  }
  if(r.blink>.01){
    c.save()
    c.globalAlpha*=r.blink
    f('M-13 -50Q15 -47 31 -30L25 -16L-5 -18Z M46 -33L63 -47L58 -17H45Z','#ffdabd')
    p('M-9 -33Q7 -22 26 -28M48 -27Q55 -24 59 -33',null,'#29171e',3)
    c.restore()
  }
}
function cape(c,r){
  joint(c,r.chest,()=>{
    const {p,g,f}=brush(c)
    c.rotate((r.cape*.94+r.fold*.3)*rad)
    const d='M-35 -97Q-60 -40 -113 -8Q-178 24 -186 60Q-135 26 -149 74Q-163 105 -157 112Q-140 85 -111 79Q-127 105 -106 112Q-94 85 -45 88L44 37L22 -79Z'
    p(d,g(-129,0,-71,73,'#11173c','#3345af','#202e8b','#101332'),'#241922',4)
    f('M-48 -70Q-78 -7 -150 9L-103 -3L-134 21Q-71 1 -48 -70M-106 104Q-65 44 -28 21Q-102 38 -106 104','#080b2980')
    p('M-179 52Q-170 36 -146 23L-153 35L-139 33L-130 26Q-122 32 -130 51L-115 36Q-128 57 -127 65L-107 52Q-92 49 -96 74Q-101 60 -121 72Q-140 79 -156 103Q-148 74 -140 59Q-134 36 -179 52Z',g(-166,31,-125,83,'#b4742b','#ffecab','#f4b947'),'#643816',1.2)
    p('M-100 -69L-76 -91L-42 -54L-69 -32Z','#663b25')
    arrows(c,638,832)
  })
}
function chest(c,r){
  joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    p('M-49 -83Q-35 -112 32 -104L58 -70L46 -21L-47 6Z',g(-34,-95,20,-23,'#151232','#26357e','#17112e'))
    p('M-21 -90L-19 -134L19 -134L21 -81Z','#ecac82')
    p('M-48 -102Q-33 -124 -6 -120Q28 -110 33 -116Q45 -108 45 -80L-16 -84Z',g(12,-117,9,-93,'#16112d','#3342a1','#191836'),'#211523',3)
    vest(c,638,832)
    pouch(c,638,832)
    mantle(c,638,832)
  })
}
function arm(c,r,j){
  const b=r[j], near=j==='right'
  A.under(c,b)
  joint(c,b.shoulder,()=>{
    const {p,g,brass}=brush(c)
    p('M-8 -20Q-25 0 -9 20L20 20Q26 0 20 -20Z',g(0,-20,0,20,'#24171d','#5c403d','#23161c'))
    p('M12 -20Q19 0 12 20L19 20Q26 0 19 -20Z',brass(18,-19,18,20),'#3d1d10',2)
  })
  A.sleeve(c,b,r.gloves)
  if(near)joint(c,b.elbow,()=>{const {p,g}=brush(c);p('M-7 -19Q-14 0 -7 19L1 19Q-5 0 1 -19Z',g(0,-19,0,19,'#523027','#bb8468','#5e3729'),'#311b18',2.8)})
  if(near)joint(c,{...b.shoulder,a:r.chest.a+.22*(b.shoulder.a-r.chest.a-117)},()=>skull(c,511,636))
}
function dragonBow(c,r){
  const {p,g}=brush(c)
  c.rotate((-2-r.lean*3.5)*rad)
  p('M-13 -146V122',null,'#361f14',3.4)
  p('M-13 -146V122',null,'#f4c571',1)
  p('M-8 -27H8V27H-8Z',g(-8,0,8,0,'#2a1917','#955c3b','#2a1311'))
  c.save()
  c.transform(1,0,-.057,1,0,0)
  bowUpper(c,942,767,.373)
  c.restore()
  c.transform(1,0,.057,1,0,0)
  bowLower(c,942,767,.373)
}
function layersFor(bits,drake,r){
  const layers={}
  if(bits&1){
    layers.head=c=>{
      const x=drake?638:599,y=drake?535:547
      ribbon(c,drake?637:568,y+4)
      if(!drake)band(c,x,y,.365)
    }
  }
  if(bits&2)Object.assign(layers,{chest,arm})
  if(bits&4)layers.legs=(c,r)=>{
    for(const b of [r.far,r.near]){
      A.trouser(c,b,'scaleMail')
      A.boot(c,b,'scaleMail',b===r.near)
    }
  }
  if(bits&16)layers.bow=dragonBow
  if(state.bare)layers.chest=(c,r)=>joint(c,r.chest,()=>{
    const {p,g}=brush(c)
    p('M-21 -78L-20 -135L19 -132L22 -79Z',g(0,-120,2,-97,'#b46b54','#ffcca9'))
    p('M-57 10L-50 -85Q-44 -102 -23 -103Q0 -83 24 -103Q45 -102 52 -85L58 11Q3 27 -57 10Z',g(-57,-66,52,-74,'#9d6b53','#fff0cb','#deb993','#90624e'))
    p('M-24 -100Q0 -79 25 -100M-55 2Q0 16 54 2',null,'#84533d',3)
  })
  return {...art,outfit03:layers,customHead:drake?{
    back(){},front:c=>drakeFace(c,r,bits&1)
  }:null}
}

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
  const r=arguments[4]??poseFor(t,drake,bits&16)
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

// Bone ivory / blue enamel / amber. All drawing is in local weapon coordinates.
// No timers, damage, sound or second hit. The caller owns the event clock.
function fx(c,p,paint){
  if(p<0||p>=1)return
  c.save()
  c.lineCap=c.lineJoin='round'
  paint()
  c.restore()
}
function bloom(c,x,y,w,h,color,alpha=1){
  c.save()
  c.translate(x,y);c.scale(w,h)
  c.globalAlpha*=alpha
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#ffffff');g.addColorStop(.21,color+'e8')
  g.addColorStop(.52,color+'80');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
function cutFX(c,color,fn,edge,w=1){
  c.beginPath();fn(c);c.closePath()
  c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function diamond(c,x,y,w,h,a,col){
  c.save();c.translate(x,y);c.rotate(a)
  cutFX(c,col,q=>{q.moveTo(w,0);q.lineTo(-w*.12,-h);q.lineTo(-w,0);q.lineTo(-w*.12,h)})
  c.restore()
}
function arcFX(c,x,y,rx,ry,angle,a,b,width,color){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,a,b)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function chargeFX(c,r,t,calm){
  const p=ramp(t,194,382)
  c.save();c.globalAlpha*=p*(calm?.55:1)
  const h=r.left.hand
  for(const j of [r.nock,r.tail]){
    bloom(c,j.x,j.y,26,26,'#369bff')
    diamond(c,j.x,j.y,5,12,t*.003,'#fff3ae')
    if(!calm)for(let i=0;i<3;i++){
      const u=((t-194)/145+i/3)%1
      const x=lerp(j.x,h.x,u)+23*Math.sin(u*Math.PI),y=lerp(j.y,h.y-18,u)
      diamond(c,x,y,3,9,.25,i===1?'#ffdf87':'#a1fbff')
    }
  }
  joint(c,r.arrow,()=>{
    bloom(c,190,0,65,35,'#1399ff')
    diamond(c,170,0,42,4,0,'#f5ffff')
    if(!calm){
      diamond(c,194,0,5,21,.25,'#fff0b0')
      arcFX(c,191,0,9,25,0,-1.27,1.26,3,'#8beeff')
    }
  })
  c.restore()
}
function muzzle(c,u,calm){
  fx(c,u,()=>{
    const p=1-(1-u)**3
    c.globalAlpha*=1-u
    bloom(c,65,0,calm?105:205,calm?49:100,'#328aff',.88)
    diamond(c,82,0,104,10*(1-u),0,'#fff7cd')
    if(calm)return
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      const x=65+p*41
      cutFX(c,'#326effc9',q=>{q.moveTo(x,0);q.quadraticCurveTo(x-22,71*p,x-97,140*p);q.quadraticCurveTo(x+75,57*p,x,0)},'#65dbff',3)
      cutFX(c,'#ffefbc',q=>{q.moveTo(x+5,0);q.quadraticCurveTo(x+20,54*p,x-75,115*p);q.quadraticCurveTo(x+44,58*p,x+5,0)})
      for(let i=0;i<4;i++)diamond(c,48+p*(20+i*49),p*(111-i*18),22,4,-.5,i%2?'#ffc14e':'#c1fcff')
      c.restore()
    }
    arcFX(c,57+75*p,0,14+12*p,40+p*87,0,-1.4,1.4,5,'#eaffff')
  })
}
function flightFX(c,d,age,calm){
  c.save()
  const L=calm?220:Math.min(526,205+d*.91)
  const gradient=c.createLinearGradient(-L,0,0,0)
  gradient.addColorStop(0,'#164cff00');gradient.addColorStop(.46,'#2541f6d8')
  gradient.addColorStop(.78,'#219fff');gradient.addColorStop(1,'#d9ffff')
  bloom(c,-70,0,183,67,'#268aff',.88)
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    cutFX(c,gradient,q=>{q.moveTo(-L,0);q.bezierCurveTo(-L*.53,8,-138,36,-34,21);q.lineTo(0,0)})
    if(!calm){
      const f=14*Math.sin(age*39)*s
      cutFX(c,'#8aeaff',q=>{q.moveTo(-L*.88,6);q.bezierCurveTo(-L*.56,54+f,-115,-18,-36,17);q.bezierCurveTo(-125,-4,-L*.54,61+f,-L*.88,6)})
      diamond(c,-L*.55,22+f,62,3,.09,'#ffdd86')
    }
    c.restore()
  }
  diamond(c,-118,0,114,9,0,'#fafeff')
  // Profile of a swept dragon horn, with a bright gold leading bevel.
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    const {p,g}=brush(c)
    p('M0 0L-32 -21L-64 -23Q-89 -20 -119 -47L-93 -16L-114 -18L-89 -4L-31 1Z',g(-27,-23,-28,0,'#152878','#2aacff','#122963'),'#93efff',3)
    p('M-5 0L-50 -8L-83 -34L-53 -25L-35 -20Z',g(-22,-25,-28,1,'#fff8e4','#ffb12d','#fff5aa'),'#623513',1.75)
    diamond(c,-51,-10,12,3,.33,'#fff')
    c.restore()
  }
  diamond(c,-30,0,34,8,0,'#fffef1')
  c.restore()
}
function impactFX(c,u,calm){
  fx(c,u,()=>{
    const p=1-(1-u)**3, fade=1-ramp(u,.23,1)
    c.globalAlpha*=fade
    bloom(c,0,0,calm?80:164,calm?70:148,'#237aff',.95)
    if(!calm){
      for(let i=0;i<13;i++){
        const a=i*2.39996+.28, v=55+(i*47%92)
        const x=Math.cos(a)*p*v+34*p,y=Math.sin(a)*v*p+28*u*u
        diamond(c,x,y,(15+i%4*6)*(1-.6*u),5+i%3,a+.35*u,i%3?'#88ecff':'#ffd263')
      }
      // Opposed hooked slashes break into enamel and gold facets.
      for(const s of [-1,1]){
        c.save();c.scale(1,s)
        c.rotate(.4*p)
        const r=37+82*p
        cutFX(c,'#155adcc7',q=>{q.moveTo(-r*.8,-r*.2);q.bezierCurveTo(-r,-r,0,-r*1.35,r*1.3,-r*.68);q.bezierCurveTo(0,-r*.92,-r*.5,-r*.37,-r*.8,-r*.2)},'#69e5ff',3)
        cutFX(c,'#fff1a2',q=>{q.moveTo(-r*.88,-r*.12);q.quadraticCurveTo(-r*.66,-r*1.2,r*.99,-r*.78);q.quadraticCurveTo(-r*.55,-r*1.06,-r*.88,-r*.12)})
        c.restore()
      }
      arcFX(c,0,0,25+100*p,24+85*p,u*1.1,-1.8,2.6,6*(1-u),'#b6faff')
    }
    const a=(calm?45:120)*(1-u)
    diamond(c,0,0,a*1.25,a*.13,-.55,'#fff8cc')
    diamond(c,0,0,a*.9,a*.16,.95,'#fff')
    bloom(c,0,0,a*.65,a*.65,'#ffba46',1)
  })
}

// Use the server's release beat and the client's existing per-attack playback rate.

export {muzzle,flightFX,impactFX}
export function body(c,pose,k,side,ms,casting,moving,weight,now,calm,shadow,charge,flame){
  c.save()
  c.scale(side*k,k)
  c.lineCap=c.lineJoin='round'
  c.imageSmoothingQuality='high'
  if(shadow?.naturalWidth)c.drawImage(shadow,-171,-34,355,69)
  if(!casting){
    const r=Object.assign(pose,{clock:now*1000,lean:weight,gloves:'dragon'})
    cape(c,r)
    A.actor(c,layersFor(31,true,r),'archer',{...A.defaults.archer,wrists:'dragon'},0,0,1,1,false,{pose:r})
  }else{
    const t=ms<=444?ms*440/444:440+(ms-444)*360/356
    const r=drakePose(t,true)
    r.clock=now*1000;r.lean=0
    if(moving){
      const dx=pose.root.x-r.root.x,dy=pose.root.y-r.root.y
      for(const j of [r.root,r.chest,r.neck,r.head,...Object.values(r.right),...Object.values(r.left),r.arrow]){
        if(j){j.x+=dx;j.y+=dy}
      }
      r.near=pose.near;r.far=pose.far
    }
    // Finish the draw at the same anchor and elevation used for live projectiles.
    const w=ramp(t,402,440)*(1-ramp(t,440,520))
    if(w>0){
      const h=r.left.hand
      h.x=lerp(h.x,pose.left.hand.x+3,w)
      h.y=lerp(h.y,pose.left.hand.y,w)
      h.a=lerp(h.a,pose.left.hand.a,w)
      r.left.elbow.a=angle(r.left.elbow,h)
      attach(r,loadDepth(t),true)
      if(t<free)r.arrow={...r.serving,a:r.serving.a+.35*w*(pose.elevation||0)}
    }
    if(t>=free)r.arrow=null
    shoot(c,t,true,31,r)
    if(t>=194&&t<free){if(flame===2)gatherVine(c,r,charge,calm);else if(flame)gatherFire(c,r,charge,calm);else{chargeFX(c,r,t,calm);if(charge!=null)gatherFang(c,r,charge,calm)}}
  }
  c.restore()
}

// Runs in the shared Drake renderer. Geometry in field units, time in seconds.
const sky='#65efff', gold='#ffcb55', pearl='#fff9dc', ice='#edffff', ink='#132956'
function line(c,points,color,width){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function plate(c,points,fill,edge,width){
  cutFX(c,fill,q=>{for(let i=0;i<points.length;i+=2)q.lineTo(points[i],points[i+1])},edge,width)
}
function circleF(c,r,a,b,color,w){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
const tau=Math.PI*2
// Feed the approved bow rig its own frame clock. Nock, draw, hold full
// tension, then let the string travel for the final 40 ms before launch.
export function fangPose(ms,release,end){
  const snap=release-40
  if(ms<310)return ms*357/310
  if(ms<snap)return lerp(357,402*444/440,ramp(ms,310,snap))
  if(ms<release)return lerp(402*444/440,444,(ms-snap)/40)
  return lerp(444,800,Math.min(1,(ms-release)/(end-release)))
}
function gatherFang(c,r,u,calm){
  if(!r.arrow || u>=1)return
  const energy=ramp(u,.34,.88),pinch=ramp(u,.78,.95)
  const core=energy*(1-ramp(u,.93,1))
  // Follow the actual arrow through IK, walking, facing and elevation.
  joint(c,r.arrow,()=>{
    c.save()
    c.translate(205,0)
    c.lineCap=c.lineJoin='round'
    c.globalAlpha*=core*(calm?.62:1)
    const radius=155-83*pinch
    bloom(c,0,0,148+42*pinch,105,'#1765ff',.88)
    if(!calm){
      for(let i=0;i<18;i++){
        const t=(u*2.5+i*.618)%1,a=i*2.4+u*1.5
        const d=(1-t)**1.7*176+23
        const x=Math.cos(a)*d,y=Math.sin(a)*d
        diamond(c,x,y,26*Math.sin(t*Math.PI),3.5,a,i%3?sky:gold)
      }
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign)
        cutFX(c,'#89faffac',p=>{
          p.moveTo(-211,22)
          p.quadraticCurveTo(-79,radius*1.48,18,4)
          p.quadraticCurveTo(-64,radius,-211,22)
        })
        c.restore()
      }
    }
    c.save()
    c.scale(.42,1)
    for(let i=0;i<3;i++){
      const a=i*tau/3+(calm?0:u*4)
      circleF(c,radius,a,a+1.55,sky,7)
      circleF(c,radius*.81,-a,-a+1.7,pearl,4)
      diamond(c,radius*Math.cos(a),radius*Math.sin(a),15,9,a,gold)
    }
    c.restore()
    bloom(c,0,0,88,81,sky)
    diamond(c,0,0,92+42*pinch,10+7*pinch,0,ice)
    diamond(c,0,0,10+3*pinch,45+43*pinch,.08,pearl)
    diamond(c,0,0,32,31,0,gold)
    diamond(c,0,0,23,22,0,'#ffffff')
    c.restore()
  })
}
export function fangSeal(c,t,calm,release){
  const end=release+.295
  fx(c,t/end,()=>{
    const k=Math.min(1,t/.18)
    c.globalAlpha*=Math.min(k*2,1,(end-t)/.26)*(calm?.55:1)
    const compression=calm?1:1-.13*ramp(t,release-.18,release)+.23*ramp(t,release,release+.1)
    c.scale((.74+.26*k)*compression,(.38+.13*k)*compression)
    bloom(c,0,0,166,166,'#4f76ff',.68)
    c.rotate(calm?0:t*1.9)
    circleF(c,103,0,tau,'#6444ed99',10)
    circleF(c,107,0,tau,sky,2)
    circleF(c,100,0,tau,ice,2.8)
    circleF(c,76,0,tau,'#aaecff',2)
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      const odd=i%2
      plate(c,[69,-17,odd?101:120,0,69,17,84,0],odd?'#7464db':'#2464b6',odd?ice:gold,2)
      diamond(c,odd?92:104,0,odd?6:10,4,0,pearl)
      line(c,[74,13,83,22,74,30],sky,2)
      if(!odd)line(c,[72,0,0,72], '#cbdeffb0',1.6)
    }
  })
  if(!calm)fx(c,t/(release+.04),()=>{
    for(let i=0;i<12;i++){
      const u=(t*2+i*.381)%1,x=93*Math.cos(i*2.4),y=31*Math.sin(i*2.4)-86*u
      diamond(c,x,y,2,17*Math.sin(u*Math.PI),0,i%3?sky:gold)
    }
  })
}
export function fangArrow(c,length,age,fade,calm){
  fx(c,fade,()=>{
    c.globalAlpha*=1-fade**1.6
    const l=Math.min(length,345)
    c.lineJoin='round'
    const tail=c.createLinearGradient(-l,0,0,0)
    tail.addColorStop(0,'#685eff00');tail.addColorStop(.32,'#4560f8a0');tail.addColorStop(.8,'#56eeff');tail.addColorStop(1,ice)
    bloom(c,-63,0,128,64,'#2b8fff',.95)
    plate(c,[-l,0,-45,-28,10,0,-45,28],tail)
    diamond(c,-l*.48,0,l*.5,7,0,ice)
    const edge=c.createLinearGradient(-l,0,0,0)
    edge.addColorStop(0,'#298eff00');edge.addColorStop(.5,'#53eeff');edge.addColorStop(1,'#ffffff')
    const metal=c.createLinearGradient(-65,0,-65,42)
    for(const [u,col] of [[0,'#804012'],[.39,'#ffcb46'],[.65,'#fff7cb'],[.84,'#d5790b'],[1,'#fff8d8']])metal.addColorStop(u,col)
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      cutFX(c,edge,q=>{
        q.moveTo(-42,6);q.quadraticCurveTo(-l*.56,50,-l,20)
        q.quadraticCurveTo(-l*.52,38,-42,-3)
      })
      if(!calm)for(let i=0;i<3;i++){
        const y=42*Math.cos(age*17+i*2)
        cutFX(c,[edge,'#b599ffb8','#ffdc8db5'][i],q=>{
          q.moveTo(-20,12);q.bezierCurveTo(-l*.38,49+y,-l*.56,-21-y,-l,22+y)
          q.bezierCurveTo(-l*.61,-12-y,-l*.36,54+y,-20,12)
        })
        for(let j=0;j<4;j++){
          const u=(age*2+j*.25+i*.082)%1
          diamond(c,-u*l,(14+i*10)*(1+u*.45)+y,6*(1-u),1.8,0,i?ice:gold)
        }
      }
      // Two sweeping horns, swept cheek plates, a bright eye and an ivory fang.
      plate(c,[12,0,-12,12,-45,26,-95,18,-62,9,-112,0,-58,-4],ink,sky,2)
      plate(c,[-27,15,-62,36,-102,42,-67,25,-84,24,-49,12],'#1766cd',ice,2)
      cutFX(c,metal,q=>{
        q.moveTo(-20,14);q.quadraticCurveTo(-45,39,-103,45)
        q.quadraticCurveTo(-60,31,-56,22);q.lineTo(-68,17)
      },pearl,1.4)
      line(c,[-70,14,-48,12,-33,18],sky,2)
      plate(c,[-1,1,-25,20,-53,15,-42,7,-58,0,-12,-1],'#347bdf',ice,1.8)
      plate(c,[-19,10,-38,11,-48,6,-30,6],gold,pearl,2)
      plate(c,[12,0,-7,9,-28,5,-9,0],ice,gold,2)
      diamond(c,-31,10,6,1.9,-.27,pearl)
      bloom(c,-31,10,17,7,'#ff9825',.74)
      c.restore()
    }
    line(c,[-70,0,-25,0,15,0],ice,3)
    bloom(c,8,0,27,20,sky,.87)
  })
}
export function fangRelease(c,u,calm){
  fx(c,u,()=>{
    c.globalAlpha*=1-u
    const p=1-(1-u)**3
    bloom(c,10,0,100,60,sky,.82)
    for(const s of [-1,1]){
      c.save();c.scale(1,s)
      for(let i=0;i<(calm?1:5);i++){
        const x=18+p*(78-i*28)
        plate(c,[0,6,x-18,28,x,48+52*p-8*i,x+6,22],i%2?gold:ice)
      }
      c.restore()
    }
    c.translate(p*48,0);c.scale(.32,1)
    circleF(c,21+p*59,0,tau,ice,4)
    circleF(c,16+p*52,0,tau,gold,3)
  })
}
export function fangHit(c,t,calm,wing){
  fx(c,t,()=>{
    const p=1-(1-t)**3
    c.globalAlpha*=1-t
    if(wing)c.scale(.66,.66)
    bloom(c,0,0,70,67,'#38b9ff',.85)
    if(!calm&&!wing)for(const s of [-1,1]){
      c.save();c.scale(1,s);c.translate(0,p*148)
      for(const [i,color] of ['#8249f1ab','#b791ff',ice].entries()){
        c.translate(0,5)
        cutFX(c,color,q=>{
          q.moveTo(-79,-34);q.quadraticCurveTo(2,24,79,-34)
          q.quadraticCurveTo(7,-28+i*10,-79,-34)
        })
      }
      c.restore()
    }
    c.save();c.scale(.78,1);circleF(c,15+p*42,0,tau,sky,3*(1-t));c.restore()
    for(let j=0;j<(calm?4:12);j++){
      c.rotate(2.4)
      diamond(c,p*(38+11*(j%4)),0,16*(1-t),3,0,j%3?ice:gold)
    }
  })
}
function crack(c,k){
  const paths=[[-5,-16,1,-5,-4,1,4,5,0,17],[-3,1,-10,-3,-18,1],[3,5,11,-3,17,-4]]
  for(const path of paths.slice(0,k)){
    line(c,path,ink,4.2);line(c,path,k===3?pearl:ice,2.1)
  }
}
export function drawFractures(c,marks,position,calm){
  const now=performance.now()
  const occupied=[]
  for(const [id,m] of marks){
    const a=position(id),left=(m.end-now)/5000
    if(!a||left<=0){marks.delete(id);continue}
    const age=(now-m.start)/1000,full=m.count===3
    const col=full?gold:sky
    if(age<.47)fx(c,age/.47,()=>{
      c.translate(a.x,a.y)
      if(full&&!calm){
        c.save();c.globalAlpha*=1-age/.47
        circleF(c,12+86*age,0,tau,gold,2)
        for(let j=0;j<10;j++){
          c.rotate(tau/10)
          diamond(c,24+age*92,0,8,2,0,j%2?pearl:gold)
        }
        c.restore()
      }
      c.globalAlpha*=Math.min(1,(.47-age)*4)
      const k=calm?1:(full?2.15:1.6)-age
      c.scale(k,k)
      bloom(c,0,0,36,36,full?'#ff9a27':'#389cff',.72)
      crack(c,m.count)
    })
    let x=a.x+40,y=a.y-5
    for(const [ox,oy] of [[40,-5],[-40,-5],[24,30],[-24,30],[0,-40]]){
      x=a.x+ox;y=a.y+oy
      if(occupied.every(p=>Math.hypot(p.x-x,p.y-y)>42))break
    }
    occupied.push({x,y})
    c.save();c.translate(x,y)
    c.lineJoin=c.lineCap='round'
    const k=.89+(calm?0:Math.max(0,.28-age)*1.3)
    c.scale(k,k)
    if(full)bloom(c,0,0,39,39,'#ffae24',calm?.4:.68+.2*Math.cos(age*8))
    circleF(c,19,0,tau,'#10243b',5)
    circleF(c,19,-tau/4,tau*(left-.25),col,2.5)
    plate(c,[-16,-10,-9,-8,0,-15,9,-8,16,-10,13,6,0,18,-13,6],full?'#a55319':'#254693',col,2)
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      plate(c,[6,-7,21,-18,15,-3,6,2],full?gold:'#438ac6',pearl,1.4)
      line(c,[5,4,10,1],pearl,2.7)
      c.restore()
    }
    crack(c,m.count)
    for(let i=0;i<3;i++){
      diamond(c,12*(i-1),23,8,7,0,ink)
      diamond(c,12*(i-1),23,5,4.5,0,i<m.count?col:'#586480')
    }
    c.restore()
  }
}

// A continuous, articulated wind stream with a horned head at the server ray's tip.
export function skySeal(c,t,calm,release){
  fangSeal(c,t,calm,release)
  const u=Math.min(1,t/release)
  if(t>release+.25)return
  c.save()
  c.scale(1,.47)
  c.globalAlpha*=Math.min(1,u*4,1-(t-release)*4)*(calm?.42:.94)
  const r=130+42*(1-u)
  for(let i=0;i<6;i++){
    c.rotate(tau/6)
    const a=calm?0:u*1.65
    circleF(c,r,a,a+.8,gold,3)
    c.save();c.rotate(a)
    plate(c,[r+20,0,r-4,-14,r-10,0,r-4,14],ink,gold,3)
    diamond(c,r,0,10,5,0,ice)
    c.restore()
  }
  c.restore()
}
export function skyDragon(c,length,age,fade,calm){
  c.save()
  c.lineCap=c.lineJoin='round'
  c.globalAlpha*=(1-fade)*(calm?.82:1)
  const size=.6+.4*Math.min(1,length/200)
  c.scale(size,size)
  const n=Math.min(450,length/size+22)
  const wave=x=>(calm?8:24)*Math.sin(x/57-age*14)*Math.min(1,x/170)
  bloom(c,-65,0,185,124,'#188fff',.81)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const tail=[]
      for(let x=0;x<=n;x+=8){
        const f=x/n
        tail.push(-x,wave(x)+side*(16+12*j+56*Math.sin(f*3.14))*(1-.66*f))
      }
      line(c,tail,'#2365d499',11-j*3)
      line(c,tail,j===1?'#ffc959':ice,3-j*.8)
    }
  }
  // Individual overlapping scales follow the tangent of the wake.
  for(let x=n;x>58;x-=18){
    const f=x/n,w=(1-f)*.96+.09
    c.save();c.translate(-x,wave(x));c.rotate(Math.atan2(wave(x-4)-wave(x+4),8))
    c.scale(1,w)
    plate(c,[-35,-31,0,-42,32,-15,32,16,0,41,-35,32,-19,0],'#193c96',sky,3)
    plate(c,[-23,-27,-49,-65,9,-33,26,-7,-15,5],'#267ade',ice,2)
    plate(c,[-26,4,15,-15,32,1,1,23,-29,16],'#59e5ff','#d7ffff',2)
    line(c,[-23,27,3,34,16,25],gold,3)
    c.restore()
  }
  if(!calm)for(let i=0;i<24;i++){
    const f=(i*.618+age*1.6)%1
    diamond(c,-n*f,wave(n*f)+(i%2?1:-1)*(43+42*Math.sin(2.8*f)+i%6*5),5+18*(1-f),2,.03,i%3?sky:gold)
  }
  // Keep the eye above the jaw in both horizontal directions.
  if(c.getTransform().a<0)c.scale(1,-1)
  const path=(d,fill,edge=ink,width=3)=>{
    const p=new Path2D(d)
    c.fillStyle=fill;c.fill(p);c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)
  }
  c.scale(1.16,1.16)
  path('M-33 -23 Q-93 -79 -196 -65 L-120 -38 L-163 -35 L-105 -11 L-184 23 L-122 24 L-153 56 Q-102 53 -42 21Z','#1656bb',ice,4)
  path('M-52 -21 Q-110 -58 -149 -55 L-99 -24 L-121 -18 L-79 -7 L-124 18 L-89 16 L-113 35 L-46 17Z','#56e6ff',sky)
  path('M-74 -21 L-117 -82 L-92 -63 L-97 -89 L-73 -55 L-42 -30Z',pearl,gold)
  path('M-72 -14 L-56 -41 L-15 -24 L-2 -14 L22 -11 L31 1 L14 12 L-8 5 L-33 11 L10 35 L-6 43 L-52 31 L-89 2Z','#102660',ice,4)
  path('M-53 5 Q-16 7 12 34 L-17 29Z','#1589de',sky)
  path('M-66 15 L-39 13 L-13 33 L10 33 L-5 46 L-57 33 L-85 9Z','#336dc8',ice)
  plate(c,[-30,23,-26,10,-17,29,0,34,-2,24,9,35],pearl,ink,1.6)
  path('M-106 -34 L-68 -29 L-54 -43 L-15 -24 L-3 -13 L21 -13 L33 -3 L24 7 L-5 3 L-37 8 L-62 21 L-88 14 L-65 -6Z','#298eee',ice,3)
  path('M-52 -26 L-135 -77 L-118 -50 L-166 -63 L-112 -34 L-72 -16Z',gold,ink)
  line(c,[-135,-77,-111,-43,-72,-26],pearl,3)
  path('M-78 -18 L-45 -23 L-13 -8 L-42 0 L-61 -4Z',ink)
  plate(c,[-53,-18,-21,-9,-38,-6,-46,-9],gold,pearl,2)
  plate(c,[-67,-28,-39,-38,-7,-14,-40,-22,-72,-18],pearl,gold,2)
  plate(c,[-77,4,-44,0,-61,17,-99,28],sky,ice,2)
  plate(c,[-5,-13,24,-15,34,-2,16,-6],pearl,gold,2)
  plate(c,[10,-5,21,-4,17,0],ink,ink,1)
  plate(c,[-16,5,-9,17,-6,4,4,5,10,22,17,6],pearl,ink,1.7)
  bloom(c,-38,-12,21,11,'#ff9c09',.82)
  for(const sign of [-1,1]){
    c.beginPath();c.moveTo(14,1)
    c.bezierCurveTo(84,sign*53,-49,sign*92,-123,sign*62)
    c.strokeStyle=gold;c.lineWidth=2;c.stroke()
  }
  c.restore()
}

export function skyStrike(c,t,calm){
  fx(c,t,()=>{
    c.globalAlpha*=(1-t)*(calm?.5:1)
    diamond(c,0,0,12,62,-.34,sky)
    diamond(c,0,0,6,53,-.34,ice)
  })
}

// Never simulate damage here. Each burst is queued from a confirmed hit, including lethal hits.
export function skyBursts(c,events,calm){
  const now=performance.now()
  for(let i=events.length-1;i>=0;i--){
    const {x,y,start}=events[i],u=(now-start)/760
    if(u>=1){events.splice(i,1);continue}
    const k=1-(1-u)**3
    c.save();c.translate(x,y-30)
    c.globalAlpha*=Math.min(1,(1-u)*2)*(calm?.65:.94)
    bloom(c,0,0,65+k*60,85+k*100,'#4180ff',.83*(1-u))
    bloom(c,0,0,39,95,'#ffab27',.94*(1-k))
    c.save();c.scale(1,.48)
    for(let j=0;j<3;j++){
      c.rotate(tau/3)
      circleF(c,10+98*k,0,1.63,gold,5-4*u)
      circleF(c,8+88*k,.28,1.92,ice,3-2*u)
    }
    c.restore()
    for(let j=0;j<(calm?6:13);j++){
      c.save();c.rotate(j*2.4)
      const r=(calm?46:78+j%4*16)*k
      const w=8*(1-u)
      line(c,[0,0,r*.45,6,r,-4],j%2?'#ffdf79':'#8bf7ff',Math.max(.4,3*(1-k)))
      c.translate(r,0);c.rotate(u*3)
      plate(c,[-w,0,3*w,-w,w,w],j%2?gold:'#3083ea',ice,1.5)
      c.restore()
    }
    // Second beat: two halves of the golden fracture crest split apart.
    for(const sign of [-1,1]){
      c.save()
      c.scale(sign,1);c.translate(4+34*k,-12-44*k+26*u*u);c.rotate(.55*k)
      plate(c,[0,-26,24,-11,15,13,-2,27,4,4,-3,-3,4,-9],ink,gold,3)
      plate(c,[5,-18,19,-10,11,8,4,16,9,-2],gold,pearl,2)
      c.restore()
    }
    diamond(c,0,0,7*(1-u),112*(1-k),.21,pearl)
    c.restore()
  }
}

// Drake Ranger: a burning fang leaves molten fissures, then the wings unfurl.
// The renderer receives only confirmed impact coordinates, never a target lock.
function gatherFire(c,r,u,calm){
  if(!r.arrow||u>=1)return
  joint(c,r.arrow,()=>{
    c.save()
    c.translate(205,0)
    c.globalAlpha*=ramp(u,.34,.8)*(calm?.55:1)
    bloom(c,0,0,224,129,'#ff3607')
    for(let i=0;i< (calm?4:16);i++){
      const k=(i*.618+u*2)%1,a=i*2.4+u,r=34+155*(1-k)**2
      diamond(c,r*Math.cos(a),r*Math.sin(a),20*k,6,a,gold)
    }
    diamond(c,0,0,118,26,0,'#ff8b13')
    diamond(c,6,0,84,13,0,pearl)
    c.restore()
  })
}
export function flareSeal(c,t,calm,release){
  fx(c,t/(release+.27),()=>{
    const u=Math.min(1,t/release),r=132-39*u
    c.scale(1,.46)
    c.globalAlpha*=Math.min(1,4*u,1-(t-release)/.27)*(calm?.44:.95)
    bloom(c,0,0,176,176,'#fe3606',.8)
    c.rotate(calm?0:u*.8)
    circleF(c,r,0,tau,'#f84b0f',9)
    circleF(c,r,0,tau,pearl,2)
    for(let i=0;i<8;i++){
      c.rotate(tau/8)
      circleF(c,r-14,.08,.71,gold,3)
      plate(c,[r+22,0,r-9,-12,r-3,0,r-9,12],'#be2318',gold,3)
      diamond(c,r+5,0,8,4,0,pearl)
      line(c,[r-23,4,r-57,0,r-23,-4],gold,2)
    }
  })
}
export function fireLance(c,d,age,calm){
  c.lineJoin='round'
  bloom(c,-29,0,116,56,'#f93a09')
  for(const s of [-1,1]){
    c.save();c.scale(1,s)
    const n=calm?6:8+5*Math.sin(age*.034+s)
    plate(c,[23,0,-29,21,-18,12,-86,18+n,-61,8,-132,n,-74,0],'#ea300be0','#ff9b15',2)
    plate(c,[10,0,-36,10,-29,5,-103,n*.6,-52,0],gold)
    c.restore()
  }
  diamond(c,-22,0,66,7,0,pearl)
  plate(c,[43,0,-4,-15,7,0,-4,15],pearl,gold,3)
}
function emberWing(c,k,side){
  c.save()
  c.scale(side*(.42+.58*k),.52+.48*k)
  c.translate(0,-26*k)
  // Sweep the leading edge first, followed by three pointed membranes.
  cutFX(c,'#fa370ac9',p=>{
    p.moveTo(0,8);p.bezierCurveTo(50,-104,83,-53,161,-140)
    p.quadraticCurveTo(152,-105,119,-77)
    p.lineTo(143,-86);p.quadraticCurveTo(119,-46,84,-40)
    p.lineTo(111,-44);p.quadraticCurveTo(86,-19,50,-19)
    p.lineTo(71,-16);p.quadraticCurveTo(27,2,0,8)
  },'#ff981e',4)
  cutFX(c,'#ffbe25',p=>{
    p.moveTo(0,5);p.quadraticCurveTo(42,-64,102,-78)
    p.lineTo(137,-107);p.lineTo(96,-65);p.lineTo(116,-68)
    p.lineTo(60,-38);p.lineTo(82,-41);p.lineTo(32,-13)
  })
  line(c,[7,-6,42,-47,96,-73,65,-51,58,-36,54,-42,25,-18],pearl,3)
  c.restore()
}
function firePulse(c,u,second,calm){
  fx(c,u,()=>{
    const k=1-(1-u)**4
    c.globalAlpha*=(1-u*u)*(calm?.57:.98)
    bloom(c,0,-24,142+34*k,99,'#ff420a',.95)
    if(second&&!calm)for(const side of [-1,1])emberWing(c,k,side)
    for(let i=0;i<(calm?5:13);i++){
      const a=i*2.4,x=Math.sin(a)*104*k,y=Math.cos(a)*47*k
      const h=(second?130:84)*(1-Math.abs(x)/176)*(.8+.19*Math.cos(a*3))*Math.sin(Math.PI*(u**.65))
      const dx=x*.25+10*Math.sin(a+u*6)
      plate(c,[x-19,y,x+dx*.23-7,y-h*.58,x+dx,y-h,x+dx*.37+14,y-h*.44,x+17,y],'#fd540ac7')
      diamond(c,x+dx*.29,y-h*.31,9,4+h*.36,dx/105,gold)
      diamond(c,x,y-h*.16,5,3+h*.21,dx/90,pearl)
    }
    if(!calm)for(let i=0;i<34;i++){
      const a=i*2.4,r=k*(56+i*19%124)
      diamond(c,r*Math.cos(a),r*Math.sin(a)*.58-96*k+48*u*u,3*(1-u),8*(1-u),a,i%2?pearl:gold)
    }
  })
}
export function drawFlare(c,events,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const ms=now-f.start,after=ms-f.delay
    if(after>=690){events.delete(id);continue}
    c.save()
    c.translate(f.x,f.y-12)
    c.scale(f.radius/164,f.radius/164)
    c.save()
    c.scale(1,.54)
    c.globalAlpha*=Math.min(1,1-after/690)*(calm?.52:.87)
    bloom(c,0,0,190,190,'#d92905',.77)
    const t=Math.min(1,ms/f.delay)
    for(let i=0;i<10;i++){
      c.rotate(tau/10)
      const l=(129+26*Math.sin(i*52))*(.42+.58*t)
      const vein=[0,0,l*.42,9,l*.61,-11,l*.77,-5,l,1]
      line(c,vein,'#ae210d',6)
      line(c,vein,gold,2.6)
      diamond(c,l,0,9,4,.8,pearl)
    }
    c.restore()
    firePulse(c,ms/f.delay,false,calm)
    firePulse(c,after/690,true,calm)
    c.restore()
  }
}

// Match the flank anchor of FireArt's brand. Only a confirmed bonus hit
// ignites the scale, with a fresh pulse for the delayed ground hit.
function dragonScale(c,size){
  c.save()
  c.scale(size,size)
  cutFX(c,'#71111f',p=>{
    p.moveTo(0,21)
    p.quadraticCurveTo(-20,10,-16,-12)
    p.lineTo(0,-19)
    p.lineTo(16,-12)
    p.quadraticCurveTo(20,10,0,21)
  },'#471425',5)
  plate(c,[0,-18,15,-11,12,7,0,20,-12,7,-15,-11],'#de3316',gold,2.5)
  plate(c,[0,-15,12,-9,9,5,0,16],'#ff8e12')
  plate(c,[0,13,-10,1,-8,-7,-4,-3,2,-14,4,-1,10,-5,8,3],pearl)
  diamond(c,0,6,3,7,0,'#ff6113')
  c.restore()
}
export function drawBlood(c,events,position,calm){
  const now=performance.now()
  for(const [id,event] of events){
    const t=(now-event.start)/1000
    if(t>=1.08){
      events.delete(id)
      continue
    }
    const anchor=position(id)??event
    c.save()
    c.translate(anchor.x+25,anchor.y+5)
    c.lineJoin='round'
    c.globalAlpha*=Math.min(1,(1.08-t)*4)
    const pulse=Math.max(0,1-t/.48)
    bloom(c,0,0,55,60,'#ff300c',calm?.38:.68)
    if(!calm){
      fx(c,t/.72,()=>{
        const u=t/.72
        c.globalAlpha*=1-u*u
        for(let i=0;i<8;i++){
          const angle=tau*i/8+u*.54
          const r=24+(1-(1-u)**3)*(i%2?46:66)
          c.save()
          c.translate(Math.cos(angle)*r,Math.sin(angle)*r*.67-29*u)
          c.rotate(angle+Math.PI/2)
          plate(c,[0,-12,7,-4,6,4,0,10,-6,4,-7,-4],'#cd2413',gold,1.7)
          diamond(c,0,-3,3,7,0,pearl)
          c.restore()
        }
      })
    }
    dragonScale(c,calm?1:1.12+.48*pulse*pulse)
    c.translate(0,34)
    c.fillStyle='#421128'
    c.strokeStyle='#ffbd51'
    c.lineWidth=1.8
    c.beginPath()
    c.roundRect(-30,-12,60,24,8)
    c.fill()
    c.stroke()
    c.fillStyle='#ffe893'
    c.font='bold 18px Tahoma,sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText('+'+event.pct+'%',0,0)
    c.restore()
  }
}

// All layers follow the same launch time and fixed world point as the four server hits.
export function cataclysmSeal(c,t,calm,release){
  flareSeal(c,t,calm,release)
  fx(c,t/(release+.32),()=>{
    const charge=Math.min(1,t/release)
    c.globalAlpha*=Math.min(1,t*5,(release+.32-t)*3)*(calm?.5:1)
    c.scale(1,.46)
    c.rotate(calm?0:-charge*1.2)
    for(let i=0;i<6;i++){
      c.rotate(tau/6)
      const r=122+charge*21
      circleF(c,r,.05,.94,'#b02a14',9)
      circleF(c,r,.05,.94,gold,3)
      plate(c,[r-13,0,r+14,-16,r+37,0,r+14,16],'#8b1513',gold,3)
      diamond(c,r+13,0,13,6,0,pearl)
    }
  })
}
function lastImpact(shot,now,area){
  return (now-shot.start)*1000-shot.flightMs-area.intervalMs*3
}
export function cataclysmGround(c,shot,now,calm,area){
  const last=lastImpact(shot,now,area)
  if(last>=1060)return false
  if(now<shot.start)return true
  const heat=Math.min(1,(now-shot.start)*3,1-last/1060)
  const beat=Math.max(0,last/area.intervalMs+3)
  c.save()
  c.translate(shot.x,shot.y)
  c.globalAlpha*=heat*(calm?.46:.88)
  c.lineJoin=c.lineCap='round'
  const r=area.radius
  bloom(c,0,0,r*1.16,r,'#de2510',.72)
  for(let i=0;i<12;i++){
    const a=i*2.4
    const reach=r*(.44+.35*Math.sin(i*1.73)**2)
    bloom(c,reach*Math.cos(a),reach*Math.sin(a),126,85,'#f6440d',.5)
    c.save()
    c.rotate(a)
    const length=reach*Math.min(1.28,.22+beat*.3)
    const seam=[0,0,length*.45,-19,length*.62,3,length*.7,-11,length,4]
    line(c,seam,'#77201a',10)
    line(c,seam,'#ff6c0a',5)
    line(c,seam,pearl,1.7)
    line(c,[length*.62,3,length*.77,19,length*.84,26],gold,2)
    c.restore()
  }
  c.restore()
  return true
}
function meteorArrow(c,phase,tilt,calm){
  if(phase<0){
    const fall=1+phase/355
    c.rotate(tilt)
    c.translate(0,(fall*fall-1)*(calm?155:415))
    c.globalAlpha*=Math.min(1,fall*5)
    bloom(c,0,-37,28,108,'#ff4000',.95)
    plate(c,[-6,-22,-11,-72,-3,-58,0,-150,5,-79,8,-94,6,-17],'#ff5816')
    line(c,[0,-101,0,-15],pearl,4)
    plate(c,[0,0,-12,-34,0,-25,12,-34],'#ff8c1b',pearl,2)
    return
  }
  const u=phase/365
  c.globalAlpha*=1-u
  bloom(c,0,0,56+42*u,23+13*u,'#ff5108')
  const h=48+42*u
  plate(c,[-19,0,-30,-h*.69,-12,-h*.38,0,-h,8,-h*.3,22,-h*.68,17,0],'#ff540d',gold,2)
  diamond(c,0,-h*.28,10,h*.36,0,pearl)
}
export function cataclysmArrows(c,shot,now,calm,area){
  const elapsed=(now-shot.start)*1000
  if(elapsed<0)return
  if(!calm&&elapsed<285){
    const t=elapsed/285,dx=shot.x-shot.bow.x
    c.save()
    c.translate(shot.bow.x+dx*t*.7,shot.bow.y-420*t*t-77*t)
    c.rotate(Math.atan2(-840*t-77,dx*.7))
    fireLance(c,0,elapsed,false)
    c.restore()
  }
  for(let wave=0;wave<3;wave++){
    const phase=elapsed-shot.flightMs-wave*area.intervalMs
    if(phase< -355 || phase>=365)continue
    const count=calm?6:12+wave*3
    for(let i=0;i<count;i++){
      const a=i*2.4+wave*1.6
      const dist=area.radius*.94*Math.sqrt(i/count)
      c.save()
      c.translate(shot.x+Math.cos(a)*dist,shot.y+Math.sin(a)*dist)
      meteorArrow(c,phase,[.42,-.42,.05][wave],calm)
      c.restore()
    }
  }
}
// Side profile. The head pivots along the falling neck, with a separate hinged jaw.
function infernoHead(c,mouth){
  const outline='#5b101a'
  function armor(path,fill,edge=outline,width=3){
    const p=new Path2D(path)
    c.fillStyle=fill
    c.fill(p)
    c.strokeStyle=edge
    c.lineWidth=width
    c.stroke(p)
  }
  bloom(c,-44,-8,183,143,'#ff3208',.93)
  armor('M-52 -34 Q-133 -100 -210 -83 L-153 -50 L-222 -61 Q-187 -23 -134 -16 L-188 6 L-130 14 L-174 64 Q-108 62 -46 24Z','#e3290e','#ff9c13',5)
  armor('M-52 -26 L-167 -71 L-119 -33 L-165 -41 L-111 -4 L-149 6 L-101 15 L-126 45 L-55 21Z','#ffb311',pearl,2)
  armor('M-26 -33 L-81 -110 L-74 -82 L-143 -120 Q-102 -52 -62 -31Z',gold)
  armor('M-50 -30 L-90 -55 L-56 -52 L-79 -84 L-22 -48 L-6 -73 L8 -31Z','#d73816',gold)
  c.save()
  c.translate(-54,7)
  c.rotate(mouth*.38)
  armor('M-34 6 Q-5 13 37 10 L93 15 L71 38 L19 39 L-25 26Z','#a72017')
  armor('M-4 24 L38 31 L78 26 L64 40 L4 37 L-28 21Z','#f8731b',gold)
  plate(c,[10,13,16,-3,24,13,48,16,54,-1,61,17,72,20,82,4,84,22],pearl,outline,2)
  c.restore()
  armor('M-111 -30 L-67 -24 L-40 -49 L-9 -35 L10 -18 L38 -21 L58 -8 L48 8 L16 6 L-11 0 L-42 10 L-61 25 L-94 17 L-76 0Z','#d7360e',outline,4)
  armor('M-74 -17 L-43 -27 L-12 -7 L-42 -1 L-62 -8Z','#42101b')
  plate(c,[-55,-19,-24,-8,-43,-7],pearl,'#ffc025',2)
  armor('M-99 -52 L-55 -38 L-30 -39 L-5 -15 L-49 -26 L-64 -20Z','#ff9d1e',gold)
  armor('M-63 -26 Q-132 -81 -201 -80 L-153 -58 L-164 -44 L-99 -28 L-77 -15Z',gold,outline)
  line(c,[-186,-75,-132,-49,-87,-30],pearl,4)
  armor('M-83 -6 L-49 3 L-71 17 L-110 25 L-85 7 L-116 3Z','#ff8114',gold)
  armor('M0 -18 L25 -27 L51 -26 L60 -12 L42 -14 L26 -8Z',gold)
  plate(c,[29,-16,43,-19,37,-11],outline)
  plate(c,[-19,1,-9,18,1,2,12,5,19,16,23,6,35,7,43,30,50,6],pearl,outline,2)
  bloom(c,-39,-11,31,17,'#ffbb13')
  bloom(c,50,13,35,28,'#ff7213')
}
function plunge(c,u,calm){
  const drop=calm?u:u*u
  // Enter from the far flank, clear of the target portrait and archer's nameplate.
  const x=-249*(1-drop)
  const y=-246+214*drop-22*Math.sin(Math.PI*u)
  c.translate(x,y)
  c.rotate(.2+.72*drop)
  c.scale(1.08,1.08)
  for(let i=13;i>=0;i--){
    const s=i/13
    const bend=Math.sin(s*5-u*4)*s*101
    c.save()
    c.translate(-74-23*i,bend)
    c.rotate(-s*.66)
    c.scale(1-s*.61,1-s*.71)
    plate(c,[-25,-35,-8,-62,14,-38,35,1,0,41,-27,36,-7,4],'#9d181b','#ff8e13',3)
    plate(c,[-42,-35,-70,-80,3,-38,17,-18,-6,-12],'#ff6510',gold,2)
    plate(c,[-33,-16,-1,-22,25,2,-3,18,-31,11,-17,-2],'#ef4917','#ffda68',2)
    c.restore()
  }
  for(const side of [-1,1]){
    c.save()
    c.scale(.96,side*(.45+.3*Math.sin(u*3)))
    c.translate(-153,0)
    c.rotate(-1.86)
    emberWing(c,1,1)
    c.restore()
  }
  infernoHead(c,.32+.68*u)
}
function volcanicBurst(c,t,calm,r){
  fx(c,t,()=>{
    const k=1-(1-t)**5
    c.globalAlpha*=1-t*t
    bloom(c,0,-28,r*1.16,213,'#ff4108',.91)
    if(!calm){
      for(const side of [-1,1]){
        c.save()
        c.scale(1.55,1.4)
        emberWing(c,k,side)
        c.restore()
      }
    }
    const count=calm?9:23
    for(let i=0;i<count;i++){
      const a=i*2.4
      const reach=r*k*(.45+.54*((i*.618)%1))
      const x=Math.cos(a)*reach,y=Math.sin(a)*reach*.66
      const height=(calm?55:94+64*Math.cos(a*3))*Math.sin(Math.PI*Math.sqrt(t))
      const lean=x*.29
      c.save()
      c.translate(x,y)
      c.transform(1,0,-lean/150,1,0,0)
      const glow=c.createLinearGradient(0,0,0,-height)
      glow.addColorStop(0,'#eb280400')
      glow.addColorStop(.45,'#f33409ed')
      glow.addColorStop(1,'#ffcb14')
      cutFX(c,glow,p=>{
        p.moveTo(-24,0)
        p.quadraticCurveTo(-34,-height*.37,-13,-height*.59)
        p.lineTo(-9,-height*.38)
        p.quadraticCurveTo(9,-height*.69,-7,-height)
        p.bezierCurveTo(26,-height*.76,5,-height*.53,20,-height*.41)
        p.lineTo(25,-height*.62)
        p.quadraticCurveTo(39,-height*.29,22,0)
      })
      cutFX(c,'#ffe988',p=>{
        p.moveTo(-9,0)
        p.quadraticCurveTo(-14,-height*.24,3,-height*.56)
        p.quadraticCurveTo(1,-height*.35,14,-height*.18)
        p.lineTo(5,0)
      })
      c.restore()
      if(!calm){
        const lift=Math.sin(t*Math.PI)*(85+98*Math.sin(i*4)**2)
        diamond(c,x*1.24,y-lift,6,13,i+t*4,'#98271e')
        diamond(c,x*1.24+6,y-lift,3,11,i+t*4,gold)
      }
    }
    bloom(c,0,-49,127,145,'#ffa119',.85)
    diamond(c,0,-54,13*(1-k),224*(1-t),0,pearl)
  })
}
export function cataclysmDragon(c,shot,now,calm,area){
  const ms=lastImpact(shot,now,area)
  if(ms< -1050||ms>=120)return
  const u=Math.min(1,1+ms/1050)
  c.save()
  c.translate(shot.x,shot.y)
  c.lineJoin=c.lineCap='round'
  c.globalAlpha*=(calm?.63:1)*Math.min(1,u*5,1-ms/120)
  if(shot.x>shot.bow.x)c.scale(-1,1)
  plunge(c,u,calm)
  c.restore()
}
export function cataclysmImpact(c,shot,now,calm,area){
  const ms=lastImpact(shot,now,area)
  if(ms<0||ms>=950)return
  c.save()
  c.translate(shot.x,shot.y)
  c.globalAlpha*=calm?.66:1
  volcanicBurst(c,ms/950,calm,area.radius)
  c.restore()
}

// Jade fletching, entwined briars and a gold heart. All positions in field units.
const sap='#d4ff74',jade='#22e697',pine='#053b39'
function vineLeaf(c,x,y,angle,n,bright=false){
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(n,n)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(7,-12,22,-11,34,0)
  c.quadraticCurveTo(13,17,0,0)
  c.fillStyle=bright?'#ffdf5d':'#04a865';c.fill()
  c.strokeStyle=pine;c.lineWidth=2.6;c.stroke()
  plate(c,[0,0,12,-6,30,0,9,2],bright?pearl:sap)
  line(c,[0,1,22,0],bright?'#bd7924':'#128854',1.5)
  c.restore()
}
function gatherVine(c,r,u,calm){
  if(!r.arrow||u>=1)return
  joint(c,r.arrow,()=>{
    c.save();c.translate(198,0);c.globalAlpha*=ramp(u,.28,.8)*(calm?.6:1)
    bloom(c,0,0,210,132,'#84ff30')
    for(let i=0;i<(calm?4:12);i++){
      const k=(i*.61+u*1.8)%1,a=i*2.4+u*2,r=26+132*(1-k)**2
      vineLeaf(c,r*Math.cos(a),r*Math.sin(a),a+2,k,i%4===0)
    }
    diamond(c,0,0,120,24,0,jade)
    diamond(c,12,0,103,10,0,pearl)
    c.restore()
  })
}
export function vineSeal(c,t,calm,release){
  fx(c,t/(release+.27),()=>{
    const u=Math.min(1,t/release),r=125-u*23
    c.scale(1,.48)
    c.globalAlpha*=Math.min(1,u*5,1-(t-release)/.27)*(calm?.6:1)
    bloom(c,0,0,171,171,'#0fea88',.7)
    c.rotate(calm?0:u*.75)
    circleF(c,r,0,tau,pine,9);circleF(c,r,0,tau,sap,4)
    for(let i=0;i<8;i++){
      c.rotate(tau/8)
      circleF(c,r-12,.08,.7,jade,4)
      vineLeaf(c,r-8,0,.25,.95,i%2===0)
      line(c,[r-15,-8,r-49,0,r-15,8],pearl,2)
      diamond(c,r-15,0,7,6,0,gold)
    }
  })
}
export function vineArrow(c,age,calm){
  bloom(c,-28,0,135,70,'#71ff38')
  for(const side of [-1,1]){
    const p=[]
    for(let i=0;i<=24;i++)p.push(12-i*7,side*Math.sin(i*.41-(calm?0:age*16))*(9+i*.5))
    line(c,p,pine,10);line(c,p,jade,6);line(c,p,sap,2)
    vineLeaf(c,-43,side*10,side*2.7,.94)
    vineLeaf(c,-90,side*16,side*2.8,.69,true)
  }
  diamond(c,-18,0,87,7,0,pearl)
  plate(c,[59,0,-8,-19,6,0,-8,19],jade,pine,3)
  plate(c,[51,0,2,-12,15,0,2,12],pearl,gold,2)
}
// Arc runs from the point of impact to each struck monster. Show the original
// spread briefly, then reel the tips to the authoritative moving bodies.
function briar(c,x,y,phase,extent,thick){
  const p=[],a=Math.atan2(y,x),len=Math.hypot(x,y)
  c.save();c.rotate(a)
  for(let i=0;i<=22;i++){
    const t=i/22*extent
    p.push(t*len,Math.sin(t*Math.PI)*(32+14*Math.sin(phase+5*t))*Math.sin(phase+t*5))
  }
  line(c,p,pine,thick+5);line(c,p,'#058a55',thick+1)
  line(c,p.map((v,i)=>i%2?v-thick*.2:v),jade,thick*.46)
  line(c,p.map((v,i)=>i%2?v-thick*.27:v),sap,1.8)
  for(let j=6;j<42;j+=10){
    const side=j%4?1:-1
    plate(c,[p[j]-7,p[j+1],p[j]-12,p[j+1]+side*16,p[j]+6,p[j+1]],gold,pine,1.6)
  }
  vineLeaf(c,p[30],p[31],phase%2>1?-2.4:2.4,.8)
  c.restore()
}
// Unfurl long hooked vines over the soil, then pull the tips inward.
function vineCrown(c,t,u,calm){
  const n=calm?4:7
  for(let j=0;j<n;j++){
    const a=j*tau/n+.23
    const reach=(j%2?237:286)*(1-.26*ramp(t,.36,.96))
    const p=[]
    for(let i=0;i<=28;i++){
      const f=i/28*u,r=46+f*reach*.86
      const theta=a+f*.58-f**4*.68+(calm?0:t*.55)
      p.push(Math.cos(theta)*r,Math.sin(theta)*r*.59-f**5*(34+12*(j%3)))
    }
    const key=j%2?'#139952':'#00b482'
    line(c,p,'#082f29cc',14)
    line(c,p,key,10)
    line(c,p.map((v,i)=>i%2?v-2:v),'#85f35b',4)
    for(let i=16;i<=48;i+=10){
      const x=p[i],y=p[i+1],b=Math.atan2(y-p[i-1],x-p[i-2])
      c.save();c.translate(x,y);c.rotate(b)
      const s=i%4?1:-1
      plate(c,[-10,s*4,6,s*18,2,s*4],sap,pine,2)
      vineLeaf(c,0,-s*2,-s*.96,.63)
      c.restore()
    }
    const x=p[56],y=p[57]
    c.save();c.translate(x,y);c.rotate(Math.atan2(y-p[53],x-p[52]))
    bloom(c,0,0,47,26,'#d8ff33',.74)
    plate(c,[-22,-8,2,-14,37,0,2,14,-22,8,-9,0],key,pine,3)
    plate(c,[-4,-10,36,0,-4,10,3,0],gold)
    line(c,[-12,0,22,0],pearl,3)
    c.restore()
  }
}
function vineCoil(c,x,y,k,calm){
  c.save();c.translate(x,y)
  const spin=calm?0:k*6
  for(let j=0;j<2;j++){
    const p=[]
    for(let i=0;i<=24;i++){
      const a=i/24*Math.PI*1.28+j*Math.PI+spin
      p.push(Math.cos(a)*40,Math.sin(a)*13-9*j+i*.31)
    }
    line(c,p,pine,7);line(c,p,jade,4);line(c,p,sap,1.6)
    vineLeaf(c,p[44],p[45],spin+j*Math.PI+4,.63,j===1)
  }
  c.restore()
}
export function drawVines(c,events,monsters,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const t=(now-f.start)/1000
    if(t>=2){events.delete(id);continue}
    c.save();c.translate(f.x,f.y-10)
    c.lineCap=c.lineJoin='round'
    const life=Math.max(0,Math.min(1,(1.06-t)*2.2))
    if(life){
      c.save();c.globalAlpha*=life*(calm?.55:1)
      const u=1-(1-Math.min(1,t*4))**3
      bloom(c,0,0,95+220*u,65+100*u,'#0da558',.59)
      bloom(c,0,0,112,73,'#bcff26',.83)
      vineCrown(c,t,u,calm)
      // A crown of hooked thorns erupts from broken soil, with soft outer edges.
      for(let i=0;i<(calm?3:6);i++){
        const a=i*2.4,r=(112+(i*73)%94)*u
        c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.62)
        c.scale(Math.cos(a)<0?-1:1,1)
        const k=u*(.54+(i%3)*.13)
        c.scale(k,k)
        bloom(c,0,0,53,26,'#9bff19',.9)
        plate(c,[-11,6,-20,-18,-19,-44,-11,-64,15,-83,1,-54,2,-34,14,-6],pine,pine,4)
        plate(c,[-10,2,-17,-21,-14,-50,12,-80,-6,-47,-4,-24,9,-4],'#14cc73')
        line(c,[-12,-7,-15,-29,-10,-52,11,-79],sap,3)
        plate(c,[-10,-55,15,-83,1,-54],gold)
        vineLeaf(c,0,0,-.71,.96)
        vineLeaf(c,-8,-13,-2.65,.67)
        c.restore()
      }
      const fold=ramp(t,.09,.48)
      let i=0
      for(const [key,v] of f.victims){
        const m=monsters.get(key)
        const x=(v.tx-f.x)*(1-fold)+((m?.wx??v.toX)-f.x)*fold
        const y=(v.ty-f.y)*(1-fold)+((m?.wy??v.toY)-f.y)*fold
        if(Math.hypot(x,y)>28)briar(c,x,y-12,++i*2.36+(calm?0:t*3),Math.min(1,t*10),11)
      }
      c.save();c.scale(u*.73,u*.54)
      if(!calm)c.rotate(t*1.4)
      for(let j=0;j<8;j++){
        c.rotate(tau/8)
        vineLeaf(c,17,0,.34,1.75)
        vineLeaf(c,6,0,-.1,1.2,true)
      }
      diamond(c,0,0,22,28,0,pearl)
      c.restore()
      for(let i=0;i<(calm?6:29);i++){
        const a=i*2.4+t*.65,r=35+(i*83%240)*Math.min(1,t*2.6)
        const x=Math.cos(a)*r,y=Math.sin(a)*r*.62-166*Math.sin(t*3)*(i%6/6)
        if(i%3===0)vineLeaf(c,x,y,a+4*t,.52)
        else {diamond(c,x,y,3,11,0,pearl);diamond(c,x,y,7,2,0,gold)}
      }
      c.restore()
    }
    c.globalAlpha*=Math.min(.87,t*6,(2-t)*4)
    for(const [key,v] of f.victims){
      const m=monsters.get(key)
      if(m?.hp>0&&v.slow)vineCoil(c,m.wx-f.x,m.wy-f.y-2,t,calm)
    }
    c.restore()
  }
}

// Only confirmed restoration events get a return flight. Coordinates follow the
// shooter's live world position, even when the archer runs through the crowd.
function returnScale(c,x,y,a,k,blue){
  c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
  const edge=blue?'#43d7ff':'#a1ff62'
  bloom(c,0,0,38,34,blue?'#148aff':'#48ff86',.8)
  plate(c,[-16,-2,-10,-12,4,-10,21,0,4,10,-10,12],blue?'#12368e':'#01544b',pine,5)
  plate(c,[-16,-2,-10,-12,4,-10,21,0,4,10,-10,12],blue?'#185cda':'#049751',gold,2.4)
  plate(c,[-12,-2,-8,-9,3,-8,19,0,2,3],edge)
  line(c,[-6,6,3,1,16,0,2,-3,-6,-7],pearl,2.2)
  diamond(c,-7,-2,4,4,0,pearl)
  c.restore()
}
function scaleLabel(c,y,label,num,color){
  const text=label+(num?' +'+num:' เต็ม')
  c.save();c.translate(0,y)
  c.textAlign='center';c.textBaseline='middle';c.font='900 31px Tahoma, sans-serif'
  c.lineJoin='round';c.lineWidth=8;c.strokeStyle='#071725'
  c.strokeText(text,0,0);c.fillStyle=color;c.fillText(text,0,0)
  c.restore()
}
export function drawScales(c,events,players,calm){
  const now=performance.now()
  for(const [id,g] of events){
    const t=(now-g.start)/1000,p=players.get(id)
    if(t>=2.15||!p){events.delete(id);continue}
    const x=p.wx,y=p.wy-61
    // High golden-green arc for health, lower azure arc for mana.
    c.save();c.lineCap=c.lineJoin='round'
    for(let i=0;i<(calm?2:6);i++){
      const blue=i%2,delay=i*.049,u=(t-delay)/.61
      if(u<=0||u>=1)continue
      const curve=1-(1-u)**1.54
      const height=(blue?58:183)+(i>>1)*24
      const trail=[]
      for(let j=0;j<=18;j++){
        const q=Math.max(0,curve-(18-j)*.021)
        trail.push(g.x+(x-g.x)*q+Math.sin(q*Math.PI)*(blue?17:-17),
          g.y-15+(y-g.y+15)*q-4*height*q*(1-q))
      }
      c.save()
      c.globalAlpha*=Math.min(1,5*u,(1-u)*7)*(calm?.65:1)
      line(c,trail,blue?'#186aff65':'#00c56077',13)
      line(c,trail.slice(10),blue?'#46d6ff':'#76ff85',6)
      line(c,trail.slice(20),pearl,2)
      returnScale(c,trail[36],trail[37],Math.atan2(trail[37]-trail[35],trail[36]-trail[34]),1.1-.08*i,blue)
      c.restore()
    }
    if(t>.48){
      const a=t-.48,k=Math.min(1,a*4)
      c.translate(x,y)
      c.save()
      c.globalAlpha*=k*Math.max(0,1-a*.88)*(calm?.45:1)
      bloom(c,0,5,116,136,'#51ed97',.58)
      c.save();c.translate(0,60);c.scale(1,.4)
      for(let j=0;j<4;j++){
        const b=(calm?0:a*2.4)+j*tau/4
        circleF(c,65+k*28,b,b+1.28,j%2?'#57ceff':'#baff71',6)
        circleF(c,65+k*28,b,b+1.15,pearl,2)
      }
      c.restore()
      for(let j=0;j<(calm?4:14);j++){
        const b=j*2.4+a*2.3,r=59+27*Math.cos(j)
        const sx=Math.cos(b)*r,sy=63-158*((a*.9+j*.31)%1)
        if(j%3===0)returnScale(c,sx,sy,-1.4,.65,j%2)
        else {diamond(c,sx,sy,4,12,0,j%2?'#62d6ff':sap);diamond(c,sx,sy,9,2.5,0,pearl)}
      }
      c.restore()
      if(g.self){
        const side=g.x>x?-1:1
        c.translate(side*135,-3-(calm?0:31*k+12*a))
        c.globalAlpha*=Math.min(k*1.8,1,(2.15-t)*3)
        scaleLabel(c,-18,'HP',g.hp,'#8eff83')
        scaleLabel(c,21,'MP',g.mp,'#74e6ff')
      }
    }
    c.restore()
  }
}

// Ancient grove. Entity positions and pulse times are supplied by the field room.
const barkDark='#13261e',barkMid='#713b20',barkSun='#db903b',runeLight='#ecffb1'
function rootWood(c,p,w,glow){
  line(c,p,barkDark,w+5)
  line(c,p,barkMid,w)
  line(c,p.map((v,i)=>i%2?v-w*.21:v),barkSun,w*.42)
  line(c,p.map((v,i)=>i%2?v-w*.27:v),glow?sap:'#ffce70',w*.13)
  line(c,p.map((v,i)=>i%2?v+w*.18:v),'#321e18',w*.14)
}
// Each trunk grows over an arc and curls towards the centre, with hooked offshoots.
function graspingRoot(c,i,angle,grow,tight,finish){
  const side=Math.cos(angle)<0?-1:1
  const sx=Math.cos(angle)*(222+i%3*38),sy=Math.sin(angle)*149
  const ht=91+35*(i%3)+finish*55
  c.save();c.translate(sx,sy);c.scale(side,1)
  const p=[]
  for(let j=0;j<=25;j++){
    const q=grow*j/25
    p.push(42*Math.sin(q*3.45)+21*Math.sin(q*7+i)*q-q**4*(38+90*tight),-ht*q+46*q**5)
  }
  c.save();c.scale(1,.38)
  bloom(c,0,0,86,58,'#97de27',.8)
  c.restore()
  rootWood(c,p,21,finish>.1)
  // Branching roots taper into the soil rather than ending in a blunt cut.
  for(const s of [-1,1]){
    plate(c,[0,-21,s*15,-7,s*45,4,s*58,17,s*30,9,0,8],barkMid,barkDark,2)
    line(c,[0,-12,s*14,-1,s*42,6],gold,2)
    vineLeaf(c,s*10,0,s>0?-.7:-2.5,.78)
  }
  for(let j=8;j<=46;j+=6){
    const k=j%4?1:-1
    c.save();c.translate(p[j],p[j+1]);c.rotate(.4*k)
    plate(c,[0,-9,26*k,-28,14*k,1,0,10],barkSun,barkDark,2)
    line(c,[3,-5,21*k,-21],sap,2)
    if(j%4)vineLeaf(c,6,-4,-.8,.9)
    c.restore()
  }
  c.translate(p[50],p[51]);c.rotate(.6*grow-.15)
  plate(c,[10,13,-24,9,-63,-12,-85,6,-64,-24,-33,-27,4,-14],barkMid,barkDark,4)
  plate(c,[2,-13,-29,-24,-62,-22,-82,3,-49,-15,-33,-12],sap)
  plate(c,[-11,4,-32,-5,-37,12,-45,-9,-61,-13,-31,-17],gold)
  vineLeaf(c,-8,-13,-2.04,1.1)
  vineLeaf(c,-6,-10,-.96,.82,true)
  c.restore()
}
function rootSnare(c,x,y,t,pressure,calm){
  c.save();c.translate(x,y)
  const k=Math.min(1,t*5)
  c.scale(1,Math.max(.01,k))
  const r=42-11*pressure
  for(let j=0;j<2;j++){
    const path=[]
    for(let n=0;n<=30;n++){
      const a=n/30*tau*1.14+j*Math.PI+(calm?0:t*.8)
      path.push(r*Math.cos(a),Math.sin(a)*12-3-n*.94)
    }
    line(c,path,barkDark,10)
    line(c,path,barkMid,7)
    line(c,path.map((v,i)=>i%2?v-2:v),pressure>.38?runeLight:'#98e65c',3)
    vineLeaf(c,path[54],path[55],j?-.9:-2.2,.57)
  }
  if(pressure>.2){
    c.globalAlpha*=pressure
    for(let i=-1;i<=1;i++)diamond(c,i*32,-25-Math.abs(i)*14,5,24,.34*i,gold)
  }
  c.restore()
}
export function forestdraw(c,events,monsters,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const t=(now-f.start)/1000
    if(t>3.2){events.delete(id);continue}
    const age=(now-f.pulse)/1000
    const beat=Math.max(0,1-age/.57)
    const squeeze=Math.sin(beat*Math.PI)
    const fin=f.wave===4?beat:0
    const open=Math.min(1,t*3.5)
    c.save();c.translate(f.x,f.y);c.lineJoin=c.lineCap='round'
    c.globalAlpha*=Math.min(1,open*2,Math.max(0,(2.88-t)*2.5))*(calm?.76:1)
    c.save();c.scale(1,.57)
    bloom(c,0,0,420,390,'#024032',.82)
    bloom(c,0,0,260+beat*73,260+beat*73,'#6aec28',calm?.22:.57)
    // Short broken crescents close on each confirmed hit, with no hard area outline.
    for(let i=0;i<10;i++){
      c.rotate(tau/10)
      const r=calm?210:122+beat*187
      circleF(c,r,0,.32,'#d2ff8690',3+fin*6)
      circleF(c,r+10,.06,.23,'#ffda79',2)
      line(c,[68,3,164,-8,192,5,279,-4],pine,9)
      line(c,[68,3,164,-8,192,5,279,-4],gold,2)
      diamond(c,r,1,12,5,0,pearl)
    }
    c.restore()
    for(let i=0;i<9;i++){
      const a=i*tau/9+.21
      const k=ramp(t,.025*(i%3),.38+i%3*.055)
      if(k>.01){
        c.save()
        c.globalAlpha*=k
        graspingRoot(c,i,a,k,calm?.15:squeeze,calm?0:fin)
        c.restore()
      }
    }
    for(const [key,v] of f.victims){
      const m=monsters.get(key)
      if(!m||!m.hp||!v.hold||t*1000>v.hold)continue
      rootSnare(c,m.wx-f.x,m.wy-f.y,t,calm?.2:squeeze,calm)
    }
    for(let i=0;i<(calm?12:45);i++){
      const q=(i*.618+t*.72)%1,a=i*2.4+t*.55
      const r=(108+164*q+fin*81)*open,x=r*Math.cos(a),y=r*Math.sin(a)*.55-149*q
      c.save();c.globalAlpha*=Math.sin(q*Math.PI)
      if(i%3===0)vineLeaf(c,x,y,a+t*4,.72,i%2===0)
      else{diamond(c,x,y,3,10+fin*20,.3,pearl);diamond(c,x,y,8,2,0,gold)}
      c.restore()
    }
    c.restore()
  }
}
// Crown of the forest wyrm. Forked antlers and cheek fronds grow from the same bark as the bindings.
function elderMask(c,glow){
  bloom(c,0,-16,172,115,'#83ff23',.55)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    for(let i=0;i<4;i++){
      const x=39+i*9,y=21-i*15
      plate(c,[x-24,y-22,x+22,y-16,x+69,y-26,x+30,y+6,x-14,y+17],i%2?'#08755a':'#113b36',pine,4)
      line(c,[x-12,y+7,x+24,y-1,x+62,y-23],jade,3.5)
    }
    const antler=[38,-30,72,-50,92,-44,117,-61,146,-65]
    rootWood(c,antler,13,true)
    rootWood(c,[72,-50,74,-76,67,-90],7,false)
    rootWood(c,[116,-59,125,-85,143,-93],6,false)
    vineLeaf(c,81,-43,-1.1,.91)
    vineLeaf(c,110,-56,-.5,.99,true)
    plate(c,[0,-47,31,-60,69,-37,91,-40,61,-13,85,-4,46,21,32,43,0,50],'#073831',barkDark,4)
    plate(c,[1,-46,29,-53,64,-34,47,-31,23,-17,6,18],'#0aa579')
    plate(c,[6,-23,36,-45,77,-38,54,-28,19,-9,8,21],'#e8a644',barkDark,3)
    line(c,[10,-23,34,-41,67,-37],pearl,3)
    plate(c,[16,5,26,-11,52,-18,41,4,21,11],'#07201f')
    plate(c,[21,4,48,-13,37,2,26,6],sap)
    bloom(c,33,-2,23,13,'#baff38',.5+glow*.45)
    line(c,[26,2,40,-7],pearl,4)
    plate(c,[31,15,73,-2,63,17,47,22,38,51,34,30],gold,barkDark,3)
    line(c,[23,30,63,39,99,21,127,20],gold,3)
    plate(c,[0,7,27,25,23,42,0,52],'#207357')
    line(c,[5,21,17,29,12,32],pine,5)
    c.restore()
  }
  diamond(c,0,-34,17,35,0,gold)
  diamond(c,0,-34,10,24,0,'#00cd90')
  diamond(c,0,-36,5,13,0,pearl)
}
export function forestCrest(c,events,players,calm){
  const now=performance.now()
  for(const f of events.values()){
    const p=players.get(f.owner)
    const t=(now-f.start)/1000
    if(t>=2.91||t<0)continue
    const a=(now-f.pulse)/1000
    const pressure=Math.sin(Math.PI*Math.min(1,a/.6))
    const fin=f.wave===4
    c.save();c.lineJoin=c.lineCap='round'
    const grow=ramp(t,0,.46),fade=Math.min(1,(2.91-t)*2.4)
    const scale=(calm?.66:.76+pressure*.07+(fin?.18:0))*grow
    const side=p&&p.wx<f.x?1:-1
    c.globalAlpha*=Math.min(grow*2,fade)*(calm?.65:.96)
    c.translate(f.x+side*128,f.y-116-116*grow+(calm?0:pressure*(fin?44:9)))
    c.scale(scale,scale)
    c.save()
    c.globalAlpha*=.68
    for(const s of [-1,1]){
      const p=[]
      for(let j=0;j<21;j++){
        const q=j/20
        p.push(s*(61+55*Math.sin(q*5.2)+q*50),q*158-18)
      }
      rootWood(c,p,12,true)
      vineLeaf(c,p[14],p[15],s<0?-2.5:-.75,1.4,true)
    }
    c.restore()
    elderMask(c,pressure)
    c.restore()
  }
}
