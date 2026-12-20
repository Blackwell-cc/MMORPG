// G7.89 · Real equipment uses generated raster pieces, the same joints as all other item sets.
import {NOVICE_LOOK as N,NOVICE_LOOK_MASK} from './novice-equipment-flags.mjs';
import {baseNeck,baseTorso,baseArm,baseLegs,bareGrip} from './novice-underclothes.mjs';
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
export function itemChest(c,r,art=images()){
 if(!art)return baseTorso(c,r);
 joint(c,r.chest,()=>{
  part(c,art.torso,-60,-112,120,174);
  // The vest's baked dark armhole is not empty: the cream undershirt stays
  // inside its piping when the shoulder swings away. Use the same sleeve art.
  c.save();c.translate(-60,-112);c.scale(120/329,174/428);
  c.clip(new Path2D('M46 40 C61 46 84 82 85 115 C88 134 81 151 66 156 C51 153 39 128 37 96 C35 70 37 51 46 40Z'));
  part(c,art.upperNear,18,16,94,165);c.restore();
 });
}
export function itemArm(c,r,side,art=images()){
 if(!art)return baseArm(c,r,side);
 const b=r[side];
 c.beginPath();c.moveTo(b.shoulder.x,b.shoulder.y);c.lineTo(b.elbow.x,b.elbow.y);if(!b.cover)c.lineTo(b.hand.x,b.hand.y);c.strokeStyle='#e2c3a2';c.lineWidth=30;c.lineCap='round';c.stroke();
 if(!b.cover)joint(c,b.elbow,()=>part(c,art.forearm,-25,-11,50,63),-90);
 joint(c,b.shoulder,()=>part(c,side==='right'?art.upperNear:art.upperFar,-29,-21,58,79),-90);
}
function boot(c,b,img){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 joint(c,b.knee,()=>c.drawImage(img,w*.17,h*.31,w*.57,h*.43,-27,-3,54,69),-90);
 joint(c,b.ankle,()=>c.drawImage(img,0,h*.54,w,h*.46,-34,-28,92,54));
 joint(c,b.knee,()=>{
  const bend=Math.atan2(Math.sin((b.hip.a-b.knee.a)*rad),Math.cos((b.hip.a-b.knee.a)*rad));
  c.rotate(bend*.18);c.drawImage(img,0,0,w,h*.40,-34,-25,75,49);
 },-90);
}
export function itemLegs(c,r,art=images()){
 if(!art)return baseLegs(c,r);
 for(const [b,i]of [[r.far,1],[r.near,0]]){
  joint(c,b.hip,()=>part(c,i?art.thighFar:art.thighNear,-28,-16,56,104),-90);
  boot(c,b,i?art.bootFar:art.bootNear);
 }
 joint(c,r.root??r.chest,()=>part(c,art.pelvis,-57,-14,114,72));
}
// Keep the skin bridge in the garment adapter, just as Monster Design's
// forestJacket does: every class painter gets it without its own special case.
function wornChest(c,r){baseNeck(c,r);itemChest(c,r)}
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
