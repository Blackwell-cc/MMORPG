/** Shared screen-space gauge for the character plate and the portrait panel. */
type Vital = "life" | "mana" | "health";
const facets = {
  life: ["#d6ff96", "#58e28a", "#18aa71", "#077358"],
  mana: ["#c8faff", "#62ccff", "#318ae9", "#2954b3"],
  health: ["#ffd5b0", "#ff796d", "#ed4059", "#ac203f"],
} as const;

export function vitalMeter(c: CanvasRenderingContext2D, x: number, y: number,
  w: number, h: number, value: number, kind: Vital, panel = false, trail = value, flash = 0): void {
  const [light, top, mid, base] = facets[kind];
  const fraction = Math.min(1, Math.max(0, value));
  const rim = panel ? 2.5 : 1.7;
  const width = w - rim * 2, height = h - rim * 2;
  c.save();
  c.translate(x, y);
  const casing = c.createLinearGradient(0, 0, 0, h);
  casing.addColorStop(0, panel ? "#ffdd96" : "#e6c888");
  casing.addColorStop(0.48, "#85643e");
  casing.addColorStop(1, "#ba9157");
  c.beginPath();
  c.roundRect(0, 0, w, h, h / 2);
  c.lineWidth = panel ? 2.4 : 2;
  c.strokeStyle = "#191925";
  c.stroke();
  c.fillStyle = casing;
  c.fill();
  c.save();
  c.beginPath();
  c.roundRect(rim, rim, width, height, height / 2);
  c.clip();
  c.fillStyle = "#202032";
  c.fillRect(0, 0, w, h);
  if (trail > fraction) {
    const amber = c.createLinearGradient(0, rim, 0, h - rim);
    amber.addColorStop(0, "#fff5c6");
    amber.addColorStop(1, "#ed9c47");
    c.fillStyle = amber;
    c.fillRect(rim, rim, width * trail, height);
    if (flash > 0) {
      c.fillStyle = `rgba(255,252,223,${flash})`;
      c.fillRect(rim, rim, width * trail, height);
    }
  }
  if (fraction > 0) {
    const fill = c.createLinearGradient(0, rim, 0, h - rim);
    fill.addColorStop(0, light);
    fill.addColorStop(0.24, top);
    fill.addColorStop(0.55, mid);
    fill.addColorStop(1, base);
    const span = fraction * width;
    c.fillStyle = fill;
    c.fillRect(rim, rim, span, height);
    c.fillStyle = "#ffffff49";
    c.fillRect(rim, rim + height * 0.13, span, height * 0.21);

  }
  c.restore();
  c.restore();
}

/** Faceted heart and water drop. Keep the HP and MP text beside them. */
export function vitalGem(c: CanvasRenderingContext2D, x: number, y: number, mana: boolean): void {
  c.save();
  c.translate(x, y);
  c.beginPath();
  if (mana) {
    c.moveTo(0, -9);
    c.bezierCurveTo(2, -6, 7, -1, 7, 2);
    c.bezierCurveTo(7, 11, -7, 11, -7, 2);
    c.quadraticCurveTo(-7, -1, 0, -9);
  } else {
    c.moveTo(0, 8);
    c.bezierCurveTo(-21, -5, -5, -13, 0, -5);
    c.bezierCurveTo(5, -13, 21, -5, 0, 8);
  }
  c.closePath();
  c.strokeStyle = "#24192a";
  c.lineWidth = 4.5;
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = "#ffdc98";
  c.stroke();
  const tint = c.createLinearGradient(0, -7, 0, 8);
  tint.addColorStop(0, mana ? "#aeffff" : "#ffad8b");
  tint.addColorStop(0.52, mana ? "#259bfb" : "#ff4451");
  tint.addColorStop(1, mana ? "#203ea3" : "#af122f");
  c.fillStyle = tint;
  c.fill();
  c.beginPath();
  c.ellipse(mana ? -2.5 : -4, mana ? 0 : -4, 2.6, 1.4, -0.8, 0, Math.PI * 2);
  c.fillStyle = "#fffbe4";
  c.fill();
  c.restore();
}
