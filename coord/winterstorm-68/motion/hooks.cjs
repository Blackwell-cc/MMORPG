const {execFileSync}=require('node:child_process');
const path=require('node:path');
const pin='6db8b930e664d99adae8f37e3913a2778df10910';
// The crescent limbs are taller than the training crossbow. Move both grips
// together through the original IK solver, fading the correction out at rest.
exports.aim=(src,patch)=>patch(src,'aimWeapon(r,pose.elevation||0,t)',`aimWeapon(r,pose.elevation||0,t)
    const lower=(32+10*ramp(t,196,220))*ramp(t,0,145)*(1-ramp(t,240,385))
    for(const b of [r.right,r.left])solve(b,{...b.hand,y:b.hand.y+lower})`);
exports.routes=async(page,read,patch)=>{
 const serve=(url,body)=>page.route('**/'+url,r=>r.fulfill({body,contentType:'text/javascript'}));
 for(const file of ['rig.mjs','attack.mjs']){
  const src=execFileSync('git',['show',pin+':previews/mage-ii-motion/'+file],{cwd:__dirname,encoding:'utf8'});
  await serve(file==='rig.mjs'?'mage2.mjs':'attack.mjs',src.replaceAll('../../packages/client/src/','/src/'));
 }
 let layers=patch(read('layers.mjs'),"draw(c,'bow',82,444,.60,.503);","window.rail(c,r,parts.bow);");
 // The boot cuff pivots about the ankle while the sole follows the foot.
 layers=patch(layers,'c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);',`
     c.translate(0,-22);
     const tilt=(leg.knee.a-90-leg.ankle.a)*Math.PI/180;
     c.rotate(tilt);c.translate(0,22);`);
 layers=patch(layers,'c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();','c.save();');
 layers=patch(layers,'c.rotate(tilt);c.translate(0,22);','c.rotate(tilt);c.translate(0,22);c.beginPath();c.rect(-80,-130,160,118);c.clip();');
 await serve('layers.mjs',patch(layers,'const staff=staffMount','window.rod=parts.rod;const staff=staffMount'));
 const map=path.resolve(process.env.UPCLASS_ART||path.join(__dirname,'../../../packages/client/public'),'../../../art/final/winterstorm-pass');
 await page.route('**/snowmap/**',r=>{
  const file=new URL(r.request().url()).pathname.slice('/snowmap/'.length);
  if(!/^(manifest\.json|layout\.json|(ground|props)\/[a-z0-9_-]+\.webp)$/.test(file))return r.abort();
  return r.fulfill({path:path.join(map,file)});
 });
};
