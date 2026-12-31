import {client as wrathView} from './wrath-patch.mjs'
import {client as instinctView} from './instinct-patch.mjs'
import {client as bloodView} from './blood-patch.mjs'
import {client as boltView} from './bolt-patch.mjs'
import {readFileSync} from 'node:fs'
import {sub,growth,skills,leap,wheel,howl,bolt,blood,instinct,wrath} from './patch.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const sheet=readFileSync(new URL('../warrior-ii-board/icons.png',import.meta.url))
export function fangTrial(){
 return {name:'berserker-fang',enforce:'pre',
  configureServer(s){
   s.middlewares.use('/fang-atlas.png',(_,res)=>{res.setHeader('Content-Type','image/png');res.end(sheet)})
  },
  resolveId(id){if(id==='virtual:fang')return '\0'+id},
  load(id){if(id==='\0virtual:fang')return read('./rules.mjs')+'\n'+read('./leap.mjs')+'\n'+read('./wheel.mjs')+'\nexport const hasWheel='+wheel+';'+'\nexport const hasLeap='+leap+';\n'+read('./meter.js')+(howl?'\n'+read('./howl.mjs')+'\n'+read('./howl-hud.js'):'')+(bolt?'\n'+read('./bolt-fx.js'):'')+(blood?'\n'+read('./blood.mjs')+'\n'+read('./blood-fx.js'):'')+(instinct?'\n'+read('./instinct.mjs')+'\n'+read('./instinct-fx.js'):'')+(wrath?'\n'+read('./wrath.mjs')+'\n'+read('./wrath-fx.js')+'\n'+read('./fury-hud.js'):'')},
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
    if(howl)s=s.replace(/^  valor: \[.*$/m,'  valor: ["พลังและความเร็วโจมตี +15%"],')
    if(wheel)s=s.replace(/^  storm: \[.*$/m,'  storm: ["80% × 4 ครั้ง", "105% × 4 ครั้ง"],')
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
       if(Fang.hasWheel)this.potions.slots.placeSkill("3",Fang.wheelId,this.knownSkillRanks)
       this.hotbar?.update()
      }`)
    if(howl){
     edit('Fang.begin(e,l.sessionId);','Fang.begin(e,l.sessionId);Fang.howlBegin(e,l.sessionId,this.serverNow);')
     edit('const speedScale = pose.kind !== "alive" ? 0 : guardFactor *','const howlWalk=Fang.syncHowl(this.link.sessionId,this.serverNow,pose.kind==="alive");const speedScale = pose.kind !== "alive" ? 0 : howlWalk * guardFactor *')
     edit('this.hotbar?.update()\n      }','this.potions.slots.placeSkill("4",Fang.howlId,this.knownSkillRanks);this.hotbar?.update()\n      }')
    }
   }else if(id.endsWith('/art/ui/v109-art.ts')){
    if(howl)edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.valor")return window.howlIcon;const novice = NOVICE_ICONS[id];')
    if(wheel)edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.storm")return window.wheelIcon;const novice = NOVICE_ICONS[id];')
    if(leap)edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.thrust")return window.wolfIcon;const novice = NOVICE_ICONS[id];')
    edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.skill1")return window.fangIcon;const novice = NOVICE_ICONS[id];')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt("Berserker", 145, 79, 14,')
   }else if(id.endsWith('/logic/skill-details.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('const label = trait ?', 'const label = id===Fang.id?"พลังโจมตีธาตุไฟ":Fang.hasWheel&&id===Fang.wheelId?"พลังโจมตีธาตุลม":Fang.hasLeap&&id===Fang.leapId?"พลังโจมตีธาตุลม":trait ?')
    edit('return String(damage(level));','return id===Fang.id?Fang.percent(level)+"% × 2":Fang.hasWheel&&id===Fang.wheelId?Fang.wheelPct(level)+"% × 4":Fang.hasLeap&&id===Fang.leapId?Fang.leapPct(level)+"%":String(damage(level));')
    edit('label, columns, delta, bonuses:', 'label, columns, delta:planned&&next&&id===Fang.id?"+6% ต่อครั้ง":planned&&next&&Fang.hasWheel&&id===Fang.wheelId?"+5% ต่อครั้ง":planned&&next&&Fang.hasLeap&&id===Fang.leapId?"+25%":delta, bonuses:')
   }else if(wheel&&id.endsWith('/logic/skill-tree.ts')){
    // Place the unlocked spin directly after Fang, clear of the old sword node.
    edit('"warrior.storm": { line: "blade", x: 665, y: 35 }','"warrior.storm": { line: "blade", x: 473, y: 35 }')
    edit('"warrior.cleave": { line: "blade", x: 473, y: 35 }','"warrior.cleave": { line: "blade", x: 665, y: 125 }')
    if(howl){
     edit('"warrior.skill1": { line: "blade", x: 281, y: 81 }','"warrior.skill1": { line: "blade", x: 281, y: 35 }')
     edit('"warrior.valor": { line: "heart", x: 665, y: 482 }','"warrior.valor": { line: "blade", x: 281, y: 125 }')
    }
   }else if(id.endsWith('/ui/skill-window.ts')){
    if(leap){
     edit('พุ่งตรงผ่านศัตรู โจมตีทุกตัวในเส้นทาง','พุ่งฟันแล้วกวาดปลายทาง ฆ่าเป้าหลักลดเวลารอที่เหลือครึ่งหนึ่ง')
     edit('private selected = "warrior.skill1";','private selected = "warrior.thrust";')
    }
    if(wheel){
     s=s.replace(/^      case "warrior.storm": return .*$/m,'      case "warrior.storm": return "หมุนฟัน 4 ครั้ง รอบละ 8 ตัว เดินได้ 70% ระหว่างหมุน";')
     edit("หมุนกวาดรอบตัว 3 ครั้ง เคลื่อนที่ได้ระหว่างใช้","หมุนฟัน 4 ครั้ง รอบละ 8 ตัว เดินได้ 70% ระหว่างหมุน")
     edit('private selected = "warrior.thrust";','private selected = "warrior.storm";')
    }
    if(howl){
     edit('private selected = "warrior.storm";','private selected = "warrior.valor";')
     const desc='"12 วิ · โจมตีแรงและเร็วขึ้น เดิน +10% รับดาเมจเพิ่ม 8%"'
     s=s.replace(/^      case "warrior.valor": return .*$/m,'      case "warrior.valor": return '+desc+';')
     s=s.replace(/^  "warrior.valor": .*$/m,'  "warrior.valor": '+desc+',')
    }
    edit('TH.skills.noviceSub : TH.skills.sub;', 'TH.skills.noviceSub : "Berserker · ทดลองคลาส 2";')
    edit('TH.skills.noviceTitle : TH.skills.title;', 'TH.skills.noviceTitle : "ผังสกิลนักรบ";')
    edit('กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย','ฟันขวานไขว้ 2 ครั้ง สูงสุด 6 ตัว · คลั่ง 50 ขึ้นไป ระยะ +30%')
   }else if(id.endsWith('/art/world/warrior-ii/strike.mjs')){
    edit('function strike(id,f){','function strike(id,f,custom){')
    edit('sample(w?wolf:lion,f)','sample(custom??(w?wolf:lion),f)')
    edit('if(w&&f>=34){','if(custom){r.attack={trail,turn,offTurn:1,roll,raised:upper>193||upper<30};return r}\n if(w&&f>=34){')
   }else if(wheel&&id.endsWith('/art/world/warrior-ii/rig.mjs')){
    edit('  leg(r.far,true); leg(r.near,false);','  if(motion?.paintSpin){motion.paintSpin(part,leg);c.restore();return}\n  leg(r.far,true); leg(r.near,false);')
   }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
    s='import {axeMount} from "./rig.mjs";import * as Fang from "virtual:fang";\n'+s+'\n'+read('./fire.js')
    if(leap){
     s+='\n'+read('./wolf.js')
     edit('   const ready=rig.hands.main&&rig.hands.off','   const ready=rig.hands.main&&rig.hands.off;if(ready&&attack?.move.moveId===Fang.leapId)return paintLeap(ctx,rig,attack,actor,now,calm)')
    }
    if(wheel){
     s+='\n'+read('./whirl.js')
     edit('const running=moving&&!attack&&!rolling','const running=moving&&(!attack||attack.move.moveId===Fang.wheelId)&&!rolling')
     edit('const ready=rig.hands.main&&rig.hands.off;', 'const ready=rig.hands.main&&rig.hands.off;if(ready&&attack?.move.moveId===Fang.wheelId)return paintWheel(ctx,rig,attack,actor,now,calm);')
    }
    if(howl){
     edit('const ready=rig.hands.main&&rig.hands.off;',`const howlAge=Fang.activeHowl(actor)
      if(howlAge!=null)howlRing(ctx,howlAge,calm,false)
      try{
       const ready=rig.hands.main&&rig.hands.off;
       if(attack?.move.moveId===Fang.howlId)return paintHowl(ctx,rig,attack,now,calm)
       `)
     edit('if(basic&&ready)effects(ctx,id,f,mode,calm,true,basic.combo,true)',`if(basic&&ready)effects(ctx,id,f,mode,calm,true,basic.combo,true)
      }finally{if(howlAge!=null)howlRing(ctx,howlAge,calm,true)}`)
     s+='\n'+read('./howl-fx.js')
    }
    edit('const f=basic?frameAt(basic,now):0',`if(attack?.move.moveId===Fang.id && ready){
      return paintFang(ctx,rig,attack,actor,now,calm)
    }
    const f=basic?frameAt(basic,now):0`)
   }else if(leap&&id.endsWith('/art/world/warrior-strikes.ts')){
    edit('return moveId === undefined ? undefined :','if(moveId==="warrior.thrust")return undefined;return moveId === undefined ? undefined :')
    if(wheel)edit('if(moveId==="warrior.thrust")','if(moveId==="warrior.thrust"||moveId==="warrior.storm")')
    if(howl)edit('||moveId==="warrior.storm")','||moveId==="warrior.storm"||moveId==="warrior.valor")')
   }else if(id.endsWith('/art/world/warrior-rig.ts')){
    edit('attack && attack.kind === "basic" && advanced','attack && (attack.kind === "basic" || attack.move.moveId==="warrior.skill1") && advanced')
    if(leap)edit('this.cast = a.kind === "skill" && !strikeOf(a.move.moveId)','this.cast = a.kind === "skill" && a.move.moveId!=="warrior.thrust" && !strikeOf(a.move.moveId)')
    if(leap)edit('attack.move.moveId==="warrior.skill1"','attack.move.moveId==="warrior.skill1"||attack.move.moveId==="warrior.thrust"')
    if(wheel){
     edit('a.move.moveId!=="warrior.thrust"', 'a.move.moveId!=="warrior.thrust"&&a.move.moveId!=="warrior.storm"')
     edit('attack.move.moveId==="warrior.thrust"', 'attack.move.moveId==="warrior.thrust"||attack.move.moveId==="warrior.storm"')
    }
    if(howl){
     edit('&&a.move.moveId!=="warrior.storm"','&&a.move.moveId!=="warrior.storm"&&a.move.moveId!=="warrior.valor"')
     edit('||attack.move.moveId==="warrior.storm"','||attack.move.moveId==="warrior.storm"||attack.move.moveId==="warrior.valor"')
    }
   }else if(id.endsWith('/art/world/world.ts')){
    s='import * as Fang from "virtual:fang";\n'+s
    edit('const showMain = part.hp > 0 || part.shield === 0;', 'const showMain = !groupFang && (part.hp > 0 || part.shield === 0);')
    edit('m?.serverHit(now, {','const groupFang=attacker?.isSelf && spec.moveId===Fang.id; m?.serverHit(now, {')
    edit('...(spec.broke ? { broke: true } : {}),','...(!groupFang && spec.broke ? { broke: true } : {}),')
    edit('if (part.shield > 0) {','if (!groupFang && part.shield > 0) {')
    edit('if (part.bonusPct > 0 && part.hp > 0) {','if (!groupFang && part.bonusPct > 0 && part.hp > 0) {')
    // Declutter only names. Always leave the normal HP/shield loop intact.
    edit('const shown: Array<[string, SlimeView]> = [];',`const shown: Array<[string, SlimeView]> = [];
     const inCut=m=>local?.action?.move.moveId===Fang.id && now-local.action.startAt<.68 &&
        (m.x-local.x)*local.facing>-72 && Math.hypot(m.x-local.x,m.y-local.y)<320`)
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
    if(wheel){
     edit('spec.moveId===Fang.id||spec.moveId===Fang.leapId','spec.moveId===Fang.id||spec.moveId===Fang.leapId||spec.moveId===Fang.wheelId')
     edit('const inCut=m=>local?.action?.move.moveId===Fang.leapId','const inCut=m=>local?.action?.move.moveId===Fang.wheelId?Math.hypot(m.x-local.x,m.y-local.y)<382:local?.action?.move.moveId===Fang.leapId')
     edit('Fang.readout(ctx,local);','Fang.readout(ctx,local,this.monsters,rigCalm);')
     edit('this.shakeStrength = spec.moveId===Fang.leapId?', 'this.shakeStrength = spec.moveId===Fang.wheelId?(Fang.cast(attacker)?.totals[3]?12:3):spec.moveId===Fang.leapId?')
     edit('if(a.move.moveId===Fang.leapId){',`if(a.move.moveId===Fang.wheelId){
       const ms=(now-a.startAt)*1000
       const beat=a.move.beats.filter(b=>ms>=b.swingAtMs).length
       if(beat>(a.wheelSounds??0)){
        a.wheelSounds=beat;a.swung=true;a.contacted=true
        if(this.hears(p)){
         this.cue("basic",beat===4?2:beat%2,false,"",p)
         if(beat===4)this.sweepCue(p,"sweep")
        }
       }
       continue
     }
     if(a.move.moveId===Fang.leapId){`)
    }
    if(howl){
     edit('if(a.move.moveId===Fang.wheelId){',`if(a.move.moveId===Fang.howlId){
       if(!a.swung&&now-a.startAt>=.12){
        a.swung=a.contacted=true
        if(this.hears(p)&&soundSettings.audible)Fang.voice(this.mixer?.combat)
       }
       continue
     }
     if(a.move.moveId===Fang.wheelId){`)
     edit('const inCut=m=>local?.action?.move.moveId===Fang.wheelId','const inCut=m=>local?.action?.move.moveId===Fang.howlId?Math.hypot(m.x-local.x,m.y-local.y)<340:local?.action?.move.moveId===Fang.wheelId')
    }
   }else return
   if(bolt)s=boltView(s,id,sub)
   if(blood)s=bloodView(s,id,sub)
   if(instinct)s=instinctView(s,id,sub)
   return wrath?wrathView(s,id,sub,read):s
  }
 }
}
