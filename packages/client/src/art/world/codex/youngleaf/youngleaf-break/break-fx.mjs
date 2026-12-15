// คัดจาก previews/youngleaf-break/break-fx.mjs @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ
// Youngleaf · VFX only. Scrubbing never changes how shards fly or stars orbit.
// All geometry lives in actor space (100 units high, origin at its centre).
const TAU = 2 * Math.PI;
const sat = n => Math.max(0, Math.min(1, n));
const smooth = n => { const t = sat(n); return t*t*(3-2*t); };
const out = t => 1 - (1-sat(t))**3;
const fade = (t, from, to) => 1-smooth((t-from)/(to-from));

function path(c, points) {
  c.beginPath();
  for (let i = 0; i < points.length; ++i) {
    const [x,y] = points[i];
    if (i) c.lineTo(x,y); else c.moveTo(x,y);
  }
  c.closePath();
}
function fill(c, color, edge, width=1) {
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke();
  }
}
function band(c, y0, y1, stops) {
  const gradient = c.createLinearGradient(0,y0,0,y1);
  for (const [stop,color] of stops) gradient.addColorStop(stop,color);
  return gradient;
}
function halo(c,x,y,r,color) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle = g; c.fillRect(x-r,y-r,2*r,2*r);
}
function glint(c,x,y,r) {
  c.save();
  c.translate(x,y);
  path(c,[[0,-r],[r*.17,-r*.18],[r*.74,0],[r*.17,r*.18],[0,r],[-r*.17,r*.18],[-r*.74,0],[-r*.17,-r*.18]]);
  fill(c,'#ffffeb','#ffdc73',.65);
  c.restore();
}
const rim = [[0,-56],[19,-50],[37,-43],[58,-41],[56,-16],[53,6],[44,25],[26,42],[0,59],
             [-22,45],[-41,29],[-51,12],[-56,-11],[-58,-41],[-36,-44],[-18,-51]];
const fracture = rim.map(([x,y],i)=> {
  const f = .28 + ((i*7)%13)*.023;
  return [x*f + (i%2?3:-3),y*f-3];
});
const ice = ['#87faff','#12d8fc','#6daaff','#c6ffff'];
function crystal(c, broken, age, ratio) {
  const count = rim.length;
  const damage = broken ? 1 : 1-ratio;
  const scatter = broken ? out((age-.018)/.59) : 0;
  const energy = broken ? 1 : .35+.48*damage;
  c.save();
  c.globalAlpha *= broken ? fade(age,.22,.67) : .8;
  for (let i=0;i<count;i++) {
    const j=(i+1)%count;
    const a=rim[i], b=rim[j];
    const x=(a[0]+b[0])*.5, y=(a[1]+b[1])*.5;
    const reach = 53+(i*53%46);
    const side = i%2 ? 1 : -1;
    c.save();
    const dx=x*scatter*reach/59, dy=y*scatter*(y>0?.48:1.03)*reach/59;
    c.translate(x+dx,y+dy);
    c.rotate(scatter*side*(.95+(i*7%9)*.24));
    c.scale(1-.53*scatter,1-.47*scatter);
    c.translate(-x,-y);
    const outer=[a,b,fracture[j],fracture[i]];
    path(c,outer);
    const alpha=c.globalAlpha;
    c.globalAlpha *= broken ? .34+.54*sat(scatter*5) : .065+.034*(i%2);
    fill(c,ice[i%4]);
    c.globalAlpha = alpha;
    if (broken || (damage>.22 && (i*3%7)/7<damage*.43)) {
      c.beginPath(); c.moveTo(...a); c.lineTo(...fracture[i]);
      if (broken || (damage>.75 && i%3===0)) c.lineTo(3,-1);
      c.strokeStyle = broken?'#dcfeff':'#b9faffb3'; c.lineWidth = broken?1.9:1.35; c.stroke();
      if (broken) {
        path(c,[a,fracture[i],[fracture[i][0]*.68,fracture[i][1]*.65]]);
        fill(c,'#f5ffffb9');
      }
    }
    // Gold wire on each outside edge. Leave short breaks between facets.
    c.globalAlpha *= energy;
    path(c,[a,b,[b[0]*.93,b[1]*.93],[a[0]*.93,a[1]*.93]]);
    fill(c,i%3 ? '#61e9ff' : '#e2ffff','#82f4ff',.85);
    c.beginPath(); c.moveTo(...a); c.lineTo(...b);
    c.strokeStyle=broken?'#ffda65':'#ffda88'; c.lineWidth=broken?3:1.75; c.stroke();
    c.restore();
  }
  if (!broken || age<.18) {
    c.globalAlpha *= broken ? fade(age,0,.18) : .89;
    path(c,[[0,-62],[9,-54],[0,-44],[-9,-54]]);
    fill(c,'#115876','#ffd477',2);
    path(c,[[0,-59],[5,-54],[0,-49],[-5,-54]]);
    fill(c,'#92ffff');
  }
  c.restore();
}

