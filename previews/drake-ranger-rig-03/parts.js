// Same joints, boot contact surfaces and glove grip as the live Archer.
// Paths are in the approved idle-02 coordinates. Each mesh is painted once.
const art = {}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
  const img = new Image()
  img.src = url
  await img.decode()
  art[id] = img
}))
art.tailor = A.prepare(art,'forest')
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
