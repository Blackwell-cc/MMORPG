// G7.89 · Real equipment uses generated raster pieces, the same joints as all other item sets.
import {NOVICE_LOOK as N,NOVICE_LOOK_MASK} from './novice-equipment-flags.mjs';
import {baseNeck,baseTorso,baseArm,baseLegs,bareGrip} from './novice-underclothes.mjs';
import {NOVICE_FIT,sleeveImage,bootImage} from './novice-item-fit.mjs';
import {starterHand,starterSword,starterShield} from './novice-starter-hands.mjs';
export const NOVICE_PARTS=['torso','upperNear','upperFar','forearm','thighNear','thighFar','bootNear','bootFar','pelvis','handRelaxRight','handRelaxLeft','handGrip','handSupport','starterSword','starterShield'];
const names=NOVICE_PARTS;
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
export function noviceReady(bits=0,profile=false){return (!(bits&NOVICE_LOOK_MASK)&&!profile)||!!images();}
const rad=Math.PI/180;
function joint(c,p,fn,off=0){c.save();c.translate(p.x,p.y);c.rotate((p.a+off)*rad);fn();c.restore()}
function part(c,img,x,y,w,h){c.drawImage(img,x,y,w,h)}
export function itemChest(c,r,art=images(),worn=false){
 if(!art)return baseTorso(c,r);
 joint(c,r.chest,()=>{
  part(c,art.torso,...NOVICE_FIT.torso);
  const [x,y,w,h]=NOVICE_FIT.torso,iw=art.torso.naturalWidth||art.torso.width,ih=art.torso.naturalHeight||art.torso.height;
  // Cream shirt underlap remains inside both shoulder bindings as the arms swing.
  c.save();c.translate(x,y);c.scale(w/iw,h/ih);
  c.clip(new Path2D('M21 35 Q38 43 43 67 L43 101 Q29 91 23 64Z M195 27 Q207 36 208 68 L198 92 Q190 68 195 27Z'));
  c.fillStyle='#f2dfc3';c.fillRect(0,0,220,130);c.restore();
  // The neckline is skin inside the cream binding, not a dark empty socket.
  if(worn){c.save();c.translate(x,y);c.scale(w/iw,h/ih);
  c.clip(new Path2D('M84 13 Q107 24 126 15 L129 21 L123 35 L121 53 Q116 61 113 49 L108 32 Q96 26 84 13Z'));
  const skin=c.createLinearGradient(0,12,0,58);skin.addColorStop(0,'#bc7c5e');skin.addColorStop(.52,'#efbd94');skin.addColorStop(1,'#ffdab6');
  c.fillStyle=skin;c.fillRect(70,0,70,70);c.restore();}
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
function wornChest(c,r){
 baseNeck(c,r);
 // The V2 collar is open behind the jaw. Join its rear edge to the head's
 // moving neck anchor before painting either garment or head over this skin.
 const at=(p,x,y)=>{const a=p.a*rad;return{x:p.x+x*Math.cos(a)-y*Math.sin(a),y:p.y+x*Math.sin(a)+y*Math.cos(a)}};
 const a=at(r.neck,-43,-12),b=at(r.neck,-8,-12),d=at(r.chest,-43,-96),e=at(r.chest,-6,-93);
 c.save();c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(e.x,e.y);c.lineTo(d.x,d.y);c.closePath();
 const skin=c.createLinearGradient(a.x,a.y,e.x,e.y);skin.addColorStop(0,'#ba795c');skin.addColorStop(.55,'#edb48e');skin.addColorStop(1,'#ffd3ac');
 c.fillStyle=skin;c.fill();
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(d.x,d.y);c.strokeStyle='#664232';c.lineWidth=2.5;c.stroke();c.restore();
 itemChest(c,r,images(),true);
}
function bareChest(c,r){baseNeck(c,r);baseTorso(c,r)}
/** Only equipped item IDs request B. An empty slot shows the clean body, never the old B fallback. */
export function noviceLayers(existing,bits=0,profile=false){
 if(!profile&&!(bits&NOVICE_LOOK_MASK))return existing;
 const out={...existing};
 if(profile&&!(bits&33)){
  out.hand=(c,side='right',holding=true)=>{if(!starterHand(c,side,holding,images()))bareGrip(c)};
  if(!existing?.sword&&!(bits&4)){out.sword=(c,r)=>starterSword(c,r,images());out.gripAngle=0;}
  if(!existing?.shield&&!(bits&8))out.shield=(c,r)=>starterShield(c,r,images());
 }
 if(bits&N.body){out.chest=wornChest;out.arm=itemArm;}
 else if(profile&&!(bits&1)&&!existing?.chest){out.chest=bareChest;out.arm=baseArm;}
 if(bits&N.legs)out.legs=itemLegs;
 else if(profile&&!(bits&2)&&!existing?.legs)out.legs=baseLegs;
 return out;
}