// World-space rings stay below the feet. The radial burst only fires once.
function burst(c,t) {
  if (t<.86) {
    c.save();
    c.globalAlpha *= fade(t,.32,.85);
    const r=37+126*out(t/.82);
    const ring = (size,color,w)=>{
      c.beginPath(); c.ellipse(0,41,size,size*.34,0,0,TAU);
      c.lineWidth=w; c.strokeStyle=color; c.stroke();
    };
    ring(r,'#009ea976',10);
    ring(r,'#92fcff',3);
    ring(r*.91,'#fff2a7',1.7);
    c.restore();
  }
  if(t>.54)return;
  c.save();
  c.globalAlpha *= fade(t,.13,.54);
  halo(c,0,-6,115,'#ffe48cde');
  for(let i=0;i<22;i++){
    const a=TAU*(i+.052*(i%5))/22;
    const r=45+out(t/.24)*(48+(i*29%86));
    const width=3+i*9%13;
    c.save();
    c.translate(0,-5); c.scale(1,.65); c.rotate(a);
    path(c,[[29,0],[56,-width],[r,0],[75,width*.42]]);
    fill(c,i%3===0?'#fffbbc':'#ffbc36bf');
    path(c,[[36,0],[64,-width*.35],[r*.89,0]]);
    fill(c,'#ffffe6');
    c.restore();
  }
  c.restore();
}

function sparks(c,t) {
  for(let i=0;i<32;i++){
    const u=sat((t-(i%5)*.021)/(.54+(i*7%13)*.033));
    if(u<=0||u>=1)continue;
    const a=TAU*(i*.618034);
    const r=32+(72+(i*23%77))*out(u);
    const x=Math.cos(a)*r, y=Math.sin(a)*r*.59-26*u;
    c.save();
    c.globalAlpha *= fade(u,.47,1);
    if(i%3===1) glint(c,x,y,3+8*Math.sin(u*Math.PI));
    else {
      c.translate(x,y); c.rotate(a+u*1.4);
      const size=4+(i%6);
      path(c,[[-size,0],[0,-size*.44],[size,0],[0,size*.31]]);
      fill(c,i%3?'#36cfff':'#ffac34','#ffffdb',1.1);
      path(c,[[-size,0],[0,-size*.44],[size,0]]);
      fill(c,'#d5ffff');
    }
    c.restore();
  }
}

