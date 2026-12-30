import {readFileSync} from 'node:fs'
import {sub,growth,skills} from './patch.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const sheet=readFileSync(new URL('../warrior-ii-board/icons.png',import.meta.url))
export function fangTrial(){
 return {name:'berserker-fang',enforce:'pre',
  configureServer(s){
   s.middlewares.use('/fang-atlas.png',(_,res)=>{res.setHeader('Content-Type','image/png');res.end(sheet)})
  },
  resolveId(id){if(id==='virtual:fang')return '\0'+id},
  load(id){if(id==='\0virtual:fang')return read('./rules.mjs')+'\n'+read('./meter.js')},
  transformIndexHtml:{order:'pre',handler(html){
   return sub(html,'<script type="module" src="/src/main.ts"></script>',`<script type="module">
    import {boot} from 'virtual:fang'
    import {install} from '/src/art/world/warrior-ii/live.mjs'
    await Promise.all([boot(),install()])
    await import('/src/main.ts')
   </script>`)
  }},
  transform(raw,id){
   if(!/\.(ts|mjs)$/.test(id)||id.includes('node_modules'))return
   let s=raw.replaceAll('\r\n','\n')
   const edit=(a,b)=>s=sub(s,a,b)
   if(id.endsWith('/shared/src/data/warrior.ts'))return skills(s)
   if(id.endsWith('/shared/src/data/growth.ts'))return growth(s)
   if(id.endsWith('/shared/src/data/warrior-bonuses.ts')){
    s=s.replace(/^  sweep: \[.*$/m,'  sweep: ["ฟันคู่ 115% × 2", "ฟันคู่ 145% × 2"],')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('l.on("action", (e) => this.onAction(e)),','l.on("action", (e) => {Fang.begin(e,l.sessionId);this.onAction(e)}),')
    edit('l.on("hit", (e) => this.onHit(e)),','l.on("hit", (e) => {Fang.contact(e,l.sessionId,this.serverNow);this.onHit(e)}),')
    edit('this.potions.slots.jobKnown(this.knownSkillRanks);',`this.potions.slots.jobKnown(this.knownSkillRanks);
      if(!this.fangPlaced && this.knownSkillRanks["warrior.skill1"]){
       Fang.show();this.fangPlaced=this.potions.slots.placeSkill("1","warrior.skill1",this.knownSkillRanks)
       this.hotbar?.update()
      }`)
   }else if(id.endsWith('/art/ui/v109-art.ts')){
    edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.skill1")return window.fangIcon;const novice = NOVICE_ICONS[id];')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt("Berserker", 145, 79, 14,')
   }else if(id.endsWith('/logic/skill-details.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('const label = trait ?', 'const label = id===Fang.id?"พลังโจมตีธาตุไฟ":trait ?')
    edit('return String(damage(level));','return id===Fang.id?Fang.percent(level)+"% × 2":String(damage(level));')
    edit('label, columns, delta, bonuses:', 'label, columns, delta:id===Fang.id&&planned&&next?"+6% ต่อครั้ง":delta, bonuses:')
   }else if(id.endsWith('/ui/skill-window.ts')){
    edit('TH.skills.noviceSub : TH.skills.sub;', 'TH.skills.noviceSub : "Berserker · ทดลองคลาส 2";')
    edit('TH.skills.noviceTitle : TH.skills.title;', 'TH.skills.noviceTitle : "ผังสกิลนักรบ";')
    edit('กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย','ฟันขวานไขว้ 2 ครั้ง สูงสุด 6 ตัว · คลั่ง 50 ขึ้นไป ระยะ +30%')
   }else if(id.endsWith('/art/world/warrior-ii/strike.mjs')){
    edit('function strike(id,f){','function strike(id,f,custom){')
    edit('sample(w?wolf:lion,f)','sample(custom??(w?wolf:lion),f)')
    edit('if(w&&f>=34){','if(custom){r.attack={trail,turn,offTurn:1,roll,raised:upper>193||upper<30};return r}\n if(w&&f>=34){')
   }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
    s='import {axeMount} from "./rig.mjs";import * as Fang from "virtual:fang";\n'+s+'\n'+read('./fire.js')
    edit('const f=basic?frameAt(basic,now):0',`if(attack?.move.moveId===Fang.id && ready){
      return paintFang(ctx,rig,attack,actor,now,calm)
    }
    const f=basic?frameAt(basic,now):0`)
   }else if(id.endsWith('/art/world/warrior-rig.ts')){
    edit('attack && attack.kind === "basic" && advanced','attack && (attack.kind === "basic" || attack.move.moveId==="warrior.skill1") && advanced')
   }else if(id.endsWith('/art/world/world.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('const showMain = part.hp > 0 || part.shield === 0;', 'const showMain = !groupFang && (part.hp > 0 || part.shield === 0);')
    edit('m?.serverHit(now, {','const groupFang=attacker?.isSelf && spec.moveId===Fang.id; m?.serverHit(now, {')
    edit('...(spec.broke ? { broke: true } : {}),','...(!groupFang && spec.broke ? { broke: true } : {}),')
    edit('if (part.shield > 0) {','if (!groupFang && part.shield > 0) {')
    edit('if (part.bonusPct > 0 && part.hp > 0) {','if (!groupFang && part.bonusPct > 0 && part.hp > 0) {')
    edit('const lowered = new Set<SlimeView>();',`const lowered = new Set<SlimeView>();
     const inCut=m=>local?.action?.move.moveId===Fang.id && now-local.action.startAt<.68 &&
        (m.x-local.x)*local.facing>-72 && Math.hypot(m.x-local.x,m.y-local.y)<320`)
    edit('if (caster && !m.hidden','if(inCut(m))continue; if (caster && !m.hidden')
    edit('shown.push([id, m]);','if(!inCut(m))shown.push([id, m]);')
    edit('this.drawNameplates(ctx, view);','this.drawNameplates(ctx, view);Fang.readout(ctx,local);')
    edit('if (KNIFE_MOVES.has(a.move.moveId)) {',`if(a.move.moveId==="warrior.skill1"){
      const ms=(now-a.startAt)*1000
      if(!a.swung&&ms>=157){a.swung=true;if(this.hears(p))this.cue("basic",1,false,"",p)}
      if(!a.contacted&&ms>=342){a.contacted=true;if(this.hears(p))this.sweepCue(p,"sweep")}
      continue
    }
    if (KNIFE_MOVES.has(a.move.moveId)) {`)
   }else return
   return s
  }
 }
}
