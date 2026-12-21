type Context = CanvasRenderingContext2D;

/** Visual embers and steam are evaluated only for props in the camera. */
export function emberParticle(index: number, seconds: number) {
  const life = ((seconds * .61 + index * .193) % 1 + 1) % 1;
  return { life, x: Math.sin(index * 51 + life * 6) * (.09 + life * .17), y: -life * .34 };
}

export function paintEmber(c: Context, file: string, w: number, h: number, ax: number, ay: number, t: number) {
  const brazier = file === "props/brazier.webp";
  const lava = file === "props/lava.webp";
  const spring = file === "props/spring.webp";
  if (!brazier && !lava && !spring) return;
  c.save();
  c.translate(-ax, -ay);
  const baseX = w * .5, baseY = h * (brazier ? .35 : lava ? .51 : .43);
  if (!spring) {
    c.globalCompositeOperation = "lighter";
    const pulse = .75 + .25 * Math.sin(t * 4);
    const glow = c.createRadialGradient(baseX, baseY, 0, baseX, baseY, w * .32);
    glow.addColorStop(0, "rgba(255,176,42,.23)");
    glow.addColorStop(1, "rgba(255,98,0,0)");
    c.globalAlpha *= pulse;
    c.fillStyle = glow;
    c.fillRect(baseX - w * .32, baseY - w * .32, w * .64, w * .64);
  }
  const count = spring ? 6 : 12;
  for (let i = 0; i < count; i++) {
    const p = emberParticle(i, t), x = baseX + p.x * w, y = baseY + p.y * h;
    c.save();
    c.globalAlpha *= (1 - p.life) * (spring ? .14 : .8);
    c.fillStyle = spring ? "#e9f8ff" : i % 3 === 0 ? "#fff2ad" : "#ff892b";
    c.beginPath();
    c.arc(x, y, spring ? (8 + p.life * 16) : 3 + (i % 3), 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();
}
