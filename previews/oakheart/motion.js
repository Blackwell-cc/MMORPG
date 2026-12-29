"use strict";
const $=id=>document.getElementById(id), screenCanvas=document.querySelector("canvas");
const c=screenCanvas.getContext("2d"), {PI,sin,cos,abs,max,min,pow}=Math, tau=2*PI;
const sat=x=>min(1,max(0,x)), smooth=x=>sat(x)**2*(3-2*sat(x));
const art={}, shield=boss.combat.shield;
const seq=[
 {name:"ตื่นจากรากโอ๊ก",type:"ปรากฏตัว",length:2400,tip:"ใบโอ๊กลอยขึ้นก่อนที่ราชันจะโผล่พ้นพื้น"},
 {name:"หายใจเฝ้าถิ่น",type:"ยืน",length:2000,tip:"แกนวุ้นเต้นช้า ๆ ยอดใบไม้ไหวตามน้ำหนักตัว"},
 {name:"กระโดดไล่ล่า",type:"เคลื่อนที่",length:2100,tip:"หดตัวแล้วกระโดด ทิ้งระลอกน้ำทุกครั้งที่ลงพื้น"},
 ...boss.moves.map((m,i)=>({...m,type:["โจมตีปกติ","สกิล 01","สกิล 02","สกิล 03"][i],
 length:400+m.windupMs+m.recoveryMs+400,tip:["เดินอ้อมหลังเพื่อหลบกรวยด้านหน้า","ถอยออกจากวงรากไม้ แล้วกลับเข้าโจมตี","ล็อกแนวที่คนไกล หลบออกด้านข้าง","HP ≤ 40% แยกกลุ่มเมื่อวงใต้เท้าสว่าง"][i]})),
 {name:"สะบัดรับแรง",type:"โดนโจมตี",length:1350,tip:"วุ้นสะเทือนสั้น ๆ เกราะยังไม่แตก จึงไม่หยุดท่าโจมตี"},
 {name:"เกราะแตก",type:"BREAK",length:shield.stunMs+850,tip:"หยุดท่าที่กำลังง้าง เปิดช่องโจมตีแรงขึ้น 35% นาน 4 วิ"},
 {name:"แตกตัวคืนสู่ป่า",type:"พ่ายแพ้",length:3200,tip:"ตัวอย่างรางวัลเมื่อสุ่มได้จี้ พร้อมเศษแกนที่รับทุกครั้ง"}
];
const rate=x=>x.toLocaleString("en-US",{maximumFractionDigits:2});
let index=0,time=0,loop=false,speed=1,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches,playing=!reduced;
const at=(x,y,fn,angle=0,sx=1,sy=sx)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);fn();c.restore()};
function opacity(a,fn){if(a<=0)return;c.save();c.globalAlpha*=sat(a);fn();c.restore()}
function oval(x,y,w,h,col,edge,width=2){
  c.beginPath();c.ellipse(x,y,max(0,w),max(0,h),0,0,tau);
  if(col){c.fillStyle=col;c.fill()} if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function path(d,col,edge,width=2){
  const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
}
function glow(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,"transparent");oval(x,y,r,r,g)}
function stamp(key,x,y,w,h=w*art[key].height/art[key].width){c.drawImage(art[key],x-w/2,y-h,w,h)}
function label(txt,x,y,size,col,align="center",border=0){
  c.textAlign=align;c.font="bold "+size+"px 'Leelawadee UI',Tahoma,sans-serif";c.fillStyle=col;
  if(border){c.strokeStyle="#112321";c.lineWidth=border;c.strokeText(txt,x,y)} c.fillText(txt,x,y)
}
function layer(w,h){const el=document.createElement("canvas");el.width=w;el.height=h;return el}
// Regions of the approved sheet, in source coordinates. Each joint is drawn independently.
function pieces(){
 const masks={
   shell:"M137 540L144 345L242 262L369 252L398 228L494 245L568 262L683 322L724 530L717 610L158 614Z",
   chest:"M842 581L884 514L896 483L944 460L960 414L895 410L940 336L971 286L923 151L1145 74L1311 90L1364 222L1277 275L1259 351L1264 410L1293 492L1294 539L1338 606L849 622Z",
   left:"M736 481L732 355L795 296L839 286L890 308L928 355L895 406Q894 418 919 415Q953 398 952 457Q942 496 849 503L759 525Z",
   right:"M1263 377L1258 327L1321 288L1374 291L1434 334L1439 436L1381 488L1314 498L1264 471L1244 394L1283 418Z",
   twig:"M300 120H589V234L432 247L409 276L370 289L372 236L319 253Z",
   broken:"M1468 556L1501 404L1758 241L1843 174L2037 181L2022 286L2028 357L2150 496L2153 570L2050 589L2020 579L2016 608L1926 628L1891 587L1765 586L1743 605L1611 611L1542 572Z",
   warrior:"M14 410H133V602H14Z"
 };
 const bounds={shell:[137,226,590,390],chest:[842,74,532,548],left:[732,273,222,252],right:[1244,272,195,230],twig:[300,120,289,171],broken:[1465,170,692,460],warrior:[14,410,119,192]};
 for(const [key,d] of Object.entries(masks)){
   const [x,y,w,h]=bounds[key],a=layer(w,h),ctx=a.getContext("2d",{willReadFrequently:true});
   ctx.translate(-x,-y);ctx.clip(new Path2D(d));ctx.drawImage(art.concept,0,0);
   const img=ctx.getImageData(0,0,w,h),px=img.data;
   // Key the connected paper and cast shadow, preserving isolated white highlights.
   const seen=new Uint8Array(w*h),q=[];
   function visit(i){
     if(seen[i])return;seen[i]=1;
     const j=i*4,R=px[j],G=px[j+1],B=px[j+2];
     if(!px[j+3]||(R>173&&G>141&&B>118&&R-B<81&&R>=G-4)){
       px[j+3]=0;q.push(i)
     }
   }
   for(let j=0;j<w;j++){visit(j);visit(w*(h-1)+j)}
   for(let j=0;j<h;j++){visit(j*w);visit(j*w+w-1)}
   while(q.length){const i=q.pop();if(i%w)visit(i-1);if(i%w!==w-1)visit(i+1);if(i>=w)visit(i-w);if(i<w*h-w)visit(i+w)}
   ctx.putImageData(img,0,0);art[key]=a;
 }
}
let backdrop;
function meadow(){
 backdrop=layer(1280,720);const g=backdrop.getContext("2d");
 g.drawImage(art.floor,256,398,383,215,0,0,1280,720);
 g.fillStyle="#092a24a8";g.fillRect(0,0,1280,720);
 const light=g.createRadialGradient(640,355,12,640,350,740);light.addColorStop(0,"#f1e4813a");light.addColorStop(.57,"#85c37812");light.addColorStop(1,"#011715b0");g.fillStyle=light;g.fillRect(0,0,1280,720);
 for(const [k,x,y,w] of [
  ["oak",110,265,422],["rock",285,191,181],["bush",397,142,160],["fern",240,221,128],["oak",1150,245,382],["rock",1261,373,177],["stump",1018,212,165],["daisy",921,201,117],["iris",94,380,102],["bush",1210,710,263],["fern",1100,718,214],["rock",100,767,270],["fern",22,620,224],["daisy",249,683,112],["iris",1018,718,106]]){
   const a=art[k],h=w*a.height/a.width;
   g.drawImage(a,x-w/2,y-h,w,h)
 }
 const shade=g.createLinearGradient(0,0,0,720);for(const [t,col] of [[0,"#061d1bf7"],[.22,"#061d1b12"],[.72,"#061d1b00"],[1,"#041916fc"]])shade.addColorStop(t,col);
 g.fillStyle=shade;g.fillRect(0,0,1280,720);
}
function star(x,y,r,col="#fff8aa"){
 at(x,y,()=>path("M0 -1Q.08 -.1 .84 0Q.1 .06 0 1Q-.1 .06 -.84 0Q-.08 -.1 0 -1",col),0,r)
}
function ring(x,y,r,p,color="#99ffee"){
 opacity(1-sat(p),()=>oval(x,y,r*(.3+.7*p),r*(.14+.32*p),null,color,5-3*p))
}
function particles(x,y,p,n,r,kind){
 if(p<0||p>1)return;
 if(reduced)n=Math.ceil(n/3);
 for(let i=0;i<n;i++){
   const a=i*2.4, f=.58+.4*sin(17*i+1)**2,v=.75+.5*cos(11*i)**2;
   const radius=kind==="leaf"?.45+.55*p:p;
   const xx=x+cos(a)*radius*r*f,yy=y+sin(a)*radius*r*.48-4*p*(1-p)*r*(.3+.46*sin(i+1)**2);
   opacity(sat(4-4*p),()=>at(xx,yy,()=>{
    if(kind==="wood"&&i%2===0)path("M-9 -11L9 -15L13 3L-6 16Z","#a9552b","#432314",3),path("M-9 -11L9 -15L2 -6L-6 16Z","#ffcc70");
    else if(kind==="leaf")path("M-13 0Q0 -17 13 0Q0 18 -13 0","#cade4a","#33401d",2);
    else {oval(0,0,5,11,"#2ad4e4","#c4ffff",2);oval(-1,-3,2,4,"white")}
   },a+p*5,v*(1-p*.6)))
 }
}
function actor(x,y,k,pose){
 const {t,raise=0,punch=0,squash=0,lift=0,tilt=0,broken=false,charge=0,fade=1}=pose;
 opacity(fade,()=>oval(x,y+1,k*226*(1-lift/550),k*39,"#031b1988"));
 opacity(fade,()=>at(x,y-lift,()=>{
  if(broken){c.drawImage(art.broken,-342,-443,692,460);return}
  const bob=sin(t*5);
  const up=raise>.15||punch>0;
  if(!up)at(-10,-314,()=>c.drawImage(art.twig,-120,-163,289,171),.095*sin(t*4)-tilt*.8);
  if(up){
   c.drawImage(art.chest,-243,-534);
   at(-155,-157,()=>c.drawImage(art.left,-198,-178),-(1-raise)*.94+.05*bob);
   at(173,-163,()=>{
     if(punch>0)oval(47,7,103,53,"#1d9da7","#102c3e",4);
     c.drawImage(art.right,-14,-173)
   },(1-raise)*1.05+1.05*punch-.04*bob,1+.32*punch,1+.36*punch)
  }else c.drawImage(art.shell,-288,-379);
  if(charge>0)opacity(charge,()=>{
   glow(15,-76,139,"#36fff5");star(15,-78,28+sin(t*18)*6,"#d4ffff");
   for(let i=0;i<9;i++){const a=t*2+i*tau/9;oval(15+cos(a)*124,-78+sin(a)*42,4,4,"#bcffff")}
  });

 },tilt,k*(1+squash*.56),k*(1-squash+.019*sin(t*5))))
}
// Telegraph and release share one locked origin. Game logic stays outside the preview.
function warning(m,x,y,r,p){
 const color=m.phase===2?"#ffce60":"#ff936b";
 opacity(.85,()=>at(x,y,()=>{
   c.beginPath();
   if(m.shape==="circle")c.ellipse(0,0,r,r*.52,0,0,tau);
   if(m.shape==="rect")c.rect(0,-m.width*.53,r,m.width*1.06);
   if(m.shape==="cone"){c.moveTo(0,0);c.ellipse(0,0,r,r*.8,0,-m.angleDeg*PI/360,m.angleDeg*PI/360);c.closePath()}
   c.fillStyle="rgba(245,64,33,"+(.15+.27*p)+")";c.fill();c.strokeStyle=color;c.lineWidth=4;c.stroke();
   c.clip();c.strokeStyle="#ffebaa";c.lineWidth=6;
   if(m.shape==="rect"){
     for(let i=0;i<6;i++)at((r*(p+i)/6)%r,0,()=>path("M-17 -22L0 0L-17 22",null,"#ffcf88",4));
     c.fillStyle="#ffab5540";c.fillRect(0,-60,r*p,120)
   }else oval(0,0,p*r,p*r*(m.shape==="cone"?.8:.52),null,"#ffe7b6",3)
 }))
}
function root(x,y,length,angle){
 at(x,y,()=>{
  path("M-31 9Q-42 -42 4 -110Q-3 -63 14 -37L26 -56L24 -22L37 8Z","#853e22","#341d18",5);
  path("M-27 6Q-26 -53 0 -94Q-18 -34 -8 -16L2 -33L-2 5Z","#df813c");
  path("M-26 -14Q-24 -44 0 -96L-16 -34Z","#ffe786");
  path("M7 -46L16 -18L16 4L25 -43L13 -32Z","#f4aa50")
 },angle,.93,length/110)
}
function fountain(x,y,p,scale){
 if(p>=1)return;
 const force=sin(PI*sat(p))**.65;
 opacity(force,()=>at(x,y,()=>{
   glow(0,-65,248,"#49e7f7");
   for(let i=-4;i<=4;i++){
      const h=(286-abs(i)*26+sin(p*14+i)*16)*force;
      at(i*19,0,()=>{
        const d="M-19 0Q-28 -56 2 -102Q-7 -44 12 -58L20 -74Q16 -15 34 0Z";
        path(d,i%2?"#078dbb":"#33dbdc","#a8fffa",4);
        path("M-11 0Q-17 -55 0 -96Q-10 -45 9 -14L19 -26L21 -1Z","#cfffff")
      },i*.115,1,h/102)
   }
   oval(0,-4,127,23,"#b8ffff");star(0,-42,66,"white");
 },0,scale))
}
function arc(x,y,p){
 opacity(1-sat(p),()=>at(x,y,()=>{
   for(let i=0;i<3;i++){
     c.beginPath();c.arc(0,0,139+i*24+40*p,-1.05+p*.54,1.07+p*.23);
     c.lineWidth=[34,19,6][i];c.strokeStyle=["#0e9bc3","#7ffdfa","#fffed2"][i];c.stroke()
   }
 },0,1,.86))
}
function render(i,ms){
 const m=seq[i],t=ms/1000,wind=(m.windupMs||0)/1000;
 const start=.4,hit=t-start-wind,p=sat((t-start)/(wind||1)),progress=ms/m.length;
 let x=640,y=494,k=.63,enemy=0,origin=0,ty=493;
 let pose={t},phase=m.type;
 c.drawImage(backdrop,0,0);
 for(let j=0;j<(reduced?4:28);j++){
   const xx=(j*137+t*13)%1300,yy=170+(j*59)%397+11*sin(t+j);
   opacity(.4+.3*cos(j+2*t),()=>{oval(xx,yy,2,2,"#ffee8b");if(j%5===0)star(xx,yy,7)})
 }
 if(i===0){
   const q=smooth((t-.36)/.72);
   pose={t,fade:q,squash:(1-q)*.92+.12*sin((t-1.1)*16)*max(0,1-abs(t-1.1)*3),lift:65*sin(q*PI)};
   ring(x,y,370,t/1.65);ring(x,y,275,t/2.24);particles(x,y,t/1.65,23,339,"leaf")
 }
 if(i===1){pose.charge=.26+.18*sin(t*PI)}
 if(i===2){
   const cycle=t/.7,f=cycle%1,jump=sat((f-.17)/.72);
   x=290+225*(Math.floor(cycle)+smooth(jump));pose.lift=97*sin(PI*jump);
   pose.squash=.2*max(0,cos(f*tau))-.09*sin(jump*PI);pose.tilt=.12*sin(jump*PI);
   ring(x-225*smooth(jump),y,174,f);particles(x-225*smooth(jump),y,f,10,150)
 }
 if(m.damage){
   x=[0,0,0,451,607,311,357][i];k=i===5?.44:i===6?.52:.59;
   enemy=[0,0,0,715,859,810,914][i];origin=x;
   const r=[0,0,0,280,322,648,232][i],areaX=i===6?enemy:x;
   const prep=smooth(p*2),swing=smooth((hit+.14)/.16),settle=smooth((hit-.15)/.34);
   phase=t<start?"ตั้งท่า":hit<0?"เตือน":hit<.24?"ปะทะ":hit<m.recoveryMs/1000?"พักฟื้น":"พร้อม";
   if(t>=start&&hit<0)warning(m,areaX,y,r,p);
   if(i===5){
     pose.squash=.33*smooth(p)-.46*smooth((hit+.09)/.09)+.13*smooth(hit/.27);
     pose.tilt=.23*p*(1-settle);
     const dash=smooth(hit/.14);
     x+=dash*r;pose.charge=p*(1-settle);
     if(dash>0&&hit<.58)opacity(1-hit/.58,()=>{
       for(let j=0;j<26;j++){
         const yy=y-12-(j*17)%95,offset=j*27%130;
         c.fillStyle=j%2?"#79f6ff9e":"#2ce9ff77";c.fillRect(origin+offset,yy,(x-origin)*.83,2+j%7)
       }
       oval(x-78,y-10,136,26,"#a4ffff95")
     })
   }else{
     pose.raise=prep*(1-(i===6?settle:swing));
     pose.charge=prep*(1-settle);
     if(i===3){pose.raise=prep*(1-settle);pose.punch=swing*(1-settle);pose.tilt=-.14*p+.29*swing-.15*settle}
     else if(i===4){pose.lift=69*sin(PI*smooth((p-.4)/.6));pose.squash=-.055*prep+.3*swing-.245*settle}
     else{pose.lift=28*prep*(1-settle);pose.squash=-.08*prep*(1-settle)}
   }
   if(i===4&&t>=start&&hit<.73)for(let j=1;j<8;j++){
     const a=PI+j*PI/8;
     root(x+cos(a)*290,y+sin(a)*138,hit<0?36*p:156*sin(PI*sat((hit+.07)/.8)),cos(a)*.54)
   }
   if(i===6&&hit<0&&p>0){
     for(let j=0;j<6;j++){const a=t*4+j*PI/3;star(enemy+cos(a)*200*p,y+sin(a)*96*p,6+8*p,"#fff8a5")}
   }
   if(i===6)for(const dx of [-98,103]){oval(enemy+dx,y+22,46,12,"#122622aa");at(enemy+dx,y+20,()=>stamp("warrior",0,0,88),0,-1,1)}
   oval(enemy,y+7,53,13,"#0b1515ac");
   at(enemy+29*settle,y+7-20*sin(settle*PI),()=>stamp("warrior",0,0,99),hit<0?0:.21*(1-settle),-1,1)
 }
 if(i===7){
   const b=t-.35,z=sin(PI*sat(b/.36));
   pose.squash=.13*z;pose.tilt=-.13*z; x-=24*z;
   if(b>0)particles(x+119,y-113,b/.58,12,145)
 }
 if(i===8){
   const b=t-.43;
   pose.raise=b<0?.9:0;pose.broken=b>=0&&b<shield.stunMs/1000;pose.squash=pose.broken?.09+.02*sin(b*6):0;
   if(b>=0){particles(x,y-45,b/.95,34,405,"wood");ring(x,y,338,b/.8)}
 }
 if(i===9){
   pose.broken=t>.25;pose.squash=.75*smooth((t-.43)/.7);pose.fade=1-smooth((t-.55)/.51);
   if(t>.52){particles(x,y-24,(t-.52)/1.21,37,342,"wood");ring(x,y,300,(t-.52)/1.18)}
 }
 if(m.damage&&hit>=0&&hit<.28&&!reduced){pose.tilt=(pose.tilt||0)+.03*sin(hit*70)*(1-hit/.28)}
 actor(x,y,k,pose);
 if(m.damage&&hit>=0){
    const q=hit/.75;
    if(i===3){arc(origin+85,y-89,q);particles(enemy,y-60,q,15,196)}
    if(i===4){
     const h=hit>=.73?0:sin(PI*sat((hit+.07)/.8));
     if(h>0)for(let j=0;j<=8;j++){
       const a=j*PI/8;root(x+cos(a)*291,y+sin(a)*126,(104+21*cos(j*2))*h,cos(a)*.72)
     }
     ring(x,y,387,q);particles(x,y,q,33,366,"leaf")
    }
    if(i===5){particles(x,y-10,q,29,246);arc(x-25,y-70,q)}
    if(i===6){fountain(enemy,y,q,1.14);particles(enemy,y-10,q,29,289);ring(enemy,y,262,q)}
    opacity(1-sat(q*3),()=>{if(!reduced)glow(enemy,y-71,171,"#ffffc9");star(enemy,y-76,71,"white")});
    opacity(1-sat((hit-.48)*3),()=>label("−"+m.damage,enemy,y-177-80*sat(q),56,"#ffdc8c","center",10))
 }
 if(i===7&&t>=.35){
   opacity(1-(t-.35)/.3,()=>at(x+104,y-126,()=>{star(0,0,84,"#ffedac");oval(0,0,7,149,"#fffcc7","#ffbe64",3)},.78))
 }
 if(i===8){
   const bar=1-smooth((t-.16)/.27);
   c.fillStyle="#112025";c.fillRect(499,83,282,26);c.fillStyle="#ed6660";c.fillRect(502,86,276,9);
   c.fillStyle="#dae3df";c.fillRect(502,98,276*bar,7)
 }
 if(i===8&&t>=.43&&t<.43+shield.stunMs/1000){
   const b=t-.43;
   for(let j=0;j<4;j++){const a=b*3+PI/2*j;star(x+cos(a)*116,255+sin(a)*26,19+5*sin(a))}
   label("BREAK",x,181,55+21*max(0,1-b*3),"#ffd975","center",9);
   label("สตัน  "+(shield.stunMs/1000-b).toFixed(1)+" วิ    •    รับความเสียหาย +35%",x,224,25,"#ffedc2","center",6)
 }
 if(i===9&&t>.96){
   const q=smooth((t-.96)/.65);
   opacity(q,()=>{for(const [idx,id] of ["fragment","pendant"].entries()){
    const px=640+(idx?121:-121)*q,py=458-99*sin(PI*q)+6*sin(t*4+idx);
    glow(px,py-80,152,idx?"#33e1e7ad":"#ffd376a8");stamp(id,px,py,169);
    for(let j=0;j<5;j++)star(px+cos(j*1.3+t)*93,py-75+sin(j*1.3+t)*97,8);
    label(idx?"จี้หัวใจรากโอ๊ก":"เศษแกนรากโอ๊ก",px,515,24,"#fff5d6","center",6)
   }})
 }
 label("UPCLASS   /   FIELD BOSS     01",39,51,22,"#ffdb94","left");
 label("สไลม์ราชันรากโอ๊ก   ·   Lv.12",1241,51,23,"#fff3d6","right");
 label(String(i+1).padStart(2,"0")+"   /   "+m.type,40,609,23,"#ffcf73","left");
 label(m.name,40,662,40,"#fff7df","left");
 label(phase,1238,619,28,"#aaf2dc","right");
 label(m.damage?"DMG  "+m.damage+"    ·    CD  "+m.cooldownMs/1000+" วิ":"ทุ่งใบอ่อน",1238,662,25,"#fff3cd","right");
 c.fillStyle="#d2d8be50";c.fillRect(40,691,1200,4);c.fillStyle="#ffd58a";c.fillRect(40,691,progress*1200,4)
}
const loot=boss.reward, pendant=loot.bonusRoll.find(x=>x.itemLevel), fragment=loot.guaranteed;
const itemKeys=["jelly","resin","jelly-pearl","pendant","amber",null];
$("loot").innerHTML=`
 <article><div class="item"><div class="icon raw"><img src="${files.fragment}" alt=""></div><div><b>${fragment.name}</b><br><strong>100% × 1</strong>　·　ขาย ${fragment.sell}</div></div><p>ชิ้นเปลือกไม้ที่มีแกนวุ้นซ่อนอยู่ รับทุกครั้งที่ร่วมปราบสำเร็จและมีสิทธิ์</p><p><strong>สะสม 8 ชิ้น แลกจี้ 1 ชิ้น</strong><br><small>ผูกบัญชี · ใช้เกรดเดียวกับการดรอป</small></p></article>
 <article><div class="item"><div class="icon" id="pendant"><img src="${files.pendant}" alt=""><span>Lv.${pendant.itemLevel}</span><em id="rank"></em></div><div><b>${pendant.name}</b><br><strong>${pendant.chancePct}% × 1</strong>　·　ขาย ${pendant.sell}<br><small>เครื่องประดับทุกอาชีพ</small></div></div><p>VIT +${pendant.baseStats.vit}　 HP +${pendant.baseStats.hp}　 MP +${pendant.baseStats.mp}</p><div class="grade"></div><small id="quality"></small></article>
 <div class="list">${loot.bonusRoll.map((v,i)=>v===pendant?"":`<div class="row">${v.id?'<img alt="" src="'+files[itemKeys[i]]+'">':'<span style="width:32px"></span>'}${v.name}${v.qty?" × "+v.qty:""} <b>${v.chancePct}%</b><small>${v.qty?"ขาย "+v.sell:"—"}</small></div>`).join("")}<small>ราคาขายต่อชิ้นเป็นเหรียญ · เรทโบนัสรวมจี้ 100%</small></div>`;
