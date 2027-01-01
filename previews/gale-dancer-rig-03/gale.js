// Coordinates on the accepted idle artwork. The masks follow the bone pivots in the V99g frame.
const art={}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
 const image=new Image()
 image.src=url
 await image.decode()
 art[id]=image
}))
art.tailor={}
// Shared Gale parts.
const pieces={
 head:'M86 3H980V646H736L704 655L640 649L585 631L525 634L479 656L401 619L311 683H86Z',
 mask:'M391 186Q454 271 555 250L572 256Q556 207 604 184Q587 257 626 287Q688 340 686 407L699 466L664 446Q572 450 516 421L493 413L460 407L416 384Q460 411 457 397L415 379Q397 365 389 342L423 355Q388 340 374 294Q391 313 420 311Q394 287 390 255Z',
 cord:'M477 406L500 420L473 455Q443 496 323 529L316 559L286 582L300 675L183 671L178 623L106 613L114 503L237 498L277 492Q317 417 431 383L449 401Q349 411 317 481Q392 485 477 406Z',
 silk:'M36 678L250 678Q360 720 440 687L481 711L391 793L360 848L323 936L287 994L222 1080L240 1112L33 1004Z',
 tunic:'M519 637L583 629L701 648L746 666L732 784L714 824L761 942L762 974L725 945L702 1014L664 1011Q587 1104 483 1171L503 1094L356 1188L411 1097L465 1019L528 921L515 897L548 870L537 830L544 786L522 731Z',
 hem:'M526 898L650 920Q658 983 628 1052L488 1169L502 1093L351 1188L378 1109L466 1006Z',
 collar:'M421 639Q468 679 542 660Q606 662 600 719L568 744L524 725L474 749L499 717Q408 719 421 639Z',
 sleeve:'M487 717L545 725L567 744L511 889L504 896Q441 815 373 858L371 822Z',
 cuff:'M388 857Q401 829 477 875L435 972Q387 939 335 945L360 914Z',
 glove:'M368 932Q407 924 442 962L443 1015L421 1048L407 1022L392 1046L364 1059L347 1046L321 1027Q304 989 368 932Z',
 feather:'M170 1265L215 1142L283 1099L259 1101L277 1069L309 1053L324 1019Q336 1015 339 1040Q353 1080 381 1055L396 1017Q444 1052 394 1091L385 1132L316 1225L151 1285Z',
 knot:'M682 935L720 922L758 1009L770 1050L796 1127L794 1163L749 1149L728 1129L715 1172L655 1178L649 1126L680 1052Z',
 foot:'M328 1381Q344 1328 412 1327Q502 1323 524 1403L544 1475H323Z',
 toeR:'M595 1398L634 1359Q661 1291 744 1318L782 1341Q874 1366 865 1453L825 1462L595 1449Z',
 gold:'M378 1225L421 1256L474 1220L528 1253L544 1245L552 1292L520 1300L472 1271L425 1316L362 1273Z'
}
const contoursG=Object.fromEntries(Object.entries(pieces).map(([key,d])=>[key,new Path2D(d)]))
function stamp(c,id,x,y,s=.326,angle=0,sy=s){
 c.save()
 c.rotate(angle*RAD);c.scale(s,sy);c.translate(-x,-y)
 c.clip(contoursG[id]);c.drawImage(art.gale,0,0);c.restore()
}
const rigs={
 gale:{body:'gale',cape:'gale',head:'gale',legs:'gale',boots:'gale',gloves:'gale',left:'feather',right:'feather'},
 assassin:{...sets.assassin}
}
function motionAt(ms,cycles,mode){
 const running=mode==='run', walking=mode==='walk', t=TAU*cycles
 const r=walking?locomotion('walk',cycles*profiles.walk.stride*scale):pose(ms,cycles*stride,running?1:0,running?1:0,'assassin')
 if(walking){
   const a=Math.cos(t-.14),b=Math.cos(t-.51)
   r.right=armPose(r.right.shoulder,109+16*a,91+17*b,4*b)
   r.left=armPose(r.left.shoulder,77-14*a,61-14*b,-4*b)
   r.grip=.53
   r.cape=-5+3*Math.sin(t-.9)
   r.fold=4*Math.sin(t-1.15)
   r.blink=0
 }
 r.breeze=running?Math.sin(t-.85)*5-9:walking?3*Math.sin(t-1.1)-3:Math.sin(ms/630)
 r.moving=running||walking
 return r
}
function faceG(c,r,gale,mask){
 if(!gale){
   head2(c,art,r,'assassin')
   if(mask){
    c.translate(-22,-73)
    stamp(c,'cord',512,410,.27,-12)
    stamp(c,'mask',512,410,.27,-12)
   }
   return
 }
 stamp(c,'head',585,641)
 if(!mask){
   // Under the removable ornament, continue the locks and the high ponytail.
   c.save();c.scale(.326,.326);c.translate(-585,-640)
   const {p,g}=brush(c)
   c.save()
   c.globalCompositeOperation='destination-out';c.fillStyle='#000'
   c.clip(new Path2D('M76 493L275 485L380 396L432 443L394 485L336 537L315 584L308 694H77Z'));c.fillRect(50,345,490,350)
   c.restore()
   p('M258 552Q266 359 375 252Q379 167 501 156Q585 135 651 276Q714 337 697 463Q636 444 569 502Q496 538 434 506L339 570L377 475Q337 523 258 552Z',g(360,276,591,501,'#301e2c','#71474a','#311c28','#221722'),'#1c1019',10)
   p('M338 409Q438 354 496 249Q575 147 647 283Q582 233 529 355Q483 442 338 409Z',g(407,295,470,424,'#3a2533','#8b5f60','#382530'),'#261520',9)
   p('M394 481Q484 455 551 340Q646 190 705 381Q647 320 568 432Q505 510 394 481Z',g(482,342,535,476,'#422636','#825657','#35212d'),'#281522',9)
   p('M597 453Q609 423 666 378Q717 348 680 458L659 441L622 461Z','#3d2830','#24131d',7)
   p('M303 409Q315 276 462 207Q330 304 356 350L425 314Q373 377 303 409Z','#895f60aa',null)
   p('M445 333Q489 312 519 246Q552 191 588 210Q554 220 547 259L581 245Q520 269 508 308L504 288Z','#bd909077',null)
   p('M487 402Q542 373 566 318L604 290L580 324L620 316L557 356L550 349Z','#ac717c66',null)
   c.restore()
 }
 if(r.blink>0){
  c.save();c.scale(.326,.326);c.translate(-585,-640);c.globalAlpha*=r.blink
  const {p,f}=brush(c)
  f('M598 518L699 540L711 575L622 578Z M749 546L801 512L776 574L750 577Z','#ffdbbd')
  p('M602 529Q655 563 698 550M751 553Q773 560 792 529',null,'#351e23',8)
  c.restore()
 }
}

