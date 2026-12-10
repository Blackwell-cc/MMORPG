// The two small CanvasTextures persist across replays. World geometry stays in pixels.
export function progress(now, action) {
  const { startedAt: a, resolvesAt: b } = action;
  return now < a || now >= b ? null : (now - a) / (b - a);
}
export function warning(c, p) {
  c.clearRect(0, 0, 320, 320);
  c.save();
  c.translate(160, 160);
  function circle(r, fill, line, width) {
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * Math.PI);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke();
  }
  // The fixed rim is the danger boundary. Only the inner timer expands.
  circle(150, '#e830212e', '#682336', 7);
  circle(150, null, '#ff714d', 4);
  circle(145, null, '#fff5cf', 2);
  circle(145 * p, '#ff35264a', '#ffeb91', 3);
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath();
    c.moveTo(-8, -140);
    c.lineTo(8, -140);
    c.lineTo(0, -128);
    c.closePath();
    c.fillStyle = '#fff3b0';
    c.fill();
    c.strokeStyle = '#993929';
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}
export function trail(c, p) {
  c.clearRect(0, 0, 256, 192);
  c.save();
  c.translate(32, 112);
  c.globalAlpha = Math.min(1, p * 9, (1 - p) * 2.5);
  c.scale(0.62 + 0.38 * Math.min(1, p * 3), 1);
  c.rotate((p - 0.46) * 0.42);
  c.shadowColor = '#ff9f18';
  c.shadowBlur = 13;
  const ribbon = (path, color) => {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  };
  ribbon('M4 4 Q99 2 174 -48 Q152 -3 37 8 Z', '#ff9737');
  ribbon('M5 3 Q108 -5 173 -48 Q123 2 42 5 Z', '#fff078');
  ribbon('M17 3 Q112 -9 171 -46 Q121 -4 48 3 Z', '#fffef5');
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4,
      r = i ? 12 + p * 45 : 0,
      k = i ? 2 + (i % 4) : 13;
    c.save();
    c.translate(124 + r * Math.cos(a), -20 + r * Math.sin(a));
    c.scale(k, k);
    ribbon('M0 -1.65 L.19 -.2 L1 0 L.19 .2 L0 1.65 L-.19 .2 L-1 0 L-.19 -.2Z', '#fffbd2');
    c.restore();
  }
  c.restore();
}
