import sharp from 'sharp';
import { poses } from './poses.mjs';
const items = [];
for (let i = 0; i < 8; i++) {
  const { W, H, frame, blinkAt } = await poses(i);
  for (const [j, k] of [0, 5, blinkAt, 10, 17].entries()) {
    const input = await sharp(frame(k), { raw: { width: W, height: H, channels: 4 } })
      .resize({ height: 309 })
      .png()
      .toBuffer();
    items.push({ input, left: j * 221, top: (i % 4) * 312 });
  }
  if (i % 4 === 3)
    await sharp({ create: { width: 1105, height: 1248, channels: 3, background: '#a8c2af' } })
      .composite(items.splice(0))
      .png()
      .toFile('dist/check' + i + '.png');
}
