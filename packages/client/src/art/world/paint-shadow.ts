type Context = CanvasRenderingContext2D;
type View = {x:number;y:number;width:number;height:number};

/** Local, cosmetic shadow energy. The effect has no hitbox or damage. */
export function shadowMote(i: number, t: number) {
  const phase = ((i * .173 + t * .13) % 1 + 1) % 1;
  return {phase, x: Math.sin(i * 12 + phase * 6.28), y: -phase};
}

export function paintShadow(c: Context, file: string, w: number, h: number, ax: number, ay: number, t: number) {
  if (file !== "props/mirror.webp" && file !== "props/pavilion.webp" && file !== "props/shadow-ledge.webp") return;
  const mirror = file === "props/mirror.webp";
  const count = mirror ? 14 : file === "props/pavilion.webp" ? 10 : 3;
  c.save();
  c.translate(-ax, -ay);c.globalCompositeOperation = "lighter";
  for (let i = 0; i < count; i++) {
    const p = shadowMote(i, t), x = w * (.5 + p.x * .23), y = h * (.87 + p.y * .49);
    const opacity = Math.sin(Math.PI * p.phase) * .64;
    c.save();c.globalAlpha *= opacity;
    c.fillStyle = i % 3 ? "#b59bfa" : "#e1d9ff";
    c.beginPath();c.arc(x,y,3+i%3,0,Math.PI*2);c.fill();
    c.restore();
  }
  if (mirror) {
    const x=w*.5,y=h*.54,r=w*.16;
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,"rgba(149,105,255,.22)");glow.addColorStop(1,"rgba(149,105,255,0)");
    c.globalAlpha*=.75+.25*Math.sin(t*1.6);c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
  }
  c.restore();
}

// Wisps stay low around the landmarks and never tint the whole screen.
export function shadowMist(c: Context, v: View, t: number) {
  const sites: readonly [number, number, number][] = [[3550,1800,460],[7000,2470,370],[4200,3440,310],[1650,1810,250]];
  c.save();
  for (const [x,y,r] of sites) {
    if(x+r<v.x||x-r>v.x+v.width||y+r<v.y||y-r>v.y+v.height)continue;
    for(let i=0;i<5;i++){
      const a=shadowMote(i,t),cx=x+a.x*r*.68,cy=y+Math.sin(i*1.71+t*.22)*r*.17;
      c.save();c.translate(cx,cy);c.scale(1,.27);
      const glow=c.createRadialGradient(0,0,0,0,0,r*.48);
      glow.addColorStop(0,"rgba(172,148,226,.085)");glow.addColorStop(1,"rgba(172,148,226,0)");
      c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
  }
  c.restore();
}
