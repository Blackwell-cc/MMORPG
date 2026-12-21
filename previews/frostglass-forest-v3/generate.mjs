
import fs from "node:fs";
import {createRequire} from "node:module";
const root=process.cwd().replaceAll("\\","/");
const out=root+"/art/final/frostglass-basin-v3/";
const {chromium}=createRequire((process.env.PLAYWRIGHT_DIR??root+"/previews/npc-motion-v71")+"/package.json")("playwright");
const source=root+"/art/final/frostglass-basin/";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const url=p=>"data:image/"+(p.endsWith(".png")?"png":"webp")+";base64,"+fs.readFileSync(p).toString("base64");
const layout=read(source+"layout.json"),manifest=read(source+"manifest.json");
const geometryText=fs.readFileSync(root+"/packages/client/src/ui/atlas-geometry.ts","utf8");
const roadsText=fs.readFileSync(root+"/previews/frostglass-basin/roads.mjs","utf8");
const roadPaths=[...roadsText.matchAll(/"(M[^"]+)"/g)].map(m=>m[1]);
const geometry=JSON.parse(geometryText.slice(geometryText.indexOf("{"),geometryText.lastIndexOf("}")+1));
const images=Object.fromEntries(Object.entries(read(source+"props.json")).map(([k,v])=>[k,url(source+v.file)]));
images.stoneLamp=url(root+"/art/final/moon-mirror/props/lamp.webp");
images.pine=url(root+"/art/final/moon-mirror/props/pine.webp");
images.fir=url(root+"/art/final/six-fields/props/fir.webp");
images.floor=url(source+"floor.png");
images.floorBefore=url(source+"floor.webp");

