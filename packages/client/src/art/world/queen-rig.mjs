// G6.131. Articulated queen from the approved animation board and V3 sparring room.
// This module draws the server's frozen targets and travel distance. It never decides hits.
import {QUEEN_MOVES as spec} from "@upclass/shared/data/queen.ts";
export function createQueenRig(image) {
const kit={heightPctOfWarrior:300};
let c,state;
const {sin,cos,PI,abs,min,max,sqrt}=Math,T=PI*2;
const slots=[-1,0,1,2,-1,3,-1,4,-1,-1];
const moves=slots.map(n=>spec[n]);
const peaks=moves.map((m,i)=>m?.windupMs/1000+.75||[1.95,0,0,0,1.5,0,1.8,0,1.05,2][i]);
const clamp=v=>max(0,min(1,v)), s=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)},out=v=>1-(1-clamp(v))**3;
const rnd=i=>{let x=sin(i*398.02+3)*31415.926;return x-Math.floor(x)};
let fx=true,showUI=true,calm=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,clock=0,art={queen:image};
function scope(fn){c.save();fn();c.restore()}
function alpha(v,fn){if(v>0)scope(()=>{c.globalAlpha*=clamp(v);fn()})}
function oval(x,y,r,h,col){if(r<=0||h<=0)return;c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,T);c.fill()}
function stroke(path,col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke(path)}
function line(a,b,x,y,col,w=2){let p=new Path2D;p.moveTo(a,b);p.lineTo(x,y);stroke(p,col,w)}
function circle(x,y,r,col,w=2,h=r){if(r<=0)return;let p=new Path2D;p.ellipse(x,y,r,h,0,0,T);stroke(p,col,w)}
function flare(x,y,r,hex,lum=1){if(r<1||!fx)return;alpha(lum,()=>{c.globalCompositeOperation='lighter';let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hex);g.addColorStop(.32,hex+'70');g.addColorStop(1,hex+'00');oval(x,y,r,r,g)})}
function gem(x,y,r,col){if(r<=0)return;c.fillStyle=col;c.beginPath();c.moveTo(x,y-1.6*r);c.lineTo(x+r*.32,y-r*.3);c.lineTo(x+r,y);c.lineTo(x+r*.32,y+r*.3);c.lineTo(x,y+r*1.6);c.lineTo(x-r*.32,y+r*.3);c.lineTo(x-r,y);c.lineTo(x-r*.32,y-r*.3);c.fill()}
// The queen is a hierarchy of separate joints with a common root at foot contact.
// Attach the original painted sections in texture coordinates. Articulated limbs,
// rear wings and cape fill the surfaces hidden in the standing view.
const parts={};
function attach(name,path){
 const src=art.queen, part=document.createElement('canvas');
 part.width=part.height=640;
 const g=part.getContext('2d');g.scale(.5,.5);g.clip(new Path2D(path));g.drawImage(src,0,0);
 parts[name]=part;
}
function rig(){
 attach('mask','M310 5H947V135L806 141L748 220L718 177L725 232L755 260L717 319L672 312L638 349L601 318L563 310L516 248L538 246L520 167L572 211L504 147L315 136Z');
 attach('torso','M605 314L640 307L662 314L680 354Q710 330 746 360L778 397L753 392L777 435L734 412L690 545L616 512L606 461L549 416L507 412L517 378L463 399L485 365L453 365L516 331L490 307Q555 303 605 345Z');
 attach('abdomen','M594 483L646 495L691 531L714 500L730 536L792 578L756 576L799 645L775 630L797 733L744 673L730 773L701 811L603 913L608 818L576 827L599 707L546 739L562 665L451 720L482 637L410 630L475 598L510 571L481 568L531 544L502 539L591 514Z');
 attach('blade','M64 460L161 290L251 247L362 249L349 296L309 405L305 374L288 484L258 469L235 572L228 729L246 806L160 752L89 662Z');
 attach('wing','M250 118L392 132L445 165L424 123L531 218L522 251L551 286L562 310L485 303L510 327L466 352L363 304L373 265L216 222Z');
}
const tex=id=>c.drawImage(parts[id],0,0,1280,1280);
function pivot(x,y,r,fn){scope(()=>{c.translate(x,y);c.rotate(r);c.translate(-x,-y);fn()})}
function path(d,color,edge='#2e1119',width=7){
 const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(width)stroke(p,edge,width)
}
function grad(x,y,u,v,...stops){const g=c.createLinearGradient(x,y,u,v);stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g}
function plate(x,y,X,Y,r,knee=false){
 const len=Math.hypot(X-x,Y-y);
 scope(()=>{c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x)-PI/2);c.scale(r,len);
 const shape=new Path2D(knee?'M-.78 0Q-1.08 .13 -.64 .49L0 1L.66 .52L.89 .11L.46 -.04Z':'M-.78 0Q-.9 .45 -.64 .92L0 1.12L.78 .92Q.49 .57 .9 0Z');
 c.fillStyle=grad(-1,0,1,0,'#120a16','#462226','#281925','#3a2b37','#604552','#341720','#180c17');c.fill(shape);
 c.clip(shape);
 c.fillStyle=grad(0,0,0,.79,'#fff3bd','#db690a','#7d1a09');
 c.fill(new Path2D('M-.87 -.05L-.67 .33L-.05 .25L-.63 .37L-.36 .81L-1 .31Z'));
 c.fillStyle=grad(0,0,0,.82,'#ffce69','#ff962a','#701402');
 c.fill(new Path2D('M.67 -.08L.7 .17L.21 .34L.61 .25L.32 .67L.89 .29L1 -.02Z'));
 c.fillStyle='#e5c4cc78';c.fill(new Path2D('M.28 .13L.12 .28L.35 .19L.12 .47L.54 .19Z'));
 c.fillStyle='#994127';c.fill(new Path2D('M-.66 .52L-.23 .69L.45 .47L0 .84L-.37 .72Z'));
 c.fillStyle='#eb932e';c.fill(new Path2D('M-.77 0 L-.66 .23 L.46 .1 L.71 .02 L.52 .07 L-.51 .16Z'));
 c.fillStyle='#ffcf72';c.fill(new Path2D('M-.7 0L.23 -.024L.76 .09L.48 .082L.12 .03L-.65 .07Z'));

 })
}
function pose(i,t,d){
 const wind=moves[i]?s(t,.75,peaks[i]-.16):0;
 const strike=s(d,-.15,.04),fade=1-s(d,.24,1.12);
 const w=wind*(1-strike),h=strike*fade;
 const wave=sin(t*3),a=sin(t*2.8+.8);
 const prep=i===0||i===4||i===6?s(d,-1.28,-.12)*(1-strike):0;
 const bloom=(i===0||i===4||i===6)?strike*(1-s(d,.14,1.62)):0;
 const broken=i===8?s(d,-.02,.14)*(1-s(d,4,4.6)):0;
 const dying=i===9?s(t,.13,2.3):0;
 const ultimate=i===7, glide=i===3, slash=i===1||i===2;
 const air=glide?s(d,-.32,.03)*(1-s(d,.35,.55)):0;
 const lift=ultimate?wind*(1-s(d,-.11,.05)):0;
 const drop=155*broken+310*dying+55*prep+40*h+wave*12-110*lift-55*bloom-115*air+(i===0?-240*(1-s(t,.45,1.98)):0);
 const lean=(slash?.15*w-.3*h:0)-.45*air+.2*dying-.1*broken;
 const open=bloom*.51+(i===5?.4*w:0)+lift*.42-prep*.64-broken*.58-dying*.97-air*.91;
 const wings=open+.067*sin(4*t)+(i===5?.3*sin(18*t)*wind*fade:0);
 const brace=i===8?s(t,0,.9)*(1-s(d,0,.08)):0;
 const raise=(ultimate?1.02:glide?.4:.68)*w+(i===4?.36:1.03)*bloom+.75*brace;
 return {a,drop,lean,wings,broken,dying,raise,air,lift,h,w,bloom,prep,brace};
}
function queen(i,t,d,x,y,gait){
 let {a,drop,lean,wings,broken,dying,raise,air,lift,h,w,bloom,prep,brace}=pose(i,t,d);
 if(gait){
  drop+=gait.bob*24;
  lean+=gait.roll*.057+gait.lean*.08;
  wings-=gait.bob*.105;
  a+=gait.roll*.55;
 }
 const unit=125*kit.heightPctOfWarrior/100/1214;
 const opacity=i===0?s(t,.5,1.65):i===9?1-s(d,-.06,.86):1;
 const rise=i===0?240*(1-s(t,.45,1.98)):0;
 alpha(opacity,()=>{
 c.translate(x,y);c.scale(unit,unit);c.translate(-632,-1228);
 c.lineJoin='round';c.lineCap='round';
 const bodyX=640+lean*220;
 // Each pair of feet stays planted while the knee folds to compensate for body height.
 for(const k of [-1,1])for(const near of [false,true]){
   const hip=[bodyX+k*62,700+drop],foot=[640+k*(near?490:300)+air*240,1228-(near?0:45)-rise-lift*76-air*(near?180:120)];
   if(gait){
    const delta=gait.feet[(k>0)===near?0:1];
    foot[0]+=delta.x;foot[1]+=delta.y;
   }
   const L=near?268:196,M=near?535:420;
   const dx=foot[0]-hip[0],dy=foot[1]-hip[1],r=Math.hypot(dx,dy);
   const reach=(r*r+L*L-M*M)/(2*r),bend=sqrt(max(0,L*L-reach*reach));
   const knee=[hip[0]+(dx*reach+k*dy*bend)/r,hip[1]+(dy*reach-k*dx*bend)/r];
   plate(...hip,...knee,near?61:48);
   oval(...knee,near?52:41,near?56:42,'#251122');
   plate(...knee,...foot,near?57:38,true)
 }
 c.translate(bodyX-640,drop);
 pivot(640,556,lean,()=>{
  for(const k of [-1,1])scope(()=>{
   c.translate(640,425);c.scale(-k,1);c.rotate(wings);c.translate(-640,-425);
   path('M635 425 Q498 260 189 378 L331 398 Q295 462 266 582 Q358 481 400 505 L373 603 Q437 515 558 496 L535 568Z',grad(340,323,461,572,'#84182f','#f04a20','#ffb332'));
   pivot(617,396,-.62,()=>tex('wing'));
   for(let i=0;i<5;i++)line(605,426,310+i*51,460+i*24,'#ffbe535e',4);
   path('M645 416 Q560 248 266 145 L344 230 L305 224 L395 308 L368 304 Q427 362 645 416',grad(386,170,466,379,'#ffab14','#a9092a','#ff5e18'));
   tex('wing')
  });
  pivot(648,540,a*.06-lean*.58,()=>{
   path('M618 558L469 605 L510 621 L227 862 L343 826 L301 943 L544 802 L502 997 L640 921 L722 985 L701 898 L937 949 L856 853 L995 924 L747 611Z',grad(650,621,606,964,'#350f22','#91202b','#54111c'));
   for(const k of [-1,1])scope(()=>{
    c.translate(640,521);c.scale(k,1);c.rotate(.05*sin(t*4));c.translate(-640,-521);
    path('M646 597Q571 669 281 870L412 829L344 913L541 827L468 961L649 855',grad(459,650,590,946,'#350f22','#c5381b','#591020'),'#4f1313',3);
    for(let n=0;n<4;n++)line(625,662,356+n*48,834+n*19,'#f6802959',5)
   });
   tex('abdomen');
  });
  for(const k of [-1,1])scope(()=>{
   c.translate(640,0);c.scale(-k,1);c.translate(-640,0);
   const lead=i===1&&k>0?.16:1;
   const swing=(i===2?1.1:i===1?.95:.40)*h*lead;
   const up=raise*lead+(gait?k*gait.roll*.24:0)-(i===2?.63*w:i===8?.53*brace:0)-swing-.6*broken-.84*dying-.38*prep;
   pivot(550,390,up*.96-air*1.3,()=>{
     plate(546,390,436,515,52);
     pivot(436,515,a*.07+.65*raise-(i===2?.30*w:i===8?.25*brace:0)-.15*swing+.6*air,()=>{
       plate(436,515,329,326,58);
       oval(333,330,41,50,'#321c24');
       pivot(329,326,-up*.31+.68*raise-1.14*swing+.02*k+.065*a-(i===2?1.99*w:i===8?1.78*brace:0),()=>tex('blade'))
     })
   })
  });
  tex('torso');
  pivot(639,340,.034*a-lean*.4+.17*broken+.36*dying,()=>{
    tex('mask');
    if(fx)for(const eye of [603,669])flare(eye,281,40+30*lift,'#ff4d0c',.39+lift*.41);
  });
  if(fx)flare(675,396,65+75*bloom+90*lift,'#ffbb28',.26+lift*.42);
 })
 })
}
const palette=['#f94815','#ffb718','#ed2a19','#ffda4a','#ff8529'];
const leafShape=new Path2D('M0 -1L.21 -.47L.46 -.6L.33 -.09L.82 -.44L.76 -.12L1 -.08L.46 .32L.59 .51L.08 .47L0 .9L-.08 .47L-.59 .51L-.46 .32L-1 -.08L-.76 -.12L-.82 -.44L-.33 -.09L-.46 -.6L-.21 -.47Z');
function maple(x,y,r,turn,col){
 scope(()=>{c.translate(x,y);c.rotate(turn);c.scale(r,r);c.fillStyle=col;c.fill(leafShape);stroke(leafShape,'#ffcf6980',.07);line(0,-.8,0,.78,'#84311f',.055)})
}
function debris(x,y,d,r,count,type='leaf'){
 if(!fx||d<0)return;
 for(let j=0;j<count;j++){
   const angle=rnd(j+469)*T,life=.55+rnd(j+141)*1.18,u=d/life;
   if(u>1)continue;
   const dist=(.21+.78*rnd(j+71))*r*(1-(1-u)**2);
   const px=x+cos(angle)*dist,py=y+sin(angle)*dist*.32-(.35+rnd(j+931))*r*2*u*(1-u)+u*u*r*.38;
   const a=(angle+u*9),size=5+10*rnd(j+12);
   alpha((1-u**3),()=>{
     if(type==='shard'){
       scope(()=>{c.translate(px,py);c.rotate(a);c.scale(size,size);
        path('M-1 -1.6L.8 -.4L.52 1.4L-.6 .6Z',grad(0,-1,0,1,'#fff','#77deff','#2e72bc'),'#dffaff',.09)})
     }else if(j%3===0)gem(px,py,size*.53,'#fff2a3');
     else maple(px,py,size,a,palette[j%5]);
   })
 }
}
function sun(x,y,t,R,energy,full){
 alpha(energy,()=>scope(()=>{
   c.translate(x,y);c.rotate(t*.34);
   const gold='#ffce60';
   flare(0,0,R*1.42,'#e04b09',.6);
   circle(0,0,R,gold,2);circle(0,0,R*.9,'#f78026',4);
   for(let k=0;k<48;k++){
    c.rotate(T/48);
    line(R*.9,0,R*(k%4?.955:1.03),0,'#ffe790',k%4?1.5:3);
    if(k%4===0){
     const h=R*(1.21+sin(2*t)*.05);
     path('M'+(R-6)+' -8L'+h+' 0L'+(R-6)+' 8L'+(R-19)+' 0Z','#e4510b','#ffda62',2);
    }
   }
   if(full){
     oval(0,0,R*.72,R*.72,'#24101d');circle(0,0,R*.73,'#ffef9b',5);
     for(let j=0;j<9;j++)gem(cos(j*T/9)*R*.8,sin(j*T/9)*R*.8,5,'#ffffbb');
   }
 }))
}
function ring(x,y,d,R,col){
 if(d<0||d>.64)return;
 alpha((1-d/.64)**1.6,()=>{const r=R*out(d/.64);
  circle(x,y,r,col,9,r*.44);circle(x,y,r*.86,'#fff1b7',2,r*.38)})
}
function area(m){
 const p=new Path2D();
 if(m.id==='hook'){
   const a=m.angleDeg*PI/360;
   p.moveTo(0,0);p.arc(0,0,m.reach,PI-a,PI+a);p.closePath()
 }else if(m.id==='cross'){
   for(const v of m.anglesDeg){
    const rect=new Path2D();rect.rect(-m.length/2,-m.width/2,m.length,m.width);
    p.addPath(rect,new DOMMatrix().translate(-m.centerDistance,0).rotate(v))
   }
 }else if(m.id==='glide')p.rect(-m.reach,-m.width/2,m.reach,m.width);
 else if(m.id==='leaves')p.arc(-230,60,m.radius,0,T);
 else for(const axis of m.axesDeg){
   const a=axis*PI/180,l=m.sectorDeg*PI/360;
   p.moveTo(m.innerRadius*cos(a-l),m.innerRadius*sin(a-l));
   p.arc(0,0,m.outerRadius,a-l,a+l);
   p.arc(0,0,m.innerRadius,a+l,a-l,true);p.closePath()
 }
 return p
}
const areas=moves.map(m=>m&&area(m));
function arc(x,y,r,from,to,width){
 const p=new Path2D();
 p.arc(x,y,r,from,to);p.arc(x,y,r-width,to,from,true);p.closePath();
 c.fillStyle=grad(x-r,y,x+r,y,'#ff6b0000','#ff531c','#ffeda3','#ff741000');c.fill(p);
 const edge=new Path2D();edge.arc(x,y,r,from,to);stroke(edge,'#fff5b6',3)
}
function stripe(x,y,len,angle,d){
 if(d<-.09||d>.53)return;
 alpha(1-s(d,.07,.53),()=>scope(()=>{
  c.translate(x,y);c.rotate(angle);
  const r=len*.5,u=out((d+.09)/.21);
  c.beginPath();c.rect(-r-40,-90,u*(len+80),180);c.clip();
  for (const [height,color] of [[43,'#f428123d'],[27,'#ff4014a8'],[13,'#ffb014'],[5,'#fffbd0']]){
    const p=new Path2D();p.moveTo(-r-17,0);p.lineTo(0,-height);p.lineTo(r+17,0);p.lineTo(0,height);p.closePath();
    c.fillStyle=color;c.fill(p)
  }
 }))
}
function behind(i,t,d,x){
 if(!fx)return;
 if(i===0){
  const u=s(t,0,1.96);
  sun(0,-35,t,150,u*(1-s(d,.07,.91)),false);
  for(let j=0;j<78;j++){
    const r=35+(1-u)*490, a=j*2.41+t*(1.1+rnd(j));
    alpha(s(t,.01,.4)*(1-s(d,-.18,.45)),()=>maple(r*cos(a),r*sin(a)*.38-u*305*rnd(j),10+9*rnd(j+42),a,palette[j%5]))
  }
 }
 if([0,4,6,7].includes(i)){
   const ult=i===7;
   const charge=s(t,.1,peaks[i])*(1-s(d,.21,1.27));
   if(ult||i===6)sun(0,-238,t,135+22*charge,charge,true);
   if(ult||i===0){
     // A line of light travels from the physical gnomon to the queen.
     const u=clamp(t/1.2);
     alpha(.66*(1-s(d,0,.6)),()=>{
      line(-685,-187,-685*(1-u),-187-45*u,'#ffcb5290',5);
      flare(-685,-187,115,'#ff961c',charge);
      for(let j=0;j<17;j++){const v=(u+.035*j)%1;gem(-685*(1-v),-187-45*v,3+2*sin(j+t*6),'#ffde72')}
     })
   }
   if(i===4||i===6){
    const r=185+18*sin(t*3);
    for(let j=0;j<(i===4?2:3);j++)circle(0,-55-60*j,r-13*j,i===4?'#ffa12e':'#ff6338',max(.01,3*charge),39);
   }
   const n=ult?36:16;
   for(let j=0;j<n;j++){
    const u=(t*.57+rnd(j+127))%1,theta=j*2.4+t;
    alpha(charge*sin(u*PI),()=>maple(cos(theta)*(170+u*77),sin(theta)*64-u*343,7+11*rnd(j),u*6+j,palette[j%5]))
   }
 }
 if(i===3&&d>=0&&d<.8){
  for(let j=1;j<=3;j++)alpha(.18*(1-s(d,.22,.74)),()=>queen(i,t,d,x+52*j,-5*j));
  for(let j=0;j<23;j++)line(x-22, -30-j*10, x+110+130*rnd(j),-10-j*11,'#ffce7457',3)
 }
}
function contact(i,t,d,x){
 if(!fx)return;
 if(i===1){
  alpha(s(d,-.15,.03)*(1-s(d,.07,.42)),()=>arc(-25,-38,156,PI-.97,PI-.97+2*s(d,-.14,.12),28));
  debris(-142,-22,d,94,14);
 }
 if(i===2){
  for(const a of [-PI/4,PI/4])stripe(-210,0,440,PI+a,d);
  debris(-210,0,d,151,30);flare(-210,0,129,'#ff7924',1-s(abs(d),0,.45))
 }
 if(i===3){
  stripe(-230,0,455,PI,d-.18);ring(-460,0,d-.45,153,'#ff9836');debris(-460,0,d-.45,145,30)
 }
 if(i===5){
   if(d<0)alpha(s(t,.75,1.02),()=>maple(-230,60-170*(1-s(t,.75,peaks[i])),28,t*4,'#ff9719'));
   ring(-230,60,d,150,'#ff9f3c');debris(-230,60,d,167,44);
   if(d>=0)for(let j=0;j<9;j++){
     const a=j*2.4;alpha(1-s(d,.1,.56),()=>{
       const x=-230+sin(a)*66,y=49+cos(a)*51;
       const r=38+82*rnd(j);
       scope(()=>{c.translate(x,y);c.scale(.85,r/100);path("M-20 0Q-25 -34 0 -100Q-2 -50 20 -33Q25 -14 0 0Z",grad(0,-96,0,0,'#ff2a0600','#ff5410da','#ffe75a'),'#ffd84a38',1)});
       flare(x,y,39,'#fc7012',.5)
   })
   }
 }
 if(i===7){
   const blast=1-s(d,.11,.94);
   if(d>=0)for(const k of [-1,1]){
    for(let j=0;j<21;j++){
      const a=(j-10)*.091,r=122+rnd(j+25)*132,px=k*r*cos(a),py=r*sin(a);
      const z=(70+200*rnd(j+116))*out(d/.23);
      alpha(blast,()=>{
        const beam=grad(px,py,px,py-z-1,'#fffbbb','#ff9d1caa','#fb2f0700');
        path('M'+(px-13)+' '+py+'l13 '+(-z)+'l13 '+z+'Z',beam,null,0);
        flare(px,py,51,'#ff740c',.6);gem(px,py-z*.67,7,'#fff9c8');
      })
    }
    alpha(blast,()=>{const a=k===1?0:PI;arc(0,0,264,a-.96,a+.96,24);arc(0,0,140,a-.96,a+.96,12)});
    debris(k*185,0,d,240,46);
    stripe(k*201,-120,268,k*.98,d-.03);
   }
   if(d>=0)alpha(blast,()=>{ring(0,0,d,420,'#ffc65d');flare(0,-155,198,'#ff7b19',.49)});
 }
 if([0,4,6].includes(i)){
   ring(0,0,d,291,'#ffd95d');ring(0,0,d-.18,248,'#ff7939');
   debris(0,-95,d,260,49);
   flare(0,-208,207,'#ffaf2f',.7*(1-s(abs(d),0,.54)))
 }
 if(i===4){
  for(let j=0;j<22;j++){
    const a=j*2.41+t*3.5;
    const u=(j/22+t*.55)%1;
    alpha(s(t,.1,.63)*(1-s(d,.1,.91)),()=>maple(175*cos(a),-u*244+43*sin(a),12+u*11,a,palette[j%5]))
  }
 }
 if(i===8){
   if(d<0){
    alpha(s(t,.13,.88),()=>{circle(0,-166,183,'#8eebffb5',4,187);
      for(let j=-2;j<=2;j++)line(j*55,-205,j*39+15,-95,'#cefcff',2)})
   }
   stripe(-90,-114,221,-.42,d);debris(0,-128,d,280,48,'shard');ring(0,0,d,232,'#74dfff');
   if(d>=0&&d<4)for(let j=0;j<5;j++){const a=t*3+j*T/5;gem(cos(a)*83,-306+sin(a)*17,9,'#ffed89')}
 }
 if(i===9){
   if(d>.24)alpha(s(d,.24,.87),()=>{const u=s(d,.24,2.77);flare(0,-205+205*u,55,'#ff9a22',.65);maple(41*sin(2*PI*u),-205+205*u,21,u*4,'#fb5b1f')});
   if(d<0)for(let j=0;j<16;j++){
    const a=T*j/16,r=s(t,.33,2)*245;line(0,-146,cos(a)*r,-146+sin(a)*r,'#ffb8409c',3)
   }
   flare(0,-152,248,'#ff9d26',1-s(abs(d),0,.74));ring(0,0,d,357,'#ffdb6a');
   debris(0,-145,d,347,92);
   if(d>=0)for(let j=0;j<39;j++){
    const u=clamp((d-.18*rnd(j))/2.42);
    alpha((1-s(d,2.45,3))*sin(u*PI*.91),()=>maple((rnd(j+11)-.5)*670*u+sin(j+u*8)*37,-153+u*u*241-180*sin(u*PI)*rnd(j),8+9*rnd(j+400),j+u*5,palette[j%5]))
   }
 }
}

