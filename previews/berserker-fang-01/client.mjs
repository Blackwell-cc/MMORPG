import {readFileSync} from 'node:fs'
import {sub,growth,skills,leap} from './patch.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const sheet=readFileSync(new URL('../warrior-ii-board/icons.png',import.meta.url))
export function fangTrial(){
 return {name:'berserker-fang',enforce:'pre',
  configureServer(s){
   s.middlewares.use('/fang-atlas.png',(_,res)=>{res.setHeader('Content-Type','image/png');res.end(sheet)})
  },
  resolveId(id){if(id==='virtual:fang')return '\0'+id},
  load(id){if(id==='\0virtual:fang')return read('./rules.mjs')+'\n'+read('./leap.mjs')+'\nexport const hasLeap='+leap+';\n'+read('./meter.js')},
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
    if(leap)s=s.replace(/^  thrust: \[.*$/m,'  thrust: ["พุ่งและกวาด 280% ATK"],')
    s=s.replace(/^  sweep: \[.*$/m,'  sweep: ["ฟันคู่ 115% × 2", "ฟันคู่ 145% × 2"],')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    if(leap)edit('  private onHit(e: HitEvent): void {',`  private onHit(e: HitEvent): void {
     if(e.wolfReadyAt && e.fangMeter?.owner===this.link.sessionId && this.actionMoves.get(e.actionId)===Fang.leapId){
       this.gate.skillReadyAt.set(Fang.leapId,e.wolfReadyAt)
       Fang.rebate()
     }`)
    edit('l.on("action", (e) => this.onAction(e)),','l.on("action", (e) => {Fang.begin(e,l.sessionId);this.onAction(e)}),')
    edit('l.on("hit", (e) => this.onHit(e)),','l.on("hit", (e) => {Fang.contact(e,l.sessionId,this.serverNow);this.onHit(e)}),')
    edit('this.potions.slots.jobKnown(this.knownSkillRanks);',`this.potions.slots.jobKnown(this.knownSkillRanks);
      if(!this.fangPlaced && this.knownSkillRanks["warrior.skill1"]){
       Fang.show();this.fangPlaced=this.potions.slots.placeSkill("1","warrior.skill1",this.knownSkillRanks)
       if(Fang.hasLeap)this.potions.slots.placeSkill("2",Fang.leapId,this.knownSkillRanks)
       this.hotbar?.update()
      }`)
   }else if(id.endsWith('/art/ui/v109-art.ts')){
    if(leap)edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.thrust")return window.wolfIcon;const novice = NOVICE_ICONS[id];')
    edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.skill1")return window.fangIcon;const novice = NOVICE_ICONS[id];')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt("Berserker", 145, 79, 14,')
   }else if(id.endsWith('/logic/skill-details.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('const label = trait ?', 'const label = id===Fang.id?"พลังโจมตีธาตุไฟ":Fang.hasLeap&&id===Fang.leapId?"พลังโจมตีธาตุลม":trait ?')
    edit('return String(damage(level));','return id===Fang.id?Fang.percent(level)+"% × 2":Fang.hasLeap&&id===Fang.leapId?Fang.leapPct(level)+"%":String(damage(level));')
    edit('label, columns, delta, bonuses:', 'label, columns, delta:planned&&next&&id===Fang.id?"+6% ต่อครั้ง":planned&&next&&Fang.hasLeap&&id===Fang.leapId?"+25%":delta, bonuses:')
   }else if(id.endsWith('/ui/skill-window.ts')){
    if(leap){
     edit('พุ่งตรงผ่านศัตรู โจมตีทุกตัวในเส้นทาง','พุ่งฟันแล้วกวาดปลายทาง ฆ่าเป้าหลักลดเวลารอที่เหลือครึ่งหนึ่ง')
     edit('private selected = "warrior.skill1";','private selected = "warrior.thrust";')
    }
    edit('TH.skills.noviceSub : TH.skills.sub;', 'TH.skills.noviceSub : "Berserker · ทดลองคลาส 2";')
    edit('TH.skills.noviceTitle : TH.skills.title;', 'TH.skills.noviceTitle : "ผังสกิลนักรบ";')
    edit('กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย','ฟันขวานไขว้ 2 ครั้ง สูงสุด 6 ตัว · คลั่ง 50 ขึ้นไป ระยะ +30%')
   }else if(id.endsWith('/art/world/warrior-ii/strike.mjs')){
    edit('function strike(id,f){','function strike(id,f,custom){')
    edit('sample(w?wolf:lion,f)','sample(custom??(w?wolf:lion),f)')
    edit('if(w&&f>=34){','if(custom){r.attack={trail,turn,offTurn:1,roll,raised:upper>193||upper<30};return r}\n if(w&&f>=34){')
   }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
    s='import {axeMount} from "./rig.mjs";import * as Fang from "virtual:fang";\n'+s+'\n'+read('./fire.js')
    if(leap){
     s+='\n'+read('./wolf.js')
     edit('   const ready=rig.hands.main&&rig.hands.off','   const ready=rig.hands.main&&rig.hands.off;if(ready&&attack?.move.moveId===Fang.leapId)return paintLeap(ctx,rig,attack,actor,now,calm)')
    }
    edit('const f=basic?frameAt(basic,now):0',`if(attack?.move.moveId===Fang.id && ready){
      return paintFang(ctx,rig,attack,actor,now,calm)
    }
    const f=basic?frameAt(basic,now):0`)
   }else if(leap&&id.endsWith('/art/world/warrior-strikes.ts')){
    edit('return moveId === undefined ? undefined :','if(moveId==="warrior.thrust")return undefined;return moveId === undefined ? undefined :')
   }else if(id.endsWith('/art/world/warrior-rig.ts')){
    edit('attack && attack.kind === "basic" && advanced','attack && (attack.kind === "basic" || attack.move.moveId==="warrior.skill1") && advanced')
    if(leap)edit('this.cast = a.kind === "skill" && !strikeOf(a.move.moveId)','this.cast = a.kind === "skill" && a.move.moveId!=="warrior.thrust" && !strikeOf(a.move.moveId)')
    if(leap)edit('attack.move.moveId==="warrior.skill1"','attack.move.moveId==="warrior.skill1"||attack.move.moveId==="warrior.thrust"')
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
    if(leap){
     edit('this.shakeStrength = look!.shake;', 'this.shakeStrength = spec.moveId===Fang.leapId?(Fang.cast(attacker)?.totals[1]?10:3):look!.shake;')
     edit('spec.moveId===Fang.id;', '(spec.moveId===Fang.id||spec.moveId===Fang.leapId);')
     edit('const inCut=m=>local?.action', 'const inCut=m=>local?.action?.move.moveId===Fang.leapId?now-local.action.startAt<.84&&Math.hypot(m.x-local.x,m.y-local.y)<355:local?.action')
     edit('if(a.move.moveId==="warrior.skill1"){',`if(a.move.moveId===Fang.leapId){
       const ms=(now-a.startAt)*1000
       if(!a.swung&&ms>=174){a.swung=true;if(this.hears(p))this.sweepCue(p,"sweep")}
       if(!a.contacted&&ms>=463){a.contacted=true;if(this.hears(p))this.cue("basic",2,false,"",p)}
       continue
     }
     if(a.move.moveId==="warrior.skill1"){`)
    }
   }else return
   return s
  }
 }
}
