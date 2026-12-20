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
 const skin=c.createLinearGradient(-19,-20,18,21);skin.addColorStop(0,'#ffe0bb');skin.addColorStop(.5,'#f4c49d');skin.addColorStop(1,'#d78e6a');
  p(c,'M-23 2 Q-22 -20 -8 -22 Q7 -26 18 -14 L21 8 Q15 23 0 22 Q-22 20 -23 2Z',skin,3.4);
  c.strokeStyle='#b77b5c';c.lineWidth=2.3;const line=new Path2D('M-11 18 Q-15 10 -11 5 M-2 21 Q-7 13 -3 8 M8 20 Q2 12 8 7');c.stroke(line);
  p(c,'M-18 -3 Q-13 -16 -2 -17 Q11 -18 17 -9 L11 3 Q-7 6 -18 -3Z','#f8d1ae',2);
}