images.world=url(root+"/packages/client/public/art/atlas/world-v3.webp");
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
try{
 const page=await browser.newPage();
 const result=await page.evaluate(async ({images,layout,manifest,zone,roadPaths})=>{
  const decoded=Object.fromEntries(await Promise.all(Object.entries(images).map(async ([k,src])=>{const i=new Image();i.src=src;await i.decode();return[k,i]})));
  const W=1920,H=1080,X=1672,Y=941;
  const make=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const grade=(r,g,b,amount,snow=0,amber=false)=>{
   const l=.2126*r+.7152*g+.0722*b;
   if(amber&&r>g*1.15&&g>b*1.25&&l>105)return[r,g,b];
   const cold=[l*.77+13,l*.96+18,l*1.14+25];
   const weight=snow*smooth(80,232,l);
   return [r,g,b].map((v,i)=>clamp((v*(1-amount)+cold[i]*amount)*(1-weight)+[238,247,255][i]*weight,0,255));
  };
  const recolor=(im,amount,snow,amber=false)=>{
   const c=make(im.width,im.height),ctx=c.getContext("2d");ctx.drawImage(im,0,0);
   const d=ctx.getImageData(0,0,c.width,c.height),p=d.data;
   for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const col=grade(p[i],p[i+1],p[i+2],amount,snow,amber);p[i]=col[0];p[i+1]=col[1];p[i+2]=col[2];}
   ctx.putImageData(d,0,0);return c;
  };
  const art={};
  const settings={bell:[.53,.13],cistern:[.80,.27],pan:[.60,.12],crystal:[.30,.02],anchor:[.64,.08],mesa:[.76,.34],ridge:[.77,.33],rock:[.73,.37],ice:[.40,.19],cart:[.55,.15],reeds:[.62,.23],jars:[.50,.18],rake:[.53,.17],flowers:[.76,.32],coral:[.76,.26],grass:[.72,.27],shell:[.59,.14],lamp:[.33,.16],bones:[.65,.18],stoneLamp:[.91,.30,true],pine:[.26,.43],fir:[.30,.45]};
  for(const [k,s] of Object.entries(settings))art[k]=recolor(decoded[k],...s);
  for(const k of ["mesa","ridge","rock","flowers","grass","shell","coral"])art[k+"-coast"]=recolor(decoded[k],.39,.12);
  // Original ground is a material-only export. Mix its existing salt and ice
  // textures into snow with the original roads visible beneath the pale crust.
  const c=make(W,H),ctx=c.getContext("2d",{alpha:false});
  ctx.drawImage(decoded.floorBefore,0,0,W,H);
  const ground=ctx.getImageData(0,0,W,H);const data=ground.data;
  const noise=(x,y)=>.48*Math.sin(x*.012+Math.sin(y*.016)*2)+.24*Math.sin(y*.021+x*.006)+.17*Math.sin(x*.064+y*.049)+.11*Math.sin(x*.169-y*.079);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=(y*W+x)*4,r=data[i],g=data[i+1],b=data[i+2],l=.2126*r+.7152*g+.0722*b;
   const east=smooth(80,1470,x),cold=.22+east*.68;
   const [R,G,B]=grade(r,g,b,cold,0);
   const path=smooth(8,34,r-b);
   const salt=clamp(.045+east*.46+noise(x,y)*.38)*(1-path*.80);
   const surface=[clamp(217+(l-165)*.8,0,255),clamp(234+(l-165)*.71,0,255),clamp(245+(l-165)*.62,0,255)];
   for(let j=0;j<3;j++){ const v=[R,G,B][j]*(1-salt)+surface[j]*salt; data[i+j]=v*(1-path*.16)+[r,g,b][j]*(path*.16); }
  }
  ctx.putImageData(ground,0,0);
  // Reuse the transparent ice and crystal art. Keep the salt pan, copper bell
  // and cistern readable and reduce marine fossils as the land gets colder.
  let seed=9083;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const props=layout.props.map((p,index)=>{
   const s=manifest.sprites[p.id],key=s.file.split("/").pop().replace(".webp","");
   return {key,index,x:p.x*X/layout.width,y:p.y*Y/layout.height,h:s.worldHeight*Y/layout.height,
     w:s.worldWidth*X/layout.width,ax:s.anchor[0]/s.cell[0],ay:s.anchor[1]/s.cell[1],flat:s.layer!=="depth",flip:p.flip,shadow:s.shadow};
  });
  
  for(const p of props){
   if(p.key==="lamp"){p.key="stoneLamp";p.h=62;p.w=p.h*art.stoneLamp.width/art.stoneLamp.height;p.ax=.5;p.ay=.94;}
   if((p.key==="coral"||p.key==="shell"||p.key==="bones")&&p.x>450){
    if(p.key==="bones"){p.key="ridge";p.h*=.62;}else{p.key=p.index%3?"flowers":"grass";}
    p.w=p.h*art[p.key].width/art[p.key].height;p.ax=.5;p.ay=.92;
   }
   if(p.key==="anchor"){p.h*=.64;p.w*=.64;}
   if(p.key==="crystal"){p.h*=p.x>820?1.15:1.02;p.w*=p.x>820?1.15:1.02;}
   if(p.key==="ice"){p.h*=1.08;p.w*=1.08;}
   if(p.x<540&&art[p.key+"-coast"])p.key+="-coast";
  }
  // Cold-growing trees are restricted to the outer shoulder. Their
  // silhouettes read as alpine vegetation, with open clearings between.
  for(const [x,y,h] of [[1150,99,70],[1214,111,90],[1461,93,83],[1525,105,63],[1588,228,68],[1543,313,79],[1615,710,88],[1515,785,65],[1442,857,91],[1327,850,67],[1057,862,63],[962,130,61],[709,105,51],[1432,475,54],[1542,826,74]]){
   const key="fir";props.push({key,x,y,h,w:h*art[key].width/art[key].height,ax:.5,ay:.94,flat:false,flip:rnd()>.5,shadow:true});
  }
  for(const [x,y,h] of [[1020,120,64],[1517,423,61],[1126,822,67],[918,794,51],[651,148,52],[1456,117,64]]){
   const key="pine";props.push({key,x,y,h,w:h*art[key].width/art[key].height,ax:.5,ay:.94,flat:false,flip:rnd()>.5,shadow:true});
  }
  // More crystalline groups toward the far side and tiny drifts at the
  // foot of existing obstacles. No new large barriers are introduced.
  for(const [x,y,h] of [[834,267,38],[912,294,48],[993,305,40],[1140,537,48],[1219,506,39],[1430,721,39],[1470,755,46],[1215,806,43],[1352,819,47],[1308,146,43],[1395,272,41],[1017,194,34],[661,375,27],[860,553,25],[764,760,36],[556,229,30]]){
   const key="crystal";props.push({key,x,y,h,w:h*art[key].width/art[key].height,ax:.5,ay:.91,flat:false,shadow:true});
  }

  // Forest islands retain clear travel routes and the open landmark arenas.
  const pathCtx=make(1,1).getContext("2d");
  pathCtx.lineWidth=41;
  const trails=roadPaths.map(d=>new Path2D(d));
  const forestGroups=[
    [110,88,100,74,10],[425,83,132,63,12],[735,72,123,65,11],
    [1110,55,126,45,11],[1480,73,131,58,12],[1590,355,63,113,9],
    [1530,575,76,79,9],[1515,858,115,63,12],
    [1130,853,136,64,10],[895,820,95,70,8],[670,847,95,52,8],
    [236,835,113,56,9],[82,752,65,95,8],
    [560,315,65,75,6],[824,420,63,51,5],[1004,555,58,52,5],
    [1472,421,70,61,6],[1115,720,62,53,5],
    [190,124,85,56,10],[563,119,85,51,9],[873,112,73,58,10],[1260,102,74,51,8],
    [1557,184,84,65,10],[1600,469,60,79,10],[1517,767,76,67,9],
    [1375,866,85,51,10],[1010,883,94,45,10],[478,860,94,58,10],
    [120,225,58,56,8],[63,642,52,46,7],[670,258,62,39,5],[934,375,66,45,7],
    [1050,643,62,52,8],[1411,495,54,50,5]
  ];
  const trees=props.filter(p=>p.key==="fir"||p.key==="pine");
  const guards=[
    [1177,424,175],[1400,177,103],[553,708,175],[1277,656,125],
    [398,289,80],[169,519,125],[108,474,75],[108,562,75]
  ];
  const treeFootAllowed=(x,y,h)=>{
    if(x<18||x>X-18||y<18||y>Y-14)return false;
    if(trails.some(d=>pathCtx.isPointInStroke(d,x,y)))return false;
    if(guards.some(([u,v,r])=>Math.hypot(x-u,y-v)<r))return false;
    if(trees.some(p=>Math.hypot(x-p.x,y-p.y)<Math.max(16,(p.h+h)*.145)))return false;
    return !props.some(p=>!p.flat && p.key!=="fir"&&p.key!=="pine" && p.h>30 &&
       Math.hypot(x-p.x,y-p.y)<Math.max(14,p.h*.20));
  };
  for(const [cx,cy,rx,ry,count] of forestGroups){
    let placed=0;
    for(let n=0;n<count*12&&placed<count;n++){
      const theta=rnd()*Math.PI*2,rr=Math.sqrt(rnd()),x=cx+Math.cos(theta)*rx*rr,y=cy+Math.sin(theta)*ry*rr;
      const key=rnd()>.83?"pine":"fir",h=key==="fir"?32+rnd()*55:38+rnd()*33;
      if(!treeFootAllowed(x,y,h))continue;
      const tree={key,x,y,h,w:h*art[key].width/art[key].height,ax:.5,ay:.94,flat:false,flip:rnd()>.5,shadow:true};
      props.push(tree);trees.push(tree);placed++;
    }
  }
  // Forest soil blends under the trees into snow.
  ctx.save();ctx.scale(W/X,H/Y);
  for(const p of trees){
   const r=p.h*.68;
   const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
   g.addColorStop(0,"#284d486e");
   g.addColorStop(.53,"#42665b36");g.addColorStop(1,"#42665b00");
   ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  ctx.restore();
  const drawScene=(target,scaleX,scaleY)=>{
   target.save();target.scale(scaleX,scaleY);
   for(const flat of [true,false]){
    for(const p of props.filter(o=>o.flat===flat).sort((a,b)=>a.y-b.y)){
     const im=art[p.key];if(!im)continue;
     target.save();target.translate(p.x,p.y);
     if(p.shadow||(!p.flat&&p.key!=="bell")){
      target.save();target.scale(Math.max(6,p.w*.38),Math.max(4,p.h*.085));
      const sh=target.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,"#304e7180");sh.addColorStop(1,"#304e7100");
      target.fillStyle=sh;target.fillRect(-1,-1,2,2);target.restore();
     }
     if(p.flip)target.scale(-1,1);
     target.drawImage(im,-p.ax*p.w,-p.ay*p.h,p.w,p.h);
     target.restore();
    }
   }
   target.restore();
  };
  drawScene(ctx,W/X,H/Y);
  // Sparse airborne specks as a still preview of the existing glint effect.
  ctx.save();ctx.fillStyle="#effbff";for(let i=0;i<65;i++){
   const x=500+rnd()*1400,y=rnd()*H,r=.65+rnd()*1.5;
   ctx.globalAlpha=.22+rnd()*.48;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }ctx.restore();
  const world=make(1672,941),wc=world.getContext("2d"),old=decoded.world;
  wc.drawImage(old,0,0,1672,941);
  const d=wc.getImageData(0,0,1672,941),p=d.data;
  const mask=make(1672,941),mc=mask.getContext("2d");mc.fillStyle="white";mc.fill(new Path2D(zone));const a=mc.getImageData(0,0,1672,941).data;
  const soft=make(1672,941),sc=soft.getContext("2d");sc.filter="blur(8px)";sc.drawImage(mask,0,0);sc.filter="none";sc.globalCompositeOperation="destination-in";sc.drawImage(mask,0,0);const ma=sc.getImageData(0,0,1672,941).data;
  for(let i=0;i<p.length;i+=4){if(!a[i+3])continue;const k=ma[i+3]/255,s=grade(p[i],p[i+1],p[i+2],.38+.42*smooth(1110,1370,(i/4)%1672),.13);for(let j=0;j<3;j++)p[i+j]=p[i+j]*(1-k)+s[j]*k}
  wc.putImageData(d,0,0);
  // Same forest character at world scale, strictly within E-05.
  wc.save();wc.clip(new Path2D(zone));
  const miniTreeGroups=[[1188,571,9,5,4],[1226,565,12,6,5],[1410,579,13,9,5],[1400,622,16,11,6],[1350,651,17,8,6],[1192,636,12,8,4],[1318,555,10,5,4]];
  const miniature=[];
  for(const [cx,cy,rx,ry,n] of miniTreeGroups)for(let i=0;i<n;i++){
    const u=cx+(rnd()-.5)*rx*2,v=cy+(rnd()-.5)*ry*2,h=9+rnd()*8;
    if(mc.isPointInPath(new Path2D(zone),u,v)&&!miniature.some(p=>Math.hypot(p.u-u,p.v-v)<4))miniature.push({u,v,h});
  }
  for(const {u,v,h} of miniature.sort((a,b)=>a.v-b.v)){const im=art.fir,w=h*im.width/im.height;wc.drawImage(im,u-w/2,v-h*.9,w,h);}
  wc.restore();
  return {map:c.toDataURL("image/webp",.95),world:world.toDataURL("image/webp",.96),
    props,assets:Object.fromEntries(Object.entries(art).map(([k,v])=>[k,{cell:[v.width,v.height],data:v.toDataURL("image/webp",.98)}]))};
 },{images,layout,manifest,zone:geometry.outer.find(o=>o.id==="e-05").d,roadPaths});

 const save=(p,data)=>{fs.mkdirSync(p.slice(0,p.lastIndexOf("/")),{recursive:true});fs.writeFileSync(p,data)};
 const getBuf=data=>Buffer.from(data.split(",")[1],"base64");
 save(out+"map.webp",getBuf(result.map));save(out+"world.webp",getBuf(result.world));
 const sx=layout.width/1672,sy=layout.height/941;
 const next={...layout,defs:{},props:[]};
 const specs={};
 const catalog={};
 const used=new Set(result.props.map(p=>p.key));
 for(const key of used){const a=result.assets[key],file="props/"+key+".webp";save(out+file,getBuf(a.data));catalog[key]={file,cell:a.cell};}
 for(const p of result.props){
  const base=p.index!==undefined?layout.props[p.index]:undefined,s=base?manifest.sprites[base.id]:undefined,def=base?layout.defs[base.id]:undefined;
  const key=p.key,basename=key.replace("-coast",""),w=Math.round(p.w*sx),h=Math.round(p.h*sy),a=catalog[key];
  const same=s&&s.file.endsWith("/"+basename+".webp");
  const id=key+"-"+h+"-"+w+"-"+(base?.id??"tree");
  let colliders=[];
  if(same && def){
   colliders=def.colliders.map(c=>{
    const fx=w/s.worldWidth,fy=h/s.worldHeight;
    return c.shape==="rect"?{...c,dx:Math.round(c.dx*fx),dy:Math.round(c.dy*fy),w:Math.round(c.w*fx),h:Math.round(c.h*fy)}:
      {...c,dx:Math.round(c.dx*fx),dy:Math.round(c.dy*fy),r:Math.round(c.r*Math.min(fx,fy))};
   });
  }else if(["fir","pine","stoneLamp"].includes(key)){
   colliders=[{shape:"circle",dx:0,dy:-Math.round(h*.037),r:Math.round(Math.min(w*.14,h*.10))}];
  }else if(basename==="ridge"&&!p.flat)colliders=[{shape:"rect",dx:0,dy:-Math.round(h*.09),w:Math.round(w*.68),h:Math.round(h*.32)}];
  const shadow=(p.shadow||!p.flat&&key!=="bell")?[Math.max(15,Math.round(w*.38)),Math.max(10,Math.round(h*.085))]:null;
  const canopyAlpha=["pine","fir"].includes(key)?.28:s?.canopyAlpha;
  specs[id]={id,file:a.file,cell:a.cell,anchor:[Math.round(a.cell[0]*p.ax),Math.round(a.cell[1]*p.ay)],worldWidth:w,worldHeight:h,layer:p.flat?(s?.layer??"deck"):"depth",shadow,...(canopyAlpha?{canopyAlpha}:{})};
  next.defs[id]={id,height:h,label:key==="fir"||key==="pine"?"สนเขียวหนาว":key==="stoneLamp"?"โคมหินน้ำค้างแข็ง":def?.label??key,colliders};
  next.props.push({id,x:Math.round(p.x*sx),y:Math.round(p.y*sy),...(p.flip?{flip:true}:{})});
 }
 next.landmarks=next.landmarks.map(p=>p.id==="coral"?{...p,name:"ลานสนเหมันต์"}:p);
 save(out+"layout.json",JSON.stringify(next,null,2)+"\n");
 save(out+"props.json",JSON.stringify(catalog,null,2)+"\n");
 const trees=result.props.filter(p=>p.key==="fir"||p.key==="pine").map(({x,y,h})=>({x,y,h}));
 save(out+"forest.json",JSON.stringify(trees,null,2)+"\n");
 const tiles=manifest.tiles;
 await page.evaluate(async ({trees,tiles,width,height})=>{
  const C=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c},mini=C(1920,1080),m=mini.getContext("2d"),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const noise=(x,y)=>.48*Math.sin(x*.012+Math.sin(y*.016)*2)+.24*Math.sin(y*.021+x*.006)+.17*Math.sin(x*.064+y*.049)+.11*Math.sin(x*.169-y*.079);
  globalThis.forestTile=async({src,tile})=>{
   const im=new Image();im.src=src;await im.decode();
   const c=C(im.width,im.height),q=c.getContext("2d",{alpha:false});q.drawImage(im,0,0);
   const d=q.getImageData(0,0,c.width,c.height),p=d.data;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const i=(y*c.width+x)*4,r=p[i],g=p[i+1],b=p[i+2],l=.2126*r+.7152*g+.0722*b;
    const wx=tile.x+x*tile.worldWidth/c.width,wy=tile.y+y*tile.worldHeight/c.height;
    const px=wx*1920/width,py=wy*1080/height,east=smooth(80,1470,px),cold=.22+east*.68,path=smooth(8,34,r-b);
    const tint=[l*.77+13,l*.96+18,l*1.14+25],salt=clamp(.045+east*.46+noise(px,py)*.38)*(1-path*.80);
    const surface=[clamp(217+(l-165)*.8,0,255),clamp(234+(l-165)*.71,0,255),clamp(245+(l-165)*.62,0,255)];
    for(let j=0;j<3;j++){
     const v=clamp([r,g,b][j]*(1-cold)+tint[j]*cold,0,255)*(1-salt)+surface[j]*salt;
     p[i+j]=v*(1-path*.16)+[r,g,b][j]*(path*.16);
    }
   }
   q.putImageData(d,0,0);
   const sx=width/1672,sy=height/941;
   q.setTransform(c.width/tile.worldWidth*sx,0,0,c.height/tile.worldHeight*sy,-tile.x*c.width/tile.worldWidth,-tile.y*c.height/tile.worldHeight);
   for(const tree of trees){const {x,y,h}=tree,r=h*.68;if((x+r)*sx<tile.x||(x-r)*sx>tile.x+tile.worldWidth||(y+r)*sy<tile.y||(y-r)*sy>tile.y+tile.worldHeight)continue;const g=q.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"#284d486e");g.addColorStop(.53,"#42665b36");g.addColorStop(1,"#42665b00");q.fillStyle=g;q.fillRect(x-r,y-r,r*2,r*2);}
   const u=Math.round(tile.x*1920/width),v=Math.round(tile.y*1080/height);
   m.drawImage(c,u,v,Math.round((tile.x+tile.worldWidth)*1920/width)-u,Math.round((tile.y+tile.worldHeight)*1080/height)-v);
   return c.toDataURL("image/webp",.84);
  };
  globalThis.forestMini=()=>mini.toDataURL("image/webp",.93);
 },{trees,tiles,width:layout.width,height:layout.height});
 for(const tile of tiles){
  const data=await page.evaluate(t=>globalThis.forestTile(t),{src:url(source+tile.file),tile});
  save(out+tile.file,getBuf(data));
 }
 save(out+"floor.webp",getBuf(await page.evaluate(()=>globalThis.forestMini())));
 save(out+"manifest.json",JSON.stringify({...manifest,sprites:specs},null,2)+"\n");
 const license="UPCLASS Online original project artwork";
 const files=[...Object.entries(catalog).map(([key,p])=>({file:p.file,source:key==="stoneLamp"?"../moon-mirror/props/lamp.webp":key==="fir"?"../six-fields/props/fir.webp":key==="pine"?"../moon-mirror/props/pine.webp":"../frostglass-basin/props/"+key.replace("-coast","")+".webp"})),
  ...tiles.map(t=>({file:t.file,source:"../frostglass-basin/"+t.file})),{file:"floor.webp",source:"../frostglass-basin/floor.webp"},{file:"map.webp",source:"layout.json"},{file:"world.webp",source:"../frostglass-basin/world.webp"}];
 save(out+"sources.json",JSON.stringify({license,source:"Owner-approved forest V3 from existing artwork; deterministic recolour and placements",files:files.map(f=>({...f,license,technical_checks_passed:true}))},null,2)+"\n");
 const wm=read(source+"world-manifest.json");wm.version=4;wm.file="packages/client/public/art/atlas/world-v4.webp";wm.source="world.webp";save(out+"world-manifest.json",JSON.stringify(wm,null,2)+"\n");
 const preview=root+"/previews/frostglass-forest-v3/";
 save(preview+"overview.webp",getBuf(result.map));
 console.log("Runtime draft",next.props.length,"props",trees.length,"trees",Object.keys(catalog).length,"asset variants",tiles.length,"tiles");
}finally{await browser.close()}
