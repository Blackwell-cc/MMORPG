import { writeFileSync } from 'node:fs';
import { sharp, out, proof, createCanvas, loadImage, W, H, xy } from './common.mjs';
const layers={water:0,deck:1,depth:2};
export async function render(manifest, props){
  const {sprites,tiles}=manifest;
  const images={};
  for(const s of [...Object.values(sprites),manifest.shadow]) images[s.file]??=await loadImage(out+s.file);
  const sorted=props.slice().sort((a,b)=>layers[sprites[a.id].layer]-layers[sprites[b.id].layer]||a.y-b.y);
  async function view(x,y,w,h,zoom){
    const c=createCanvas(Math.round(w*zoom),Math.round(h*zoom)),g=c.getContext('2d');
    g.scale(zoom,zoom);g.translate(-x,-y);
    for(const t of tiles){
      if(t.x>=x+w||t.x+t.worldWidth<=x||t.y>=y+h||t.y+t.worldHeight<=y) continue;
      const img=await sharp(out+t.file).resize(t.worldWidth*zoom,t.worldHeight*zoom).png().toBuffer();
      g.drawImage(await loadImage(img),t.x,t.y,t.worldWidth,t.worldHeight);
    }
    for(const p of sorted){
      const s=sprites[p.id], scale=s.worldHeight/s.cell[1];
      if(p.x+s.worldWidth<x||p.x-s.worldWidth>x+w||p.y+s.worldHeight<y||p.y-s.worldHeight>y+h) continue;
      g.save();
      g.translate(p.x,p.y);
      if(p.flip)g.scale(-1,1);
      if(s.shadow){
        const [a,b]=s.shadow;
        g.drawImage(images[manifest.shadow.file],-a,-b,2*a,2*b);
      }
      g.drawImage(images[s.file],-s.anchor[0]*scale,-s.anchor[1]*scale,s.worldWidth,s.worldHeight);
      g.restore();
    }
    return c.toBuffer('image/png');
  }
  const map=await view(0,0,W,H,.25);
  writeFileSync(out+manifest.minimap.file,map);
  await sharp(map).jpeg({quality:92}).toFile(proof+'overview.jpg');
  for(const [name,a,b] of [['arch',858,122],['bridge',937,331],['spring',279,695],['camp',1412,412]]){
    const [x,y]=xy(a,b);
    const v=await view(Math.min(W-1920,Math.max(x-960,0)),Math.max(y-540,0),1920,1080,1);
    await sharp(v).jpeg({quality:91}).toFile(proof+name+'.jpg');
  }
  const original=Object.values(sprites).filter(s=>s.sourceRect && s.id!=='shelf');
  const c=createCanvas(1600,1390),g=c.getContext('2d');
  g.fillStyle='#102c29';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#efc578';g.font='bold 26px Arial';
  g.fillText('UPCLASS   /   AMBER ROOT                                      21    CUTOUTS                                      V103',39,47);
  let i=0;
  for(const [count,top,height] of [[4,78,334],[4,414,320],[4,736,300],[5,1038,174],[4,1214,160]]){
    for(let j=0;j<count;j++){
      const s=original[i++], x=25+j*(1550/count), w=1550/count-7;
      g.fillStyle=j%2?'#1e4139':'#224740';
      g.fillRect(x,top,w,height-6);
      const scale=Math.min((w-28)/s.cell[0],(height-55)/s.cell[1]);
      const sw=s.cell[0]*scale,sh=s.cell[1]*scale;
      g.drawImage(images[s.file],x+(w-sw)/2,top+(height-38-sh)/2,sw,sh);
      g.fillStyle='#fff0c4';g.font='bold 17px Arial';g.textAlign='center';
      g.fillText(s.id,x+w/2,top+height-21);
    }
  }
  await sharp(c.toBuffer('image/png')).jpeg({quality:94}).toFile(proof+'parts.jpg');
}
