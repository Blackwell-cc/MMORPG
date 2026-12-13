// V96.3 • A short local flash at one world-space endpoint, not a trail.
// The caller supplies the route result and elapsed seconds.
export const durationS = 0.68;
export const touchS = 0.25;
export const dropHeight = 116;
const tau = 2 * Math.PI;
const styles = {
  gold:  { deep:'#b35b05', light:'#ffbe1a', mid:'#ffe456', hot:'#ffffc7' },
  azure: { deep:'#1147a6', light:'#009aff', mid:'#38e2ff', hot:'#dbffff' },
  leaf:  { deep:'#237434', light:'#50e94c', mid:'#afff52', hot:'#f2ffbf' },
  error: { deep:'#8a1d20', light:'#ff4438', mid:'#ff8564', hot:'#fff1be' },
};
const clamp = n => Math.max(0, Math.min(1, n));
function smooth(n) {
  n = clamp(n);
  return n * n * (3 - 2 * n);
}
function line(c, ink, width) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke();
}
function facet(c, points, fill, stroke, weight) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) {
    if (i) c.lineTo(points[i], points[i + 1]);
    else c.moveTo(points[i], points[i + 1]);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) line(c, stroke, weight);
}

// Local transparent falloffs preserve detail on the village stones. All glows
// are bounded gradients or nested strokes, without a full-frame blur pass.
function light(c, x, y, rx, ry, color) {
  c.save();
  c.translate(x,y);
  c.scale(rx,ry);
  const grad = c.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,color);
  const half = Math.round(parseInt(color.slice(7),16) * .53);
  grad.addColorStop(0.36,color.slice(0,7) + half.toString(16).padStart(2,'0'));
  grad.addColorStop(1,color.slice(0,7) + '00');
  c.fillStyle = grad;
  c.fillRect(-1,-1,2,2);
  c.restore();
}
function arc(c, r, start, sweep, p, width, full) {
  c.beginPath();
  c.ellipse(0,0,r,r*.49,0,start,start+sweep);
  if (full) {
    line(c,p.light+'17',width+10);
    line(c,p.mid+'2e',width+4);
  }
  if (width>4) {
    line(c,p.light+'ce',width+2);
    line(c,p.mid+'9b',width);
  } else {
    line(c,p.mid,width);
    line(c,p.hot,Math.max(.85,width*.36));
  }
}
function chevron(c, x, y, w, h, p, opacity) {
  c.save();
  c.globalAlpha *= opacity;
  c.translate(x,y);
  const pts = [-w,-h, 0,-h*.45, w,-h, w,-h*.52, 0,0, -w,-h*.52];
  facet(c,pts,p.light+'c7',p.light+'22',6);
  facet(c,pts,p.mid+'cd',p.hot+'dc',1.05);
  facet(c,[-w,-h,0,-h*.45,0,0,-w,-h*.52],p.hot+'a3');
  c.restore();
}
function ray(c, side, rise, p, alpha) {
  // A pair of tapered splashes, each returning to the single point of contact.
  c.save();
  c.scale(side*(.52+.48*alpha),.66+.34*alpha);
  c.globalAlpha *= alpha;
  c.beginPath();
  c.moveTo(1,0);
  c.quadraticCurveTo(11,-rise,36,-rise*.85);
  c.quadraticCurveTo(13,-rise*.79,1,0);
  c.fillStyle = p.mid;
  c.fill();
  line(c,p.light+'34',4);
  line(c,p.hot,.78);
  facet(c,[25,-rise*.93,32,-rise*1.1,36,-rise*1.1,31,-rise*1.02],p.hot+'da');
  c.restore();
}
function glint(c, x, y, r, p) {
  c.save();
  c.translate(x,y);
  light(c,0,0,r*2,r*2,p.mid+'75');
  facet(c,[-r,0,-r*.2,-r*.2,0,-r*1.55,r*.2,-r*.2,r,0,r*.2,r*.2,0,r*1.55,-r*.2,r*.2],p.hot);
  c.restore();
}

