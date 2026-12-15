import { out, meta, fields, save } from './common.mjs';
import { tiles, renderFloor } from './floor.mjs';
import { pack } from './sprites.mjs';
import { arrange } from './layout.mjs';
import { landmarks, clearings, knots } from './routes.mjs';
import { render } from './render.mjs';

if(!process.argv.includes('--reuse-floor')) await renderFloor();
const {sprites,defs,shadow}=await pack();
const props=arrange(sprites,defs);
const manifest={
  ...meta,worldUnits:'px',worldSize:[meta.width,meta.height],status:'proposal',
  source:'UPCLASS Online • owner-selected B concept • rebuilt layers for review • see coord/visual-handoff-v103.md',
  tiles,sprites,shadow,landmarks,clearings,
  placement:meta.id+'.layout.json',definitions:'prop-defs.json',paths:'paths.json',
  minimap:{id:'minimap',file:'minimap.png',cell:[1920,1080],anchor:[0,0],worldWidth:meta.width,
    worldHeight:meta.height,...fields,source:'Composite of exported layers. No people, labels or pins.'},
};
save(out+'map.json',meta);
save(out+'manifest.json',manifest);
save(out+manifest.placement,props);
save(out+manifest.definitions,defs);
save(out+manifest.paths,{worldSize:manifest.worldSize,interpolation:'uniform Catmull-Rom',knots,
  mask:'trail-mask.png',maskChannel:'8-bit grayscale',maskSize:manifest.worldSize});
await render(manifest,props);
console.log(meta.id,props.length,'placements',Object.keys(sprites).length,'definitions');
