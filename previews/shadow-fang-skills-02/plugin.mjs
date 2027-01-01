import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
export function plugin(){
 return {name:'twin-fangs',enforce:'pre',
  resolveId(id){if(id==='virtual:board')return fileURLToPath(new URL('./board.mjs',import.meta.url)).replaceAll('\\','/');if(id==='virtual:flight')return fileURLToPath(new URL('./client.mjs',import.meta.url)).replaceAll('\\','/')},
  transform(code,id){
   function edit(a,b){
     if(code.split(a).length!==2)throw Error('Review '+id+' '+a)
     code=code.replace(a,()=>b)
   }
   if(id.endsWith('virtual:shadow-fang-06')){
     edit('const r=attack?combo.sample(ms)',"const r=mode==='bite'?fangPose(ms,arguments[3].skill):attack?combo.sample(ms)")
     edit('if(light)venom.blades(c,ms,false)',"if(light)venom.blades(c,ms,false);if(armed&&!calm){const tips=[combo.tip(r,'left'),combo.tip(r,'right')];if(mode==='bite')arguments[3].glint(c,...tips);if(venomCoat)venomCoat(c,...tips)}")
     edit(' draw,impact:venom.impact', ' draw,coat(fn){venomCoat=fn},impact:venom.impact')
     edit('const venom=makeVenom(combo)',readFileSync(new URL('./bite.js',import.meta.url),'utf8')+'\nconst venom=makeVenom(combo)')
     return code
   }
   if(id.endsWith('/art/world/world.ts')){
     edit('this.drawSpeech(ctx, view);','this.drawSpeech(ctx, view); Dive.drawBite(ctx,UNIT,rigCalm); Dive.drawMarks(ctx,this.monsters,this.labelZoom,rigCalm);')
     return "import * as Dive from 'virtual:flight';\n"+code
   }
   if(id.endsWith('/logic/text-th.ts'))return code.replace(/help: galeTrial \? "[^"]+"/,'help: galeTrial ? "Shadow Fang · 1 สะสม · 2 ขบจันทร์ · 3 พันธะ · 4 บัฟ · 5 ท่าใหญ่ · K ผังสกิล"')
   if(id.endsWith('/ui/skill-window.ts')){
     edit('this.assassin ??= createAssassinBoard(', 'this.assassin ??= createFangBoard(')
     return "import {createFangBoard} from 'virtual:board';\n"+code
   }
   if(id.endsWith('/logic/hotbar-items.ts')){
     edit('(!KNIFE_MOVES.has(entry.id) || !ranks?.[entry.id])','!Dive.title(entry.id) && (!KNIFE_MOVES.has(entry.id) || !ranks?.[entry.id])')
     edit('const def = classOfSkill(skillId)',"if(skillId?.startsWith('fang.'))return Dive.canPlace(skillId,ranks);const def = classOfSkill(skillId)")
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
     edit('const mageSlot=this.isMage541()',`const fangSkill=this.hotbar.skillAt(tap);
      if(Dive.title(fangSkill)){
        if(!this.peaceful&&!this.hud.windowOpen?.())Dive.launch(+fangSkill.slice(5))
        continue
      }
      const mageSlot=this.isMage541()`)
     edit('private skillCooldownFace(skillId: string): CooldownFace {','private skillCooldownFace(skillId: string): CooldownFace { if(Dive.title(skillId))return cooldownFace(...Dive.cooldown(skillId));')
     edit('s.setPosition(this.predictor.x, this.predictor.y);','Dive.frame(this,mine,now); s.setPosition(this.predictor.x, this.predictor.y);')
   }else if(id.endsWith('/art/world/assassin-art.ts')){
     edit('if (art.gale && p.isSelf && !move) {','if(art.gale && p.isSelf && alive && Dive.paint(c,p,calm,art.gale,img,worn,ASSASSIN_SCALE/UNIT,UNIT,galeControls.swap))return; if (art.gale && p.isSelf && !move) {')
   }else return
   return "import * as Dive from 'virtual:flight';\n"+code
  }
 }
}
