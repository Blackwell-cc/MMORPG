// คัดจาก previews/meadow-motion-v2/shell.mjs @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ
// V2 · The coordinates are in the original 512 px concept cells. Trace shells
// separately, then pose legs from the sockets down to the planted toe targets.
const tau = 2*Math.PI;
const clamp = x => Math.max(0, Math.min(1, x));
function ease(x) { x=clamp(x); return x*x*(3-2*x); }
const bump = t => Math.sin(Math.PI*clamp(t))**2;
const ink = '#3e2015';
function paint(c, fill, stroke=ink, width=6) {
  c.fillStyle=fill; c.fill();
  if(stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(); }
}
function oval(c,x,y,w,h,color,outline=null,width) {
  c.beginPath(); c.ellipse(x,y,w,h,0,0,tau); paint(c,color,outline,width);
}
const masks = new Map();
function piece(c,img,d) {
  let p=masks.get(d);
  if(!p) { p=new Path2D(d); masks.set(d,p); }
  c.save(); c.clip(p); c.drawImage(img,0,0); c.restore();
}
function pose(c,px,py,x,y,angle) {
  c.translate(px+x,py+y); c.rotate(angle); c.translate(-px,-py);
}
function stroke(c,x1,y1,x2,y2,r,col) {
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2);
  c.strokeStyle=ink; c.lineWidth=r+10; c.stroke();
  c.strokeStyle=col; c.lineWidth=r; c.stroke();
}
function leg(c,x,y,tx,ty,side,color,light) {
  const knee=x+(tx-x)*.56+side*11, high=y+(ty-y)*.27-9;
  stroke(c,x,y,knee,high,25,color);
  // Distal segment tapers and arcs down to the tip.
  c.save(); c.translate(knee,high); c.rotate(-Math.atan2(tx-knee,ty-high));
  const h=Math.hypot(tx-knee,ty-high);
  c.beginPath(); c.moveTo(-16,0); c.bezierCurveTo(-17,-23,16,-23,17,0);
  c.bezierCurveTo(20,h*.4,7,h,0,h);
  c.bezierCurveTo(-6,h,-18,h*.4,-16,0); paint(c,color);
  c.beginPath(); c.moveTo(-12,-3); c.quadraticCurveTo(-4,-20,14,-4);
  c.lineTo(13,h*.23); c.quadraticCurveTo(-5,h*.09,-11,h*.29);
  paint(c,light,null); oval(c,-4,-4,6,4,'#fff6cd8c'); c.restore();
}
function floats(c,t,count,water) {
  for(let i=0;i<count;i++) {
    const u=clamp(t*1.42-i*.041);
    if(!bump(u))continue;
    const dir=i%2?1:-1;
    c.save();
    c.globalAlpha*=Math.min(1,bump(u)*3);
    c.translate(260+dir*(55+u*(98+i*10)),293-(110+18*i)*Math.sin(Math.PI*u)+u*119);
    c.rotate(6*u*dir);
    if(water && i%3) bubble(c,0,0,11+i);
    else oval(c,0,0,15,9,water?'#99a7be':i%2?'#f1b743':'#d66a27',ink,3);
    c.restore();
  }
}
function bubble(c,x,y,r) {
  oval(c,x,y,r,r,'#81d9ec71','#dffafa',3);
  oval(c,x-r*.33,y-r*.35,r*.24,r*.18,'#fff');
}
function beats(s,t) {
  const strike=s==='attack';
  // Match the end of each phase to its successor. Hold contact through .55.
  const pull=s==='windup'?ease(t*1.38):strike?1-ease(t/.48):0;
  const push=strike?ease(t/.55)*(1-.6*ease((t-.55)/.45)):s==='recover'?.4*(1-ease(t)):0;
  const hurt=s==='hurt'?bump(t):0;
  const die=s==='death'?ease(t):0;
  return {pull,push,hurt,die};
}

