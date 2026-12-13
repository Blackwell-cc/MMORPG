// Standalone review only. Use the existing V80 village art and camera.
import { start } from '../guide-v77/serve.mjs';
import { entries } from '../village-v69/serve.mjs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
for (const name of ['index.html', 'shop.css', 'shop.mjs', 'market.mjs', 'samples.mjs'])
  entries.set('/' + name, here + name);
entries.set('/', here + 'index.html');
entries.set('/coin.png', here + '../../art/final/coin-v63/coin.png');
entries.set('/slime-jelly.png', here + '../../art/final/shop-v83/slime-jelly.png');
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5283).on('listening', () => console.log('http://127.0.0.1:5283/'));
