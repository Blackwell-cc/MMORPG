// Art-space attachments for the approved G5.127 portraits. Origin is the belt.
// The V99g skeleton supplies the floor contacts, changes of direction and lean.
import {createRig as gait,scale} from "../../packages/client/src/art/world/warrior-ii/rig.mjs"
import {at,RAD,solve} from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs"
import {casts,sample} from "./attack.mjs"
export {scale}
const TAU=Math.PI*2
const masks=[
 {
 head:"M209 7L243 0H394V180L362 180L351 184L343 186L326 183L310 176L276 174L252 174L215 165L222 137L212 119L216 59Z",
 hair:"M0 26L181 0L224 0L235 68L251 87L232 109L222 140L203 162L179 184L172 214L121 283L0 290Z",
 coat:"M267 218L285 199L277 176L314 174L320 182L337 196L356 183L395 181L406 215L363 218L363 231L371 261L390 272L399 304L358 274L341 275L330 327L296 310L264 315L286 289L311 262L280 257L294 243Z",
 plume:"M146 270L178 201L209 195L214 176L224 176L265 176L316 187L329 209L302 224L262 240L239 243L216 250L198 252L178 264Z",
 panel:"M109 402L107 370L137 338L165 319L206 308L241 296L267 279L310 266L274 302L235 341L216 376L178 369L133 384Z",
 flap:"M363 261L387 269L443 293L469 319L465 329L448 321L428 343L415 310Z",
 upper:"M216 242L265 220L298 219L282 253L257 270L230 282L210 261Z",
 fore:"M199 265L227 245L248 240L249 270L205 290Z",
 far:"M358 214L395 214L428 215L434 249L393 257L365 242Z",
 crystal:"M0 285L136 279L143 294L146 312L125 329L82 359L30 388H0Z",
 palm:"M414 221L445 215L456 202L462 201L471 205L472 214L493 211L511 214L507 241L448 249L427 250Z",
 plain:"M396 178L425 126L449 127L434 99Q469 98 507 126Q534 106 572 106L556 128L588 121L590 140L545 201L486 211L465 205L455 199L405 199Z",
 book:"M394 59L460 9L595 4V198L554 199L518 207L487 211L465 204L454 199L405 199L396 188Z",
 boot:"M209 416L220 398L223 389L245 382L271 392L265 405L266 428L249 434H201Z",
 leadBoot:"M376 399L380 377Q400 385 416 376L429 398Q451 402 463 412L462 431L375 428Z",
 shin:"M239 355L249 347L285 330L292 353L300 360L290 375L279 372L265 400L239 391L226 394Z"
 },
 {
 head:"M129 0L353 0L351 163L319 173L308 180Q301 187 285 185Q255 183 232 174L184 170L167 149L134 110Z",
 hair:"M0 116L153 96L195 139L181 161L149 178L134 213L75 224L24 272L0 252Z",
 coat:"M190 192L234 175L294 187L308 211L317 244L311 253L324 278L299 279L274 277L252 286L215 301L200 273L218 237Z",
 plume:"M138 211Q150 193 177 198Q174 188 190 187Q182 179 199 177L231 177Q280 190 316 184Q291 207 246 216Q220 226 190 219Q158 208 138 211Z",
 panel:"M23 431L18 317L121 303L166 292L183 295L157 353L123 416L119 440Z",
 flap:"M303 276L347 283L429 320L442 399L404 416L374 362L348 388L327 328Z",
 sash:"M148 351L168 294L213 287L244 270L257 253L279 245L312 256L330 280L311 277L311 302L321 337L304 338L294 331L283 282L276 280L273 316L275 339L243 336L253 307L258 279L232 302L208 366Z",
 upper:"M140 230L175 210L218 222L202 271L169 287L145 264Z",
 fore:"M141 239L153 232L188 239L179 276L156 296L143 296Z",
 far:"M293 209L319 183L337 173L360 186L357 242L326 247L298 230Z",
 wand:"M62 235L85 215L139 215L146 249L149 279L135 299L66 304Z",
 palm:"M332 190L375 127L409 114L417 149L440 167L434 209L389 212L353 224L335 211Z",
 castingPalm:"M338 187L375 127L409 114L417 149L440 167L434 209L389 212L361 215Q346 210 338 187Z",
 plain:"M421 136L438 56L457 49L461 36L506 16L528 21L539 41L551 42L562 56L541 125L531 128L535 140L529 155L471 192L424 151Z",
 book:"M357 0H610V279H385L392 217L438 207L441 177L425 151L417 130L378 122L351 153Z",
 boot:"M142 448L155 426L166 413L170 395L202 397L222 407L218 433L219 466L141 466Z",
 leadBoot:"M310 433L311 404Q337 401 358 392L370 420Q399 421 416 443L416 467L310 459Z",
 shin:"M167 393L172 374L187 378L214 369L237 390L233 404L223 402L217 417L167 405Z"
 }
].map(set=>Object.fromEntries(Object.entries(set).map(([k,v])=>[k,new Path2D(v)])))
function pivot(c,p,angle,f){
 c.save();c.translate(p.x,p.y);c.rotate(angle*RAD);f();c.restore()
}
function ink(c,d,fill,edge="#28151e",thickness=2.8){
 const path=new Path2D(d)
 c.fillStyle=fill;c.fill(path)
 if(thickness){c.lineWidth=thickness;c.strokeStyle=edge;c.stroke(path)}
}
function grad(c,x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function dot(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()
}
function piece(c,sheet,i,name,p,x,y,z=1,a=0,sx=1){
 pivot(c,p,a,()=>{
  c.scale(z*sx,z);c.translate(-x,-y);c.clip(masks[i][name]);c.drawImage(sheet[i],0,0)
 })
}
// Near hand seen from the back. Curl the outer finger joints under the
// stone knuckles until the shoulder has driven the punch forward.
function stormGlove(c,hand,spread){
 pivot(c,hand,hand.a,()=>{
  const dark="#170e1b",gold=grad(c,0,-18,0,19,"#ffdfa4","#db8a35","#823f24","#ffc362")
  const rock=grad(c,0,-23,0,23,"#997e87","#4b3541","#302331","#1e1422")
  const leather=grad(c,0,-21,0,23,"#87533c","#50302a","#241521")
  // Thumb on the far edge, behind the index finger.
  pivot(c,{x:4,y:-9},-18-45*spread,()=>{
   ink(c,"M-5 0Q2 -11 12 -9L25 -7Q34 -4 28 3L12 8L0 9Z",leather,dark,2)
   ink(c,"M7 -8L15 -9L17 6L10 8Z",gold,dark,1.4)
  })
  ink(c,"M-16 -14L6 -21L22 -19L31 -9L29 17L12 23L-11 16Z",leather,dark,3)
  for(let j=3;j>=0;j--){
   const k=[-29,-9,12,34][j],len=[30,34,29,22][j],y=j*11-16
   pivot(c,{x:j===3?15:19,y},k*spread,()=>{
    const l=10+(len-10)*spread
    ink(c,`M-3 -5L${l-3} -5Q${l+5} 0 ${l-2} 5L-3 6Z`,leather,dark,2)
    if(spread>.45)ink(c,`M${l-9} -4L${l-2} -4L${l+1} 0L${l-3} 3L${l-8} 3Z`,rock,dark,1.3)
    ink(c,"M0 -6L9 -6L12 -2L10 5L0 6Z",gold,dark,1.6)
    ink(c,"M-3 -6L6 -6L8 -2L6 5L-4 6Z",rock,dark,1.5)
   })
  }
  ink(c,"M-15 -13L0 -21L16 -17L21 -8L17 12L5 21L-12 14L-18 3Z",rock,dark,2.8)
  ink(c,"M-12 -12L0 -19L14 -16L5 -12L-8 -7Z","#a2868d",dark,0)
  ink(c,"M-14 4L-4 1L3 -12L6 -2L18 -8L6 5L4 1L-3 9Z","#ac5eff","#581880",1.5)
  ink(c,"M-10 4L-3 1L3 -8L5 1L15 -6L5 3L3 -3L-2 4Z","#fcefff",dark,0)
 })
}
function limb(c,a,b,w,color,line="#271622"){
 const len=Math.hypot(a.x-b.x,a.y-b.y)
 pivot(c,a,Math.atan2(b.y-a.y,b.x-a.x)/RAD,()=>{
  const r=w/2
  ink(c,`M0 ${-r} Q${len*.4} ${-r-4} ${len} ${-r*.86} a${r*.86} ${r*.86} 0 0 1 0 ${1.72*r} L0 ${r} Q${-r*1.5} 0 0 ${-r}Z`,grad(c,0,-r,0,r,...color),line,2.3)
 })
}
export function createRig(sheets,base){
 const common=gait([],base),swap={body:false,legs:false,main:false,off:false}
 const hands={main:true,off:true}
 let t=0,run=0,phase=0,previous=false
 function advance(dt,dir,distance=dt*220){
  common.advance(dt,dir,distance)
  t+=dt
  if(dir&&!previous)phase=.47
  previous=!!dir
  if(dir)phase=(phase+distance/(scale*1400/3))%1
  run=Math.max(0,Math.min(1,run+(dir?1:-1)*dt/.16))
 }
 const flow=()=>run*run*(3-2*run)
 function poseFor(id,castMs=null,spell=false){
  // The gait caches its idle pose. Cast sampling and paused redraws must not mutate it.
  const stride=common.poseFor(0),r={...stride}
  if(!id)return r
  const thunder=id===2,m=flow(),q=phase*TAU
  // In the fitting room the borrowed long staff needs its standing grip.
  // Punching with it would drive the staff base through the floor.
  if(thunder&&hands.main&&swap.main)spell=true
  const end=casts[id].keys.at(-1)[0]
  const swing=castMs>0?Math.max(0,1-Math.min(castMs,end-castMs)/140):1
  const drive=Math.cos(q-.19)*m*swing
  const breath=Math.sin(t*2.6+id*.5)
  const cast=castMs===null?null:sample(id,castMs,spell)
  if(cast){
   const [x,drop,lean,pitch]=cast.body
   const [,step,lift,angle]=cast.follow
   const body=solve({x,y:-143+drop,lean,nod:pitch-lean,near:[-80,-22,0],far:[80+step,-23-lift,angle]})
   const dy=r.chest.y+143
   for(const key of ["chest","neck","head"])body[key].y+=dy
   if(m){
    // Keep the feet in their signed stride while the torso performs the cast.
    // The attack's planted lunge blends out as locomotion takes over.
    for(const name of ["near","far"]){
     for(const joint of ["hip","knee","ankle"]){
      const p=body[name][joint],v=stride[name][joint]
      p.x+=(v.x-p.x)*m;p.y+=(v.y-p.y)*m;p.a+=(v.a-p.a)*m
     }
    }
    for(const joint of ["root","chest","neck","head"]){
     body[joint].x+=(stride.root.x-x*.77)*m
     body[joint].y-=drop*.48*m
     if(cast.guard<1){
      // Match the running lean at both edges of the punch.
      for(const axis of ["x","y","a"]){
       const home=stride[joint][axis]
       body[joint][axis]=home+(body[joint][axis]-home)*cast.guard
      }
     }
    }
   }
   Object.assign(r,body)
  }
  function arm(x,y,a,b,len,l,w){
   if(cast){
    const [offset,A,B,W]=x<0?cast.grip:cast.palm
    if(thunder&&spell&&x>0)y+=Math.max(0,-offset)*1.2
    const counter=r.chest.a*(cast.guard??1)
    x+=offset;a+=A-counter;b+=B-counter;w+=W-counter
   }
   const shoulder=at(r.chest,x,y,a)
   const elbow=at(shoulder,len,0,b-a)
   return {shoulder,elbow,hand:at(elbow,l,0,w-b)}
  }
  const staff=hands.main&&!(Number(thunder)^Number(swap.main))
  const right=staff?arm(-44,-55,130+9*drive,173+7*drive+breath*2,55,55,0)
   :arm(-44,-55,thunder?125+23*drive:139+17*drive,
   (thunder?159:156)+12*drive+breath*2,55,55,(thunder?-8:0)+7*drive+breath*2)
  if(cast?.guard<1){
   // Sweep the forearm toward the camera while tucking the elbow. Its
   // projected length shortens behind the fist instead of turning through 90°.
   const {elbow,hand}=right,g=cast.guard
   const rest=at({...elbow,a:159+12*drive+breath*2+stride.chest.a},55,0)
   hand.x=rest.x+(hand.x-rest.x)*g
   hand.y=rest.y+(hand.y-rest.y)*g-40*g*(1-g)
   elbow.a=Math.atan2(hand.y-elbow.y,hand.x-elbow.x)/RAD
   right.depth=Math.min(1,Math.hypot(hand.x-elbow.x,hand.y-elbow.y)/55)
  }
  const upper=(thunder?31:22)-10*drive+4*m
  const fore=(thunder?-44:-16)-7*drive+breath*3
  const left=arm(39,-53,upper,fore,44,47,(thunder?-14:0)-5*drive+breath*2)
  if(cast&&thunder&&spell){
   const shoulder={x:39,y:r.chest.y-cast.body[1]-53,a:upper}
   cast.hover=at(at(shoulder,44,0,fore-upper),47,0)
  }
  if(cast)return {...r,right,left,cast,plain:true}
  // The boots share Warrior's contact targets. Set the idle feet wider,
  // then blend toward the common stride without moving the ground plane.
  const rest=solve({y:-143,near:[-80,-22,0],far:[80,-23,0]})
  const legs={}
  for(const name of ["near","far"]){
   const b=legs[name]={}
   for(const k of ["hip","knee","ankle"]){
    const a=rest[name][k],v=r[name][k]
    b[k]={x:a.x+(v.x-a.x)*m,y:a.y+(v.y-a.y)*m,a:v.a}
   }
   for(const [u,v] of [[b.hip,b.knee],[b.knee,b.ankle]])u.a=Math.atan2(v.y-u.y,v.x-u.x)/RAD
  }
  return {...r,...legs,right,left,plain:castMs!==null}
 }

 const staffAngle=r=>-24+3*Math.sin(phase*TAU-.85)*flow()+Math.sin(2.4*t)+(r.cast?.grip[4]??0)
 function origin(id,r){
  if(id===1){
   if(!hands.main||swap.main)return r.right.hand
   return at({...r.right.hand,a:staffAngle(r)},0,-207)
  }
  if(r.cast?.hover)return at(r.left.hand,18,-9)
  return at(r.right.hand,22*(r.cast?.spread??0),-2)
 }
 function paint(c,id,r){
  if(id===0)return common.paint(c,0,r)
  const i=id-1,slot=k=>i^Number(swap[k]),shirt=slot("body"),leg=slot("legs")
  const m=flow(),wave=Math.sin(phase*TAU-.85)*m,drift=Math.sin(2.4*t)
  const sway=2*drift+wave*5+(r.cast?.follow[0]??0)
  const cut=(...args)=>piece(c,sheets,...args)
  const pants=["#2c1b21","#503a39","#3f2b31","#1d151d"]
  const cloth=shirt?["#1d2427","#335461","#132329"]:["#cab1a4","#ffefd9","#996f69"]
  const gloves=["#362021","#84543b","#502f25"]
  const trim=shirt?"#f1b151":"#eed088"
  const {chest,head}=r
  c.lineJoin="round"
  // Behind both legs, including the airborne part of the gait.
  const drop=Math.max(0,r.cast?.body[1]??0)
  const tails=chest.a*.35+sway
  pivot(c,chest,r.cast?tails*.30:tails,()=>{
   if(r.cast)c.scale(1,1-drop/119)
   const shade=shirt?["#041b26","#156175","#113343"]:["#360d23","#90314a","#391326"]
   ink(c,"M-43 -72 Q-81 -16 -151 52 Q-170 77 -178 97 Q-124 78 -103 102 Q-60 127 -30 111 Q5 98 33 115 Q91 109 107 86 Q135 68 153 96 Q163 35 94 4 Q74 -9 44 -70 Z",
     grad(c,-142,12,113,72,...shade))
   ink(c,"M-22 -25 Q-34 75 -100 106 Q-49 86 -22 -25 M-8 2 Q40 63 39 109 Q47 53 -8 2","#180d1e61",null,0)
  })
  if(!shirt)pivot(c,chest,chest.a*.05+sway*.35,()=>{
   if(r.cast)c.scale(1,1-drop/127-Math.abs(sway)*.003)
   ink(c,"M30 -63 C73 18 180 -6 176 82 Q173 116 156 132 Q152 60 107 53 Q66 8 30 -63Z",grad(c,80,0,162,82,"#481222","#961b2b","#ba3440"))
   ink(c,"M125 21 Q181 55 157 114 L143 70 L157 84 L155 54 L166 69 Q166 43 125 21Z","#ffd278",null,0)
  })
  function legPart(b,far){
   const {hip,knee,ankle}=b
   limb(c,hip,knee,55,pants)
   limb(c,knee,{x:ankle.x,y:ankle.y-3},42,["#20151c","#513631","#29191b"])
   const a=Math.atan2(ankle.y-knee.y,ankle.x-knee.x)/RAD
   pivot(c,knee,a-90,()=>{
    ink(c,"M-24 -22 Q-7 -11 20 -25 L22 -12 L15 -5 L24 1 Q15 14 -18 12 L-23 4 L-16 -4Z",grad(c,0,-20,0,14,"#503638","#34242b","#1e161e"),"#251820",1.5)
    ink(c,"M-19 1 Q8 4 20 -5 L19 11 L-20 14Z","#b77730")
    if(!leg)ink(c,"M-8 11 L4 12 L10 55 L2 56Z","#edb759","#432218",1.7)
   })
   if(!leg)cut(0,"shin",knee,270,356,1.12,a-122)
   pivot(c,ankle,ankle.a,()=>{
    dot(c,0,-9,22,17,"#3d2624")
    // Both toes point along local +X throughout a step. The stage mirrors
    // the whole pose for leftward travel. Only the idle stance turns out.
    const stepping=common.moving || run>0
    if(leg){
     if(far||stepping)cut(1,"leadBoot",{x:0,y:0},343,432,.86,-2)
     else cut(1,"boot",{x:0,y:0},187,442,1.01,.5)
    }else if(stepping)cut(0,"leadBoot",{x:0,y:0},405,406,1.06,-2)
    else cut(0,"boot",{x:far?6:0,y:0},238,411,1.18,0,far?-1:1)
   })
   if(leg){
    // The gold cuff covers the ankle joint above the boot.
    pivot(c,knee,a-90,()=>{
     ink(c,"M-22 5Q0 14 22 5L21 26Q0 32 -21 26Z",grad(c,-22,0,21,0,"#27171b","#654238","#432d28","#241722"),"#1e1216",1.8)
    })
    cut(1,"shin",knee,201,390,.99,a-102)
   }
  }
  legPart(r.far,true);legPart(r.near,false)
  // Keep the hair tied to the head while the long end follows the stride.
  const headSize=i?1.15:1.25
  const headAnchor=at(head,0,21,0)
  if(i){
   // Solve back from the collar to the jaw. The eyes can still nod and
   // the hair trails freely, but the neckline cannot slide off the scarf.
   const collar=at(chest,22,-90), jaw=at({x:0,y:0,a:head.a},43*headSize,71*headSize)
   headAnchor.x=collar.x-jaw.x
   headAnchor.y=collar.y-jaw.y
  }
  const top=(key,p,a,s=1)=>cut(i,key,p,i?247:307,i?112:103,headSize*s,a)
  const tie=at(headAnchor,(i?-72:-80)*headSize,(i?26:-14)*headSize)
  cut(i,"hair",tie,i?175:227,i?138:89,headSize,head.a+5*m+sway*.88)
  const robeSize=shirt?1.01:1.02
  const torso=(key,a=0)=>cut(shirt,key,chest,shirt?269:333,shirt?273:266,robeSize,chest.a+a)
  const hip=at(chest,0,0)
  pivot(c,hip,chest.a,()=>{
   ink(c,"M-36 -72 Q0 -94 36 -72 L35 -3 L67 31 L32 39 L6 13 L-21 42 L-82 25 L-34 -1Z",grad(c,-30,0,45,0,...cloth))
   ink(c,"M-40 0 L26 -14 L37 0 L-40 11Z",trim)
   ink(c,"M-32 -112 Q-5 -121 26 -104 L22 -73 L-31 -70Z",grad(c,-30,0,34,0,"#562a25","#d38c68","#f9ce96"))
   ink(c,"M-41 -94 Q-21 -109 9 -94 L37 -89 L25 -63 L-38 -78Z",shirt?"#0d3c4b":"#86212d")
  })
  // Counter-rotate the loose hems as the hips sink into a planted step.
  const hem=r.cast?chest.a:0
  torso("panel",sway*.42+m*3+(shirt?6:0)-hem*1.16+drop*.36)
  const lift=r.cast?.follow[2]??0
  torso("flap",sway*.42-m*10-(shirt?7:0)-hem*1.35-drop*.46-lift*.48)
  function sleeve(b,far){
   const {shoulder,elbow,hand}=b
   const A=shoulder.a,B=elbow.a
   limb(c,shoulder,elbow,far?31:36,cloth)
   limb(c,elbow,hand,far?25:30,gloves)
   if(b.depth<1){
    c.save()
    c.translate(elbow.x,elbow.y);c.rotate(B*RAD);c.scale(b.depth,1)
    c.rotate(-B*RAD);c.translate(-elbow.x,-elbow.y)
   }
   if(!far){
    if(shirt){
     cut(1,"upper",shoulder,198,222,1.06,A-139)
     cut(1,"fore",elbow,160,256,.93,B-157)
    }else{
     cut(0,"upper",shoulder,282,230,1.04,A-147)
     cut(0,"fore",elbow,235,260,1.1,B-155)
    }
   }else if(shirt)cut(1,"far",elbow,327,213,.94,B+31)
   else cut(0,"far",elbow,399,233,1,B+6)
   pivot(c,elbow,B,()=>{
    const x=far?26:30
    c.translate(x,0)
    ink(c,"M-6 -16 Q0 -20 7 -16 Q13 0 7 16 Q0 20 -6 16 Q-1 3 -6 -16Z",grad(c,0,-16,0,17,"#805022","#ffe99b","#d68d32","#81431e"),"#44251c",1.7)
   })
   if(b.depth<1)c.restore()
  }
  const right=r.right,left=r.left
  const acrossChest=i===1&&r.cast?.hover&&left.elbow.a < -90
  if(!acrossChest)sleeve(left,true)
  torso("coat")
  if(shirt)torso("sash")
  if(acrossChest)sleeve(left,true)
  sleeve(right,false)
  if(!shirt)torso("plume",sway*.18)
  if(i)pivot(c,headAnchor,head.a,()=>{
   ink(c,"M-57 52Q-50 68 -76 73Q-61 80 -40 75L-46 82Q-14 83 1 71L-14 51Z",grad(c,-41,53,-41,82,"#88679d","#3b253f","#1b1525"),"#26182c",1.8)
  })
  top("head",headAnchor,head.a)
  if(shirt){
   pivot(c,chest,chest.a,()=>{
    ink(c,"M-65 -88Q-51 -101 -23 -99L5 -89L-12 -78Z","#113944","#0a1a27",2)
    ink(c,"M-121 -64Q-102 -81 -78 -77 Q-70 -100 -42 -96 Q-7 -82 45 -88 Q23 -58 -48 -51 Q-87 -58 -121 -64Z",
      grad(c,-70,-96,-76,-48,"#092733","#256575","#0b2a38"),"#100f1d",2.3)
   })
   torso("plume")
   pivot(c,chest,chest.a,()=>{
    const edge=new Path2D("M-82 -85 Q-86 -94 -67 -97 C-28 -99 3 -80 46 -90")
    c.strokeStyle="#0a1a27";c.lineWidth=2.1;c.stroke(edge)
   })
  }
  // Main and off hand have independent equipment sockets, including an empty grip.
  const weapon=slot("main"),focus=slot("off")
  if(hands.main){
   if(weapon&&i&&r.cast?.guard!==undefined){
    // Keep the knuckles upright as the view changes from side to front.
    const g=r.cast.guard,h=right.hand
    // Match the projected width and centre at the edge-on view. Only one
    // set of knuckles and one lightning mark should be visible per frame.
    if(g<.5)cut(1,"wand",h,113-25*g,258,.96-.53*g,h.a+7+g*12)
    else{
     c.save()
     c.translate(h.x,h.y)
     const size=1+.15*(1-g)
     c.scale(size,size)
     stormGlove(c,{x:0,y:0,a:h.a},r.cast.spread)
     c.restore()
    }
   }
   else if(weapon)cut(1,"wand",right.hand,113,258,.96,right.hand.a+7)
   else{
    // One grip-local axis for the ferrules, shaft, crystal and end cap.
    const angle=staffAngle(r)
    pivot(c,right.hand,angle,()=>{
     const wood=grad(c,-6,0,6,0,"#482222","#994235","#d98c52","#863a20","#4c1d20")
     const gold=grad(c,-10,0,10,0,"#80401a","#d78324","#ffeda5","#eda83c","#83371a")
     ink(c,"M-6 -93H6V117H-6Z",wood,"#2a1015",2.6)
     cut(0,"crystal",{x:0,y:-87},141,301,.80,121.1)
     for(const y of [-84,-71,-31,32,99,115]){
      pivot(c,{x:0,y},0,()=>ink(c,"M-8 -5 Q0 -7 8 -5 L9 5 Q0 7 -9 5Z",gold,"#452017",2.1))
     }
     ink(c,"M-7 121H7L0 132Z",gold,"#452017",2)
     c.drawImage(base.grip,928,0,95,97,-24,-27,52,53)
    })
   }
  }else pivot(c,right.hand,right.hand.a,()=>{
   ink(c,"M12 -15 Q-1 -27 -19 -10 Q-31 3 -15 16 Q-4 21 4 11 Q20 5 12 -15Z",grad(c,-15,-14,8,10,"#9e6546","#583226","#2b171a"))
   ink(c,"M-16 7L-12 15M-9 3L-4 14M-1 0L3 9","#3b211c","#28181d",2)
  })
  const open=hands.off?focus:i
  cut(open,i&&r.plain&&open?"castingPalm":"palm",left.hand,open?367:460,open?186:225,open?.83:1,left.hand.a+(open?11:0))
  if(hands.off){
   const float=6*Math.sin(t*2.9+.4)+2*wave
   const socket=r.cast?.hover??left.hand
   const p={x:socket.x+(focus?111:73),y:socket.y+(focus?-74:-66)+float}
   const [dx,dy,roll]=r.cast?.focus??[0,0,0]
   p.x+=dx;p.y+=dy
   const key=r.plain?"plain":"book"
   if(focus)cut(1,key,p,489,101,.81,2*drift+sway*.25+roll)
   else cut(0,key,p,496,154,.97,2.2*drift+sway*.28+roll)
  }
 }
 return {advance,poseFor,paint,origin,hands,swap,get face(){return common.face},set face(v){common.face=v},get travel(){return common.travel},get moving(){return common.moving}}
}
