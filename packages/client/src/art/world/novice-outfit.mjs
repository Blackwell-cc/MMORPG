// G7.88 · Approved Novice B, joint-local clothing. Pose and combat remain in the shared rig.
const ink='#3d2a24',rad=Math.PI/180;
function path(c,d,fill,edge=ink,w=3.4){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}}
function grad(c,x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
function joint(c,p,fn,offset=0){c.save();c.translate(p.x,p.y);c.rotate((p.a+offset)*rad);fn();c.restore()}
const linen=c=>grad(c,-28,0,28,14,'#c9ad91','#fff1dc','#eed7b8','#c4a487');
const sand=c=>grad(c,-52,-80,54,15,'#80644f','#b5997e','#c4aa8d','#96775e');
function torso(c,r){
 joint(c,r.chest,()=>{
  // Cream shirt and the sleeveless, split-hem sand tunic.
  path(c,'M-48 -78 Q-23 -105 22 -98 L49 -75 L51 28 Q4 44 -52 25Z',linen(c));
  path(c,'M-46 -79 L-26 -95 Q-17 -82 -7 -80 L-5 -56 Q1 -49 8 -56 L10 -80 Q24 -81 29 -94 L48 -78 Q39 -48 49 -13 L56 51 L13 56 L6 26 L1 58 L-54 50 L-47 -14 Q-37 -47 -46 -79Z',sand(c));
  path(c,'M-43 -70 Q-35 -49 -41 -19 L-43 35 L-48 44 L-46 -12Z','#79604e',null);
  path(c,'M-29 -87 Q-15 -75 -15 -55 Q-13 -45 1 -43 Q15 -45 16 -57 L17 -81',null,'#ddc4a5',3);
  path(c,'M-38 -29 Q-11 -18 36 -27 L31 -21 Q-3 -13 -38 -23Z','#d5b99a',null);
  path(c,'M18 -12 L30 37 L21 31 L9 1Z M-29 0 L-33 36 L-26 31 L-18 -3Z','#7f6350',null);
  path(c,'M-49 46 Q-20 52 -5 50 M15 49 Q34 49 50 44',null,'#dbc1a0',2.5);
  // A plain cloth tie instead of the Warrior's metal buckle.
  path(c,'M-47 -7 Q-3 2 47 -8 L46 4 Q-1 15 -48 5Z',grad(c,0,-8,0,13,'#80573e','#a77956','#61432e'),ink,3);
  path(c,'M12 0 Q20 -11 29 -5 Q37 3 22 7 Q36 13 29 18 Q16 20 12 6 Q5 14 -1 8 Q-2 1 12 0Z','#b98d65');
  path(c,'M15 8 L22 35 L15 40 L10 14 M22 9 L35 25 L30 31 L18 14','#98704d',ink,2.4);
 });
}
function arm(c,r,side){
 const b=r[side];
 joint(c,b.shoulder,()=>{
  path(c,'M-27 -8 Q-17 -27 10 -22 Q29 -18 29 4 L25 48 Q7 61 -22 48Z',linen(c));
  path(c,'M-22 19 Q-9 12 17 23 L12 27 L-17 25Z','#d0b296',null);
  path(c,'M-17 -11 Q-8 -19 7 -15 L3 -12 L-12 -6Z','#fff8e8',null);
 },-90);
 joint(c,b.elbow,()=>{
  path(c,'M-23 -6 Q-1 -17 23 -7 L26 35 Q17 50 -19 39 L-25 16Z',linen(c));
  path(c,'M-24 23 Q1 29 25 21 L25 34 Q3 43 -24 34Z','#d1b294');
  path(c,'M-20 24 Q-1 30 20 25',null,'#fff0d6',2.2);
  path(c,'M-16 2 L-8 14 L-18 12Z','#b9987a',null);
 },-90);
}
function trouser(c,b,near){
 joint(c,b.hip,()=>{
  path(c,'M-25 -9 Q-17 -24 9 -21 Q29 -21 29 0 L28 55 Q37 78 21 88 Q1 99 -22 83 Q-33 70 -27 44Z',grad(c,-28,0,26,10,'#45362f',near?'#77604d':'#675040','#5b463a'),ink,3.8);
  path(c,'M-23 22 L-8 35 L-22 32 L-17 53 L-26 59Z M23 48 L9 65 L22 60Z','#382e2a',null);
  path(c,'M-13 -12 Q5 -18 19 -9 L15 -1 Q-2 -5 -13 -1Z','#8a715b',null);
 },-90);
 // The shaft follows the shin, the sole follows the foot. No gap when a knee bends.
 joint(c,b.ankle,()=>{
  const t=(b.knee.a-90-b.ankle.a)*rad,co=Math.cos(t),si=Math.sin(t),to=(x,y)=>[x*co-y*si,x*si+y*co];
  const [lx,ly]=to(-27,-63),[rx,ry]=to(27,-63),[cx,cy]=to(-25,-40),[dx,dy]=to(25,-40);
  const shaft=new Path2D();shaft.moveTo(lx,ly);shaft.bezierCurveTo(cx,cy,-32,-24,-33,-4);shaft.quadraticCurveTo(-40,10,-34,17);
  shaft.bezierCurveTo(-12,26,33,23,47,17);shaft.quadraticCurveTo(56,2,40,-14);shaft.quadraticCurveTo(33,-22,27,-25);
  shaft.bezierCurveTo(27,-32,dx,dy,rx,ry);shaft.quadraticCurveTo(...to(0,-66),lx,ly);shaft.closePath();
  path(c,shaft,grad(c,-29,-50,38,12,'#764a32','#ba8054','#99603e','#573829'),ink,3.8);
  path(c,'M-37 6 Q5 17 47 7 L47 18 Q8 29 -36 17Z','#52392e',ink,2.6);
  path(c,'M-27 -8 Q3 -22 28 -9 Q39 -2 41 5 Q3 13 -32 3Z','#b98155',ink,2.7);
  path(c,'M-22 -6 Q-5 -14 14 -9 L10 -6 L-18 -3Z','#dfb183',null);
 });
 joint(c,b.knee,()=>{
  path(c,'M-30 -7 Q-2 0 29 -8 L34 13 L19 22 L9 9 L7 23 Q-21 23 -35 11Z',grad(c,0,-7,0,23,'#be8b5d','#8e5c3d','#69412e'),ink,3.7);
  path(c,'M-25 -3 Q-9 1 9 -1 L-12 4 L-28 6Z','#d4a778',null);
 },-90);
}
/** Existing equipped garment callbacks win; only uncovered starter slots use B. */
export function noviceLayers(existing,bits=0,active=false){
 if(!active)return existing;
 const top=!(bits&1),bottom=!(bits&2),layers={...existing};
 if(top&&!existing?.chest){layers.chest=torso;layers.arm=arm;}
 if(bottom&&!existing?.legs)layers.legs=(c,r)=>{trouser(c,r.far,false);trouser(c,r.near,true)};
 return layers;
}
// Base B exposes the hands. Keep the approved grip and paint fingers over each held item.
export function noviceHands(c,r,bits=0){
 if(bits&33)return;
 for(const side of ['left','right'])joint(c,r[side].hand,()=>{
  path(c,'M-23 2 Q-22 -20 -8 -22 Q7 -26 18 -14 L21 8 Q15 23 0 22 Q-22 20 -23 2Z',grad(c,-20,-20,20,20,'#ffe2bc','#f6c69d','#d99975'),ink,3.4);
  path(c,'M-11 18 Q-15 10 -11 5 M-2 21 Q-7 13 -3 8 M8 20 Q2 12 8 7',null,'#b77859',2.3);
  path(c,'M-18 -3 Q-13 -16 -2 -17 Q11 -18 17 -9 L11 3 Q-7 6 -18 -3Z','#f8cfa8','#b87859',2.1);
  path(c,'M-14 -8 Q-5 -17 9 -11 L1 -10 L-6 -8Z','#fff0d7',null);
 });
}
