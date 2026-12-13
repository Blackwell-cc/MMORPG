// V96.4 · Three converging strokes and a short ground pulse.
// All coordinates are supplied in world pixels. t is the age of this click.
export const durationS = .42;
export const touchS = .17;
const tau = 2 * Math.PI;
const clamp = u => Math.max(0, Math.min(1, u));
const smooth = u => clamp(u) ** 2 * (3 - 2 * clamp(u));

function glow(c, x, y, w, h, color) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);
  g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle = g;
  c.fillRect(-1,-1,2,2);
  c.restore();
}

function stroke(c, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// A shallow parabolic jump over the projected floor plane. The tips always
// meet at (0,0), including on the front stroke coming up from below.
function streak(c, direction, index, t) {
  const u = clamp(t / touchS);
  const head = .13 + .87*(.54*u + .46*u*u);
  const tail = .87 * smooth((t-.121)/.116);
  const x = Math.cos(direction)*52;
  const y = Math.sin(direction)*32;
  const lift = [16,17,17][index];
  const px = q => (1-q) * x;
  const py = q => (1-q) * y - 4*lift*q*(1-q);
  const dx = -x;
  const dy = q => -y - 4*lift*(1-2*q);
  const a = px(head), b = py(head);
  const span = head-tail;
  const wide = [1.09,.96,1.2][index];
  // Short overlapping strokes give a soft blue halo with a bright inner edge.
  c.beginPath();
  c.moveTo(px(tail),py(tail));
  c.quadraticCurveTo(px(tail)+dx*span*.5,py(tail)+dy(tail)*span*.5,a,b);
  const aura = c.createLinearGradient(px(tail),py(tail),a,b);
  aura.addColorStop(0,'#227cff00');
  aura.addColorStop(.48,'#438cff');
  aura.addColorStop(1,'#51c1ff');
  c.save();
  const alpha = c.globalAlpha;
  for(const [width,opacity] of [[24,.035],[20,.055],[17,.085],[14,.1],[11,.19],[9,.18],[7,.34],[5,.44]]) {
    c.globalAlpha=alpha*opacity;
    stroke(c,aura,width*wide);
  }
  c.restore();
  glow(c,a,b,19,18,'#3384ff8c');
  const len = Math.hypot(dx,dy(head));
  const tip = Math.max(tail,head-Math.min(span*.45,8/len));
  // Outline the lit ribbon with its normal at each sample. The asymmetric
  // notch near the tip reads as motion towards the centre even on light soil.
  function edge(q, width, first=false) {
    const ny = dy(q);
    const scale = width * wide / Math.hypot(dx,ny);
    const X = px(q)-ny*scale, Y = py(q)+dx*scale;
    if (first) c.moveTo(X,Y);
    else c.lineTo(X,Y);
  }
  c.beginPath();
  edge(tail,0,true);
  for(let i=1;i<=6;i++) edge(tail+(tip-tail)*i/6, 3.15*Math.sqrt(i/6));
  edge(tip,4.1);
  edge(head,0);
  edge(tip,-4.1);
  for(let i=6;i>0;i--) edge(tail+(tip-tail)*i/6,-2.95*Math.sqrt(i/6));
  c.closePath();
  const beam = c.createLinearGradient(px(tail),py(tail),a,b);
  beam.addColorStop(0,'#509aff00');
  beam.addColorStop(.1,'#bff3ff90');
  beam.addColorStop(.55,'#baeeff');
  beam.addColorStop(1,'#ffffff');
  c.fillStyle=beam;
  c.fill();
  stroke(c,beam,.83);
  c.beginPath();
  c.moveTo(px(tail),py(tail));
  c.quadraticCurveTo(px(tail)+dx*span*.5,py(tail)+dy(tail)*span*.5,a,b);
  stroke(c,beam,1.25*wide);
}

function loop(c, r, inside, offset) {
  c.beginPath();
  if (inside) {
    // The broken light band belongs only to the destination circle.
    for (let i=0;i<14;i++) {
      const angle=offset + i*tau/14;
      const begin=angle+.04;
      c.moveTo(r*Math.cos(begin),r*.62*Math.sin(begin));
      c.ellipse(0,0,r,r*.62,0,begin,angle+tau/14-(i%2?.095:.018));
    }
  } else c.ellipse(0,0,r,r*.62,0,0,tau);
  stroke(c,'#1168ff0c',16);
  stroke(c,'#1561ea13',13);
  stroke(c,'#227dff1c',11);
  stroke(c,'#1e70fc25',9);
  stroke(c,'#3c93ff43',7);
  stroke(c,'#4eaaff60',5);
  stroke(c,'#83ccff90',3.85);
  stroke(c,'#b4efff',inside?2.8:1.85);
  stroke(c,'#fcffff',inside?1.55:.96);
}

function pulse(c, age, calm, nearby) {
  const q=clamp(age/.225);
  const k=1-(1-q)**2.9;
  const r=calm ? 38 : 5+38*k;
  const inner = calm ? .72 : 1-smooth((age-.153)/.05);
  const energy = calm ? .23 : 1-smooth((age-.028)/.114);
  c.save();
  c.globalAlpha*=1-smooth((age-.184)/.066);
  glow(c,0,0,r+20,(r+20)*.66,'#104fb953');
  glow(c,0,0,r+13,(r+13)*.7,'#3989fe40');
  c.save();
  c.globalAlpha*=energy;
  glow(c,0,0,r*1.2,r*.79,'#b9efffe5');
  glow(c,0,0,r+10,r*.69+7,'#62baffd7');
  glow(c,0,0,r,r*.62,'#d9f9ffcd');
  c.restore();
  c.lineCap='butt';
  loop(c,r,false,0);
  if (inner>0) {
    c.save();
    c.globalAlpha*=inner*(calm ? 1 : smooth(age/.045));
    c.beginPath();
    c.ellipse(0,0,r*.77,r*.77*.62,0,0,tau);
    stroke(c,'#3294ff80',8);
    stroke(c,'#72caff90',3);
    loop(c,r*.77,true,calm ? 0 : k*.22);
    c.restore();
  }
  if(!calm && age<.11) {
    c.save();
    c.globalAlpha*=1-smooth((age-.035)/.075);
    glow(c,0,0,r*1.35,r*.85,'#edffffee');
    c.restore();
  }
  if (nearby) {
    c.lineCap='round';
    c.beginPath();
    c.moveTo(-12,-8);
    c.quadraticCurveTo(1,-9,1,2);
    c.moveTo(-4,-2);c.lineTo(1,3);c.lineTo(6,-2);
    stroke(c,'#154581bc',5);
    stroke(c,'#e5ffff',2.65);
  }
  c.restore();
}

function refused(c,t,calm) {
  c.globalAlpha*=1-smooth((t-.285)/.135);
  const r=calm?30:22+8*smooth(t/.12);
  glow(c,0,-5,48,28,'#912223b8');
  c.lineCap='round';
  c.beginPath();
  for(const off of [0,Math.PI]) {
    const start=off-.99;
    c.moveTo(r*Math.cos(start),r*.56*Math.sin(start));
    c.ellipse(0,0,r,r*.56,0,start,off+.99);
  }
  stroke(c,'#fa553c9a',6);
  stroke(c,'#ffbb86',2.5);
  c.beginPath();
  c.moveTo(-10,-18);c.lineTo(10,2);
  c.moveTo(10,-18);c.lineTo(-10,2);
  stroke(c,'#af331c',9);
  stroke(c,'#ff6345',6);
  stroke(c,'#fff3cb',3.4);
}

export function paintWalkMarker(ctx,t,params,calm=false) {
  if (!Number.isFinite(t) || t<0 || t>=durationS || !params) return;
  const {x,y,result}=params;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const denied=result==='no-route' || result==='blocked';
  if (!denied && result!=='direct' && result!=='adjusted') return;
  ctx.save();
  try {
    ctx.translate(x,y);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    if (denied) return refused(ctx,t,calm);
    if (!calm && t<.221) {
      ctx.save();
      ctx.globalAlpha*=(.3+.7*smooth(t/.036))*(1-smooth((t-.162)/.059));
      for (let i=0;i<3;i++) streak(ctx,3.27+i*tau/3,i,t);
      ctx.restore();
    }
    if (calm || t>=touchS) pulse(ctx,t-touchS,calm,result==='adjusted');
  } finally {
    ctx.restore();
  }
}
paintWalkMarker.durationS=durationS;