function lowerG(c,b,near,k,r){
 if(k.legs==='none')thigh(c,b,false,near)
 else if(k.legs==='gale'){
  joint(c,b.hip,()=>{
   const {p,g,f}=brush(c)
   p('M-29 -7Q-5 -20 27 -9L33 31L27 47L31 54L21 75Q0 85 -24 74L-28 57L-33 47L-29 41Z',g(-31,2,29,12,'#211621','#40303c','#271928'),'#1f141b',3.6)
   f('M-27 38L-22 19L22 27L7 37L25 34Q10 47 -19 49L-8 52L-26 55L-31 47L-17 41Z','#514050')
   f('M-25 57L20 42L8 55L25 53Q17 66 -6 65Z','#201621')
  },-90)
 }else assassinThigh(c,art,b)
 if(k.boots==='none'){boot(c,b,false,near);return}
 if(k.boots!=='gale'){boots(c,art,b,near);return}
 joint(c,b.knee,()=>{
  const {p,g}=brush(c)
  p('M-24 0Q0 -8 24 -1L23 45Q30 66 11 72H-21Q-29 58 -23 44Z',g(-22,7,24,4,'#21141b','#54373a','#32202b','#231722'),'#1c121a',3.6)
  p('M-23 40Q-12 36 22 38',null,'#2e1d23',3)
 },-90)
 joint(c,b.ankle,()=>{
  if(near&&!r.moving&&!(r.blade&&b.ankle.a>4))stamp(c,'foot',429,1404,.328)
  else stamp(c,'toeR',694,1389,.318,0,r.moving?.295:.34)
 })
 joint(c,b.knee,()=>{
  const hinge=(b.ankle.a-b.knee.a+90)*RAD
  c.rotate(Math.min(.37,Math.max(-.37,Math.atan2(Math.sin(hinge),Math.cos(hinge))*.458)))
  if(!near)c.scale(-1,1)
  const {p,g}=brush(c)
  p('M-25 -7Q1 -4 25 -8L27 14L16 20L-7 24L-28 13Z',g(-24,0,28,0,'#251524','#513845','#281820'),'#21151c',3)
  stamp(c,'gold',457,1238,.332)
 },-90)
}
function upperG(c,r,key,k){
 if(k.layers?.arm)return k.layers.arm(c,r,key)
 const b=r[key],near=key==='right'
 if(k.gloves==='none')under(c,b,'lower')
 else if(k.gloves==='assassin')bracer(c,art,b)
 else if(near||!r.crossArm)foreG(c,b,near)
 armSleeveG(c,b,near,k)
}
function foreG(c,b,near){
 joint(c,b.elbow,()=>{
  const {p,g}=brush(c)
  p('M-16 -7Q0 -19 17 -7L16 44Q5 51 -15 46L-19 23Z',g(-17,7,18,8,'#281725','#503437','#241722'),'#21131b',3)
  if(!near)c.scale(-1,1)
  stamp(c,'cuff',433,857,.31,-24)
 },-90)
}
function armSleeveG(c,b,near,k){
 if(k.body==='none')under(c,b,'upper')
 else if(k.body!=='gale'){
   joint(c,b.shoulder,()=>{
    const {p,g}=brush(c)
    p('M-19 -7Q-9 -20 12 -13Q22 -10 21 6L18 48Q6 57 -17 49L-21 19Z',g(-19,0,19,0,'#302026','#563c38','#39272a'),'#2c1c20',3)
    c.rotate(-24*RAD);detail(c,art,'sleeve',407,680,.355)
   },-90)
 }else joint(c,b.shoulder,()=>{
   if(!near)c.scale(-1,1)
   const {p,g}=brush(c)
   p('M-19 -4Q-3 -24 19 -4L22 44Q1 41 -23 47Z',g(-25,2,20,30,'#c99668','#fff4de','#c79678'),'#291823',3)
   stamp(c,'sleeve',517,726,.315,-23)
   p('M-17 -4Q-9 -14 6 -8L-4 0L2 -1L-14 8Z','#127180',null)
 },-90)
}
// Absolute direction of the unrotated blade, measured from the handle.
function bAngle(key,feather){
 return feather?(key==='right'?128:52):(key==='right'?50:117)
}
function graspG(c,r,key,k){
 if(k[key]==='equipped'){
   const angle=r.blade?.[key]??(bAngle(key,true)+(key==='right'?27:99)*r.grip+r[key].hand.a)
   const wrist={...r[key].hand,a:angle-bAngle(key,false)}
   return hand(c,k.img,{...r,grip:0,[key]:{...r[key],hand:wrist}},key,{...sets.assassin,[key]:'dagger'})
 }
 const near=key==='right',weapon=k[key],feather=weapon==='feather'
 const held=weapon!=='none'
 const turn=r.blade ? r.blade[key]-bAngle(key,feather)-r[key].hand.a : feather?(near?27:99)*r.grip:(near?105:37)*r.grip
 joint(c,r[key].hand,()=>{
  if(held){
    c.save();c.rotate(turn*RAD)
    if(feather){
      if(!near)c.scale(-1,1)
      if(!near&&r.ready){
       // The ring turns into view at the butt of the grip as the thumb rolls over it.
       c.save()
       c.rotate(128*RAD)
       c.beginPath();c.rect(3+25*r.ready,-48,156,96);c.clip()
       c.rotate(-128*RAD)
       stamp(c,'feather',374,994,.318)
       c.restore()
      }else stamp(c,'feather',374,994,.318)
      if(!near&&r.ready){
       c.scale(-1,1);c.rotate(52*RAD)
       c.globalAlpha*=r.ready
       const {p,g}=brush(c)
       p('M-39 0L36 0',null,'#25151a',12)
       p('M-39 0L36 0',null,'#c79857',6)
       p('M-37 -13A13 13 0 1 0 -37 13A13 13 0 1 0 -37 -13Z',g(-30,-12,-30,12,'#ffdb89','#a45b27','#ffe3a3'),'#382024',2.5)
       p('M-37 -7A7 7 0 1 0 -37 7A7 7 0 1 0 -37 -7Z','#25151a','#fbe39d',1.5)
      }
    }else{
      const cx=near?306:842
      brush(c).p(near?'M-19 -12 L14 16':'M14 -15 L-9 17',null,'#362022',9)
      for(const part of ['Pommel','Blade'])detail(c,art,key+part,cx,976,.326)
    }
    c.restore()
  }
  if(k.layers?.hand)return k.layers.hand(c,key,held)
  if(k.gloves==='none')return
  const {p,g}=brush(c)
  p('M-17 -8Q-10 -21 9 -16Q22 -10 17 10Q13 21 -5 18Q-18 16 -17 -8Z',g(0,-16,0,20,'#51373a','#30202e'),'#24191d',3)
  if(k.gloves==='gale'){
    if(!near)c.scale(-1,1)
    c.rotate((near?1:-1)*r.grip*.2)
    stamp(c,'glove',374,1010,.310)
  }else if(near){
    c.rotate(25*r.grip*RAD)
    if(feather||turn>40)c.scale(-1,1)
    detail(c,art,'nearHand',306,976,.326)
  }else detail(c,art,'farHand',842,976,.326)
 })
 if(k.gloves==='none')fist(c,r[key],'none',held,!near)
}
function torsoG(c,r,k){
 joint(c,r.chest,()=>{
  const {p,g}=brush(c)
  if(r.blade&&k.body==='gale'){
   // Continuous lining where the off-side sleeve opens as the shoulders turn.
   p('M18 -97Q38 -105 53 -82L41 -57L25 -58Z',g(30,-94,35,-61,'#ffedd0','#d4a982','#683933'),'#40222a',3)
   p('M32 -91L48 -81L43 -72L40 -79L39 -74Z','#0a6a78',null)
  }
  if(k.body==='none'){p('M-51 -93Q-25 -117 0 -102Q29 -115 51 -94L45 -33L49 5L-1 17L-50 6L-44 -28Z',g(-35,-80,38,-31,'#986347','#f7d6a0','#b08559'),'#422923',3)}
  else if(k.body==='gale'){
   p('M-51 -93Q-25 -108 -16 -106L36 -98Q60 -91 50 -76L38 -42L34 -13L-34 -12L-38 -42L-49 -65Z',g(-30,-72,39,-22,'#8c634d','#ffe9ca','#bd8b6b'),'#291927',3)
   p('M-32 -35L29 -34L61 40L24 25L6 20L-61 42Z',g(-38,-5,39,24,'#09505a','#142135','#03404f'),'#241822',3)
   if(r.blade){
    p('M-48 -85Q-38 -95 -28 -95L-21 -40L-38 -37Z',g(-50,-78,-25,-47,'#4e3532','#b68559','#ffecce'),'#341c1d',2)
    p('M-45 -79L-28 -88L-22 -76L-40 -48L-41 -66L-34 -75Z','#13656b',null)
   }
   stamp(c,'tunic',613,994,.344,0,.324)
   c.save();c.translate(23,-25);c.rotate(-r.fold*.013)
   stamp(c,'knot',680,919,.341,0,.324);c.restore()
  }else{
   p('M-39 -93 L37 -90 L43 -32 L-37 -22Z','#39272a','#2c1924',2)
   detail(c,art,'coat',566,918,.347,.326)
  }
 })
}
function renderG(c,who,k,r,x,y,size,facing,joints=false){
 c.save();c.translate(x,y);c.scale(size*facing,size);c.imageSmoothingQuality='high'
 c.drawImage(art.shadow,(r.shadowX||0)-171,-34,355,69)
 if(k.customHead)joint(c,r.neck,()=>k.customHead.back(c))
 if(!k.layers?.chest&&k.cape!=='none')joint(c,r.chest,()=>{
   c.translate(-34,-88)
   c.rotate((-r.cape-r.chest.a*.7)*RAD)
   if(k.cape==='gale')stamp(c,'silk',461,716,.366)
   else c.drawImage(art.partsAtlas,465,44,325,370,-134,-19,186,208)
 })
 upperG(c,r,'left',k)
 if(!r.leadLeft)graspG(c,r,'left',k)
 joint(c,r.root,()=>brush(c).p('M-47 -9Q-3 -23 44 -11L43 13L13 37L-9 36L-47 21Z','#31202b','#20141c',3))
 if(k.layers?.legs)k.layers.legs(c,r)
 else{
  lowerG(c,r.far,false,k,r)
  lowerG(c,r.near,true,k,r)
 }
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 if(k.layers?.chest)k.layers.chest(c,r)
 else torsoG(c,r,k)
 if(r.leadLeft){
  if(r.crossArm&&!k.layers?.arm)foreG(c,r.left,false)
  // Forward wrist clears the torso while the upper arm stays on the far side.
  graspG(c,r,'left',k)
 }
 upperG(c,r,'right',k)
 joint(c,r.chest,()=>{
   if(k.layers?.chest)return
   if(k.body==='gale')stamp(c,'collar',613,994,.348,0,.324)
   else if(k.body==='assassin')detail(c,art,'scarf',566,918,.335,.325)
 })
 joint(c,r.neck,()=>{
  if(k.customHead)k.customHead.front(c)
  else{if(who==='gale')c.translate(0,5);faceG(c,r,who==='gale',k.head==='gale')}
  k.layers?.head?.(c)
 })
 graspG(c,r,'right',k)
 if(joints)guide(c,r)
 c.restore()
}
