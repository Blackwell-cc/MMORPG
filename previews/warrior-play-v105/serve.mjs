import {serveMelee} from '../warrior-play-v101/serve.mjs';

// Patch only the memory bundle built for this localhost FakeLink trial.
const plugin={name:'high-class',enforce:'pre',transform(src,id){
  const path=id.replaceAll('\\','/');
  function edit(from,to){
    if(src.split(from).length!==2)throw Error('V105 preview hook changed: '+from);
    src=src.replace(from,()=>to);
  }
  if(path.endsWith('/warrior-play-v101/controller.mjs')){
    edit('if(t>=cast.skill.durationS)clear(now);',
      'if(t>=cast.skill.durationS||((queuedBasic||queuedQ||pending(now))&&cast.skill.chain?.(cast,t)))clear(now);');
    edit('get active(){return active||thrust.active}',
      'get scheduled(){return pending(performance.now())},get active(){return active||thrust.active}');
    return src;
  }
  if(path.endsWith('/fake/fake-link.ts')){
    // Optional stationary partner at the start of the defense exercise. Hunting keeps its own moving partner.
    edit('const buddy = nearestFree(WORLD, SPAWN.x + 250, SPAWN.y, PLAYER.bodyRadius);',
      "const duo=practice&&new URLSearchParams(location.search).get('party')==='1';"+
      "const buddy=duo?nearestFree(WORLD,me.x-121,me.y+86,PLAYER.bodyRadius):nearestFree(WORLD,SPAWN.x+250,SPAWN.y,PLAYER.bodyRadius);");
    edit('if(!soloReview&&!practice) this.players.set(BUDDY,',
      'if(!soloReview&&(!practice||duo)) this.players.set(BUDDY,');
    edit('if(practice)return;', 'if(practice&&!rush.awake(m,now)){if(m.mode==="chase")m.mode="wander";return;}');
    edit('const damage = randInt(6, 9);','const damage = rush.incoming(m,p,randInt(6, 9)); if(!damage)continue;');
    edit('const nearest = this.nearestPlayer(m, provoked ? 320 : 110);',
      'const nearest = rush.focus(m,now) ?? this.nearestPlayer(m, provoked ? 320 : 110);');
    edit('speed = 70;', 'speed = rush.pullSpeed(m,now) ?? 70;');
    return src;
  }
  if(path.endsWith('/warrior-play-v99e/simulation.mjs')){
    const action="server.send(()=>server.emit.emit('action',event));";
    edit(action,'server.reviewAction?.(event); '+action);
    return src;
  }
  if(path.endsWith('/warrior-play-v99f/review.mjs')){
    edit('export const pace=normal=>options.mode===\'walk\'?walkSpeed/normal:1;',
      "export const pace=normal=>profile.rush.pace(options.mode==='walk'?walkSpeed/normal:1,walkSpeed/normal);");
    edit("const facing=rolling&&dash.face?dash.face:w.facing;","const facing=rolling&&dash.face?dash.face:profile.rush.look(w.facing);");
    edit('s.pose=pose;','s.pose=pose; pose=profile.rush.stance(pose,now,action);');
    edit('}else dress(ctx,images,pose,bits);',
      '}else dress(ctx,images,pose,bits); profile.rush.onRig(ctx,now,pose,bits,action,reduced);');
    return src;
  }
}};
await serveMelee('V105',Number(process.env.V105_PORT||5209),import.meta.url,[plugin]);