// Ground anchors are recorded in world coordinates. The two diagonal pairs
// alternate stance and swing, each step advances by distance, not frame count.
let footprints;
function stridePose(b,t){
 const unit=125*kit.heightPctOfWarrior/100/1214;
 const weight=1-s(t-b.stepAt,30,225);
 const period=96,cycle=b.stride/period;
 if(!weight||!footprints||footprints.last>t){
  footprints={pairs:[],last:t};
  if(!weight)return;
 }
 footprints.last=t;
 const feet=[];
 for(let n=0;n<2;n++){
  const phase=(cycle+n*.5)%1;
  let f=footprints.pairs[n];
  if(!f)f=footprints.pairs[n]={x:b.x,y:b.y};
  const lift=phase<.45;
  if(lift&&!f.up){
   f.start={x:f.x,y:f.y};
   f.land={x:b.x+b.dx*period*(.45-phase+.275),y:b.y+b.dy*period*(.45-phase+.275)};
   f.begin=phase;
  }
  if(lift){
   const u=s(phase,f.begin,.45);
   f.x=f.start.x+(f.land.x-f.start.x)*u;
   f.y=f.start.y+(f.land.y-f.start.y)*u;
  }else if(f.up){
   Object.assign(f,f.land);f.down=t;
  }
  f.up=lift;
  const h=lift?sin(PI*phase/.45)*34:0;
  feet.push({x:(f.x-b.x)*weight/unit,y:(f.y-b.y-h)*weight/unit});
  for(const k of [-1,1]){
   const near=(k>0)===(n===0),x=b.x+unit*(8+k*(near?490:300))+feet[n].x*unit;
   const y=f.y-unit*(near?0:45);
   oval(x,y,16-h*.22,4,'#1c120e55');
   const age=(t-f.down)/220;
   if(age>=0&&age<1&&!calm)alpha((1-age)*weight,()=>{
    circle(x,y,7+age*22,'#ffdf94aa',2,3+age*6);
    for(let j=0;j<3;j++)maple(x+(j-1)*age*29,y-15*sin(age*PI),4,age*T+j,palette[j]);
   });
  }
 }
 return {feet,roll:sin(cycle*T)*weight,bob:cos((cycle-.45)*T*2)*weight,lean:b.dx*weight};
}

