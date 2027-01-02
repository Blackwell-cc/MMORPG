import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const dir = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(import.meta.url);
const { build } = require(process.env.UPCLASS_ESBUILD_MODULE || 'esbuild');
const result = await build({
  entryPoints: [path.join(dir, 'preview.mjs')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  loader: { '.webp': 'dataurl', '.png': 'dataurl' },
});
const template = fs.readFileSync(path.join(dir, 'template.html'), 'utf8');
fs.writeFileSync(
  path.join(dir, 'review.html'),
  template.replace('%%SCRIPT%%', result.outputFiles[0].text.replaceAll('</script', '<\\/script')),
);
console.log('Built static Cleric II fitting review, no runtime source modified.');
