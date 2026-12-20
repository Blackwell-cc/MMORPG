// Only the rendering moves. The rail crossing is traversable at every phase.
export const railAngle = Math.atan2(-50,125);
export function cartOffset(ms:number,calm:boolean) {
  if(calm)return {dx:0,dy:0};
  const u = Math.sin(2*Math.PI*ms/12800);
  return {dx:Math.round(100*7584/1672*u),dy:Math.round(-40*4266/941*u)};
}

export function strikeAge(ms:number) {
  const beat = ms%3200;
  return beat>=680 ? beat-680 : beat;
}

export function paintSparks(ctx:CanvasRenderingContext2D,h:number,ms:number) {
  const t = strikeAge(ms)/600;
  if (t>=1) return;
  ctx.save();
  ctx.translate(0,-h*.78);
  ctx.globalAlpha*=1-t;
  ctx.globalCompositeOperation="lighter";
  const glow=ctx.createRadialGradient(0,0,0,0,0,54);
  glow.addColorStop(0,"#ffb438");glow.addColorStop(1,"#ff661100");
  ctx.fillStyle=glow;ctx.fillRect(-54,-54,108,108);
  ctx.lineCap="round";
  for(let i=0;i<17;i++){
    const vx=(i%2?1:-1)*(28+i*41%125),vy=44+i*71%165;
    ctx.strokeStyle=i%3?"#ff9726":"#ffed87";
    ctx.lineWidth=2+i%3;
    ctx.beginPath();
    for(const u of [Math.max(0,t-.068),t])ctx.lineTo(vx*u,188*u*u-vy*u);
    ctx.stroke();
  }
  ctx.restore();
}
