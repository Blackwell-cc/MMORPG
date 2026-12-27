import {render,url,decode,write,read} from "../six-fields/common.mjs";
import {paths,root,width,height,id} from "../shadowveil-pavilion/roads.mjs";

// Create a high-resolution terrain-only layer using generated material art.
// One world coordinate system for every tile guarantees consistent seams.
const manifest=read(root+"manifest.json");
await render(async page=>{
  await page.evaluate(async ({source,paths,width,height})=>{
    const img=new Image();img.src=source;await img.decode();
    const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
    const smooth=(v)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const tiles=[];
    const cw=Math.floor(img.width/2),ch=Math.floor(img.height/2);
    // Four quadrants with 8px guard. Crossfade the overlap instead of
    // stretching or mirroring a visible seam.
    for(let k=0;k<4;k++){
      const margin=8,ow=54,oh=48;
      const sw=cw-margin*2,sh=ch-margin*2,pw=sw-ow,ph=sh-oh;
      const crop=canvas(sw,sh),c=crop.getContext("2d");
      c.drawImage(img,(k%2)*cw+margin,Math.floor(k/2)*ch+margin,sw,sh,0,0,sw,sh);
      const src=c.getImageData(0,0,sw,sh).data;
      const out=canvas(pw,ph),q=out.getContext("2d"),d=q.createImageData(pw,ph);
      for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
        const tx=x<ow?smooth(x/ow):1,ty=y<oh?smooth(y/oh):1;
        const a=(y*sw+x)*4,b=(y*sw+x+(tx<1?pw:0))*4;
        const e=((y+(ty<1?ph:0))*sw+x)*4,f=e+(tx<1?pw:0)*4;
        const i=(y*pw+x)*4;
        for(let j=0;j<3;j++)d.data[i+j]=ty*(src[a+j]*tx+src[b+j]*(1-tx))+(1-ty)*(src[e+j]*tx+src[f+j]*(1-tx));
        d.data[i+3]=255;
      }
      q.putImageData(d,0,0);tiles.push(out);
    }
    const mini=canvas(1920,1080);
    const sx=width/1672,sy=height/941;
    const roads=paths.map(d=>new Path2D(d));
    let seed=87029;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const blossom=Array.from({length:150},()=>({
      x:rnd()*width,y:rnd()*height*.82,r:130+rnd()*580,alpha:.25+rnd()*.6
    }));
    const snow=Array.from({length:53},()=>({
      x:rnd()*width,y:height*(.57+rnd()*.29),r:130+rnd()*400,alpha:.12+rnd()*.44
    }));
    const texture=(c,k,s,rotation=0,offsetX=0,offsetY=0,design=false)=>{
      const p=c.createPattern(tiles[k],"repeat");
      const m=new DOMMatrix();
      if(design)m.scaleSelf(1/sx,1/sy);
      m.translateSelf(offsetX,offsetY).rotateSelf(rotation).scaleSelf(s,s);
      p.setTransform(m);return p;
    };
    globalThis.renderTile=({x,y,worldWidth:W,worldHeight:H,cell:[pixelW,pixelH]})=>{
      const out=canvas(pixelW,pixelH),ctx=out.getContext("2d",{alpha:false});
      const layer=canvas(pixelW,pixelH),mask=canvas(pixelW,pixelH);
      const l=layer.getContext("2d"),m=mask.getContext("2d");
      const kx=pixelW/W,ky=pixelH/H;
      const world=(c)=>c.setTransform(kx,0,0,ky,-x*kx,-y*ky);
      const local=(c)=>c.setTransform(1,0,0,1,0,0);
      const fill=(c,style,a=1)=>{c.globalAlpha=a;c.fillStyle=style;c.fillRect(x,y,W,H);c.globalAlpha=1;};
      world(ctx);
      // Source texels have a controlled world scale: the small petals remain
      // ground details at the normal character camera, never oversized props.
      fill(ctx,texture(ctx,0,.82,-6,130,510));
      fill(ctx,texture(ctx,0,.68,37,610,-40),.23);
      const mix=(material,scale,angle,spots,initial)=>{
        local(l);l.clearRect(0,0,pixelW,pixelH);world(l);
        fill(l,texture(l,material,scale,angle,217,-109));
        local(m);m.clearRect(0,0,pixelW,pixelH);world(m);
        if(initial)initial(m);
        for(const p of spots){
          if(p.x+p.r<x||p.x-p.r>x+W||p.y+p.r<y||p.y-p.r>y+H)continue;
          const g=m.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
          g.addColorStop(0,"rgba(255,255,255,"+p.alpha+")");
          g.addColorStop(.43,"rgba(255,255,255,"+(p.alpha*.63)+")");
          g.addColorStop(1,"rgba(255,255,255,0)");
          fill(m,g);
        }
        local(l);l.globalCompositeOperation="destination-in";l.drawImage(mask,0,0);l.globalCompositeOperation="source-over";
        local(ctx);ctx.drawImage(layer,0,0);world(ctx);
      };
      mix(1,.77,17,blossom);
      mix(2,.79,-12,snow,m=>{
        const g=m.createLinearGradient(0,height*.62,0,height);
        g.addColorStop(0,"rgba(255,255,255,0)");
        g.addColorStop(.30,"rgba(255,255,255,.12)");
        g.addColorStop(.65,"rgba(255,255,255,.8)");
        g.addColorStop(1,"rgba(255,255,255,1)");
        fill(m,g);
      });
      // Cool the southern entrance enough to read as the continuation of Frostglass.
      const cold=ctx.createLinearGradient(0,height*.76,0,height);
      cold.addColorStop(0,"rgba(203,223,240,0)");cold.addColorStop(1,"rgba(203,223,240,.16)");
      fill(ctx,cold);
      // Trace the existing roads with textured gravel; do not replace layout
      // or change gate positions. Gradually blend edges into the decorated soil.
      ctx.setTransform(kx*sx,0,0,ky*sy,-x*kx,-y*ky);
      const trail=texture(ctx,3,.8,10,157,106,true);
      ctx.lineCap="round";ctx.lineJoin="round";
      for(let i=1;i>=0;i--){
        const roadWidth=i?10:14;
        for(const [s,a] of [[1.9,.10],[1.55,.18],[1.25,.38],[.95,.77],[.72,.76]]){
          ctx.strokeStyle=trail;ctx.globalAlpha=a;ctx.lineWidth=roadWidth*s;ctx.stroke(roads[i]);
        }
        // Subtle value contrast, with gravel detail still showing through.
        const tint=ctx.createLinearGradient(0,0,0,941);
        tint.addColorStop(0,"rgba(167,146,147,.18)");tint.addColorStop(1,"rgba(211,202,207,.14)");
        ctx.strokeStyle=tint;ctx.globalAlpha=1;ctx.lineWidth=roadWidth*.76;ctx.stroke(roads[i]);
      }
      ctx.globalAlpha=1;
      const u=Math.round(x*1920/width),v=Math.round(y*1080/height);
      mini.getContext("2d").drawImage(out,u,v,Math.round((x+W)*1920/width)-u,Math.round((y+H)*1080/height)-v);
      // Keep streaming tiles at the existing 2x dimensions, use adaptive
      // WebP quality only if a detailed tile grows exceptionally large.
      let data=out.toDataURL("image/webp",.83);
      if(data.length>410000)data=out.toDataURL("image/webp",.77);
      return data;
    };
    globalThis.mini=()=>mini.toDataURL("image/webp",.94);
  },{source:url(root+"floor-detail.png"),paths,width,height});
  let bytes=0;
  for(const tile of manifest.tiles){
    const data=decode(await page.evaluate(t=>globalThis.renderTile(t),tile));
    bytes+=data.length;write(root+tile.file,data);
  }
  write(root+"floor.webp",decode(await page.evaluate(()=>globalThis.mini())));
  console.log(id,manifest.tiles.length,"tiles",bytes,"bytes");
});
