import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const client = createRequire(new URL('../../packages/client/package.json', import.meta.url));
export default {
  root,
  publicDir: 'art',
  base: './',
  resolve: { alias: { phaser: client.resolve('phaser').replace(/phaser[.]js$/, 'phaser.esm.js') } },
  server: { host: '127.0.0.1', port: 5187, strictPort: true },
};
