// Crop approved-design cutouts without repainting them. Retain source and alpha bounds.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const req=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage}=req('@napi-rs/canvas');
const root=fileURLToPath(new URL('../',import.meta.url)),out=root+'packages/client/public/art/novice-b-items/';
mkdirSync(out,{recursive:true});
const meta=[];
for(const [file,columns,names]of [['cloth-atlas.png',3,['torso','upperNear','upperFar','forearm','thighNear','thighFar','bootNear','bootFar','pelvis']],['hands-atlas.png',2,['handRelaxRight','handRelaxLeft','handGrip','handSupport','starterSword','starterShield']]]){
 const source='art/raw/novice-b-equipment-v2/'+file,image=await loadImage(root+source),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,image.width,image.height).data;
 for(const [i,name]of names.entries()){
  const col=i%columns,row=Math.floor(i/columns),cell=[Math.round(col*image.width/columns),Math.round(row*image.height/3),Math.round((col+1)*image.width/columns),Math.round((row+1)*image.height/3)];
  let x0=cell[2],y0=cell[3],x1=cell[0],y1=cell[1];
  for(let y=cell[1];y<cell[3];y++)for(let x=cell[0];x<cell[2];x++)if(data[(y*image.width+x)*4+3]>8){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  if(x0>=x1||y0>=y1)throw Error('Empty '+name);
  let h=y1-y0+1,w=x1-x0+1;
  // The generated upper sleeves include their wrist cuff. Keep only shoulder-to-elbow.
  if(name.startsWith('upper'))h=Math.round(h*.76);
  const cv=createCanvas(w,h);cv.getContext('2d').drawImage(image,x0,y0,w,h,0,0,w,h);
  const png=cv.toBuffer('image/png');writeFileSync(out+name+'.png',png);
  meta.push({name,source,sourceSha256:createHash('sha256').update(readFileSync(root+source)).digest('hex'),cell,crop:[x0,y0,w,h],size:[w,h],sha256:createHash('sha256').update(png).digest('hex')});
 }
}
writeFileSync(out+'parts.json',JSON.stringify({version:2,method:'Alpha-bounded source crops only',parts:meta},null,2)+'\n');
const cols=5,tile=200,contact=createCanvas(cols*tile,Math.ceil(meta.length/cols)*230),ctx=contact.getContext('2d');ctx.fillStyle='#fff2d9';ctx.fillRect(0,0,contact.width,contact.height);
for(const [i,p]of meta.entries()){
 const im=await loadImage(out+p.name+'.png'),s=Math.min(170/im.width,185/im.height),x=i%cols*tile,y=Math.floor(i/cols)*230;
 ctx.drawImage(im,x+(tile-im.width*s)/2,y+5,im.width*s,im.height*s);ctx.fillStyle='#432e23';ctx.font='14px Tahoma';ctx.fillText(p.name,x+12,y+215);
}
writeFileSync(root+'art/raw/novice-b-equipment-v2/contact-sheet.png',contact.toBuffer('image/png'));
console.log(meta.map(p=>p.name+' '+p.size.join('x')).join('\n'));
