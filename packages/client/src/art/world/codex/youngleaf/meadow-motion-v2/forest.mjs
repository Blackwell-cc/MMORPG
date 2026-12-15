// คัดจาก previews/meadow-motion-v2/forest.mjs @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ
// Meadow review, V2. Coordinates are joint landmarks in the original 512px cells.
// Rigid layers overlap at painted sockets. Foot contact stays in the caller's frame.
const tau = Math.PI * 2;
const sin = Math.sin;
const ease = (v,a=0,b=1) => {
  const x = Math.min(1, Math.max(0,(v-a)/(b-a)));
  return x*x*(3-2*x);
};
const pulse = (t,start,peak,end) => ease(t,start,peak)-ease(t,peak,end);
const paths = new Map();
function path(d) {
  if (!paths.has(d)) paths.set(d,new Path2D(d));
  return paths.get(d);
}
function part(c,img,d) {
  c.save();
  c.clip(path(d));
  c.drawImage(img,0,0);
  c.restore();
}
function joint(c,x,y,r,dx=0,dy=0) {
  c.save();
  c.translate(x+dx,y+dy);
  c.rotate(r);
  c.translate(-x,-y);
}
function fill(c,d,color) {
  c.fillStyle=color;
  c.fill(path(d));
}
function oval(c,x,y,rx,ry,color,r=0) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,r,0,tau);
  c.fillStyle=color;
  c.fill();
}
function scatter(c,t,x,y,count,fluff) {
  c.save();
  c.globalAlpha*=pulse(t,0,.24,1);
  for (let i=0;i<count;i++) {
    const a=i*2.4, q=(1-(1-t)**2);
    const px=x+Math.cos(a)*q*(135+i*5);
    const py=y+(fluff ? -t*(100+i*8)+sin(a+t*5)*q*60 : -Math.sin(t*Math.PI)*(54+35*sin(a))+t*16);
    const size=(fluff?6:16)*(1+.45*sin(a))*q;
    oval(c,px,py,size,size*(fluff?1.9:.86),fluff?'#fff4d8':'#eec081',a-t*4);
    if (fluff) oval(c,px+8,py+6,size*.5,size,'#fcfff3',a+t);
  }
  c.restore();
}

// A hopping rabbit. The head leads, hind paws finish the spring, leaves trail.
function rabbit(c,img,state,t) {
  const idle=state==='idle', move=state==='move', death=state==='death';
  const breathe=idle ? (1-Math.cos(tau*t))*.5 : 0;
  const sniff=idle ? pulse(t,.13,.22,.34)+pulse(t,.34,.43,.53) : 0;
  const twitch=idle ? pulse(t,.47,.57,.66)-.5*pulse(t,.66,.73,.85) : 0;
  const step=move ? pulse(t,.06,.48,.86) : 0;
  const spring=move ? sin(tau*t) : 0;
  const hurt=state==='hurt' ? pulse(t,0,.22,1) : 0;
  const fade=death ? ease(t,.3,.92) : 0;
  const prep=state==='windup' ? ease(t) : state==='attack' ? 1-ease(t,0,.33) : 0;
  const jump=state==='attack' ? 4*t*(1-t) : 0;
  const kick=state==='attack' ? pulse(t,.19,.55,.92) : 0;
  const land=state==='recover' ? pulse(t,0,.19,1) : 0;
  const tuck=prep+land*.43+(death?ease(t,0,.37):0);
  const dx=prep*24-kick*42+hurt*26;
  const dy=-step*64-jump*56-hurt*18-fade*30;
  c.save();
  c.globalAlpha*=1-fade;
  c.translate(dx,dy);
  // Tail behind the haunch.
  joint(c,339,321,.3*step-.19*sniff-.12*twitch+.28*hurt,0,17*tuck-5*breathe);
  part(c,img,'M309 289 Q341 308 353 357 L423 373 V253 H303 Z');
  c.restore();
  // A continuous cream belly behind the three moving paws.
  oval(c,254,343,88,68-14*tuck,'#532d1d');
  oval(c,254,343,84,63-14*tuck,'#eab784');
  joint(c,181,362,.21*spring+.26*kick+.23*hurt,0,-10*step);
  part(c,img,'M147 353 L189 357 202 395 193 418 194 446 H133 Z');
  c.restore();
  // The rear leg folds under the body, then extends toes-first on contact.
  joint(c,299,339,.28*spring+1.27*kick-.12*prep-.17*hurt,-56*kick,-8*step);
  part(c,img,'M274 280 Q342 284 353 357 L372 442 H246 L253 418 Q264 393 259 376 L249 315 Z');
  c.restore();
  joint(c,245,345,-.25*spring-.48*kick+.2*hurt,0,-16*step);
  part(c,img,'M193 438 L193 414 207 399 211 365 230 312 286 332 Q262 350 262 376 Q255 408 244 439 Z');
  c.restore();
  // Neck overlaps the forepaws. Backfill the fur normally hidden by the chin.
  oval(c,221,329+13*tuck,67,46,'#f9d7b1');
  joint(c,213,340,-.13*spring-.16*sniff+.24*kick+.17*hurt,0,21*tuck-4*breathe);
  part(c,img,'M129 333 L152 310 237 299 282 308 Q274 343 227 376 L208 381 205 398 Q188 395 173 382 L150 394 130 380 Z');
  // Leaf ears each have independent roots. The flower stays pinned to the head.
  oval(c,197,241,46,35,'#fff1d6');
  joint(c,170,224,.55*tuck+.23*jump+.23*step+.13*twitch+.35*hurt);
  part(c,img,'M152 216 L136 24 H327 L293 113 Q222 171 191 207 L171 213 Z');
  c.restore();
  joint(c,250,217,.33*tuck+.15*jump+.28*step-.21*twitch+.17*hurt);
  part(c,img,'M242 192 Q290 80 422 84 L424 235 285 226 Z');
  c.restore();
  part(c,img,'M76 297 L116 231 149 218 Q191 197 225 207 L216 181 247 184 259 174 278 180 295 214 281 233 312 250 312 277 271 273 Q291 308 232 324 L204 348 149 340 90 329 Z');
  c.restore();
  c.restore();
  if(death) scatter(c,ease(t,.18,1),240,342,14,true);
}

