import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {serveMelee} from '../warrior-play-v101/serve.mjs';

// Patch only the memory bundle built for this localhost FakeLink trial.
const plugin={name:'warrior-school',enforce:'pre',
  resolveId(name){
    if(['virtual:buffs','virtual:training','virtual:skillbook','virtual:field'].includes(name))
      return fileURLToPath(new URL(name.slice(8)+'.mjs',import.meta.url)).replaceAll('\\','/');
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
    if(src.split(from).length!==2)throw Error('V107 preview hook changed: '+from);
    src=src.replace(from,()=>to);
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
  if(path.endsWith('/warrior-play-v103/controller.mjs')){
    src='import {book as practiceBook} from "virtual:training";\n'+src;
    src='import {burstTimes} from "virtual:training";\n'+src;
    edit('begin(cast){state.begin(id,cast);',"begin(cast){if(id==='storm')cast.skill.beats=burstTimes();state.begin(id,cast);");
    edit("from './panel.mjs'", "from 'virtual:field'");
    edit('const key=pendingSweep?WARRIOR_SKILL1.moveId:skill;',
      'if(skill&&skill!==WARRIOR_SKILL1.moveId){ui.castId(skill);skill=undefined;}'+
      'const key=pendingSweep?WARRIOR_SKILL1.moveId:skill;');
    edit('ui.update(state,tr);','ui.update(state,tr,g);tr.training={ranks:practiceBook.ranks,spent:practiceBook.spent()};');
    return src;
  }
  if(path.endsWith('/warrior-play-v103/moves.mjs')){
    src='import {scaleOf,stormRadius,rotations} from "virtual:training";\n'+src;
    edit('range:melee,beats:', 'get range(){return melee*stormRadius()},beats:');
    edit('return 3*clamp((t-.15)/.981)','return rotations()*clamp((t-.15)/.981)');
    edit('range:reach+melee,shake:3.4', "get range(){return (reach+melee)*scaleOf('rally')},shake:3.4");
    return src;
  }
  if(path.endsWith('/warrior-play-v103/room.mjs')){
    src='import {value,learned,book,demoDamage,guardSecs,valorSecs,edgeHits} from "virtual:training";\n'+src;
    src='import {tonicActive,tonicBonus} from "virtual:buffs";\n'+src;
    edit('now+times.guard','now+guardSecs()');
    edit('now+times.valor','now+valorSecs()');
    edit('const percent=id=>skills[id].base/100;', 'const percent=id=>value(id)/100;');
    edit("feedback('pace');","if(learned('pace'))feedback('pace');");
    edit('if(p.hp>result)',"if(learned('steadfast')&&p.hp>result)");
    edit('if(nowS>=s.nextHeal', "if(learned('breather')&&nowS>=s.nextHeal");
    edit('if(interrupt&&alive(m))', "if(learned('riposte')&&interrupt&&alive(m))");
    edit('if(!alive(m)&&!s.refunded.has(action))', "if(learned('hunt')&&!alive(m)&&!s.refunded.has(action))");
    edit('mp+skills.hunt.base',"mp+value('hunt')");
    edit('if(basic&&++s.combo>=3)',"if(learned('edge')&&basic&&++s.combo>=edgeHits())");
    edit('if(!s.heart){', "const boostedHp=tonicActive(nowS);if(s.heart!==book.rank('heart')||boostedHp!==s.tonic){s.tonic=boostedHp;");
    edit("const extra=Math.round(me.maxHp*percent('heart'));","const extra=Math.round((me.maxHp-(s.hpExtra||0))*(percent('heart')+(boostedHp?tonicBonus/100:0)));");
    edit('me.maxHp+=extra;if(me.hp>0)me.hp+=extra;s.heart=true;',
      "const gainedHeart=book.rank('heart')>Number(s.heart);const diff=extra-(s.hpExtra||0);me.maxHp+=diff;if(me.hp>0)me.hp=Math.min(me.maxHp,Math.max(1,me.hp+diff));s.hpExtra=extra;s.heart=book.rank('heart');");
    edit("feedback('heart',{extra});","if(gainedHeart)feedback('heart',{extra});");
    edit("const nowS=seconds();","const nowS=seconds();if(!learned('guard'))s.guard=null;if(!learned('valor'))s.party.clear();"+
      "if(!learned('riposte'))s.ready=0;if(!learned('edge'))s.combo=0;");
    edit("if(e.moveId==='warrior.basic'){", "if(e.moveId==='warrior.skill1')s.sweepId=e.actionId;if(e.moveId==='warrior.basic'){");
    edit('let total=raw*', 'let total=raw*(self?demoDamage(action,s.sweepId===action):1)*');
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
    edit('||skill.consume?.())return;', '||skill.consume?.()||blocked(skill.id))return;');
    const start="const skill=choice,id=skill.prefix+'-'+(++server.seq);";
    edit(start,start+"spend(skill.id,server.now()/1000);");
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
await serveMelee('V107',Number(process.env.V107_PORT||5213),import.meta.url,[plugin]);
