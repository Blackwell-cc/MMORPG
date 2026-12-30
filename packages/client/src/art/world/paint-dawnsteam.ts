/** Ripples and rising steam on thermal springs. Cosmetic and motion-aware. */
export function paintDawnsteam(c: CanvasRenderingContext2D, file: string, w: number, h: number, ax: number, ay: number, t: number, calm: boolean): void {
  const waters = file === "props/falls.webp" ? [[.64,.76],[.79,.89]] :
    file === "props/pool.webp" ? [[.34,.42],[.71,.68]] :
    file === "props/vent.webp" ? [[.5,.45]] :
    file === "props/ravine.webp" ? [[.54,.70],[.44,.91]] :
    file === "props/spring-shelf.webp" ? [[.46,.31],[.64,.88]] : [];
  if (!waters.length) return;
  c.save();
  c.translate(-ax,-ay);
  for (const [u,v] of waters) {
    const x = w*u!, y = h*v!;
    if (!calm && file !== "props/vent.webp") {
      for (let i=0;i<2;i++) {
        const phase = (t*.45+i*.5)%1;
        c.save();
        c.globalAlpha *= .55*(1-phase);
        c.strokeStyle = "#d4fdf1";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(x,y,w*(.025+.07*phase),h*(.018+.025*phase),0,0,Math.PI*2);
        c.stroke();
        c.restore();
      }
    }
    for (let i=0;i<3;i++) {
      const phase = calm ? (i+1)/4 : (t*.24+i/3)%1;
      const sx = x+Math.sin(phase*4+i)*w*.041, sy = y-h*(.02+.30*phase);
      const radius = w*(.027+.04*phase);
      const steam = c.createRadialGradient(sx,sy,0,sx,sy,radius);
      steam.addColorStop(0,"rgba(238,246,240,.20)");
      steam.addColorStop(1,"rgba(238,246,240,0)");
      c.save();
      c.globalAlpha *= Math.sin(Math.PI*phase);
      c.fillStyle = steam;
      c.fillRect(sx-radius,sy-radius,radius*2,radius*2);
      c.restore();
    }
  }
  c.restore();
}