function landing(c, p, style, phase, calm) {
  const { expand, bloom, turn, fall } = phase;
  const r = 25 + 9 * expand;
  light(c,0,0,61,32,'#0a1a2960');
  light(c,0,0,54,26,p.light+(calm?'52':'8e'));
  if (!calm) {
    light(c,0,-1,49,11,p.mid+'65');
    light(c,0,-22,49,48,p.light+'66');
  }
  const start = .24 + turn;
  c.lineCap = 'butt';
  if (style === 'gold') {
    for (let i=0;i<2;i++) arc(c,r,start+i*Math.PI,Math.PI-.31,p,2.1,!calm);
    arc(c,6.3,0,tau,p,1.55,false);
  } else {
    const blue = style === 'azure';
    arc(c,r*.84,0,tau,p,1.85,!calm);
    for (let i=0;i<2;i++) {
      const a = (blue ? .4 : -.57) + turn + i * Math.PI;
      arc(c,r+7,a,blue?1.46:1.14,p,blue?4.4:5.5,!calm);
    }
    if (blue && !calm) {
      for (let i=0;i<3;i++) arc(c,r*.43,i*tau/3-turn,1.36,p,1.6,false);
    } else arc(c,6,0,tau,p,1.55,false);
  }
  if (!calm) {
    c.save();
    c.globalAlpha *= bloom*.42;
    arc(c,17+31*expand,0,tau,p,1,false);
    light(c,0,0,38,10,p.hot+'ea');
    c.restore();
    if (style === 'azure') {
      for (const side of [-1,1]) {
        c.save();
        c.scale(side,1);
        c.translate(33+fall*5,-16);
        c.rotate(-1.09);
        for(let i=0;i<3;i++) chevron(c,0,-i*7,5,7,p,bloom*(.93-i*.23));
        c.restore();
      }
    } else {
      ray(c,1,27+4*expand,p,bloom);
      ray(c,-1,17+5*expand,p,bloom*.88);
    }
    if (bloom > 0) {
      c.save();
      c.globalAlpha *= bloom;
      glint(c,20+7*expand,-14-15*expand,2.3,p);
      glint(c,-17-8*expand,-10-13*expand,1.85,p);
      c.restore();
    }
  }
}

function goldPointer(c,p,calm) {
  const pts = [-6,-39,6,-39,6,-23,14,-23,0,0,-14,-23,-6,-23];
  if (!calm) {
    light(c,0,-21,31,43,p.light+'a2');
    facet(c,pts,p.light+'55',p.light+'21',8);
  }
  facet(c,pts,p.mid+'af',p.deep+'84',2.8);
  facet(c,[0,0,-14,-23,-6,-23,-6,-39,0,-39],p.hot+'67');
  facet(c,[0,0,6,-23,14,-23],p.light+'a1');
  facet(c,pts,p.mid+'21',p.hot,1.4);
  if (!calm) {
    facet(c,[-6,-41,6,-41,6,-46,-6,-46],p.mid+'db',p.hot+'c3',.9);
    facet(c,[-6,-48,6,-48,6,-52,-6,-52],p.mid+'8a',p.hot+'91',.8);
  }
}
function crystal(c,p,calm) {
  if (!calm) {
    light(c,0,-25,33,38,p.light+'85');
    facet(c,[-24,-49,24,-49,0,0],p.light+'42',p.mid+'88',1.45);
    facet(c,[-24,-49,-7,-40,0,0],p.mid+'35');
    facet(c,[24,-49,-7,-40,0,0],p.light+'4d');
    facet(c,[-18,-38,18,-38,0,-2],p.light+'49',p.mid+'ba',1.55);
  }
  facet(c,[-12,-26,12,-26,0,0],p.deep+'88',p.light,2.4);
  facet(c,[-12,-26,12,-26,0,0],p.mid+'7b',p.hot,1.28);
  facet(c,[-12,-26,0,-21,0,0],p.hot+'b8');
  chevron(c,0,-28,8,8,p,1);
  if (!calm) chevron(c,0,-36,7,7,p,.8);
}
function foliage(c,p,calm,fall) {
  if (!calm) light(c,0,-22,25,35,p.light+'7d');
  for(let i=(calm?1:2);i>=0;i--) {
    const y = -i*(14+fall*2);
    chevron(c,0,y,11+i,16,p,1-.12*i);
  }
}
function bend(c,p,calm) {
  if (!calm) light(c,0,-16,26,28,p.light+'94');
  c.lineCap='round';
  c.beginPath();
  c.moveTo(-18,-30);
  c.quadraticCurveTo(0,-30,0,-12);
  line(c,p.deep+'bc',9);
  line(c,p.mid,6.8);
  line(c,p.hot,3.8);
  facet(c,[-11,-15,0,0,11,-15],p.mid,p.deep+'df',3.5);
  facet(c,[-11,-15,0,0,11,-15],p.mid,p.hot,1.6);
  facet(c,[-10,-15,0,0,0,-15],p.hot+'95');
}
function refused(c,phase,calm) {
  const p=styles.error;
  light(c,0,-4,55,32,'#551526ad');
  light(c,0,-8,46,32,p.light+'80');
  for(let i=0;i<2;i++) arc(c,23+8*phase.expand,i*Math.PI-.95,1.9,p,2.8,!calm);
  c.translate(0,-9-7*phase.fall);
  c.lineCap='round';
  c.beginPath();
  c.moveTo(-10,-10); c.lineTo(10,10);
  c.moveTo(10,-10); c.lineTo(-10,10);
  if (!calm) line(c,p.light+'33',17);
  line(c,p.deep+'a6',10);
  line(c,p.light,8);
  line(c,p.hot,3.4);
}

