// คัดจาก previews/warrior-play-v99f/ink.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
// Deterministic Canvas painters shared by the rig, the seal and the release.
export const TAU=2*Math.PI;
export const clamp=x=>Math.min(1,Math.max(0,x));
export function ease(x){const k=clamp(x);return k*k*(3-2*k)}
export function path(c,p,close=false){
  c.beginPath();c.moveTo(...p[0]);
  for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
  if(close)c.closePath();
}
export function fill(c,p,color){path(c,p,true);c.fillStyle=color;c.fill()}
export function halo(c,x,y,r,color,alpha){
  if(alpha<=0||r<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(.4,color+'80');g.addColorStop(1,color+'00');
  c.save();c.globalAlpha*=clamp(alpha);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
export function jewel(c,x,y,r,color,tilt=0){
  if(r<=0)return;
  c.save();c.translate(x,y);c.rotate(tilt);
  fill(c,[[0,-r],[r*.19,-r*.19],[r*.73,0],[r*.19,r*.19],[0,r],[-r*.19,r*.19],[-r*.73,0],[-r*.19,-r*.19]],color);
  c.restore();
}
// A filled, tapered brush stroke. No round joints or bright overlaps.
export function brush(c,points,width,color,profile=k=>Math.sin(Math.PI*k)**.66){
  if(points.length<2)return;
  // Corner cutting removes polygonal joins on the short, fast return stroke.
  for(let pass=0;pass<2&&points.length>4;pass++){
    const next=[points[0]];
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[xx,yy]=points[i];
      next.push([x*.75+xx*.25,y*.75+yy*.25],[x*.25+xx*.75,y*.25+yy*.75]);
    }
    next.push(points.at(-1));points=next;
  }
  const a=[],b=[],last=points.length-1;
  for(let i=0;i<=last;i++){
    const p=points[Math.max(0,i-1)],q=points[Math.min(last,i+1)];
    const dx=q[0]-p[0],dy=q[1]-p[1],k=.5*width*profile(i/last)/(Math.hypot(dx,dy)||1);
    const [x,y]=points[i];
    a.push([x-dy*k,y+dx*k]);b.push([x+dy*k,y-dx*k]);
  }
  fill(c,a.concat(b.reverse()),color);
}