function crab(c,img,s,t) {
  const {pull,push,hurt,die}=beats(s,t);
  const walk=s==='move', idle=s==='idle', phase=t*tau;
  const sweep=idle?bump((t-.08)/.38):0;
  const bob=walk?Math.sin(phase)**2*9:idle?bump(t)*5:0;
  const dx=push*30-pull*10+hurt*(15*Math.sin(phase*4)-13);
  const dy=-bob+8*pull+16*hurt+30*die;
  const points=[[145,283,68,370],[160,290,111,391],[289,315,337,376],[343,302,395,382]];
  points.forEach(([x,y,tx,ty],i)=>{
    const f=phase+i*Math.PI;
    const lift=walk?Math.max(0,Math.sin(f)):0;
    leg(c,x+dx,y+dy,tx+(walk?26*Math.cos(f):0)+(x-tx)*die,ty-27*lift-14*die,i<2?-1:1,'#b84a2a','#f78b59');
  });
  c.save(); pose(c,260,285,dx,dy,push*.074+die*.16);
  // Complete the hidden underside before lifting either claw.
  oval(c,246,258,147,94,'#5e6279',ink);
  oval(c,264,304,90,54,'#dcad75',ink);
  piece(c,img,'M50 0H420V230Q358 248 371 309L348 334Q342 344 314 351L277 359 275 317Q252 259 176 285Q149 267 123 290L110 308 45 296Z');
  oval(c,266,333,78,23,'#dda874');
  oval(c,265,327,75,17,'#f7ce9a');
  const nearX=-26*pull+103*push+24*sweep, nearY=-102*pull-20*push-14*sweep;
  stroke(c,171,305,196+nearX,332+nearY,39,'#ce5c32');
  stroke(c,170,298,187+nearX*.43,302+nearY*.46,26,'#ee8040');
  const farY=-19*pull-25*push-(walk?9*Math.sin(phase):0);
  stroke(c,352,309,406,288+farY,36,'#ce5c32');
  c.save(); pose(c,414,296,0,farY,.24*pull-.34*push);
  piece(c,img,'M368 293Q368 231 429 226L512 221V397H406L400 320 381 321Z');
  c.restore();

  // Upper and lower jaws rotate separately around the same hinge.
  c.save(); pose(c,211,336,nearX,nearY,-.81*pull-.22*push+.31*sweep);
  const gap=.19*pull-.14*push;
  oval(c,204,335,39,43,'#eb6841');
  c.save(); pose(c,202,341,0,0,gap);
  c.beginPath();c.moveTo(165,337);c.bezierCurveTo(161,380,216,406,256,391);
  c.bezierCurveTo(272,381,232,362,242,329);c.quadraticCurveTo(220,342,165,337);
  paint(c,'#e05f35');
  oval(c,213,353,28,17,'#ed7543'); c.restore();
  c.save(); pose(c,202,341,0,0,-gap);
  piece(c,img,'M160 333Q154 276 221 278Q274 278 278 338L263 345 235 324 231 352 164 359Z'); c.restore();
  c.restore();
  if(idle)for(let i=0;i<3;i++){
    const u=clamp((t-.33-.093*i)/.48);
    if(u>0&&u<1)bubble(c,318+73*u,287-104*u+Math.sin(9*u)*5,(16-i*3)*Math.sqrt(bump(u)));
  }
  c.restore();
  if(die)floats(c,t,8,true);
}

