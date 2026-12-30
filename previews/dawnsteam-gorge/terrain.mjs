import {render,url,decode,write,save} from '../six-fields/common.mjs';
import {paths,root,width,height,id} from './roads.mjs';
await render(async page=>{
 await page.evaluate(async data=>{
  const img=new Image();img.src=data;await img.decode();
  const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{alpha:false})};
  const tex=[];
  for(let i=0;i<4;i++){
   const c=surface(608,608);c.drawImage(img,12+i%2*img.width/2,12+Math.floor(i/2)*img.height/2,img.width/2-24,img.height/2-24,0,0,608,608);
   const pixels=c.getImageData(0,0,608,608).data, tile=surface(512,512),out=tile.createImageData(512,512);
   for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const a=Math.max(0,1-x/96),b=Math.max(0,1-y/96),j=(y*608+x)*4;
    for(let ch=0;ch<3;ch++)out.data[(y*512+x)*4+ch]=(1-b)*((1-a)*pixels[j+ch]+a*(pixels[j+ch+2048]??0))+b*((1-a)*(pixels[j+ch+512*608*4]??0)+a*(pixels[j+ch+512*608*4+2048]??0));
    out.data[(y*512+x)*4+3]=255;
   }tile.putImageData(out,0,0);tex.push(tile.canvas);
  }
  globalThis.prepare=({width:w,height:h,paths})=>{
   const sx=w/1672,sy=h/941,mini=surface(1920,1080),ctx=surface(1920,1440);
   const mat=(i,s,angle=0)=>{const p=ctx.createPattern(tex[i],'repeat');p.setTransform(new DOMMatrix().rotate(angle).scale(s/sx,s/sy));return p};
   const frost=mat(0,1.02),snow=mat(1,.91,8),ice=mat(2,.85,-7),worn=mat(3,.84,3);
   const road=paths.map(s=>new Path2D(s));let seed=15901;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const patches=Array.from({length:165},()=>[rnd()*1672,rnd()*941,38+rnd()*87,rnd()]);
   const fade=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const [at,color] of stops)g.addColorStop(at,color);return g};
   globalThis.tile=({x,y,worldWidth:W,worldHeight:H})=>{
    const c=ctx;if(c.canvas.width!==W*2)c.canvas.width=W*2;if(c.canvas.height!==H*2)c.canvas.height=H*2;
    c.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);c.globalAlpha=1;c.fillStyle=frost;c.fillRect(0,0,1672,942);
    // Pattern layers are composited with world-aligned gradients for continuous tile edges.
    // Opaque backing canvases cannot mask alpha; instead draw graded material bands in a separate alpha canvas.
    const overlay=(pattern,stops,horizontal=false)=>{const a=document.createElement('canvas');a.width=W*2;a.height=H*2;const q=a.getContext('2d');q.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);q.fillStyle=pattern;q.fillRect(0,0,1672,942);q.globalCompositeOperation='destination-in';q.fillStyle=fade(q,0,0,horizontal?1672:0,horizontal?0:941,stops);q.fillRect(0,0,1672,942);c.save();c.resetTransform();c.drawImage(a,0,0);c.restore()};
    overlay(snow,[[0,'#ffffff00'],[.35,'#ffffff0a'],[.57,'#ffffff30'],[.75,'#ffffff90'],[1,'#fffffff9']],true);
    overlay(ice,[[0,'#ffffff00'],[.50,'#ffffff05'],[.72,'#ffffff38'],[.87,'#ffffffbc'],[1,'#fffffff4']]);
    for(const [u,v,r,z] of patches){
     if((u+r)*sx<x||(u-r)*sx>x+W||(v+r)*sy<y||(v-r)*sy>y+H)continue;
     let g=c.createRadialGradient(u,v,0,u,v,r);const opacity=v<350?.12:.075;
     g.addColorStop(0,z>.39?`rgba(215,180,131,${opacity})`:`rgba(109,100,97,${opacity})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(u-r,v-r,r*2,r*2);
    }
    // Feathered mineral floor in the concealed boss basin and large southern hunting clearing.
    for(const [u,v,rx,ry] of [[1350,209,185,110],[1110,656,260,112],[392,453,150,73]]){c.save();c.translate(u,v);c.scale(rx/ry,1);const a=c.createRadialGradient(0,0,ry*.54,0,0,ry*1.15);a.addColorStop(0,'#a594856e');a.addColorStop(.74,'#a5916e36');a.addColorStop(1,'#a5916e00');c.fillStyle=a;c.fillRect(-ry*1.2,-ry*1.2,ry*2.4,ry*2.4);c.restore();}
    c.lineCap='round';c.lineJoin='round';for(let i=road.length-1;i>=0;i--){const wide=i===2?7:i?15:22;c.strokeStyle='#b19b78';c.globalAlpha=i?.12:.19;c.lineWidth=wide*1.32;c.stroke(road[i]);for(const [size,a] of [[2.1,.05],[1.6,.14],[1.25,.28],[1,.54],[.78,.68]]){c.strokeStyle=worn;c.globalAlpha=a;c.lineWidth=wide*size;c.stroke(road[i])}}
    c.globalAlpha=1;const edge=c.createRadialGradient(840,460,300,840,460,960);edge.addColorStop(0,'#07131e00');edge.addColorStop(1,'#20374719');c.fillStyle=edge;c.fillRect(0,0,1672,942);
    const u=Math.round(x*1920/w),v=Math.round(y*1080/h);mini.drawImage(c.canvas,u,v,Math.round((x+W)*1920/w)-u,Math.round((y+H)*1080/h)-v);
    return c.canvas.toDataURL('image/webp',.79)
   };globalThis.mini=()=>mini.canvas.toDataURL('image/webp',.93);
  }
 },url(root+'floor.png'));
 await page.evaluate(args=>globalThis.prepare(args),{width,height,paths});const tiles=[];let bytes=0;
 for(let y=0;y<height;y+=720)for(let x=0;x<width;x+=960){const worldWidth=Math.min(960,width-x),worldHeight=Math.min(720,height-y);const t={file:'ground/'+x/960+'-'+y/720+'.webp',x,y,cell:[worldWidth*2,worldHeight*2],anchor:[0,0],worldWidth,worldHeight};const data=decode(await page.evaluate(t=>globalThis.tile(t),t));write(root+t.file,data);bytes+=data.length;tiles.push(t)}
 write(root+'floor.webp',decode(await page.evaluate(()=>globalThis.mini())));save(root+'tiles.json',tiles);console.log(id,tiles.length,bytes);
});
