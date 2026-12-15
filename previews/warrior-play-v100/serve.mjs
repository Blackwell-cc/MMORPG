// Install only inside the in-memory combat preview, after the V99f preview hooks.
import {fileURLToPath} from 'node:url';
import {servePreview} from '../warrior-play-v99f/serve.mjs';
const extension=controller=>({
  name:'thrust-room',enforce:'pre',
  resolveId(id){if(id==='virtual:rush')return fileURLToPath(controller)},
  transform(src,id){
    id=id.replaceAll('\\','/');
    const change=(before,after)=>{
      if(src.split(before).length!==2)throw Error('Combat preview hook changed: '+before);
      src=src.replace(before,()=>after);
    };
    if(id.endsWith('/client/src/main.ts')){
      change('type: Phaser.AUTO,','type: Phaser.AUTO, fps:{limit:90},');
      return src;
    }
    if(id.endsWith('/fake/fake-link.ts')){
      change('this.server = new FakeServer(opts.name, (fn) => this.deliver(fn), this.emitter);',
        'this.server = new FakeServer(opts.name, (fn) => this.deliver(fn), this.emitter); rush.bind(this.server,WORLD,PLAYER.bodyRadius,SELF,SELF_ID);');
      change('let walkDt = dt * pace','let walkDt = rush.active ? 0 : dt * pace');
    }else if(id.endsWith('/scenes/FieldScene.ts')){
      const step='driving(dir,canMove && speedScale>0); this.stepSelf(dir, delta, now, speedScale * pace(GAME_RULES.walkSpeed));';
      change(step,'if(!rush.step(this,now,keysDir,canMove && pose.kind==="alive")){'+step+'}');
      change('if (!this.dash.holdReconcile(now)) {','if (!rush.holding(now) && !this.dash.holdReconcile(now)) {');
      change('this.handleCombatInput(now, connected, skillPressed);',
        'const input=rush.inputs(this,skillPressed,now); if(input) this.handleCombatInput(now,connected,input.skill);');
      change('const block = this.dashBlock(now, pose);','if(rush.active)return; const block = this.dashBlock(now, pose);');
    }else if(id.endsWith('/art/world/world.ts')){
      // This local room has a single player. Leave a clear lane for hit numbers on group passes.
      change('this.drawNameplates(ctx);',
        'ctx.save();ctx.translate(0,-rush.labelLift(now,CALM)/UNIT);this.drawNameplates(ctx);ctx.restore();');
      change('const sparkArt = { slime:', 'rush.front(ctx,now,CALM,UNIT); const sparkArt = { slime:');
    }else return;
    return "import {rush} from 'virtual:rush';\n"+src;
  }
});
export function serveTrial(version,port,profile,controller,extra=[]){
  return servePreview(version,port,profile,[extension(controller),...extra]);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await serveTrial('V100',Number(process.env.V100_PORT||5203),new URL('profile.mjs',import.meta.url),new URL('rush.mjs',import.meta.url));
}
