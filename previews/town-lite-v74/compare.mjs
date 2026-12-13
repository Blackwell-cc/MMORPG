import { root, out, read, sharp } from './source.mjs';

// Lossless 1:1 crops. Both columns use the same matte so translucent edges remain comparable.
const { files } = read(out + 'manifest.json');
const rows = [
  ['v69/minimap.png', 'หมู่บ้าน', 782, 92],
  ['v64/minimap.png', 'ทุ่งใบอ่อน', 450, 214],
  ['v69/guild-hall.png', 'กิลด์', 328, 211],
  ['v69/gate.png', 'ประตูเมือง', 30, 58],
  ['v69/inn.png', 'โรงเตี๊ยม', 124, 136],
];
const layers = [];
const width = 356, height = 156;
const centers = [24 + width / 2, 42 + 1.5 * width];
const fontfile = root + 'previews/field-hud/prompt/Prompt-SemiBold.ttf';
async function title(text, x, y, size, color, align = 'center') {
  const input = await sharp({
    text: {
      text: '<span foreground="' + color + '">' + text + '</span>',
      font: 'Prompt SemiBold ' + size, fontfile, rgba: true,
    },
  }).png().toBuffer();
  const { width, height } = await sharp(input).metadata();
  const left = align === 'left' ? x : align === 'right' ? x - width : x - width / 2;
  layers.push({ input, left: Math.round(left), top: Math.round(y - height / 2) });
}
await title('ต้นฉบับ PNG', centers[0], 31, 23, '#f7dd9d');
await title('WebP  V74', centers[1], 31, 23, '#f7dd9d');
for (const [i, [key, label, left, top]] of rows.entries()) {
  const f = files[key];
  const y = 88 + i * (height + 42);
  const paths = [root + f.sourcePath, out + f.file];
  for (const [index, path] of paths.entries()) {
    const x = centers[index] - width / 2;
    const input = await sharp(path).extract({ left, top, width, height })
      .flatten({ background: '#556444' }).png().toBuffer();
    layers.push({ input, top: y, left: x });
    const size = ((index ? f.bytes : f.sourceBytes) / 1000).toFixed(1) + ' kB';
    await title(label, x, y - 18, 17, '#f6eed6', 'left');
    await title(size, x + width, y - 18, 16, '#bed0b3', 'right');
  }
}
await title('ภาพตัดขนาดจริง 1:1    •    ขนาดไฟล์คิดทั้งภาพ', 389, 1066, 15, '#bed0b3');
await sharp({ create: { width: 778, height: 1094, channels: 3, background: '#1b332d' } })
  .composite(layers).webp({ lossless: true, effort: 3 })
  .toFile(root + 'previews/town-lite-v74/comparison.webp');
