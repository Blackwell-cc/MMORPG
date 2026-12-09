import { IDLE_FIT, RUN_FITS, ATTACK_FITS } from './wardrobe-fit.mjs';

export const WARDROBE={
  shirt:['เกราะเหล็ก','เกราะแดง'],
  pants:['กางเกงทราย','กางเกงเขียวสน'],
  hat:['ไม่สวมหมวก','หมวกพราน'],
  shield:['โล่ไม้กลม','โล่คราม'],
};

const UNDERCLOTH={shirt:2,pants:2,hat:0,shield:2};
// Shared cap-local coverage follows the brim. Hair below it stays visible.
const CAP_CROWN_COVER=new Path2D(
  'M -1.10 -1.25 H 1.10 V .03 Q .78 .065 .58 .012 Q .38 .062 .135 .102 Q -.24 .152 -.53 .075 Q -.78 .01 -1.10 .03 Z',
);
const CLOTH_PALETTES={
  shirt:[[43,21,25],[151,60,54],[248,178,131]],
  pants:[[18,40,37],[52,94,72],[178,193,139]],
  plainShirt:[[48,37,36],[123,102,81],[230,207,164]],
  plainPants:[[35,39,48],[78,82,96],[168,172,178]],
  shield:[[14,26,49],[39,79,123],[123,200,217]],
};

function makeSurface(w,h,readOften=false){
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  return [canvas,canvas.getContext('2d',readOften?{willReadFrequently:true}:undefined)];
}

function polygonPath(context,points){
  context.beginPath();
  context.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)context.lineTo(points[i],points[i+1]);
  context.closePath();
}

function maskFor(w,h,x,y,paint){
  const [,context]=makeSurface(w,h,true);
  context.translate(-x,-y);
  paint(context);
  return context.getImageData(0,0,w,h).data;
}

function ellipseAt(context,[x,y,rx,ry,rotation=0]){
  context.beginPath();
  context.ellipse(x,y,rx,ry,rotation,0,Math.PI*2);
  context.fill();
}

function swordMask(context,[rx,ry,tx,ty,width]){
  const reach=Math.hypot(tx-rx,ty-ry);
  context.translate(rx,ry);
  context.rotate(Math.atan2(ty-ry,tx-rx));
  polygonPath(context,[-22,-width*1.45,reach*.15,-width,reach*.8,-width,reach+9,0,reach*.8,width,reach*.15,width,-22,width*1.45]);
  context.fill();
}

function buildPlate(image,rect,fit,mount){
  const [x,y,w,h]=rect;
  const [surface,context]=makeSurface(w,h,true);
  context.drawImage(image,x,y,w,h,0,0,w,h);
  const source=context.getImageData(0,0,w,h);
  const shirt=maskFor(w,h,x,y,ctx=>{polygonPath(ctx,fit.shirt);ctx.fill();});
  const pants=maskFor(w,h,x,y,ctx=>{polygonPath(ctx,fit.pants);ctx.fill();});
  const [sx,sy,rx,ry,angle]=fit.shield;
  const shield=maskFor(w,h,x,y,ctx=>ellipseAt(ctx,[sx,sy,rx+3,ry+3,angle]));
  const hand=maskFor(w,h,x,y,ctx=>ellipseAt(ctx,fit.hand));
  const sword=maskFor(w,h,x,y,ctx=>swordMask(ctx,mount));
  const cuts=Array.from({length:4},()=>makeSurface(w,h));
  const pixels=cuts.map(([,cutCtx])=>cutCtx.createImageData(w,h));
  const input=source.data;
  let headFront;
  if(fit.headFront){
    const [foreground,frontCtx]=makeSurface(w,h);
    frontCtx.translate(-x,-y);
    polygonPath(frontCtx,fit.headFront);
    frontCtx.clip();
    frontCtx.drawImage(image,x,y,w,h,x,y,w,h);
    headFront=foreground;
  }
  for(let i=0;i<input.length;i+=4){
    const r=input[i],g=input[i+1],b=input[i+2],a=input[i+3];
    if(!a)continue;
    const blue=b-r>8&&b-g>3;
    const steel=Math.max(r,g,b)-Math.min(r,g,b)<40&&g>=r-16&&r>=48;
    const cloth=r>82&&r-g>=10&&g-b>=6&&g>=r*.69&&r-g<54;
    let layer=0;
    if(sword[i+3]>96){
      layer=0;
    }else if(shield[i+3]>84&&hand[i+3]<130&&!blue&&!(cloth&&pants[i+3]>128)){
      layer=3;
    }else if(shirt[i+3]>108&&(blue||steel)){
      layer=1;
    }else if(pants[i+3]>100&&cloth){
      layer=2;
    }
    copyPixel(pixels[layer].data,input,i);
  }
  for(const [index,[,cutCtx]] of cuts.entries())cutCtx.putImageData(pixels[index],0,0);
  const [[body],[top],[legs],[offHand]]=cuts;
  return {surface,context,body,top,legs,offHand,rect,fit,headFront,variants:new Map(),signature:null};
}

