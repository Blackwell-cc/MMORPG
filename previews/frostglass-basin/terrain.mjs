import {render,url,decode,write,save} from "../six-fields/common.mjs";
import {paths,root,width,height,id} from "./roads.mjs";
await render(async page=>{
  await page.evaluate(async data=>{
    const img=new Image();img.src=data;await img.decode();
    const surface=(w,h)=>{let c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d",{alpha:false})};
    // Feathered overlap makes each material periodic, including the sand ripples.
    const tex=[];
    for(let i=0;i<4;i++){
      const c=surface(608,608);c.drawImage(img,9+i%2*img.width/2,9+Math.floor(i/2)*img.height/2,img.width/2-18,img.height/2-18,0,0,608,608);
      const p=c.getImageData(0,0,608,608).data;
      const out=surface(512,512),d=out.createImageData(512,512);
      for(let y=0;y<512;y++)for(let x=0;x<512;x++){
        const a=Math.max(0,1-x/96),b=Math.max(0,1-y/96);
        for(let ch=0;ch<3;ch++){
          const j=(y*608+x)*4+ch;
          d.data[(y*512+x)*4+ch]=(1-b)*((1-a)*p[j]+a*p[j+2048])+b*((1-a)*(p[j+512*608*4]??0)+a*(p[j+512*608*4+2048]??0));
        }
        d.data[(y*512+x)*4+3]=255;
      }
      out.putImageData(d,0,0);tex.push(out.canvas);
    }
    globalThis.prepare=({width:w,height:h,paths})=>{
      const sw=1672;
      const sx=w/sw,sy=h/941;
      const mini=surface(1920,1080);
      const ctx=surface(1920,1440);
      const mat=(i,s,angle=0)=>{
        const p=ctx.createPattern(tex[i],"repeat");
        p.setTransform(new DOMMatrix().rotate(angle).scale(s/sx,s/sy));return p;
      };
      const base=0;
      const bed=mat(base,1.23),fleck=mat(base,.59,31),dry=mat(1,.7,-13),meadow=mat(3,.9,7);
      const roads=paths.map(s=>new Path2D(s)),trail=mat(2,1.26,7);
      let seed=80291;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const patches=Array.from({length:255},()=>[rnd()*sw,rnd()*941,42+rnd()*118,rnd()]);
      globalThis.tile=({x,y,worldWidth:W,worldHeight:H})=>{
        const c=ctx;
        if(c.canvas.width!==W*2)c.canvas.width=W*2;
        if(c.canvas.height!==H*2)c.canvas.height=H*2;
        c.setTransform(2*sx,0,0,2*sy,-2*x,-2*y);
        const fill=(style,opacity)=>{c.globalAlpha=opacity;c.fillStyle=style;c.fillRect(0,0,sw+1,942)};
        fill(bed,1);fill(fleck,.095);
        // Salt crust thickens gradually eastward from the old seabed approach.
        c.save();const mask=c.createLinearGradient(180,0,1490,0);
        mask.addColorStop(0,"#ffffff00");mask.addColorStop(.44,"#ffffffb0");mask.addColorStop(1,"#ffffffff");
        const blend=surface(1672,941);blend.fillStyle=mask;blend.fillRect(0,0,1672,941);
        blend.globalCompositeOperation="source-in";blend.fillStyle=dry;blend.fillRect(0,0,1672,941);
        c.globalAlpha=.72;c.drawImage(blend.canvas,0,0);c.restore();
        c.save();
        for(let i=0;i<20;i++){c.beginPath();c.ellipse(1280,658,204+i*6,116+i*4,.21,0,Math.PI*2);c.globalAlpha=.048;c.fillStyle=meadow;c.fill();}
        c.restore();
        for(const [u,v,r,z] of patches){
          if((u+r)*sx<x || (u-r)*sx>x+W || (v+r)*sy<y || (v-r)*sy>y+H)continue;
          const g=c.createRadialGradient(u,v,0,u,v,r);
          g.addColorStop(0,z<.55?"#8898ba":"#f4fcff");g.addColorStop(1,"transparent");
          c.globalAlpha=z<.55?.09:.15;c.fillStyle=g;c.fillRect(u-r,v-r,r*2,r*2);
        }
        c.lineCap="round";c.lineJoin="round";
        for(let i=1;i>=0;i--){
          const width=i?10:14;
          for(const [size,a] of [[2.3,.05],[1.8,.11],[1.45,.18],[1.2,.25],[1,.35],[.82,.48],[.6,.25]]){
            if(size===2.3){c.strokeStyle="#84737d";c.globalAlpha=.30;c.lineWidth=width*1.55;c.stroke(roads[i]);} c.strokeStyle=trail;c.globalAlpha=a*(i?.82:1);c.lineWidth=size*width;c.stroke(roads[i]);
          }
        }
        const edge=c.createRadialGradient(841,468,280,841,468,934);
        edge.addColorStop(0,"#04142c00");edge.addColorStop(1,"#04142c88");fill(edge,.29);
        const u=Math.round(x*1920/w),v=Math.round(y*1080/h);
        mini.drawImage(c.canvas,u,v,Math.round((x+W)*1920/w)-u,Math.round((y+H)*1080/h)-v);
        return c.canvas.toDataURL("image/webp",.83);
      };
      globalThis.mini=()=>mini.canvas.toDataURL("image/webp",.91);
    };
  },url(root+"floor.png"));
  {
    const dir=root;
    await page.evaluate(args=>globalThis.prepare(args),{width,height,paths});
    const tiles=[];let bytes=0;
    for(let y=0;y<height;y+=720)for(let x=0;x<width;x+=960){
      const worldWidth=Math.min(960,width-x),worldHeight=Math.min(720,height-y);
      const t={file:"ground/"+x/960+"-"+y/720+".webp",x,y,cell:[worldWidth*2,worldHeight*2],anchor:[0,0],worldWidth,worldHeight};
      const data=decode(await page.evaluate(t=>globalThis.tile(t),t));
      bytes+=data.length;write(dir+t.file,data);tiles.push(t);
    }
    write(dir+"floor.webp",decode(await page.evaluate(()=>globalThis.mini())));
    save(dir+"tiles.json",tiles);console.log(id,tiles.length,bytes);
  }
});
