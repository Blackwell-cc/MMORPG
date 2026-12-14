import { copyFileSync } from 'node:fs';
import { sharp, src, out, original, fields, read } from './common.mjs';

const circle = (r,dx=0,dy=0)=>({shape:'circle',dx,dy,r});
const rect = (dx,dy,w,h)=>({shape:'rect',dx,dy,w,h});
// Rows within each original sheet: id, label, display width, pivot fractions, blockers, layer, shade.
const sheets = [
  ['landmarks',[0,652,1254],[0,588,1254],[
    ['root-arch','ซุ้มรากอำพัน',1060,.529,.9,[rect(-265,-15,298,109),rect(246,-15,266,109)],'depth',null],
    ['woodcutters','เพิงคนตัดไม้',634,.5,.87,[rect(0,-61,455,173),rect(96,12,119,62)]],
    ['spring','บ่อน้ำตก',920,.5,.64,[rect(0,-169,604,250),rect(-10,29,738,143),
      rect(-55,151,484,107),circle(91,-273,-145),circle(88,277,-145)],'water',null],
    ['stone-shrine','ศาลโคมเดี่ยว',437,.5,.90,[rect(0,-62,320,141)]],
  ]],
  ['trees',[0,602,1254],[0,580,1254],[
    ['red-maple','เมเปิลชาด',367,.45,.896,[circle(39)]],
    ['silver-birch','เบิร์ชเงิน',251,.5,.898,[circle(28)]],
    ['gold-maple','เมเปิลทอง',366,.517,.90,[circle(37)]],
    ['old-oak','โอ๊กรากใหญ่',463,.505,.87,[circle(54)]],
  ]],
  ['timber',[0,625,1254],[0,630,1254],[
    ['trestle','สะพานค้ำไม้',810,.5,.343,[rect(0,-78,775,25),rect(0,103,765,64)],'deck',[440,97]],
    ['steps','บันไดไม้',239,.5,.52,[rect(-101,3,21,183),rect(101,3,21,183)],'deck',[155,98]],
    ['jetty','ท่าน้ำ',288,.5,.60,[circle(13,-119,53),circle(13,119,53)],'deck',[146,90]],
    ['ledge','แนวผาหิน',470,.5,.79,[rect(0,-23,440,80)],'water',[237,63]],
  ]],
  ['details',[0,418,836,1254],[0,418,836,1254],[
    ['lantern','โคมหิน',111,.5,.9,[circle(34)]],
    ['fence','รั้วไม้',286,.5,.86,[rect(0,-6,263,34)]],
    ['logs','กองไม้',163,.5,.86,[rect(0,-11,124,54)]],
    ['slate','หินมอส',164,.49,.82,[circle(46)]],
    ['mushroom-stump','ตอเห็ด',120,.5,.86,[circle(31)]],
    ['bracken','กอเฟิร์นทอง',115,.50,.85,[]],
    ['buttercups','ดอกเหลือง',102,.5,.83,[],'deck',null],
    ['blossoms','ดอกขาว',91,.5,.83,[],'deck',null],
    ['leaves','ใบไม้ร่วง',116,.5,.5,[],'deck',null],
  ]],
];

// Keep a 4-pixel transparent gutter around every exported sprite. The generated
// sheets have irregular gutters, so split on measured empty rows and columns.
async function unpack(sheet, left, top, width, height, file) {
  const raw=await sharp(sheet).extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
  let l=width,t=height,r=0,b=0;
  for(let i=0;i<width*height;i++){
    const a=raw[i*4+3];
    if(a<=12){raw.fill(0,i*4,i*4+4);continue;}
    const x=i%width,y=Math.floor(i/width);
    l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
  }
  const info=await sharp(raw,{raw:{width,height,channels:4}})
    .extract({left:l,top:t,width:r-l+1,height:b-t+1})
    .extend({top:4,bottom:4,left:4,right:4,background:'#00000000'})
    .png().toFile(out+file);
  return {cell:[info.width,info.height],sourceRect:[left+l,top+t,r-l+1,b-t+1]};
}

export async function pack() {
  const sprites={}, defs={};
  for(const [sheet,xx,yy,items] of sheets){
    for(const [i, [id,label,width,fx,fy,colliders,layer='depth',shadow=[.35*width,.082*width]]] of items.entries()){
      const x=i%(xx.length-1),y=Math.floor(i/(xx.length-1));
      const file=id+'.png';
      const hd=id==='root-arch' || id==='spring';
      const source = (hd ? id+'-hd' : sheet)+'.png';
      const {cell,sourceRect}=hd ? await unpack(src+source,0,0,1402,1122,file)
        : await unpack(src+source,xx[x],yy[y],xx[x+1]-xx[x],yy[y+1]-yy[y],file);
      const height=Math.round(width*cell[1]/cell[0]);
      const anchor=[Math.round(cell[0]*fx),Math.round(cell[1]*fy)];
      sprites[id]={id,file,cell,anchor,worldWidth:height*cell[0]/cell[1],worldHeight:height,layer,shadow,
        colliders,...fields,source:'sources/'+source,sourceRect};
      defs[id]={id,label,height,colliders};
    }
  }
  // A narrow shelf under the bridges and stair landings draws beneath their planks.
  // Its shape is shallow so that the visible walking surface remains clear.
  const shelf={...sprites.ledge,id:'shelf',worldHeight:118,layer:'water',shadow:[181,46],
    colliders:[rect(0,-14,322,63)]};
  shelf.worldWidth=shelf.worldHeight*shelf.cell[0]/shelf.cell[1];
  sprites.shelf=shelf;
  defs.shelf={id:'shelf',height:shelf.worldHeight,label:'ชั้นหินริมบันได',colliders:shelf.colliders};
  // Same game and same camera. Retain the approved meadow cave and woodland details byte for byte.
  const previous=read(original+'manifest.json'), labels=read(original+previous.definitions);
  for(const [id,s] of Object.entries(previous.sprites)){
    if(!id.startsWith('edge-') && !['spruce','elm','grotto','fern','bush','cliff','rock','log','daisy'].includes(id)) continue;
    copyFileSync(original+s.file,out+s.file);
    sprites[id]={...s,source:'meadow-v64/'+s.file};
    defs[id]=labels[id];
  }
  copyFileSync(original+previous.shadow.file,out+previous.shadow.file);
  return {sprites,defs,shadow:previous.shadow};
}
