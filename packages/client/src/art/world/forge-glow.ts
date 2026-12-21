/** Paint in local rig coordinates, after the weapon. */
export function forgeGlow(c: CanvasRenderingContext2D, x: number, y: number, level: number, now: number, calm: boolean, attacking: boolean) {
  if (level < 7) return;
  const flare = attacking && !calm;
  const radius = (level === 10 ? 78 : 57) * (flare ? 1.28 : 1) * (calm ? 1 : 1 + 0.09 * Math.sin(now * 5));
  const color = level === 10 ? "#ff9730" : "#ffc441";
  c.save();
  c.translate(x,y);
  c.globalCompositeOperation = "lighter";
  const aura = c.createRadialGradient(0,0,0,0,0,radius);
  aura.addColorStop(0, "#ffec9bda");
  aura.addColorStop(.38, color + "74");
  aura.addColorStop(1, color + "00");
  c.fillStyle = aura;
  c.fillRect(-radius,-radius,2*radius,2*radius);
  if (flare && level === 10) {
    c.save();
    c.rotate(now * 3);
    c.fillStyle = "#fff9bd";
    for (let ray = 0; ray < 8; ray++) {
      c.rotate(Math.PI / 4);
      c.globalAlpha = ray % 2 ? .42 : .8;
      c.beginPath();
      c.moveTo(-5, 0);
      c.lineTo(0, ray % 2 ? radius * .50 : radius * .85);
      c.lineTo(5, 0);
      c.fill();
    }
    c.restore();
  }
  if (!calm) for (let i = 0; i < level - 4; i++) {
    const t = (now * .9 + i * .371) % 1;
    const sx = Math.sin(9 * i + now) * radius * .5, sy = -radius * t;
    c.fillStyle = "#fff7a9";
    c.globalAlpha = Math.sin(Math.PI * t);
    c.fillRect(sx-2, sy-7, 4, 14);
    c.fillRect(sx-6, sy-2, 12, 4);
  }
  c.restore();
}
