// V83 · Static item icon. Coordinates are the top-left of the UI slot.
// The off-centre tip, curved glint and small star echo the original field drop.
export const durationS = 0;

export function paintJelly(ctx, t, { x = 0, y = 0, size = 128 } = {}, calm = false) {
  if (!(size > 0 && Number.isFinite(size))) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 128, size / 128);
  ctx.lineJoin = ctx.lineCap = 'round';

  function wash(g, stops) {
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }
  function curve(x, y, segments, fill, width = 0) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (const s of segments) ctx.bezierCurveTo(...s);
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = fill;
      ctx.stroke();
    } else {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }
  function oval(x, y, w, h, angle, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // A soft, slightly squashed drop, heavier on the left where it meets the ground.
  const drop = [
    [76, 11, 75, 18, 86, 30],
    [100, 46, 115, 61, 116, 82],
    [117, 99, 105, 110, 90, 114],
    [75, 118, 48, 120, 30, 113],
    [14, 107, 8, 95, 12, 77],
    [16, 56, 34, 43, 51, 31],
    [64, 22, 69, 12, 75, 10],
  ];
  const body = wash(ctx.createRadialGradient(43, 43, 3, 53, 50, 74), [
    [0, '#b3f7d8'], [0.3, '#77e6c6'], [0.57, '#4ccbb8'],
    [0.77, '#28a9a6'], [0.92, '#207b8c'], [1, '#23586c'],
  ]);
  curve(75, 10, drop, '#2f211e', 7.5);
  curve(75, 10, drop, body);
  ctx.clip();

  // Refraction along the base and the far edge.
  curve(12, 79, [
    [23, 99, 41, 94, 64, 86],
    [82, 80, 105, 65, 94, 41],
    [127, 66, 132, 117, 78, 122],
    [31, 131, 3, 111, 12, 79],
  ], wash(ctx.createLinearGradient(68, 77, 72, 119), [
    [0, '#157b89a8'], [0.45, '#166880b3'], [0.84, '#269ba0'], [1, '#69d9c2'],
  ]));
  curve(15, 83, [
    [16, 105, 42, 112, 63, 104],
    [88, 94, 105, 97, 112, 80],
    [107, 105, 88, 110, 67, 111],
    [42, 115, 16, 109, 15, 83],
  ], '#86e3c895');
  curve(46, 108, [[63, 109, 72, 101, 91, 103], [78, 109, 54, 112, 46, 108]], '#c2f6d7ad');
  curve(90, 41, [[107, 59, 115, 79, 106, 93], [110, 76, 102, 59, 90, 41]], '#90e5d2bd');
  curve(17, 85, [[14, 71, 31, 52, 49, 39], [30, 60, 23, 71, 17, 85]], '#d9ffe6bd');

  // The broad light plane bends over the crown, ending in a short, bright glint.
  curve(21, 66, [
    [29, 45, 65, 32, 74, 14],
    [75, 25, 84, 29, 86, 39],
    [88, 52, 65, 47, 50, 62],
    [41, 71, 27, 72, 21, 66],
  ], wash(ctx.createLinearGradient(65, 18, 49, 73), [
    [0, '#fffadcbb'], [0.5, '#e8ffe982'], [1, '#c1f3d42e'],
  ]));
  curve(73, 19, [[62, 34, 43, 40, 33, 52]], '#fff8dbae', 2.8);
  oval(43, 53, 13.5, 6.2, -0.75, '#fcfff3');
  oval(29, 70, 4.4, 3.3, -1.04, '#f9fff2');
  oval(73, 27, 2.5, 1.7, 1.12, '#fffde6');
  oval(102, 69, 6.7, 2.6, 1.18, '#a6f3e0');

  // Suspended bubbles and a single four-point sparkle, entirely inside the gel.
  oval(42, 87, 5, 4.5, -0.25, '#25878675');
  oval(42, 88, 4, 3.4, -0.25, '#84e7caad');
  oval(40.7, 85.7, 1.5, 1.1, -0.5, '#d3ffdf');
  oval(51, 78, 2.1, 2.1, 0, '#c3f4ceb8');
  oval(31, 94, 1.6, 1.6, 0, '#9fefd0');
  curve(80, 61, [
    [81, 71, 82, 74, 91, 76],
    [82, 77, 81, 80, 80, 91],
    [79, 80, 77, 77, 69, 76],
    [77, 74, 79, 71, 80, 61],
  ], '#fffbdc');
  ctx.restore();
}
