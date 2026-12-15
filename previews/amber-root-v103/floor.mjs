// Continuous terrain material sampled in world coordinates. No placed object is in a floor tile.
import { W, H, CW, CH, random, out, src, sharp, createCanvas, fields } from './common.mjs';
import { paths } from './routes.mjs';
const rng = random(1039);
const table = Float32Array.from({length:65536},()=>rng()-.5);
const clamp = x=>Math.max(0, Math.min(1, x));
function noise(x,y,size){
  x=x/size+100; y=y/size+100;
  const i=x|0, j=y|0, a=x-i, b=y-j, k=i+317*j;
  return ((1-a)*table[k&65535]+a*table[(k+1)&65535])*(1-b)
       + ((1-a)*table[(k+317)&65535]+a*table[(k+318)&65535])*b;
}
function reflect(v,w) {
  const p = Math.abs(v)%(2*w);
  return Math.floor(p>w ? 2*w-p : p);
}
function roads() {
  const d = new Uint8Array(W*H).fill(255);
  const stones=[];
  for(const path of paths){
    for(let i=0;i<path.length;i++){
      const [x,y] = path[i];
      for(let py=Math.max(0,Math.floor(y-101));py<=Math.min(H-1,y+101);py++){
        const dy=(y-py)**2;
        for(let px=Math.max(0,Math.floor(x-101));px<=Math.min(W-1,x+101);px++){
          const idx=py*W+px, dist=(x-px)**2+dy;
          if(dist<d[idx]*d[idx]) d[idx]=Math.sqrt(dist);
        }
      }
      if(i && rng()<.73){
        const a=Math.atan2(y-path[i-1][1],x-path[i-1][0]);
        const side=(rng()-.5)*125;
        stones.push([x-Math.sin(a)*side,y+Math.cos(a)*side,1.2+6*rng()**3,rng()-.5]);
      }
    }
  }
  return {d,stones};
}
export const tiles=[];
for(let y=0;y<H;y+=CH) for(let x=0;x<W;x+=CW) {
  tiles.push({file:'ground/'+(x/CW)+'-'+(y/CH)+'.webp',x,y,cell:[CW*2,CH*2],anchor:[0,0],
    worldWidth:CW,worldHeight:CH,...fields,source:'Amber grass tile and editable paths.json • V103'});
}
export async function renderFloor(){
  const {data:tex,info:{width:tw,height:th}}=await sharp(src+'floor.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const {d,stones}=roads();
  const mask=Buffer.alloc(W*H);
  const canvas=createCanvas(CW*2,CH*2), g=canvas.getContext('2d');
  const tile=g.createImageData(CW*2,CH*2);
  for(const {x:tx,y:ty,file} of tiles){
    const pixels=tile.data;
    // One colour sample per world pixel and four half-pixel texture samples per output pixel block.
    for(let j=0;j<CH;j++){
      const y=ty+j;
      for(let i=0;i<CW;i++){
        const x=tx+i, idx=y*W+x;
        const shade=noise(x,y,435), m=noise(x,y,87), grain=noise(x,y,15);
        const edge=clamp(Math.min(x,y,W-x,H-y)/545);
        const sun=clamp(.52+shade*.94+m*.37+.18*Math.sin(x/420+y/326))*edge;
        const light=shade*15 + m*13 + grain*5;
        const base=[-24+83*sun+light,-24+43*sun+6*edge+light,10+12*sun+light*.68];
        const distance=d[idx];
        let a=0, dirt=0;
        if(distance<102){
          const n=noise(x,y,29), grit=noise(x,y,5);
          a=clamp((65-distance+23*n+17*grain+11*grit)/25)*(.83+.09*grain);
          dirt=15*n+12*grain+18*grit+12*sun+9*m;
        }
        mask[idx]=Math.round(a*255);
        const u=x*1.25+noise(x,y,256)*90+.37*y, v=y*1.23+noise(y,x,351)*108-.26*x;
        for(let dj=0;dj<2;dj++) for(let di=0;di<2;di++){
          const s=3*(reflect(u+di*.65,tw-1)+tw*reflect(v+dj*.65,th-1));
          const k=((2*j+dj)*CW*2+2*i+di)*4;
          pixels[k]=(tex[s]+base[0])*(1-a)+a*(145+dirt);
          pixels[k+1]=(tex[s+1]+base[1])*(1-a)+a*(124+dirt);
          pixels[k+2]=(tex[s+2]+base[2])*(1-a)+a*(95+dirt);
          pixels[k+3]=255;
        }
      }
    }
    g.putImageData(tile,0,0);
    g.save();
    g.scale(2,2);g.translate(-tx,-ty);
    for(const [x,y,r,angle] of stones){
      if(x<tx-10||x>tx+CW+10||y<ty-10||y>ty+CH+10) continue;
      for(const [offset,color] of [[1.3,'#49372f67'],[0,'#e0c39785']]){
        g.fillStyle=color;
        g.beginPath();g.ellipse(x,y+offset,r,r*.5,angle,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
    await sharp(g.getImageData(0,0,CW*2,CH*2).data,{raw:{width:CW*2,height:CH*2,channels:4}})
      .removeAlpha().webp({quality:84,effort:4}).toFile(out+file);
  }
  await sharp(mask,{raw:{width:W,height:H,channels:1}}).toColourspace('b-w').png().toFile(out+'trail-mask.png');
}
if(process.argv.includes('--floor')) await renderFloor();
