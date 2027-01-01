// Shadow Fang A. Attachments use coordinates of the 627 px career portrait.
// Registration: centre x 327, eyes y 209, soles y 600. V99g eye height 299.
const art={}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
 const img=new Image()
 img.src=url
 await img.decode()
 art[id]=img
}))
art.tailor={}
const rigs={
 fang:{head:'fang',body:'fang',cape:'fang',gloves:'fang',legs:'fang',boots:'fang',right:'venom',left:'venom'},
 assassin:{...sets.assassin}
}
const fangCuts={
 veiled:'M114 0H545V246L429 246L420 254L411 264L404 249L381 269L336 265L331 272L310 246L267 214L241 212H130Z',
 hair:'M114 0H545V244L431 247L422 210L408 219L402 230L389 221Q349 232 319 220L305 221L302 229Q274 224 267 214L247 211H130Z',
 mask:'M305 229Q308 215 323 224Q362 238 392 222L405 225Q420 217 424 230Q429 250 411 263L404 248L379 267Q351 269 336 257L332 272L323 252Q305 241 305 229Z',
 mantle:'M108 327H218L208 347L184 397L183 422L193 445L201 475L211 489L214 511L201 500L203 527H107Z',
 curl:'M427 258H550V405L486 396L467 373L460 355L460 338L427 324Z',
 serpent:'M136 266L176 223Q224 202 270 216Q332 229 340 294L324 286L338 309L310 304L278 302L249 309L205 319L142 322Z',
 vest:'M322 253L379 262L407 271L390 282L416 303L386 315L378 354L390 378L421 408L400 406L378 417L361 391L325 439L301 464L264 445L245 414L250 397L266 364L277 332L292 302L327 299Z',
 vial:'M302 351L313 348L322 351L322 363L331 369L319 421Q314 438 285 423L281 412L292 368L300 363Z',
 arm:'M213 313Q242 292 278 320L257 355L208 345Z',
 bracer:'M386 360Q401 331 429 328L451 356L467 382Q438 368 416 404L391 380Z',
 glove:'M186 402Q199 365 245 391L250 411L231 410L221 426L206 426L196 432Z',
 farGlove:'M422 404Q448 362 475 396L478 427L470 437L453 420L438 432L429 430Z',
 fang:'M198 438Q203 420 223 425L232 410Q251 404 263 426L261 454L283 526L278 530L220 479L218 462Q195 459 198 438Z',
 poison:'M278 528Q282 521 286 533L292 553Q290 565 278 561L275 551Z',
 clasp:'M344 481L375 482L414 478L426 509L360 517L336 510Z',
 toe:'M214 566Q245 531 272 541L278 557L287 566L297 561L305 563L312 574L313 601L207 604Z',
 boot:'M344 543L352 529Q378 537 414 521L437 533Q467 540 470 589L450 599H332Z'
}
const skins=Object.fromEntries(Object.entries(fangCuts).map(([k,path])=>[k,new Path2D(path)]))
function attach(c,id,x,y,s=.765,deg=0,sy=s){
 c.save();c.rotate(deg*RAD);c.scale(s,sy);c.translate(-x,-y)
 c.clip(skins[id]);c.drawImage(art.fang,0,0);c.restore()
}
function faceF(c,r,who,k){
 if(who==='assassin'){
   head2(c,art,r,who)
   if(k.head==='fang')attach(c,'mask',330,249,.864,0,.84)
   return
 }
 const {p,g,f}=brush(c)
 // Complete the jaw underneath the detachable veil.
 p('M-69 -36L-51 -38L-20 -29L-5 -13Q-12 5 -31 10L-28 2Q-50 10 -64 -7Q-50 -4 -50 -13Q-69 -7 -77 -23Q-62 -19 -56 -30Z',g(-62,-21,-45,7,'#512c42','#23161f'),'#21121c',2)
 p('M-31 -36L57 -40Q69 -6 41 9Q21 21 -14 4L-34 -20Z',g(20,-35,14,13,'#ef976c','#ffd3a4','#ffdec1'),'#26151c',3)
 p('M32 -3L43 -4',null,'#843e36',1.6)
 if(k.head!=='fang')p('M52 -45L67 -45L57 -28L51 -24Z','#351b2b','#251422',1)
 attach(c,k.head==='fang'?'veiled':'hair',327,247)
 if(k.head!=='fang'){
   f('M-8 -21Q13 -20 28 -23L47 -21L54 -19L49 -9L-7 -11Z',g(13,-24,13,-11,'#ffd6af','#ffdab500'))
   p('M-24 -27Q-23 -15 -14 -12Q-30 -11 -35 -25',g(-30,-29,-29,-14,'#341823','#4b2e39'),'#20131e',1.5)
   p('M38 -14L41 -12L39 -9',null,'#b76c4c',1)
 }
 if(r.blink>0){
   c.save();c.globalAlpha*=r.blink
   f('M-7 -37L25 -27L20 -19L-2 -23Z M53 -28L65 -38L62 -25L54 -22Z','#ffd7ae')
   p('M-4 -34Q6 -23 23 -26M54 -26Q59 -26 64 -34',null,'#2b1822',3)
   c.restore()
 }

}
function tailsF(c,r,k){
 if(k.cape==='none')return
 joint(c,r.chest,()=>{
   c.translate(-34,-88)
   c.rotate((-r.cape-r.chest.a*.7)*RAD)
   if(k.cape==='wine')return c.drawImage(art.partsAtlas,465,44,325,370,-134,-19,186,208)
   const {p,g}=brush(c)
   p('M-37 43Q28 1 101 42L121 83L70 145Q38 179 -48 155L-60 177L-78 121Z',g(-43,45,34,163,'#632c58','#210f27','#43203b'),'#221422',3)
   p('M-29 20Q-73 21 -91 56L-112 119Q-70 81 -72 153L-36 144L4 64L16 25Z',g(-67,43,-42,133,'#6e315a','#411c3b','#27132c'),'#281225',2)
   attach(c,'mantle',282,287)
   c.translate(85,46);c.rotate((r.fold-r.breeze)*RAD)
   p('M-43 -13Q-9 -27 47 5L76 31Q41 56 -13 31L-54 21Z',g(-13,-17,0,42,'#35192c','#824471','#47213f'),'#291624',3)
   attach(c,'curl',393,347)
 })
}
function bodyF(c,r,k){
 joint(c,r.chest,()=>{
  const {p,g}=brush(c)
  if(k.body==='assassin'){
    p('M-39 -93 L37 -90 L43 -32 L-37 -22Z','#39272a','#2c1924',2)
    detail(c,art,'coat',566,918,.347,.326)
  }else if(k.body==='none'){
    p('M-51 -93Q-25 -117 0 -102Q29 -115 51 -94L45 -33L49 5L-1 17L-50 6L-44 -28Z',g(-35,-80,38,-31,'#986347','#f7d6a0','#b08559'),'#422923',3)
  }else{
    p('M-53 -90L-18 -112L25 -115L48 -93L39 -37L58 -10L65 5L42 12L26 -4L-16 37L-67 18L-52 -31Z',g(-52,-87,47,25,'#2f192b','#453045','#251729'),'#190f17',4)
    p('M-53 -37L40 -37L48 -23L-60 -20Z','#342129','#180f19',3)
    p('M-48 -12L-18 31L3 17L21 -6L39 12L61 3',null,'#bd8849',3)
    attach(c,'vest',327,402)
    c.save();c.translate(-10,-37);c.rotate(-r.fold*.01)
    attach(c,'vial',314,353);c.restore()
  }
 })
}
function sleeveF(c,r,key,k){
 const b=r[key],near=key==='right'
 if(k.gloves==='assassin')bracer(c,art,b)
 else if(k.gloves==='none')under(c,b,'lower')
 else joint(c,b.elbow,()=>{
   if(near)c.scale(-1,1)
   const {p,g}=brush(c)
   p('M-17 -5Q-3 -19 15 -7L18 40Q0 54 -16 43Z',g(-20,5,20,8,'#211623','#48323c','#251923'),'#1f121a',3)
   attach(c,'bracer',408,344,.749,31)
 },-90)
 if(k.body==='none')return under(c,b,'upper')
 joint(c,b.shoulder,()=>{
   const {p,g}=brush(c)
   p('M-19 -7Q-9 -20 12 -13Q22 -10 21 6L18 43Q6 52 -17 44L-21 19Z',g(-19,0,19,0,'#302026','#563c38','#39272a'),'#2c1c20',3)
   if(k.body==='assassin'){c.rotate(-24*RAD);detail(c,art,'sleeve',407,680,.355)}
   else{
     if(!near)c.scale(-1,1)
     attach(c,'arm',257,290,.758,-25)
   }
 },-90)
}
function gripF(c,r,key,k){
 const near=key==='right',b=r[key]
 if(k[key]==='venom'){
   joint(c,b.hand,()=>{
     const angle=r.blade?r.blade[key]-64-b.hand.a:(near?98:96)*r.grip
     c.rotate(angle*RAD)
     const {p}=brush(c)
     p('M-5 -10L12 17',null,'#2a1621',10)
     attach(c,'fang',219,405)
     p('M43 88L47 95',null,'#482624',2.6)
     c.translate(47,93);c.rotate(-r.grip*96*RAD)
     if(!r.dry)attach(c,'poison',280,528)
   })
 }
 // The class 1 knives have a different resting angle. Reorient just the
 // attachment when testing that loadout on the new attack.
 if(r.blade&&k[key]==='dagger'){
   const wrist={...b.hand,a:r.blade[key]-(near?50:117)}
   hand(c,{...art,layers:{hand(){}}},{...r,[key]:{...b,hand:wrist}},key,k)
   if(k.gloves!=='fang')return hand(c,art,r,key,{...k,[key]:'none'})
 }else{
   if(k.gloves!=='fang')return hand(c,art,r,key,k)
   if(k[key]==='dagger')hand(c,{...art,layers:{hand(){}}},r,key,k)
 }
 joint(c,b.hand,()=>{
   const {p,g}=brush(c)
   p('M-18 -8Q-10 -23 9 -16Q22 -10 18 10Q15 21 -5 18Q-18 17 -18 -8Z',g(0,-16,0,20,'#51373a','#30202e'),'#24191d',3)
   c.rotate((near?1:-1)*r.grip*.31)
   if(near)attach(c,'glove',218,405,.76)
   else attach(c,'farGlove',449,407,.76)
 })
}
function pClasp(c){
 const {p,g}=brush(c)
 p('M-30 -12Q-2 -6 27 -14L31 9Q-2 21 -32 11Z',g(-30,0,28,0,'#1f1622','#704742','#2a1923'),'#1d1119',3)
}
function legF(c,b,near,k,r){
 if(k.legs==='none')thigh(c,b,false,near)
 else if(k.legs==='assassin')assassinThigh(c,art,b)
 else joint(c,b.hip,()=>{
   const {p,g,f}=brush(c)
   p('M-29 -7Q-5 -20 27 -9L30 28L32 41L28 47L30 55L18 75Q0 85 -23 74L-29 57L-33 47L-29 41Z',g(-31,2,29,12,'#201421','#483341','#211422'),'#1b1019',3)
   f('M-27 38L-22 19L22 27L7 37L25 34Q10 47 -19 49L-8 52L-26 55L-31 47L-17 41Z','#544050')
   f('M-25 57L20 42L8 55L25 53Q17 66 -6 65Z','#201621')
 },-90)
 if(k.boots==='none')return boot(c,b,false,near)
 if(k.boots==='assassin')return boots(c,art,b,near)
 joint(c,b.knee,()=>{
   const {p,g}=brush(c)
   p('M-23 0L24 -2L24 31Q31 57 15 70L-21 70L-24 33Z',g(-23,2,23,4,'#221621','#503745','#251623'),'#1c131d',3)
 },-90)
 joint(c,b.ankle,()=>{
   if(near&&!r.moving&&!(r.blade&&b.ankle.a>4)){
     const {p,g}=brush(c)
     p('M-37 -6Q-20 -50 17 -30Q39 -17 36 7L-35 13Z',g(-23,-27,19,2,'#563a43','#2c1921'),'#22131c',3)
     p('M-31 -15Q-8 -42 25 -17',null,'#e2a955',6)
     attach(c,'toe',260,570,.75)
     p('M-35 -8Q-13 -39 26 -18L33 -9Q-8 -31 -35 1Z',g(-32,-9,30,-17,'#773e27','#dfa15f','#ffe4ad','#93532d'),'#30191a',2)
   }else{
     const {p,g}=brush(c)
     p('M-31 -11Q-25 -19 -23 -32Q-1 -22 20 -36L28 -14L16 6L-33 8Z',g(-30,-20,22,-18,'#1a121a','#50323c','#2a1d26'),'#211219',2)
     attach(c,'boot',393,566,.73,0,.74)
   }
 })
 joint(c,b.knee,()=>{
   const hinge=(b.ankle.a-b.knee.a+90)*RAD
   c.rotate(Math.min(.37,Math.max(-.37,Math.atan2(Math.sin(hinge),Math.cos(hinge))*.458)))
   if(near)c.scale(-1,1)
   pClasp(c)
   attach(c,'clasp',380,495,.76)
 },-90)
}
function renderF(c,who,k,r,x,y,size,facing,joints=false){
 c.save();c.translate(x,y);c.scale(size*facing,size);c.imageSmoothingQuality='high'
 c.drawImage(art.shadow,(r.shadowX||0)-171,-34,355,69)
 tailsF(c,r,k)
 sleeveF(c,r,'left',k)
 if(r.moving||r.tucked)gripF(c,r,'left',k)
 joint(c,r.root,()=>brush(c).p('M-47 -9Q-3 -23 44 -11L43 13L13 37L-9 36L-47 21Z','#31202b','#20141c',3))
 legF(c,r.far,false,k,r)
 legF(c,r.near,true,k,r)
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 bodyF(c,r,k)
 if(!r.moving&&!r.tucked)gripF(c,r,'left',k)
 const raised=r.shoulderTravel>24
 if(!raised)sleeveF(c,r,'right',k)
 if(k.body==='assassin')joint(c,r.chest,()=>detail(c,art,'scarf',566,918,.335,.325))
 joint(c,r.neck,()=>faceF(c,r,who,k))
 if(k.body==='fang')joint(c,r.chest,()=>{
   const turn=r.shoulderTravel||0
   c.translate(-49+turn*.48,-85+.16*turn);c.rotate(r.fold*.006)
   attach(c,'serpent',263,291)
 })
 if(raised)sleeveF(c,r,'right',k)
 gripF(c,r,'right',k)
 if(joints)guide(c,r)
 c.restore()
}