function copyPixel(to,from,i){
  to[i]=from[i];
  to[i+1]=from[i+1];
  to[i+2]=from[i+2];
  to[i+3]=from[i+3];
}

function colorMaterial(data,i,palette){
  const r=data[i],g=data[i+1],b=data[i+2];
  const luma=(.23*r+.61*g+.16*b)/255;
  const half=luma<.55?0:1;
  const u=half?(luma-.55)/.45:luma/.55;
  const start=palette[half],end=palette[half+1];
  data[i]=start[0]+(end[0]-start[0])*u;
  data[i+1]=start[1]+(end[1]-start[1])*u;
  data[i+2]=start[2]+(end[2]-start[2])*u;
}

function paintShieldMetal(data,i,plate,pixel){
  const [sx,sy,rx,ry]=plate.fit.shield;
  const [left,top,w]=plate.rect;
  const x=(left+pixel%w-sx)/rx,y=(top+Math.floor(pixel/w)-sy)/ry;
  const edge=x*x+y*y;
  colorMaterial(data,i,CLOTH_PALETTES.shield);
  if(edge>.69&&edge<.93){
    data[i]=Math.min(255,data[i]+61);
    data[i+1]=Math.min(255,data[i+1]+35);
  }
  const charge=Math.abs(x+.02)*1.65+Math.abs(y+.08);
  if(charge>.28&&charge<.42){
    data[i]=165;
    data[i+1]=222;
    data[i+2]=210;
  }
}

function colorLayer(plate,name,choice){
  const original=plate[name];
  if(choice===0)return original;
  const key=name+choice;
  if(plate.variants.has(key))return plate.variants.get(key);
  const [surface,context]=makeSurface(original.width,original.height,true);
  context.drawImage(original,0,0);
  const pixels=context.getImageData(0,0,original.width,original.height);
  const palette=name==='top'?
    CLOTH_PALETTES[choice===1?'shirt':'plainShirt']:
    CLOTH_PALETTES[choice===1?'pants':'plainPants'];
  for(let i=0;i<pixels.data.length;i+=4){
    if(!pixels.data[i+3])continue;
    if(name==='offHand')paintShieldMetal(pixels.data,i,plate,i/4);
    else colorMaterial(pixels.data,i,palette);
  }
  context.putImageData(pixels,0,0);
  plate.variants.set(key,surface);
  return surface;
}

// Compose the clean base with independent pieces. Empty off-hand leaves no shield layer.
function composePlate(plate,gear){
  const signature=gear.shirt+3*gear.pants+9*gear.shield+27*gear.hat;
  if(plate.signature===signature)return plate.surface;
  const {context,surface}=plate;
  context.clearRect(0,0,surface.width,surface.height);
  context.drawImage(plate.body,0,0);
  context.drawImage(colorLayer(plate,'top',gear.shirt),0,0);
  context.drawImage(colorLayer(plate,'legs',gear.pants),0,0);
  if(gear.shield!==2)context.drawImage(colorLayer(plate,'offHand',gear.shield),0,0);
  if(gear.hat){
    // Clear the crown only on this cached character plate, before its hat is drawn.
    context.save();
    context.translate(-plate.rect[0],-plate.rect[1]);
    transformHeadwear(context,plate.fit.head,0);
    context.globalCompositeOperation='destination-out';
    context.fill(CAP_CROWN_COVER);
    context.restore();
  }
  plate.signature=signature;
  return surface;
}

function pathFill(ctx,commands,style,edge='#29232a',w=.022){
  const shape=new Path2D(commands);
  ctx.fillStyle=style;
  ctx.fill(shape);
  if(edge){
    ctx.strokeStyle=edge;
    ctx.lineWidth=w;
    ctx.stroke(shape);
  }
}

function transformHeadwear(ctx,[x,y,width,angle],dy){
  ctx.translate(x,y+dy);
  ctx.rotate(angle);
  ctx.scale(width,width);
}

