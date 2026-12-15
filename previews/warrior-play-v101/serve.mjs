// Local V101 art trial. Reuse the same Phaser room, controls and offline boundary as V100.
import {fileURLToPath} from 'node:url';
import {serveTrial} from '../warrior-play-v100/serve.mjs';
// Cosmetic recoil is applied within the actor's saved transform, before its own pose.
// The simulated monster, targeting, shadow and bar keep the same world coordinates.
const response={
  name:'shield-contact',enforce:'pre',
  transform(src,id){
    if(id.replaceAll('\\','/').endsWith('/art/world/world.ts')){
      const label='this.drawTargetName(ctx, m);';
      if(src.split(label).length!==2)throw Error('Target label changed');
      return src.replace(label,'if(!rush.coversName(m,now)) '+label);
    }
    if(!id.replaceAll('\\','/').endsWith('/art/world/slime.ts'))return;
    const hook='ctx.translate(this.x + ox, this.y + oy - z);';
    if(src.split(hook).length!==2)throw Error('Slime view changed');
    return "import {rush as review} from 'virtual:rush';\n"+
      src.replace(hook,hook+' review.recoil(ctx,this,now);');
  }
};
export function serveMelee(version,port,base,extra=[]){
  return serveTrial(version,port,new URL('profile.mjs',base),new URL('controller.mjs',base),[response,...extra]);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await serveMelee('V101',Number(process.env.V101_PORT||5204),import.meta.url);
}
