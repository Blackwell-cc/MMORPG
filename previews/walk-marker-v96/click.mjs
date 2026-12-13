// Produce a single local, offline effect sampler. The scene is a still plate.
// This file has no movement or input handlers for the live game.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { root, createCanvas, scenery, paintScene } from './scenery.mjs';
import { presses } from './presses.mjs';
import { samples } from './samples.mjs';

const dir = root+'coord/screens-v96/';
mkdirSync(dir, {recursive:true});
const example = samples().square;
const width=1680, height=945;
const scene=await scenery(example,width,height,2.15*width/1280,3860,1335);
const image=createCanvas(width,height);
paintScene(image.getContext('2d'),scene,example,-1,{still:true});
const plate=image.toBuffer('image/webp',93).toString('base64');
const painter=readFileSync(root+'art/proposals/walk-marker-v96/paint-walk-marker.mjs','utf8');
const frame=readFileSync(new URL('./click-template.html',import.meta.url),'utf8');
const html=frame.replace('/* PLACE_MARKER_HERE */',()=>painter)
  .replace('PLATE_WEBP',()=>plate)
  .replace('PRESSES_HERE',()=>JSON.stringify(presses));
writeFileSync(dir+'V96-click.html',html);
console.log('Wrote V96-click.html');