// Patched tunic conceals the hip pivots. The far arm bends to the moving grip.
function goblin(c,img,state,t) {
  const idle=state==='idle', moving=state==='move', death=state==='death';
  const cycle=moving ? tau*t : 0;
  const stride=sin(cycle);
  const puff=idle ? pulse(t,.04,.32,.61) : 0;
  const check=idle ? pulse(t,.5,.71,.97) : 0;
  const recoil=state==='hurt' ? pulse(t,0,.22,1) : 0;
  const sit=death ? ease(t,.14,.47) : 0;
  const fade=death ? ease(t,.45,.92) : 0;
  const raise=state==='windup' ? ease(t,.02,.95) : state==='attack' ? 1-ease(t,.08,.55) : 0;
  const swing=state==='attack' ? ease(t,.08,.55) : state==='recover' ? 1-ease(t,.09,.92) : 0;
  const topple=state==='attack' ? pulse(t,.55,.78,1) : 0;
  const tidy=state==='recover' ? pulse(t,.27,.6,.94) : 0;
  const rise=-14*stride**2-5*puff-13*recoil+5*raise+61*sit;
  const lean=.13*stride**2-.12*raise+.22*swing+.075*topple-.19*recoil+.1*check;
  c.save();
  c.globalAlpha*=1-fade;
  c.translate(24*swing-16*recoil,0);
  for (const side of [-1,1]) {
    const x=side===1?302:206, lift=Math.max(0,-side*sin(2*cycle));
    joint(c,x,375,side*stride*.53-.3*swing-.83*sit,side*13*stride+sit*30,-19*lift+sit*14);
    oval(c,x,380,21,35,'#999942');
    part(c,img,side===1?'M271 382 L298 395 308 384 344 388 379 421 V467 H265 Z':
      'M177 384 L233 398 226 465 H132 V417 Z');
    c.restore();
  }
  joint(c,259,377,lean,0,rise);
  // Red scarf streamers flick backwards on acceleration.
  joint(c,208,236,.28*stride-.38*swing+.15*puff);
  part(c,img,'M104 242 L165 220 204 227 180 262 147 289 111 307 Z');
  c.restore();
  // Torso and pouch.
  part(c,img,'M160 349 L205 342 205 287 198 255 259 235 310 256 319 284 325 327 351 398 312 400 255 414 216 404 144 393 Z');
  // Tunic and collar fill areas revealed beneath the tilted head.
  oval(c,218,296,27,39,'#694637');
  oval(c,259,248,54,37,'#542920');
  part(c,img,'M181 254 L210 228 Q272 253 320 244 L326 270 280 298 210 258 Z');
  joint(c,249,245,.15*stride**2-.09*puff-.23*check-.11*raise+.08*swing-.16*recoil+.15*sit,0,4);
  part(c,img,'M42 0 H450 V160 L384 180 367 201 350 216 Q334 251 256 245 L200 230 178 213 135 222 52 200 Z');
  c.restore();
  // Forearm turns upward from the pouch to tug the scarf.
  joint(c,207,272,.21*stride-.45*tidy-.15*check,-4*stride+22*tidy,-22*tidy);
  part(c,img,'M132 324 L148 283 192 253 Q214 252 226 281 L218 298 200 292 189 301 Q220 326 188 349 L135 348 Z');
  c.restore();
  // Short club arc. Hold above the crown before committing to one hit.
  const gx=363+13*stride+15*swing+5*raise;
  const gy=319-11*stride-219*raise+12*swing+9*topple;
  const angle=.18*stride-1.38*raise+1.12*swing+.08*topple+.32*recoil;
  const elbowX=337+17*raise, elbowY=311-93*raise;
  c.lineCap='round'; c.lineJoin='round';
  for(const [color,w] of [['#492818',36],['#a5a949',26]]){
    c.beginPath(); c.moveTo(314,288); c.lineTo(elbowX,elbowY); c.lineTo(gx,gy);
    c.strokeStyle=color; c.lineWidth=w; c.stroke();
  }
  joint(c,363,319,angle,gx-363,gy-319);
  part(c,img,'M339 290 L354 274 360 241 367 221 391 195 414 188 468 186 V283 L394 322 363 357 344 366 330 343 341 330 Z');
  c.restore();
  c.restore();
  c.restore();
  if(death) scatter(c,ease(t,.32,1),250,422,18,false);
}

export function draw(ctx,img,key,state,t) {
  ctx.save();
  if(key==='sprout-bun') rabbit(ctx,img,state,t);
  else if(key==='rookie-goblin') goblin(ctx,img,state,t);
  ctx.restore();
}