// t is elapsed seconds. x,y are world pixels at the actual route endpoint.
// The fallback style is for review. Do not infer a result from a position.
export function paintWalkMarker(ctx, t, params, calm = false) {
  if (!Number.isFinite(t) || t < 0 || t >= durationS || !params) return;
  const {x, y, result, style = 'gold'} = params;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (style !== 'gold' && style !== 'azure' && style !== 'leaf') return;
  const denied = result === 'no-route' || result === 'blocked';
  if (!denied && result !== 'direct' && result !== 'adjusted') return;

  // The origin stays on the chosen patch of ground for the entire event.
  // Only the arrow translates. Its point is at local (0,0) on all styles.
  const u = clamp(t / touchS);
  const fall = calm ? 0 : (1-u) * (1+.42*u);
  const after = t-touchS;
  const wave = 1 - (1-clamp(after/.18)) ** 3;
  const phase = {
    fall,
    expand: calm ? 1 : wave,
    turn: calm ? 0 : .58 * smooth(after/.19),
    bloom: calm || after < 0 ? 0 : 1 - smooth((after-.065)/.135),
  };
  ctx.save();
  try {
    ctx.translate(x,y);
    ctx.globalAlpha *= 1 - smooth((t-.46)/.22);
    ctx.lineJoin='round';
    if (denied) {
      refused(ctx,{ fall:0, expand:calm?1:smooth(t/.12) },calm);
      return;
    }
    const p = styles[style];
    if (!calm && after < 0) {
      // An immediate quiet point of reference under the descending arrow.
      light(ctx,0,0,36,17,p.light+'66');
      ctx.save();
      ctx.globalAlpha *= .71 + u*.23;
      for (let i=0;i<2;i++) arc(ctx,25,i*Math.PI+.24,Math.PI-.31,p,1.65,false);
      arc(ctx,4.4,0,tau,p,1.4,false);
      ctx.restore();
    } else {
      landing(ctx,p,style,phase,calm);
    }
    ctx.translate(0,-dropHeight*fall);
    if (!calm && u>0 && u<1) {
      // A short vertical streak falls with the arrow. No stroke along the route.
      const tail = result==='adjusted'?19:35;
      const length = 20 + 19*u;
      const beam = ctx.createLinearGradient(0,-tail,0,-tail-length);
      beam.addColorStop(0,p.mid+'90');
      beam.addColorStop(1,p.light+'00');
      ctx.save();
      ctx.globalAlpha *= Math.sin(Math.PI*u);
      facet(ctx,[-5,-tail,-2,-tail-length,2,-tail-length,5,-tail],beam);
      facet(ctx,[-11,-tail+4,-9,-tail+4,-9,-tail-length*.66],beam);
      facet(ctx,[11,-tail+7,9,-tail+7,10,-tail-length*.84],beam);
      ctx.restore();
    }
    if (result === 'adjusted') bend(ctx,p,calm);
    else if (style === 'gold') goldPointer(ctx,p,calm);
    else if (style === 'azure') crystal(ctx,p,calm);
    else foliage(ctx,p,calm,fall);
    if (phase.bloom>0) {
      ctx.save();
      ctx.globalAlpha *= phase.bloom;
      light(ctx,0,0,27,6,p.hot+'ec');
      glint(ctx,0,0,4.6,p);
      ctx.restore();
    }
  } finally {
    ctx.restore();
  }
}
paintWalkMarker.durationS = durationS;
