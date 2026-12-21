// The same separated raster hand and held-item painters serve portrait and world poses.
const rad=Math.PI/180;
export const NOVICE_HAND_FIT={
 grip:{anchor:[108,163],angle:-18,scale:.20},
 support:{anchor:[111,162],angle:0,scale:.19},
 relaxRight:{anchor:[110,72],angle:-20,scale:.155},
 relaxLeft:{anchor:[71,68],angle:12,scale:.15},
 sword:{hilt:[70,67],angle:-40,scale:.36},
 shield:{rect:[-20,-72,110,144]},
};
function sprite(c,img,fit){
 c.save();c.rotate(fit.angle*rad);c.scale(fit.scale,fit.scale);
 c.drawImage(img,-fit.anchor[0],-fit.anchor[1]);c.restore();
}
export function starterHand(c,side,holding,art){
 if(!art)return false;
 const key=holding?(side==='left'?'support':'grip'):(side==='left'?'relaxLeft':'relaxRight');
 const img=art[{support:'handSupport',grip:'handGrip',relaxLeft:'handRelaxLeft',relaxRight:'handRelaxRight'}[key]];
 if(!img)return false;
 sprite(c,img,NOVICE_HAND_FIT[key]);return true;
}
function wrist(c,h,fn){c.save();c.translate(h.x,h.y);c.rotate(h.a*rad);fn();c.restore()}
export function starterSword(c,r,art){
 if(!art?.starterSword)return;
 const f=NOVICE_HAND_FIT.sword;
 wrist(c,r.right.hand,()=>{c.rotate(f.angle*rad);c.scale(f.scale,f.scale);c.drawImage(art.starterSword,-f.hilt[0],-f.hilt[1])});
}
export function starterShield(c,r,art){
 if(!art?.starterShield)return;
 wrist(c,r.left.hand,()=>c.drawImage(art.starterShield,...NOVICE_HAND_FIT.shield.rect));
}
