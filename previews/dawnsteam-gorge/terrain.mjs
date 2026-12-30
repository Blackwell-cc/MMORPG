import {render,url,decode,write,save} from '../six-fields/common.mjs';
import {paths,root,width,height,id} from './roads.mjs';
await render(async page=>{
 await page.evaluate(async ({newPlate,oldPlate})=>{
  const images=await Promise.all([newPlate,oldPlate].map(async src=>{const img=new Image();img.src=src;await img.decode();return img}));
  const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{alpha:false})};
  const tex=[];
  for(const img of images)for(let i=0;i<4;i++){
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
   const stone=mat(4,1.12),stoneFine=mat(0,1.20,0),stoneWide=mat(7,1.02,0),woodland=mat(1,.91,0),snow=mat(5,1.02,0),snowDetail=mat(2,1.12,0),worn=mat(3,.88,0);
   const road=paths.map(s=>new Path2D(s));let seed=15901;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const patches=Array.from({length:165},()=>[rnd()*1672,rnd()*941,38+rnd()*87,rnd()]);
   const fade=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const [at,color] of stops)g.addColorStop(at,color);return g};
   globalThis.tile=({x,y,worldWidth:W,worldHeight:H})=>{
    const c=ctx;if(c.canvas.width!==W*2)c.canvas.width=W*2;if(c.canvas.height!==H*2)c.canvas.height=H*2;
    c.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);c.globalAlpha=1;c.fillStyle=stone;c.fillRect(0,0,1672,942);
    // The green southern woods and pale alpine rock meet the mineral valley in irregular belts.
    // Every mask uses world coordinates; adjacent ground tiles meet without seams.
    const overlay=(pattern,paintMask)=>{
      const a=document.createElement('canvas');a.width=W*2;a.height=H*2;
      const q=a.getContext('2d');q.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);
      q.fillStyle=pattern;q.fillRect(0,0,1672,942);
      q.globalCompositeOperation='destination-in';
      const mask=document.createElement('canvas');mask.width=W*2;mask.height=H*2;
      const m=mask.getContext('2d');m.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);
      const spot=(u,v,rx,ry,opacity)=>{m.save();m.translate(u,v);m.scale(rx/ry,1);const g=m.createRadialGradient(0,0,ry*.38,0,0,ry);
        g.addColorStop(0,`rgba(255,255,255,${opacity})`);g.addColorStop(.62,`rgba(255,255,255,${opacity*.76})`);g.addColorStop(1,'transparent');m.fillStyle=g;m.fillRect(-ry,-ry,2*ry,2*ry);m.restore();};
      paintMask(m,spot);
      q.save();q.resetTransform();q.drawImage(mask,0,0);q.restore();
      c.save();c.resetTransform();c.drawImage(a,0,0);c.restore();
    };
    overlay(stoneFine,(m,spot)=>{
      for(const [u,v,rx,ry,a] of [[235,445,215,130,.75],[590,295,190,130,.48],[862,220,145,94,.86],[1260,538,150,105,.55],[980,751,250,110,.82],[1596,433,105,85,.68]])spot(u,v,rx,ry,a);
    });
    overlay(stoneWide,(m,spot)=>{
      for(const [u,v,rx,ry,a] of [[388,148,190,100,.63],[749,482,180,111,.66],[1230,245,210,157,.72],[1350,715,225,140,.76],[432,724,125,160,.55]])spot(u,v,rx,ry,a);
    });
    overlay(woodland,(m,spot)=>{
      m.fillStyle=fade(m,0,0,0,941,[[0,'#ffffff00'],[.55,'#ffffff00'],[.73,'#ffffff30'],[.87,'#ffffffd6'],[1,'#ffffff']]);m.fillRect(0,0,1672,942);
      for(const [u,v,rx,ry,a] of [[115,290,200,130,.72],[130,638,180,126,.85],[350,118,270,85,.7],[695,67,260,96,.58],[716,416,130,97,.65],[990,425,180,100,.88],[1172,427,139,112,.92],[1233,544,260,68,.59],[830,786,210,75,.76],[1540,783,180,130,.66]])spot(u,v,rx,ry,a);
    });
    overlay(snow,(m,spot)=>{
      m.fillStyle=fade(m,0,0,1672,0,[[0,'#ffffff00'],[.73,'#ffffff00'],[.82,'#ffffff35'],[.90,'#ffffffbb'],[1,'#ffffff']]);m.fillRect(0,0,1672,942);
      for(const [u,v,rx,ry,a] of [[1210,45,280,100,.88],[1525,120,250,145,.8],[1615,350,190,120,.9],[1550,640,155,170,.67]])spot(u,v,rx,ry,a);
    });
    overlay(snowDetail,(m,spot)=>{
      for(const [u,v,rx,ry,a] of [[1420,77,130,70,.48],[1630,260,150,116,.74],[1595,593,140,190,.58],[1540,860,165,120,.65]])spot(u,v,rx,ry,a);
    });
    overlay(stoneFine,(m,spot)=>spot(1355,203,225,133,1));
    for(const [u,v,r,z] of patches){
     if((u+r)*sx<x||(u-r)*sx>x+W||(v+r)*sy<y||(v-r)*sy>y+H)continue;
     let g=c.createRadialGradient(u,v,0,u,v,r);const opacity=v<350?.12:.075;
     g.addColorStop(0,z>.39?`rgba(215,180,131,${opacity})`:`rgba(109,100,97,${opacity})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(u-r,v-r,r*2,r*2);
    }
    // Mineral-stained clearings around the springs, hunting basin and hidden arena.
    for(const [u,v,rx,ry] of [[1350,209,160,89],[1110,656,280,109],[330,460,190,78],[823,213,160,63]]){
      c.save();c.translate(u,v);c.scale(rx/ry,1);
      const reset=c.createRadialGradient(0,0,ry*.48,0,0,ry*1.25);
      reset.addColorStop(0,'#d6b78336');reset.addColorStop(.73,'#d6a35a32');reset.addColorStop(1,'#d6a35a00');
      c.fillStyle=reset;c.fillRect(-ry*1.3,-ry*1.3,ry*2.6,ry*2.6);c.restore();
    }
    c.lineCap='round';c.lineJoin='round';
    for(let i=road.length-1;i>=0;i--){
      const hidden=i===3,wide=hidden?5:i===2?9:i===1?17:24;
      c.strokeStyle='#bda077';c.globalAlpha=hidden?.05:.18;c.lineWidth=wide*1.35;c.stroke(road[i]);
      for(const [size,a] of [[2.1,.05],[1.6,.14],[1.25,.28],[1,.56],[.78,.90]]){
        c.strokeStyle=worn;c.globalAlpha=hidden?a*.12:a;c.lineWidth=wide*size;c.stroke(road[i]);
      }
    }
    c.globalAlpha=1;const edge=c.createRadialGradient(840,460,300,840,460,960);edge.addColorStop(0,'#07131e00');edge.addColorStop(1,'#20374719');c.fillStyle=edge;c.fillRect(0,0,1672,942);
    const u=Math.round(x*1920/w),v=Math.round(y*1080/h);mini.drawImage(c.canvas,u,v,Math.round((x+W)*1920/w)-u,Math.round((y+H)*1080/h)-v);
    return c.canvas.toDataURL('image/webp',.79)
   };globalThis.mini=()=>mini.canvas.toDataURL('image/webp',.93);
  }
 },{newPlate:url(root+'floor-v3.png'),oldPlate:url(root+'floor.png')});
 await page.evaluate(args=>globalThis.prepare(args),{width,height,paths});const tiles=[];let bytes=0;
 for(let y=0;y<height;y+=720)for(let x=0;x<width;x+=960){const worldWidth=Math.min(960,width-x),worldHeight=Math.min(720,height-y);const t={file:'ground/'+x/960+'-'+y/720+'.webp',x,y,cell:[worldWidth*2,worldHeight*2],anchor:[0,0],worldWidth,worldHeight};const data=decode(await page.evaluate(t=>globalThis.tile(t),t));write(root+t.file,data);bytes+=data.length;tiles.push(t)}
 write(root+'floor.webp',decode(await page.evaluate(()=>globalThis.mini())));save(root+'tiles.json',tiles);console.log(id,tiles.length,bytes);
});