function drawCap(ctx,head,dy){
  ctx.save();
  transformHeadwear(ctx,head,dy);
  ctx.lineJoin='round';
  const crown=ctx.createLinearGradient(-.26,-.48,.22,.04);
  crown.addColorStop(0,'#9cbd9a');
  crown.addColorStop(.46,'#577e66');
  crown.addColorStop(1,'#263e43');
  pathFill(ctx,'M -.48 -.02 Q -.44 -.17 -.33 -.32 Q -.15 -.50 .12 -.42 Q .35 -.43 .43 -.19 L .51 -.04 Q .22 .14 -.19 .085 Z',crown);
  pathFill(ctx,'M -.44 -.08 Q -.21 -.02 -.09 -.19 Q .06 -.40 .27 -.37 Q .19 -.32 .17 -.24 Q .07 -.09 .13 .03 Q -.20 .12 -.44 -.08 Z','#5a826b',null);
  pathFill(ctx,'M -.53 -.055 Q -.22 .047 .18 -.012 Q .37 -.038 .47 -.117 Q .56 -.11 .61 -.045 Q .38 .062 .135 .102 Q -.24 .152 -.53 .075 Q -.59 .026 -.53 -.055 Z','#334c43');
  pathFill(ctx,'M -.48 .012 Q -.20 .064 .13 .027 Q .36 .009 .51 -.061 Q .52 -.053 .53 -.041 Q .20 .12 -.22 .10 Q -.36 .084 -.48 .053 Z','#b9a877',null);
  pathFill(ctx,'M .255 -.13 L .317 -.174 L .38 -.129 L .326 -.048 Z','#dbc58e','#40372d',.011);
  pathFill(ctx,'M .287 -.128 L .317 -.148 L .346 -.128 L .324 -.086 Z','#73b4ad',null);
  ctx.restore();
}

function drawFreeHand(ctx,fit){
  const [x,y,rx,ry]=fit.hand;
  const side=fit.shield[0]>fit.head[0]?1:-1;
  ctx.save();
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(x-side*rx*1.6,y-ry*.58);
  ctx.quadraticCurveTo(x-side*rx*.86,y+ry*.58,x,y+ry*.10);
  ctx.strokeStyle='#382828';ctx.lineWidth=rx*.91;ctx.stroke();
  ctx.strokeStyle='#735142';ctx.lineWidth=rx*.66;ctx.stroke();
  ctx.restore();
}

export function makeWardrobeRenderer(images,poses,combatMounts,idleMount,runMount,preloadMotion=true){
  const plates=new Map();
  function getPlate(frame){
    const id=frame.type==='idle'?'idle':frame.type+frame.index;
    if(plates.has(id))return plates.get(id);
    let plate;
    if(frame.type==='attack'){
      const rect=poses[frame.index].slice(0,4);
      plate=buildPlate(frame.index>=9?images.between:images.combo,rect,ATTACK_FITS[frame.index],combatMounts[frame.index]);
    }else if(frame.type==='run'){
      const x=frame.index%4*424,y=Math.floor(frame.index/4)*512;
      const fit=RUN_FITS[frame.index], [surface,context]=makeSurface(424,512);
      context.drawImage(images.run,x,y,424,512,0,0,424,512);
      plate=buildPlate(surface,[0,0,424,512],fit,runMount);
    }else plate=buildPlate(images.idle,[0,0,352,512],IDLE_FIT,idleMount);
    plates.set(id,plate);
    return plate;
  }
  getPlate({type:'idle'});
  if(preloadMotion)for(let index=0;index<RUN_FITS.length;index++)getPlate({type:'run',index});
  if(preloadMotion)for(let index=0;index<ATTACK_FITS.length;index++)getPlate({type:'attack',index});
  return function paintWardrobe(ctx,frame,selection,inspectBase,dy=0){
    const gear=inspectBase?UNDERCLOTH:selection;
    const plate=getPlate(frame);
    const surface=composePlate(plate,gear);
    if(gear.shield===2)drawFreeHand(ctx,plate.fit);
    if(frame.type==='idle'){
      ctx.drawImage(surface,0,0,352,218,0,dy,352,218);
      ctx.drawImage(surface,0,218,352,182,0,218+dy,352,182-dy);
      ctx.drawImage(surface,0,400,352,112,0,400,352,112);
    }else ctx.drawImage(surface,plate.rect[0],plate.rect[1]);
    if(gear.hat){
      drawCap(ctx,plate.fit.head,dy);
      if(plate.headFront)ctx.drawImage(plate.headFront,plate.rect[0],plate.rect[1]);
    }
  };
}
