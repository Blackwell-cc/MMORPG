import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {serveMelee} from '../warrior-play-v101/serve.mjs';

// Patch only the memory bundle built for this localhost FakeLink trial.
const plugin={name:'warrior-school',enforce:'pre',
  resolveId(name){
    if(['virtual:buffs','virtual:training','virtual:skillbook','virtual:field'].includes(name))
      return fileURLToPath(new URL('../warrior-play-v107/'+name.slice(8)+'.mjs',import.meta.url)).replaceAll('\\','/');
  },
  // G16.8 added a second rig renderer. Keep the V103 trial in charge of the
  // actor and its ground layer. Normalize the footstep site before V99f runs.
  load(id){
    if(!id.replaceAll('\\','/').endsWith('/art/world/world.ts'))return;
    return readFileSync(id,'utf8').replace('const foot = RIG_ON ? p.rig.foot : frame.type', 'const foot = frame.type');
  },
  transform(src,id){
  const path=id.replaceAll('\\','/');
  function edit(from,to){
    if(src.split(from).length!==2)throw Error('V108 preview hook changed: '+from);
    src=src.replace(from,()=>to);
  }
  // Keep the accepted V107 window, trial presets and timer widgets. Only the B
  // skill, its linked recovery passive and their help text differ in this room.
  if(path.endsWith('/skills/rules.mjs')){
    edit("guard:[0,10,'ลดความเสียหาย',20,5,'%',10,12,['bash',1],'นาน 4 วินาที']",
      "guard:[0,5,'พลังป้องกัน (DEF)',10,5,'%',10,12,['bash',1]]");
    edit("'คืนความเร็วไวขึ้น'", "'ลดช่วงคืนท่า'");
    return src;
  }
  if(path.endsWith('/warrior-play-v107/training.mjs')){
    edit("lvl('guard',5)?6:4","lvl('guard',5)?10:8");
    return src;
  }
  if(path.endsWith('/warrior-play-v107/cards.mjs')){
    edit("ตั้งโล่ได้นานขึ้นจาก 4 เป็น 6 วินาที","ออร่าคงอยู่นานขึ้นจาก 8 เป็น 10 วินาที");
    edit("ยกโล่ลดความเสียหายจากด้านหน้า '+val+' นาน '+(n>=5?6:4)+' วินาที เดินเปลี่ยนทิศได้ กดซ้ำเพื่อเก็บโล่",
      "เสกออร่าเพิ่มพลังป้องกัน (DEF) '+val+' นาน '+(n>=5?10:8)+' วินาที รับแรงได้รอบตัว เดินและโจมตีได้ตามปกติ");
    edit("หลังลดโล่ กลับมาเคลื่อนที่ด้วยความเร็วปกติได้ไวขึ้น ", "ลดช่วงคืนท่าหลังร่ายตั้งโล่ลง ");
    return src;
  }
  if(path.endsWith('/warrior-play-v107/buffs.mjs')){
    edit("'ลดความเสียหายจากด้านหน้า '+value('guard')+'%',guardSecs()",
      "'พลังป้องกัน (DEF) +'+state.guard?.bonus+'% · ทุกทิศ',state.guard?.duration");
    return src;
  }
  if(path.endsWith('/warrior-play-v107/skillbook.mjs')){
    edit("w.selected='warrior.thrust'", "w.selected='warrior.guard'");
    edit("guard:r>=5?6:4","guard:r>=5?10:8");
    return src;
  }
  if(path.endsWith('/warrior-play-v107/field.mjs')){
    edit("ตั้งโล่รับด้านหน้า เดินเปลี่ยนทิศได้ กด B ซ้ำเพื่อปล่อย ลอง H แล้วกด B","กด B แล้วเดินหรือโจมตีได้ กด H เพื่อทดสอบบัฟ");
    edit("กลับสู่ความเร็วเดิมหลังลดโล่ กด B แล้วเดิน กด B ซ้ำขณะเดิน","ร่ายตั้งโล่แล้วกลับไปเดินหรือใช้ท่าต่อไปได้ไวขึ้น");
    edit("รอวงเตือน แล้วกด B รับแรง หรือ T ขัดท่า","กด B เพื่อเพิ่ม DEF หรือ T เพื่อขัดท่า");
    edit("blocked(key)&&!(key==='guard'&&buffs.guarding())", "blocked(key)");
    return src;
  }
  if(path.endsWith('/art/world/warrior-rig.ts')){
    const flag=src.match(/export const RIG_ON: boolean = [^;]+;/)?.[0];
    if(!flag)throw Error('G16.8 flag changed');
    edit(flag,'export const RIG_ON: boolean = false;');
    return src;
  }
  // Use the actual game tree, window, HUD and slot logic. Only these consumers
  // get the augmented copy of the table. The production growth module is untouched.
  if(['/logic/skill-tree.ts','/logic/hotbar-items.ts','/ui/skill-window.ts','/scenes/hotbar-control.ts'].some(f=>path.endsWith(f))){
    edit('from "@upclass/shared/data/growth.ts"', 'from "virtual:training"');
    if(path.endsWith('/logic/skill-tree.ts')){
      src='import {extras} from "virtual:training";\n'+src;
      edit('node: 52,','node: 48,');edit('icon: 44,','icon: 41,');edit('legend: 542,','legend: 548,');
      const ys={35:34,81:79,220:214,267:259,313:304,406:394,452:439,218:210,403:390};
      src=src.replace(/y: (\d+) }/g,(row,y)=>ys[y]?'y: '+ys[y]+' }':row);
      edit('"warrior.thrust": { line:', '...extras, "warrior.thrust": { line:');
    }
    if(path.endsWith('/logic/hotbar-items.ts')){
      // Session only. Do not read or write the live slot layout.
      edit('defaultStorage()) {','undefined) {');
      edit('keepSkills = true;', 'keepSkills = false;');
    }
    if(path.endsWith('/ui/skill-window.ts')){
      src='import * as study from "virtual:skillbook";\n'+src;
      edit('    this.dt = { ico, line, kind, name, lv, pips, status, mana, chain, btn, btnMain, btnCost };',
        '    this.dt = { ico, line, kind, name, lv, pips, status, mana, chain, btn, btnMain, btnCost }; study.attach(this);');
      edit('private render(): void {','private render(): void {this.growth=study.view(this.growth);');
      edit('this.renderDetail();','this.renderDetail();study.decorate(this);');
      edit('() => this.learnSelected()', '() => study.increase(this)');
      edit('hudIcon(iconOf(id), btn, W.icon, "skw-node-ico");','study.icon(id,btn,W.icon);');
      edit('hudIcon(iconOf(id), dt.ico, 48, "skw-node-ico");','study.icon(id,dt.ico,48);');
      edit('this.root.hidden = false;', 'this.root.hidden = false; study.visible(this,true);');
      edit('this.opened = false;', 'this.opened = false;study.visible(this,false);');
      edit('this.root.remove();','study.detach(this);this.root.remove();');
      edit('if (nodeState(id, this.growth?.skillRanks, this.growth?.skillPoints) === "learned")',
        'if (def?.kind!=="passive"&&study.committed(id))');
    }
    return src;
  }
  if(path.endsWith('/art/hud/art-hud.ts')){
    src='import * as study from "virtual:skillbook";\n'+src;
    edit('P.icon(skillIcon(skill.skillId), x + 35, y + 35, 52);',
      'study.drawIcon(c,skill.skillId,x+7,y+7,55,()=>this.hotbarDirty=true);');
    edit('P.icon(skillIcon(skillId), 35, 35, 52);','study.drawIcon(c,skillId,7,7,56);');
    edit('b.dataset.key = d.key;', 'b.dataset.key = d.key;study.slot(b,()=>this.skillFaces.get(d.key));');
    return src;
  }
  if(path.endsWith('/scenes/FieldScene.ts')){
    src='import {book as practiceBook} from "virtual:training";\n'+src;
    src='import {practiceFace} from "virtual:buffs";\n'+src;
    edit('if (skillId !== GAME_RULES.skillMoveId) return cooldownFace(0, 0);',
      'if (skillId !== GAME_RULES.skillMoveId) return practiceFace(skillId,cooldownFace);');
    edit('skillRanks: () => this.knownSkillRanks,','skillRanks: () => practiceBook.ranks,');
    edit('ranks: () => this.knownSkillRanks,','ranks: () => practiceBook.ranks,');
    return src;
  }
  if(path.endsWith('/warrior-play-v103/moves.mjs')){
    src='import {scaleOf,stormRadius,rotations} from "virtual:training";\n'+src;
    edit('range:melee,beats:', 'get range(){return melee*stormRadius()},beats:');
    edit('return 3*clamp((t-.15)/.981)','return rotations()*clamp((t-.15)/.981)');
    edit('range:reach+melee,shake:3.4', "get range(){return (reach+melee)*scaleOf('rally')},shake:3.4");
    return src;
  }
  if(path.endsWith('/warrior-play-v100/motion.mjs')){
    src='import {thrustFactor} from "virtual:training";\n'+src;
    edit('for(let d=0;d<reach;d+=4){','const limit=reach*thrustFactor();for(let d=0;d<limit;d+=4){');
    edit('return reach;', 'return limit;');
    return src;
  }
  if(path.endsWith('/warrior-play-v100/rush.mjs')){
    src='import {spend,blocked} from "virtual:buffs";\n'+src;
    edit('if(!trace.ready||rush.active)return;', "if(!trace.ready||rush.active||blocked('thrust'))return;");
    const start="const id='v100-'+(++server.seq);";
    edit(start,start+"spend('thrust',server.now()/1000);");
    return src;
  }
  if(path.endsWith('/warrior-play-v101/controller.mjs')){
    src='import {spend,blocked} from "virtual:buffs";\n'+src;
    edit('const angle=facing(me,dir,scene.selfFacing,server.monsters.values(),training.reach);',
      "const angle=choice.id==='guard'&&!dir.x&&!dir.y?scene.selfFacing:facing(me,dir,scene.selfFacing,server.monsters.values(),training.reach);");
    // Casting a self buff must not drop the player's selected target.
    edit('scene.monsters.get(scene.targetedId)?.sprite.setTargeted(false);',
      "if(skill.id!=='guard'){scene.monsters.get(scene.targetedId)?.sprite.setTargeted(false);");
    edit('scene.targetedId=near?.id;scene.monsters.get(near?.id)?.sprite.setTargeted(true);',
      'scene.targetedId=near?.id;scene.monsters.get(near?.id)?.sprite.setTargeted(true);}');
    edit('||skill.consume?.())return;', '||skill.consume?.()||blocked(skill.id))return;');
    const start="const skill=choice,id=skill.prefix+'-'+(++server.seq);";
    edit(start,start+"skill.prepare?.();spend(skill.id,server.now()/1000);");
    return src;
  }
  if(path.endsWith('/fake/fake-link.ts')){
    edit('if(practice)return;', 'if(practice&&!rush.awake(m,now)){if(m.mode==="chase")m.mode="wander";return;}');
    edit('const damage = randInt(6, 9);','const damage = rush.incoming(m,p,randInt(6, 9));');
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
await serveMelee('V108',Number(process.env.V108_PORT||5215),import.meta.url,[plugin]);