function chooseGrade(i){
 const color=["#d6dae5","#6cde93","#6ebaff"][i],box=$("pendant"),pct=Object.values(pendant.gradeConditionalPct)[i];
 box.style.setProperty("--grade",color);box.style.borderColor=color;
 box.style.background="radial-gradient("+color+"93,#122138)";
 $("rank").textContent=["I","II","III"][i];
 $("quality").textContent="สุ่ม "+i+" ออปชัน · โอกาสดรอปเกรดนี้ "+rate(pct*pendant.chancePct/100)+"% ต่อคน";
 document.querySelectorAll(".grade button").forEach((b,j)=>b.classList.toggle("on",j===i))
}
Object.values(pendant.gradeConditionalPct).forEach((p,i)=>{
 const b=document.createElement("button");b.textContent=["เทา","เขียว","ฟ้า"][i]+" "+p+"%";b.onclick=()=>chooseGrade(i);document.querySelector(".grade").append(b)
});chooseGrade(2);
function controls(){
 $("pause").textContent=playing?"หยุด":"เล่น";
 $("repeat").classList.toggle("on",loop);$("speed").textContent=speed+"×";
 $("fx").classList.toggle("on",reduced);
 $("scrub").value=1000*time/seq[index].length;
 $("duration").textContent=(time/1000).toFixed(2)+" / "+(seq[index].length/1000).toFixed(2)
}
function select(i,t=0){
 index=i;time=t;const m=seq[i];
 for(const [j,b] of Array.from($("rows").children).entries())b.classList.toggle("on",j===i);
 $("timing").textContent=m.damage?"เตือน "+m.windupMs/1000+" วิ　พัก "+m.recoveryMs/1000+" วิ":m.type;
 $("help").textContent=m.tip;
 controls();render(index,time)
}
seq.forEach((m,i)=>{
 const b=document.createElement("button");b.innerHTML="<i>"+String(i+1).padStart(2,"0")+"</i><b>"+m.name+"</b><small>"+m.type+"</small>";
 b.onclick=()=>{playing=true;loop=true;select(i)};$("rows").append(b)
});
$("pause").onclick=()=>{playing=!playing;controls()};
$("repeat").onclick=()=>{loop=!loop;controls()};
$("speed").onclick=()=>{speed=speed===1?.5:speed===.5?.25:1;controls()};
$("fx").onclick=()=>{reduced=!reduced;controls();render(index,time)};
$("scrub").oninput=e=>{playing=false;time=seq[index].length*e.target.value/1000;controls();render(index,time)};
async function init(){
 await Promise.all(Object.entries(files).map(async ([k,v])=>{const a=new Image();a.src=v;await a.decode();art[k]=a}));
 pieces();meadow();select(reduced?1:0,reduced?1000:0);
 let prev=performance.now();
 function tick(now){
   if(playing&&!document.hidden){
     time+=min(80,now-prev)*speed;
     if(time>=seq[index].length)select(loop?index:(index+1)%seq.length,time-seq[index].length);
     else {controls();render(index,time)}
   }
   prev=now;requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick);window.ready=true
}
init();