function acorn(c,x,y,r) {
  c.save(); c.translate(x,y); c.rotate(r);
  oval(c,0,4,26,30,'#be622a',ink,4);
  oval(c,-11,6,6,14,'#ee9b35');
  stroke(c,0,-17,4,-32,3,'#814418');
  oval(c,0,-15,30,14,'#9b5732',ink,4);
  for(let i=-1;i<=1;i++) oval(c,13*i,-17,6,5,'#d29456');
  c.restore();
}
function beetle(c,img,s,t){
  const {pull,push,hurt,die}=beats(s,t);
  const walk=s==='move', idle=s==='idle', phase=t*tau;
  const scrape=s==='windup'?bump(t):0;
  const nudge=idle?bump((t-.18)/.58):0;
  const bob=walk?Math.sin(phase)**2*13:idle?bump(t)*7:0;
  const dx=push*98-pull*31-18*hurt+17*nudge;
  const dy=-bob+6*pull-10*hurt+23*die;
  const tilt=.19*pull+.078*push-.15*hurt+.052*nudge+.26*die;
  // Far side and near side alternate in a tripod gait.
  const limbs=[[184,335,135,395],[255,334,290,405],[347,326,426,405],
               [136,340,66,420],[200,341,155,429],[255,347,262,436]];
  function legs(start) {
    for(let i=start;i<start+3;i++){
      const [x,y,fx,fy]=limbs[i], f=phase+i*Math.PI;
      const paw=i===5?Math.sin(phase*3)*scrape:0;
      const step=walk?Math.cos(f):paw;
      const lift=walk?Math.max(0,Math.sin(f)):Math.max(0,-paw);
      const drawIn=hurt*.7+die*.55;
      const toeX=fx+dx+step*27+(x-fx)*drawIn-(push*21)+(i===5?pull*25:0);
      const toeY=fy-32*lift-46*drawIn;
      const front=i>=3;
      leg(c,x+dx,y+dy+(x-227)*tilt,toeX,toeY,i%3===2?1:-1,
        front?'#814027':'#552918',front?'#c27950':'#854526');
    }
  }
  legs(0);
  c.save(); pose(c,227,320,dx,dy,tilt);
  oval(c,200,319,121,57,'#66331b',ink);
  oval(c,224,326,88,50,'#d68029',ink);
  // Top of shell is normally covered by the loose acorn cup.
  oval(c,254,229,124,80,'#aa4924',ink);
  oval(c,339,225,54,38,'#814019',ink);
  piece(c,img,'M42 231L94 93 195 137 210 161Q287 167 385 242L375 315 343 334 300 343 261 332 197 329 119 333 94 337 43 342Z');
  // Head and horn tuck toward the ground or flick up on recoil.
  c.save(); pose(c,274,297,7*push,7*pull,-.10*push+.08*pull+.14*hurt*Math.sin(phase*2));
  piece(c,img,'M242 316Q219 244 316 216L342 217 377 227 391 240 397 207 458 208 445 324 410 335 395 355 363 377 292 358Z');
  c.restore();
  c.save();
  const fall=s==='death'?ease(t*1.3):0;
  pose(c,311,164,fall*161,-6*hurt+fall*210-95*Math.abs(Math.sin(4.2*fall)),
       .045*bob/10+fall*4.8-.13*hurt);
  piece(c,img,'M201 157L199 89 293 101 312 67 360 82 410 179 418 207 397 206 395 245Q333 187 277 172L232 162Z');
  c.restore();
  c.restore();
  legs(3);
  if(idle) {
    c.save(); c.globalAlpha*=ease(t*9)*ease((1-t)*9);
    acorn(c,399+34*nudge,399-.9*Math.sin(phase),nudge*1.3-.4); c.restore();
  }
  if(scrape || s==='recover'){
    const dust=s==='recover'?bump(t):scrape;
    for(let i=0;i<5;i++){
      const u=(t*2+i/5)%1;
      oval(c,272+dx-u*117,432-39*bump(u),dust*(14-8*u),dust*7,'#e5b56aab');
    }
  }
  if(die)floats(c,t,9,false);
}

export function draw(ctx,img,key,state,t){
  ctx.save();
  ctx.lineCap='round'; ctx.lineJoin='round';
  if(state==='death')ctx.globalAlpha*=1-ease((t-.61)/.39);
  if(key==='pebble-crab')crab(ctx,img,state,t);
  if(key==='acorn-beetle')beetle(ctx,img,state,t);
  ctx.restore();
}
