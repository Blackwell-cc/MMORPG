// The clean body underneath equipment, never a hidden copy of outfit B.
const ink='#4c3227',rad=Math.PI/180;
function p(c,d,col,w=3){const a=new Path2D(d);c.fillStyle=col;c.fill(a);c.strokeStyle=ink;c.lineWidth=w;c.stroke(a)}
function j(c,a,fn,off=0){c.save();c.translate(a.x,a.y);c.rotate((a.a+off)*rad);fn();c.restore()}
// Same chest-local neck bridge as the accepted outfit03 / Monster Design fitting.
export function baseNeck(c,r){j(c,r.chest,()=>{
 const g=c.createLinearGradient(-20,-119,25,-91);g.addColorStop(0,'#bd785e');g.addColorStop(.5,'#f5bb94');g.addColorStop(1,'#ffdab3');
 p(c,'M-26 -89 L-21 -130 H24 L32 -90 L21 -67 H-23Z',g,3);
})}
export function baseTorso(c,r){j(c,r.chest,()=>{p(c,'M-49 -86 Q-25 -109 24 -102 L49 -84 L49 15 Q2 28 -50 15Z','#f3e2c8');p(c,'M-24 -97 Q0 -73 24 -97 Q25 -69 0 -67 Q-23 -70 -24 -97Z','#d4b89d',2)})}
export function baseArm(c,r,side){const b=r[side];j(c,b.shoulder,()=>p(c,'M-24 -6 Q-23 -25 0 -24 Q25 -23 25 -4 L24 56 Q0 67 -24 55Z','#eddbc0'),-90);j(c,b.elbow,()=>p(c,'M-22 -5 Q0 -19 22 -5 L22 42 Q0 52 -22 42Z','#eddbc0'),-90)}
export function baseLegs(c,r){
 for(const b of [r.far,r.near]){
  c.beginPath();c.moveTo(b.knee.x,b.knee.y);c.lineTo(b.ankle.x,b.ankle.y);c.lineCap='round';c.strokeStyle=ink;c.lineWidth=29;c.stroke();c.strokeStyle='#efc39e';c.lineWidth=23;c.stroke();
  j(c,b.hip,()=>p(c,'M-25 -10 Q0 -24 26 -10 L27 53 Q0 67 -27 53Z','#b8a28c'),-90);
  j(c,b.ankle,()=>{p(c,'M-17 -16 L15 -16 L17 -2 Q37 -1 38 13 Q20 24 -26 15 Q-31 4 -17 -3Z','#f1c8a5');c.beginPath();c.moveTo(16,10);c.lineTo(19,18);c.moveTo(26,8);c.lineTo(28,16);c.lineWidth=2;c.strokeStyle='#b47a59';c.stroke()});
 }
}
// Local to the held item's own wrist/grip transform. Never a final character overlay.
export function bareGrip(c){
 const skin=c.createLinearGradient(-17,-18,16,18);skin.addColorStop(0,'#ffe0bb');skin.addColorStop(.55,'#f4c49d');skin.addColorStop(1,'#d78e6a');
 p(c,'M-18 1 Q-19 -12 -11 -17 Q-2 -22 8 -17 Q16 -14 17 -4 L17 10 Q12 19 -1 17 Q-15 17 -18 8Z',skin,2.9);
 // Four curled fingers wrap the hilt; the thumb crosses them above the grip.
 c.strokeStyle='#b77b5c';c.lineWidth=1.8;
 c.stroke(new Path2D('M-10 5 Q-12 9 -8 14 M-2 5 Q-5 10 0 16 M6 4 Q3 9 9 14'));
 p(c,'M-16 -6 Q-10 -17 -1 -16 Q7 -16 12 -9 L7 -2 Q0 -5 -4 -3 Q-12 1 -16 -6Z','#f8d1ae',1.8);
}
