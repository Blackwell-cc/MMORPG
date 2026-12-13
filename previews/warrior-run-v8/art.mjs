const RUN_WIDTH = 424;
const CELL_HEIGHT = 512;

function polygon(ctx, points) {
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

const torso = [
  [0, 0], [424, 0], [424, 343], [250, 343], [248, 324],
  [234, 331], [211, 333], [195, 332], [186, 315], [179, 333],
  [154, 331], [136, 323], [122, 313], [116, 306], [113, 311],
  [96, 319], [83, 330], [70, 331], [63, 316], [54, 309], [0, 309],
];
const sword = [[104, 304], [121, 322], [140, 344], [151, 366], [132, 359],
  [113, 347], [94, 327], [84, 317]];

// Boundaries follow the trousers under the tunic in each source drawing.
// The upper drawing is copied from pose 1 in every cell.
const legAlignment = [[0,0],[0,0],[0,-3],[0,2],[-5,3],[-2,2],[-3,0],[-8,4]];
const hipLines = [
  [[117,320],[151,329],[179,330],[189,317],[204,331],[237,326],[249,316]],
  [[122,320],[153,332],[178,334],[190,319],[203,331],[234,328],[248,315]],
  [[119,324],[152,332],[178,337],[188,324],[201,321],[226,309],[251,309],[276,328]],
  [[118,324],[153,332],[182,333],[194,324],[211,312],[239,305],[251,306],[271,321]],
  [[116,315],[149,320],[178,321],[187,314],[201,325],[228,328],[241,319]],
  [[116,314],[148,317],[177,314],[188,309],[204,304],[227,303],[248,314]],
  [[119,319],[149,329],[172,328],[187,320],[204,309],[233,304],[249,306],[269,322]],
  [[116,320],[151,326],[176,326],[186,317],[200,310],[225,308],[248,309],[266,323]],
];

function copiedUpper(source) {
  const canvas = document.createElement('canvas');
  canvas.width = RUN_WIDTH;
  canvas.height = CELL_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  polygon(ctx, torso);
  polygon(ctx, sword);
  ctx.clip();
  ctx.drawImage(source, 0, 0, RUN_WIDTH, CELL_HEIGHT, 0, 0, RUN_WIDTH, CELL_HEIGHT);
  return canvas;
}

export function composeRun(source) {
  const atlas = document.createElement('canvas');
  atlas.width = RUN_WIDTH * 4;
  atlas.height = CELL_HEIGHT * 2;
  const ctx = atlas.getContext('2d');
  const upper = copiedUpper(source);
  for (let index = 0; index < 8; index++) {
    const column = index % 4 * RUN_WIDTH;
    const row = Math.floor(index / 4) * CELL_HEIGHT;
    ctx.save();
    ctx.translate(column, row);
    ctx.translate(...legAlignment[index]);
    const hip = hipLines[index].map(([x,y]) => [x, y - 4]);
    const left = hip[0];
    const right = hip.at(-1);
    ctx.beginPath();
    polygon(ctx, [[0, 338], [78, 334], [100, 337], left, ...hip.slice(1),
      [right[0], 346], [385, 387], [RUN_WIDTH, CELL_HEIGHT], [0, CELL_HEIGHT]]);
    ctx.clip();
    ctx.drawImage(source, column, row, RUN_WIDTH, CELL_HEIGHT, 0, 0, RUN_WIDTH, CELL_HEIGHT);
    ctx.restore();
    ctx.drawImage(upper, column, row);
  }
  return atlas;
}

export function groundShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.translate(80, 24);
  ctx.scale(1, .23);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 73);
  gradient.addColorStop(0, 'rgba(28,35,28,.43)');
  gradient.addColorStop(.50, 'rgba(29,36,29,.27)');
  gradient.addColorStop(1, 'rgba(30,38,30,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(-73, -73, 146, 146);
  return canvas;
}
