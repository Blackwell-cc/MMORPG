import {render,url,decode,write,save} from "../six-fields/common.mjs";
import {paths,root,width,height,id} from "./roads.mjs";
await render(async page=>{
  await page.evaluate(async data=>{
    const img=new Image();img.src=data;await img.decode();
    const surface=(w,h)=>{let c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d",{alpha:false})};
    // Feathered overlap makes each material periodic, including the ore chips.
    const tex=[];
    for(let i=0;i<4;i++){
      const c=surface(608,608);c.drawImage(img,9+i%2*627,9+Math.floor(i/2)*627,608,608,0,0,608,608);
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
      const bed=mat(base,2.05),fleck=mat(base,.59,31),dry=mat(1,.7,-13),meadow=mat(3,.9,7);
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
        fill(dry,.23);
        c.save();
        for(let i=0;i<26;i++){
          c.beginPath();c.ellipse(836,0,380+i*14,56+i*4,0,0,2*Math.PI);
          c.globalAlpha=.08;c.fillStyle=meadow;c.fill();
        }
        c.restore();
        for(const [u,v,r,z] of patches){
          if((u+r)*sx<x || (u-r)*sx>x+W || (v+r)*sy<y || (v-r)*sy>y+H)continue;
          const g=c.createRadialGradient(u,v,0,u,v,r);
          g.addColorStop(0,z<.55?"#414655":"#ffc13f");g.addColorStop(1,"transparent");
          c.globalAlpha=z<.55?.09:.15;c.fillStyle=g;c.fillRect(u-r,v-r,r*2,r*2);
        }
        c.lineCap="round";c.lineJoin="round";
        for(let i=1;i>=0;i--){
          const width=i?10:14;
          for(const [size,a] of [[2.3,.05],[1.8,.11],[1.45,.18],[1.2,.25],[1,.35],[.82,.48],[.6,.25]]){
            if(size===2.3){c.strokeStyle="#7b391e";c.globalAlpha=.30;c.lineWidth=width*1.55;c.stroke(roads[i]);} c.strokeStyle=trail;c.globalAlpha=a*(i?.82:1);c.lineWidth=size*width;c.stroke(roads[i]);
          }
        }
        // The tram moves on this grade, centred on (1450,270).
        c.save();c.translate(1450,270);c.rotate(Math.atan2(-50,125));c.globalAlpha=1;
        c.lineCap="butt";
        const ballast=c.createLinearGradient(0,-19,0,19);
        ballast.addColorStop(0,"#3a201900");ballast.addColorStop(.5,"#3a201981");ballast.addColorStop(1,"#3a201900");
        c.fillStyle=ballast;c.fillRect(-138,-19,276,38);
        for(let n=-135;n<=135;n+=9){
          c.fillStyle="#432c21";c.fillRect(n-2,-11,4,23);
          c.fillStyle=n%2?"#9b6337":"#866147";c.fillRect(n-1.8,-11,2.8,21);
          c.fillStyle="#c99058";c.fillRect(n-1.8,-11,.45,20);
          c.fillStyle="#5a3521";c.fillRect(n,-9,.31,18);
          for(const y of [-8,9]){
            c.fillStyle="#362223";c.fillRect(n-.89,y-.89,1.78,1.78);
            c.fillStyle="#dfab85";c.fillRect(n-.6,y-.6,.8,.8);
          }
        }
        for(const y of [-6,6]){
          c.fillStyle="#342626";c.fillRect(-138,y-1,276,3.4);
          c.fillStyle="#967564";c.fillRect(-138,y-1,276,2.1);
          c.fillStyle="#d6b695";c.fillRect(-138,y-.8,276,1.1);
        }
        c.restore();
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
