import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {mkdirSync,readFileSync} from 'node:fs';
export const requireTools=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
export const {createCanvas,loadImage,Path2D,GlobalFonts}=requireTools('@napi-rs/canvas');
globalThis.Path2D=Path2D;
export const project=fileURLToPath(new URL('../../',import.meta.url)),here=fileURLToPath(new URL('./',import.meta.url));
export const out=project+'coord/screens-v99/';
mkdirSync(out,{recursive:true});
export const paths={face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',
 shield:'art/final/items-v93/png/azure-wolf-shield.png',shadow:'art/final/warrior-v8/shadow.png'};
export const art=async()=>Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([k,v])=>[k,await loadImage(project+v)])));
export const read=p=>readFileSync(project+p);
export const fonts='previews/field-hud/prompt/';
for(const weight of ['Medium','SemiBold'])GlobalFonts.registerFromPath(project+fonts+'Prompt-'+weight+'.ttf','Prompt');
