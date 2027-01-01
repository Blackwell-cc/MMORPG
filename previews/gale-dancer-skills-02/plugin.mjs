import {fileURLToPath} from 'node:url'
// Poses use the approved Gale skeleton, arm IK and grips. Ground contacts at 0, 48, 288 and 390.
const poses=[
 [0,{arm:[113,104,34],off:[86,44,-5]}],
 [48,{y:-111,lean:19,nod:-14,arm:[154,124,172],off:[62,-16,-25],near:[-76,-24,7],far:[64,-24,0]}],
 [125,{y:-177,lean:29,nod:-20,arm:[165,152,183],off:[20,-19,-24],near:[-151,-126,46],far:[48,-79,-6]}],
 [182,{y:-193,lean:24,nod:-16,arm:[84,17,34],off:[-4,-43,-48],near:[-130,-108,44],far:[104,-104,-10]}],
 [236,{y:-156,lean:19,nod:-14,arm:[9,-37,-44],off:[83,27,-7],near:[-118,-66,39],far:[104,-59,-9]}],
 [288,{y:-107,lean:21,nod:-15,arm:[-7,-21,-32],off:[128,111,155],near:[-110,-43,28],far:[92,-24,0]}],
 [335,{y:-129,lean:10,nod:-6,arm:[53,2,-5],off:[110,73,82],near:[-87,-36,19],far:[78,-24,0]}],
 [390,{arm:[113,104,34],off:[86,44,-5]}]
]
// Normalise the casting clips to 390 units, synchronized to each server lock.
const throwKeys=[
 poses[0],
 [75,{x:-13,lean:-10,nod:8,arm:[154,82,138],off:[42,1,-7]}],
 [140,{x:22,y:-136,lean:18,nod:-14,arm:[5,-26,-18],off:[99,79,37]}],
 [215,{x:24,y:-128,lean:21,nod:-13,arm:[16,8,26],off:[118,95,40]}],
 poses.at(-1)
]
const chantKeys=[
 poses[0],
 [90,{lean:7,y:-130,nod:9,arm:[71,-42,-58],off:[76,20,-8]}],
 [224,{lean:2,y:-142,nod:7,arm:[62,-65,-73],off:[61,4,-24]}],
 [324,{lean:-6,y:-162,nod:-3,arm:[165,203,230],off:[12,-42,-58]}],
 poses.at(-1)
]
export function plugin(){
 return {name:'swallow',enforce:'pre',
  resolveId(id){if(id==='virtual:board')return fileURLToPath(new URL('./board.mjs',import.meta.url)).replaceAll('\\','/');if(id==='virtual:flight')return fileURLToPath(new URL('./client.mjs',import.meta.url)).replaceAll('\\','/')},
  transform(code,id){
   function edit(a,b){
     if(code.split(a).length!==2)throw Error('Review '+id+' '+a)
     code=code.replace(a,()=>b)
   }
   if(id.split('?')[0].endsWith('/codex/gale-dancer/gale.mjs')){
     edit('function sample(ms) {','const diveKeys='+JSON.stringify(poses)+', throwKeys='+JSON.stringify(throwKeys)+', chantKeys='+JSON.stringify(chantKeys)+'; function sample(ms,dive=false) {')
     edit('const p = track(keys2, ms), r = solve(p), q = track(twist, ms);',
       'const p=track(dive==="throw"?throwKeys:dive==="chant"?chantKeys:dive?diveKeys:keys2,ms), r=solve(p), q=typeof dive==="string"?{x:0,y:0}:dive?{x:-26*Math.sin(ms/390*Math.PI*2),y:32*Math.sin(ms/390*Math.PI)}:track(twist,ms);')
     edit('const r = attack ? combo.sample(ms)','const r = options.dive ? combo.sample(ms,options.dive) : attack ? combo.sample(ms)')
     edit('r.ready = Math.max(0, settle);','r.ready = dive?0:Math.max(0,settle);')
     return code
   }
   if(id.endsWith('/ui/skill-window.ts')){
     edit('this.assassin ??= createAssassinBoard(', 'this.assassin ??= createGaleBoard(')
     return "import {createGaleBoard} from 'virtual:board';\n"+code
   }
   if(id.endsWith('/logic/hotbar-items.ts')){
     edit('(!KNIFE_MOVES.has(entry.id) || !ranks?.[entry.id])','!Dive.title(entry.id) && (!KNIFE_MOVES.has(entry.id) || !ranks?.[entry.id])')
     edit('const def = classOfSkill(skillId)',"if(skillId?.startsWith('gale.'))return Dive.canPlace(skillId,ranks);const def = classOfSkill(skillId)")
     edit('const name = skillOf(e.id)?.name ?? e.id;', 'const name = Dive.title(e.id) ?? skillOf(e.id)?.name ?? e.id;')
     edit('private sendNow(): void {','private sendNow(): void { if(Dive.local)return;')
     edit('const layout = synced ? undefined : cleanHotbar(event.layout);','const layout = synced || Dive.local ? undefined : cleanHotbar(event.layout);')
   }else if(id.endsWith('/scenes/hotbar-control.ts')){
     edit('return skillOf(id)?.name ?? id;', 'return Dive.title(id) ?? skillOf(id)?.name ?? id;')
   }else if(id.endsWith('/logic/class-skill-tip.ts')){
     edit('const def = skillOf(id);','if(Dive.title(id))return Dive.tip(id);const def = skillOf(id);')
   }else if(id.endsWith('/art/hud/skill-sprite.ts')){
     edit('const icon = sheetIconOf(id);','if(Dive.title(id))return Dive.sprite(id); const icon = sheetIconOf(id);')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
     edit('skillRanks: () => this.knownSkillRanks,','skillRanks: () => Dive.ranks(this.knownSkillRanks),')
     edit('const mageSlot=this.isMage541()',`const galeSkill=this.hotbar.skillAt(tap);
      if(Dive.title(galeSkill)){
        if(!this.peaceful&&!this.hud.windowOpen?.())Dive.launch(+galeSkill.slice(5))
        continue
      }
      const mageSlot=this.isMage541()`)
     edit('private skillCooldownFace(skillId: string): CooldownFace {','private skillCooldownFace(skillId: string): CooldownFace { if(Dive.title(skillId))return cooldownFace(...Dive.cooldown(skillId));')
     edit('guardFactor * stepFactor(mine,this.serverNow)', 'guardFactor * Dive.speed(stepFactor(mine,this.serverNow),true)')
     edit('this.ownRate*stepFactor(mine,this.serverNow)','this.ownRate*Dive.speed(stepFactor(mine,this.serverNow))')
     edit('attacking ? warriorMoveFactor(this.selfAttackMoveId','attacking && !Dive.run(this.selfAttackMoveId) ? warriorMoveFactor(this.selfAttackMoveId')
     edit('s.setPosition(this.predictor.x, this.predictor.y);','Dive.frame(this,mine,now); s.setPosition(this.predictor.x, this.predictor.y);')
   }else if(id.endsWith('/art/world/assassin-art.ts')){
     edit('if (art.gale && p.isSelf && !move) {','if(art.gale && p.isSelf && alive && Dive.paint(c,p,calm,art.gale,img,worn,ASSASSIN_SCALE/UNIT,UNIT,galeControls.swap))return; if (art.gale && p.isSelf && !move) {')
   }else return
   return "import * as Dive from 'virtual:flight';\n"+code
  }
 }
}