// Bake the diffuse ground light once per footprint. All distances here are
// world units, including the obstacle-clipped end of the dash.
let glowTile;
function footprint(i,length){
 const m=moves[i],key=i===3?i+':'+length:i;
 if(glowTile?.key===key)return glowTile;
 const tile=document.createElement('canvas');
 const left=i===3?-length-40:i===2?-600:-420,top=i===3?-120:-420;
 tile.width=i===3?length+80:i===2?700:840;
 tile.height=i===3?240:840;
 const g=tile.getContext('2d');
 g.translate(-left,-top);g.lineJoin='round';g.lineCap='round';
 let shape=areas[i];
 if(i===2||i===3){
  shape=new Path2D();
  if(i===3)shape.roundRect(-length,-m.width/2,length,m.width,Math.min(26,length/2));
  else for(const deg of m.anglesDeg){
   const band=new Path2D();
   band.roundRect(-m.length/2,-m.width/2,m.length,m.width,22);
   shape.addPath(band,new DOMMatrix().translate(-m.centerDistance,0).rotate(deg));
  }
 }
 // Soften the boundary without darkening the terrain inside.
 const halo=(blur,width,color)=>{
  g.filter='blur('+blur+'px)';g.strokeStyle=color;g.lineWidth=width;g.stroke(shape);
 };
 g.filter='blur(6px)';g.fillStyle='#ff99432d';g.fill(shape);
 halo(10,17,'#fc742842');halo(4,7,'#ffb45888');halo(1.35,2.6,'#fff0bcca');
 g.filter='none';
 return glowTile={key,tile,left,top};
}
function traceV3(i,age,d,cast){
 const m=moves[i],u=clamp(age*1000/m.windupMs);
 const tail=i===3?m.dashMs/1000:0;
 if(d>tail+.21)return;
 const {tile,left,top}=footprint(i,cast.length);
 const opacity=(.7+.3*u)*(1-s(d,tail,tail+.21));
 alpha(opacity,()=>c.drawImage(tile,left,top));
 if(i===3){
  const len=cast.length;
  const charge=len*u,front=-(cast.traveled||0);
  alpha(opacity,()=>scope(()=>{
   c.lineCap='round';c.lineJoin='round';
   const start=-charge;
   if(front-start>1){
    const glow=grad(start,0,front,0,'#fff2acba','#ffc04f61','#ff983c12');
    for(const [width,a] of [[49,.16],[23,.26],[6,.66]]){
     alpha(a,()=>line(front,0,start,0,glow,width));
    }
   }
   // The end marker stays visible from frame one. The charge fills to it.
   flare(-len,0,42,'#ffb331',.25+.28*u);
   circle(-len,0,16-5*u,'#ffefbcbb',2);
   for(let x=38;x<len-18;x+=55){
    const bright=x<=charge&&x>=-front;
    const path=new Path2D();
    path.moveTo(-x+8,-10);path.quadraticCurveTo(-x-12,0,-x+8,10);
    stroke(path,bright?'#ffedafcf':'#ffce8766',bright?4:3);
   }
   if(d<0){
    flare(start,0,40,'#ffcb62',.6);
    const tip=new Path2D();
    tip.moveTo(start+13,-14);tip.quadraticCurveTo(start-10,0,start+13,14);
    stroke(tip,'#fff5cce0',4);
   }
  }));
 }
 if(i===7&&d<0)scope(()=>{
  c.shadowBlur=8;c.shadowColor='#5effdf';c.lineCap='round';
  circle(0,0,m.innerRadius-9,'#9effe2b8',3);
  for(const k of [1,-1]){
   const r=m.innerRadius+(m.outerRadius-m.innerRadius)*u;
   line(k*m.innerRadius,0,k*r,0,'#ffdf9488',3);gem(k*r,0,8,'#fff9d9');
  }
 });
}
function chargeAura(cast,b,age,d){
 if(d>=0||!fx)return;
 const u=clamp(age*1000/moves[3].windupMs);
 const pull=s(u,0,.8);
 scope(()=>{
  c.translate(b.x,b.y-145);
  flare(0,0,82+58*u,'#ffa52e',.16+.4*pull);
  if(calm)return;
  for(let j=0;j<22;j++){
   const progress=(age*1.65+rnd(j))%1;
   const a=j*2.4+u*.55,dist=18+190*(1-progress)**2;
   alpha(pull*sin(progress*PI),()=>{
    const x=cos(a)*dist,y=sin(a)*dist*.7;
    line(x,y,x*1.28,y*1.28,'#ffdf9090',3);
    maple(x,y,4+rnd(j+31)*7,a+age*3,palette[j%5]);
   });
  }
 });
}
function rushImpact(cast,d){
 const seconds=moves[3].dashMs/1000,len=cast.length;
 const x=-(cast.traveled||0);
 alpha(1-s(d,seconds,seconds+.36),()=>scope(()=>{
  c.lineCap='round';
  const tail=min(0,x+245);
  const beam=grad(x,0,tail+1,0,'#fff2bcdb','#ffad4399','#ff781000');
  for(let j=-2;j<=2;j++){
   const y=j*25;
   line(x,y,tail,y,beam,j?5:12);
   if(!calm)flare(x,y,38,'#ffac31',.32);
  }
 }));
 if(cast.traveled===len){
  ring(-len,0,d-seconds,124,'#ffca62');debris(-len,0,d-seconds,127,28);
 }
}
function slashLight(m,d){
 const u=out(d/.16);
 alpha(1-s(d,.08,.5),()=>scope(()=>{
  c.translate(-m.centerDistance,0);c.lineCap='round';
  for(const a of m.anglesDeg)scope(()=>{
   c.rotate(a*PI/180);
   const x=-m.length/2,end=x+m.length*u;
   const beam=grad(x,0,end+1,0,'#ff8e3910','#ffac5dcb','#fff6ddd9','#ffad489b','#ff973216');
   for(const [width,a] of [[m.width*.74,.18],[34,.44],[11,.9],[4,1]])alpha(a,()=>line(x,0,end,0,beam,width));
  });
 }));
}
function impactV3(i,t,d){
 const m=moves[i];
 if(!m)return contact(i,t,d,0);
 if(i===5){
  scope(()=>{c.translate(-230,60);c.scale(m.radius/96,m.radius/96);c.translate(230,-60);contact(i,t,d,0)});
  return;
 }
 if(d<0||d>1.4)return;
 if(i===3)return rushImpact(state.cast,d);

 if(i===1){
  const a=m.angleDeg*PI/360;
  alpha(1-s(d,.09,.4),()=>{
   const end=PI-a+2*a*out(d/.13);
   for(const r of [m.reach,m.reach-38])softArc(0,0,r,PI-a,end,r===m.reach?32:9);
  });
  debris(-m.reach*.75,0,d,95,22);
 }else if(i===2){
  slashLight(m,d);
  debris(-m.centerDistance,0,d,170,28);flare(-m.centerDistance,0,111,'#ff9d2d',.68*(1-s(d,0,.45)));
 }else if(i===7){
  const spread=m.sectorDeg*PI/360;
  alpha(1-s(d,.12,.86),()=>{
   for(const a of [0,PI]){
    for(let j=0;j<27;j++){
     const angle=a+spread*(j/14-1),r=m.innerRadius+10+rnd(j+17)*(m.outerRadius-m.innerRadius-20);
     const x=r*cos(angle),y=r*sin(angle),height=(90+165*rnd(j+103))*out(d/.19);
     const beam=grad(x,y,x,y-height-1,'#fff9b4','#ff9725aa','#fb2f0700');
     path('M'+(x-13)+' '+y+'l13 '+(-height)+'l13 '+height+'Z',beam,null,0);
     flare(x,y,44,'#ff790c',.45);gem(x,y-height*.72,7,'#fff9c8');
    }
    softArc(0,0,m.outerRadius,a-spread,a+spread,23);
    softArc(0,0,m.innerRadius+12,a-spread,a+spread,12);
   }
   ring(0,0,d,m.outerRadius+75,'#ffdb68');flare(0,-150,171,'#ff9e26',.46);
  });
  for(const k of [-1,1])debris(k*227,0,d,211,40);
 }
}
function softArc(x,y,r,start,end,width){
 const curve=new Path2D();
 curve.arc(x,y,r-width*.5,start,end);
 scope(()=>{
  c.lineCap='round';c.shadowColor='#ff9b30aa';c.shadowBlur=9;
  stroke(curve,'#ff92274d',width*1.24);stroke(curve,'#ffae4f88',width*.72);
  stroke(curve,'#fff3b5cd',max(2,width*.23));
 });
}
rig();
return function draw(ctx,b,t,scene,cast,faceRight,kick) {
 c=ctx;state={cast};clock=t/1000;
 const i=cast?.i??scene?.i??1;
 const age=(t-(cast?.start??scene?.start??0))/1000;
 const d=cast?(t-cast.at)/1000:scene?age-(i===8?0:peaks[i]):4;
 const local=cast?d+peaks[i]:scene?age:t/1000;
 const atBoss=fn=>scope(()=>{c.translate(b.x,b.y);fn()});
 const targeted=fn=>{
   if(i===5){
     for(const mark of cast.marks)scope(()=>{c.translate(mark.x+230,mark.y-60);fn()});
   }else scope(()=>{
     if(!cast)c.translate(b.x,b.y);
     else {c.translate(cast.x,cast.y);c.rotate(cast.a-PI)}
     fn();
   });
 };
 if(i!==3)atBoss(()=>behind(i,local,d,0));
 if(cast)targeted(()=>traceV3(i,age,d,cast));
 if(i===3)chargeAura(cast,b,age,d);
 const gait=stridePose(b,t);
 atBoss(()=>{
   const mirror=(cast?cos(cast.a)>0:faceRight)?-1:1;
   c.scale(mirror,1);
   const pull=i===3&&d<0?s(age,0,1.15)*(1-s(d,-.15,0)):0;
   const drawX=kick-(pull?cos(cast.a)*20*pull:0);
   const drawY=pull?(12-20*sin(cast.a))*pull:0;
   queen(i,local,d,drawX*mirror,drawY,gait);
 });
 if(cast||scene)targeted(()=>impactV3(i,local,d));
};
}
