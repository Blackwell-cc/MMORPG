import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { paintJelly } from '../../art/final/shop-v83/paint-jelly.mjs';
const { createCanvas } = createRequire(new URL('../npc-motion-v71/package.json', import.meta.url))(
  '@napi-rs/canvas',
);
const canvas = createCanvas(128, 128);
paintJelly(canvas.getContext('2d'), 0);
writeFileSync(
  new URL('../../art/final/shop-v83/slime-jelly.png', import.meta.url),
  canvas.toBuffer('image/png'),
);