// Compact cut-corner lettering keeps the title independent of platform fonts.
const letters = [
  'M0 0H17L22 5V12L19 15 23 18V25L18 30H0Z M7 6V12H14L15 11V7L14 6Z M7 18V24H15L16 23V20L14 18Z',
  'M0 0H17L22 5V14L17 19 24 30H15L9 20H7V30H0Z M7 6V14H13L15 12V8L13 6Z',
  'M0 0H21V6H7V12H19V18H7V24H21V30H0Z',
  'M0 30L8 0H18L26 30H18L17 24H9L8 30Z M10 18H16L13 6Z',
  'M0 0H7V12L16 0H25L13 15 25 30H16L7 18V30H0Z'
];
let glyphs;
function title(c,t,calm) {
  glyphs ??= letters.map(d=>new Path2D(d));
  c.save();
  const pop = calm?1:.72+.47*out(t/.115)-.19*smooth((t-.115)/.135);
  c.translate(0,calm?-105:-94-13*out(t/.27));
  c.scale(pop,pop);
  c.transform(1,-.046,-.155,1,0,0);
  c.translate(-66,-15);
  const drawLayer=(y,width,color)=>{
    c.save(); c.translate(0,y);
    c.lineJoin='round'; c.strokeStyle=color; c.lineWidth=width;
    c.fillStyle=color;
    glyphs.forEach((g,i)=>{
      if(width)c.stroke(g); else c.fill(g,'evenodd');
      c.translate([27,28,23,29,0][i],0);
    });
    c.restore();
  };
  drawLayer(3,9,'#301725');
  drawLayer(0,8,'#49223a');
  drawLayer(0,6,'#ffcb61');
  drawLayer(1.5,3.8,'#913221');
  drawLayer(0,2.8,'#75301c');
  drawLayer(0,0,band(c,0,30,[[0,'#ffffff'],[.38,'#fffac9'],[.42,'#ffda52'],[1,'#ff9921']]));
  if(!calm) {
    const s=8+4*bump(t/.45);
    glint(c,-12,13,s); glint(c,145,16,s);
  }
  c.restore();
}
function bump(x){return Math.sin(Math.PI*sat(x))**2;}
function stars(c,t,calm) {
  c.save();
  c.translate(0,-61);
  if(!calm) {
    c.beginPath(); c.ellipse(0,0,41,7,-.075,0,TAU);
    c.lineWidth=2.1; c.strokeStyle='#ffca53a6'; c.stroke();
  }
  for(let i=0;i<3;i++) {
    const a=TAU*(i/3+.25+(calm?0:t*.71));
    const x=calm?(i-1)*30:41*Math.cos(a);
    const y=calm?(i===1?-4:1):Math.sin(a)*7-x*.075;
    const size=calm?9:9+2*Math.sin(a);
    c.save(); c.translate(x,y);
    c.rotate(calm?0:.28*Math.sin(a*2));
    halo(c,0,0,16,'#ffad27bb');
    c.beginPath();
    for(let p=0;p<10;p++) {
      const r=p%2?size*.49:size;
      const angle=TAU*p/10;
      c.lineTo(r*Math.sin(angle),-r*Math.cos(angle));
    }
    c.closePath();
    fill(c,band(c,-size,size,[[0,'#fffde1'],[.6,'#ffdc38'],[1,'#ff9f2e']]),'#773115',3.3);
    c.lineWidth=1.25; c.strokeStyle='#fff7ba'; c.stroke();
    c.restore();
  }
  c.restore();
}

export function breakFX(ctx, age, duration, ratio, layer, calm=false) {
  if (age>=0 && !(age<duration)) return;
  ctx.save();
  ctx.lineJoin='round'; ctx.lineCap='round';
  if(age<0) {
    if(layer==='front' && ratio>0) {
      if(calm) {
        halo(ctx,-43,0,24,'#80f7ff66'); halo(ctx,43,0,24,'#80f7ff66');
      } else crystal(ctx,false,0,sat(ratio));
    }
  }else{
    if (Number.isFinite(duration)) ctx.globalAlpha *= fade(age,Math.max(duration*.76,duration-.20),duration);
    if(layer==='back') {
      halo(ctx,0,24,88,'#ffaa3859');
      if(!calm)burst(ctx,age);
    }else if(layer==='front') {
      if(!calm){
        if(age<.67)crystal(ctx,true,age,0);
        if(age<1.06)sparks(ctx,age);
      }
      if(calm||age>.20){
        ctx.save();
        if(!calm)ctx.globalAlpha*=smooth((age-.20)/.15);
        stars(ctx,age,calm);
        ctx.restore();
      }
      ctx.save();
      if(!calm)ctx.globalAlpha*=fade(age,.84,1.08);
      if(ctx.globalAlpha>0)title(ctx,age,calm);
      ctx.restore();
    }
  }
  ctx.restore();
}
