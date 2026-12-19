// G16.44 • Guard's server-confirmed lifetime drives both sides of the orbit.
// Local world pixels, with the character's feet at (0, 0). No combat state here.
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function halo(c: Ctx, radius: number, color: string) {
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "#48dfff00");
  c.fillStyle = glow;
  c.fillRect(-radius, -radius, radius * 2, radius * 2);
}

function outline(c: Ctx) {
  c.beginPath();
  c.moveTo(0, -20);
  c.quadraticCurveTo(7, -15, 17, -15);
  c.lineTo(15, 0);
  c.bezierCurveTo(14, 8, 8, 15, 0, 20);
  c.bezierCurveTo(-8, 15, -14, 8, -15, 0);
  c.lineTo(-17, -15);
  c.quadraticCurveTo(-7, -15, 0, -20);
  c.closePath();
}

export function energyShield(c: Ctx, hit = 0) {
  halo(c, 36 + hit * 9, hit > 0 ? "#c4faff9c" : "#25cbff70");
  c.lineJoin = "round";
  const enamel = c.createLinearGradient(-13, -20, 13, 20);
  enamel.addColorStop(0, "#d6ffff");
  enamel.addColorStop(.32, "#2ebbd9");
  enamel.addColorStop(1, "#07548b");
  outline(c);
  c.fillStyle = enamel;
  c.fill();
  c.strokeStyle = "#155073";
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = "#ffdc82";
  c.lineWidth = 3.3;
  c.stroke();
  c.save();
  c.scale(.79, .8);
  outline(c);
  c.strokeStyle = "#edffff";
  c.lineWidth = 1.5;
  c.stroke();
  c.restore();
  // Raised centre ridge and a gold diamond keep the tiny shield readable.
  c.beginPath();
  c.moveTo(0, -13); c.lineTo(0, 13);
  c.strokeStyle = "#e0ffff"; c.lineWidth = 1.8; c.stroke();
  c.beginPath();
  c.moveTo(0, -8); c.lineTo(6, -1); c.lineTo(0, 7); c.lineTo(-6, -1); c.closePath();
  c.fillStyle = "#ffcf67"; c.fill();
  c.strokeStyle = "#fff6d7"; c.lineWidth = 1.2; c.stroke();
}

/** Split trails on their own depth, so no tail jumps over the character's face. */
export function paintShieldOrbit(c: Ctx, age: number, left: number, calm: boolean, front: boolean, hitAge = 10) {
  if (age < 0 || !(left > 0)) return;
  const open = calm ? 1 : .74 + .26 * clamp(age / .25);
  const hit = hitAge >= 0 ? 1 - clamp(hitAge / .32) : 0;
  const angle = calm ? .42 : .42 + age * TAU / 3.2;
  const radiusX = 72 * open, radiusY = 20 * open, centreY = -43;
  c.save();
  c.globalAlpha *= clamp(left / .3) * (front ? .96 : .78);
  for (let i = 0; i < 3; i++) {
    const head = angle + i * TAU / 3;
    const span = TAU / 3 + .08;
    for (let j = 12; j > 0; j--) {
      const a = head - span * j / 12, b = a + span / 12;
      if ((Math.sin((a + b) / 2) >= 0) !== front) continue;
      const strength = .24 + .76 * (1 - (j - .5) / 12);
      c.beginPath();
      c.moveTo(Math.cos(a) * radiusX, centreY + Math.sin(a) * radiusY);
      c.lineTo(Math.cos(b) * radiusX, centreY + Math.sin(b) * radiusY);
      c.lineCap = "round";
      c.lineWidth = 2 + 7 * strength;
      c.strokeStyle = `rgba(36,176,255,${strength * .35})`; c.stroke();
      c.lineWidth = .7 + 2 * strength;
      c.strokeStyle = `rgba(192,255,255,${strength * .85})`; c.stroke();
    }
    const depth = Math.sin(head);
    if ((depth >= 0) !== front) continue;
    c.save();
    c.translate(Math.cos(head) * radiusX, centreY + depth * radiusY);
    const scale = .83 + .13 * depth;
    c.scale(scale * (.93 + .07 * Math.abs(Math.cos(head))), scale);
    c.rotate(calm ? 0 : -.09 * Math.cos(head));
    energyShield(c, hit);
    c.restore();
  }
  c.restore();
}
