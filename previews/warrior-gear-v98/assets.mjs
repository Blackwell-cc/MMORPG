import { readFileSync } from 'node:fs';
import { data,root,createCanvas,GlobalFonts,files } from './data.mjs';
import { scenery } from '../walk-marker-v96/scenery.mjs';
export const fonts='previews/field-hud/prompt/';
export const read=path=>readFileSync(root+path);
export function initFonts(){
  for(const weight of ['Medium','SemiBold'])GlobalFonts.registerFromPath(root+fonts+'Prompt-'+weight+'.ttf','Prompt');
}
// Match both edges in a narrow strip so the moving review background can wrap.
export async function village(){
  const {floor,front}=await scenery({map:'town',origin:{y:1330}},1632,864,1,3840,1115);
  floor.getContext('2d').drawImage(front,0,0);
  const loop=createCanvas(1536,864),c=loop.getContext('2d');
  c.drawImage(floor,-48,0);
  for(let i=0;i<48;i++){
    const a=.5*(1-i/48);
    c.globalAlpha=a;
    c.drawImage(floor,1584+i,0,1,864,i,0,1,864);
    c.drawImage(floor,47-i,0,1,864,1535-i,0,1,864);
  }
  return loop;
}
export const slots=[
  [1,'เสื้อ','เกราะหมาป่าคราม','azure-wolf-outfit'],
  [2,'กางเกง','กางเกงหมาป่าคราม','azure-wolf-pants'],
  [4,'มือขวา','ดาบหมาป่าคราม','azure-wolf-sword'],
  [8,'มือซ้าย','โล่หมาป่าคราม','azure-wolf-shield'],
  [16,'หมวกแยกชิ้น','หมวกหนัง','cap']
];
export const manifest={
  status:'proposal',scope:'visual review only',faces:'right (mirror for left, keep slot IDs)',
  cell:'source rectangle and world scale in frames[].rect [x,y,w,h,anchorX,anchorY,scale=0.25], anchors in atlas coordinates, run cells local',
  anchor:'feet',worldHeight:512*.228*data.unit,worldHeightNote:'idle/run nominal cell height, not opaque extent',
  frameMs:{idle:'one pose, 3700 ms breath',walk:data.distance*1000/data.speed/8,attack:'warp sourceMs to timesMs, holdMs at contact'},
  keys:slots.map(([bit,slot,name,icon])=>({bit,slot,name,icon:'art/final/items-v93/png/'+icon+'.png'})),
  sources:{...files,village:'art/final/village-v69/',crest:'art/final/quest-ui-v71/guild-crest.png',fonts,license:fonts+'OFL.txt'},
  rights:'Project sources and original Canvas fittings for UPCLASS Online. Prompt under SIL OFL. No third-party reference images embedded.',
  ...data
};
