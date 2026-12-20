// G7.89 · Real equipment uses generated raster pieces, the same joints as all other item sets.
import {NOVICE_LOOK as N,NOVICE_LOOK_MASK} from './novice-equipment-flags.mjs';
import {baseNeck,baseTorso,baseArm,baseLegs,bareGrip} from './novice-underclothes.mjs';
import {NOVICE_FIT,sleeveImage,bootImage} from './novice-item-fit.mjs';
const names=['torso','upperNear','upperFar','forearm','thighNear','thighFar','bootNear','bootFar','pelvis'];
let loaded,loading;
export function setNoviceParts(parts){loaded=parts;}
function images(){
 if(loaded)return loaded;
 if(!loading&&typeof Image!=='undefined'){
  loading=Promise.all(names.map(name=>new Promise((resolve,reject)=>{
   const image=new Image();image.onload=()=>resolve([name,image]);image.onerror=reject;
   image.src=(import.meta.env?.BASE_URL??'/')+'art/novice-b-items/'+name+'.png';
  }))).then(entries=>{loaded=Object.fromEntries(entries)}).catch(()=>{loading=undefined});
 }
 return loaded;
}
export function noviceReady(bits=0){return !(bits&NOVICE_LOOK_MASK)||!!images();}
const rad=Math.PI/180;
function joint(c,p,fn,off=0){c.save();c.translate(p.x,p.y);c.rotate((p.a+off)*rad);fn();c.restore()}
function part(c,img,x,y,w,h){c.drawImage(img,x,y,w,h)}
export function itemChest(c,r,art=images(),worn=false){
 if(!art)return baseTorso(c,r);
 joint(c,r.chest,()=>{
  part(c,art.torso,...NOVICE_FIT.torso);
  // The vest's baked dark armhole is not empty: the cream undershirt stays
  // inside its piping when the shoulder swings away. Use the same sleeve art.
  c.save();c.translate(-60,-112);c.scale(120/329,174/428);
  c.clip(new Path2D('M46 40 C61 46 84 82 85 115 C88 134 81 151 66 156 C51 153 39 128 37 96 C35 70 37 51 46 40Z'));
  part(c,art.upperNear,18,16,94,165);c.restore();
  // The neckline is skin inside the cream binding, not a dark empty socket.
  if(worn){c.save();c.translate(-60,-112);c.scale(120/329,174/428);
  c.clip(new Path2D('M137 17 Q176 30 217 17 Q231 10 230 29 L215 53 Q208 67 209 81 Q204 90 198 81 L188 57 Q160 37 137 17Z'));
  const skin=c.createLinearGradient(0,16,0,90);skin.addColorStop(0,'#bc7c5e');skin.addColorStop(.52,'#efbd94');skin.addColorStop(1,'#ffdab6');
  c.fillStyle=skin;c.fillRect(120,0,130,100);c.restore();}
 });
}
export function itemArm(c,r,side,art=images()){
 if(!art)return baseArm(c,r,side);
 const b=r[side];
 c.beginPath();c.moveTo(b.shoulder.x,b.shoulder.y);c.lineTo(b.elbow.x,b.elbow.y);if(!b.cover)c.lineTo(b.hand.x,b.hand.y);
 c.strokeStyle='#edd0ad';c.lineWidth=28;c.lineCap='round';c.stroke();
 if(!b.cover){
  // The sleeve follows the actual elbow-to-wrist distance for every class.
  sleeveImage(c,art.forearm,b.elbow,b.hand,NOVICE_FIT.forearm);
  // A narrow wrist connects the cuff to the palm at all wrist rotations.
  const dx=b.hand.x-b.elbow.x,dy=b.hand.y-b.elbow.y,l=Math.hypot(dx,dy);
  c.beginPath();c.moveTo(b.hand.x-dx/l*5,b.hand.y-dy/l*5);c.lineTo(b.hand.x,b.hand.y);
  c.strokeStyle='#edbd95';c.lineWidth=22;c.stroke();
 }
 sleeveImage(c,side==='right'?art.upperNear:art.upperFar,b.shoulder,b.elbow,NOVICE_FIT.upper);
}
export function itemLegs(c,r,art=images()){
 if(!art)return baseLegs(c,r);
 for(const [b,i]of [[r.far,1],[r.near,0]]){
  joint(c,b.hip,()=>part(c,i?art.thighFar:art.thighNear,-28,-16,56,104),-90);
  bootImage(c,b,i?art.bootFar:art.bootNear);
 }
 joint(c,r.root??r.chest,()=>part(c,art.pelvis,-57,-14,114,72));
}
// Keep the skin bridge in the garment adapter, just as Monster Design's
// forestJacket does: every class painter gets it without its own special case.
function wornChest(c,r){baseNeck(c,r);itemChest(c,r,images(),true)}
function bareChest(c,r){baseNeck(c,r);baseTorso(c,r)}
/** Only equipped item IDs request B. An empty slot shows the clean body, never the old B fallback. */
export function noviceLayers(existing,bits=0,profile=false){
 if(!profile&&!(bits&NOVICE_LOOK_MASK))return existing;
 const out={...existing};
 if(profile&&!(bits&33))out.hand=bareGrip;
 if(bits&N.body){out.chest=wornChest;out.arm=itemArm;}
 else if(profile&&!(bits&1)&&!existing?.chest){out.chest=bareChest;out.arm=baseArm;}
 if(bits&N.legs)out.legs=itemLegs;
 else if(profile&&!(bits&2)&&!existing?.legs)out.legs=baseLegs;
 return out;
}
