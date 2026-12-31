import {readFileSync} from 'node:fs'
import {change,skills,growth} from './adapter.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const atlas=readFileSync(new URL('../warrior-ii-board/icons.png',import.meta.url))
export function lionTrial(){
 return {name:'lion-fang',enforce:'pre',
  configureServer(server){
   server.middlewares.use('/lion-atlas.png',(_,res)=>{res.setHeader('Content-Type','image/png');res.end(atlas)})
  },
  resolveId(id){if(id==='virtual:lion')return '\0virtual:lion'},
  load(id){if(id==='\0virtual:lion')return read('rules.mjs')+'\n'+read('meter.js')},
  transformIndexHtml:{order:'pre',handler(html){
   return change(html,'<script type="module" src="/src/main.ts"></script>',`<script type="module">
    import {boot} from 'virtual:lion'
    import {install} from '/src/art/world/warrior-ii/live.mjs'
    await Promise.all([boot(),install()])
    await import('/src/main.ts')
   </script>`)
  }},
  transform(raw,id){
   if(!/\.(ts|mjs)$/.test(id)||id.includes('node_modules'))return
   let s=raw.replaceAll('\r\n','\n')
   const edit=(a,b)=>s=change(s,a,b)
   const lion=()=>s='import * as Lion from "virtual:lion";\n'+s
   if(id.endsWith('/shared/src/data/warrior.ts'))return skills(s)
   if(id.endsWith('/shared/src/data/growth.ts'))return growth(s)
   if(id.endsWith('/shared/src/data/warrior-bonuses.ts')){
    edit(s.match(/^  sweep: \[.*$/m)?.[0],'  sweep: ["265% ATK · เสริม 325%", "340% ATK · เสริม 400%"],')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    lion()
    edit('l.on("action", (e) => this.onAction(e)),','l.on("action", (e) => {Lion.action(e,l.sessionId);this.onAction(e)}),')
    edit('l.on("hit", (e) => this.onHit(e)),','l.on("hit", (e) => {Lion.contact(e,l.sessionId);this.onHit(e)}),')
    edit('this.potions.slots.jobKnown(this.knownSkillRanks);',`this.potions.slots.jobKnown(this.knownSkillRanks);
      if(!this.lionPlaced && this.knownSkillRanks[Lion.id]){
       this.lionPlaced=this.potions.slots.placeSkill("1",Lion.id,this.knownSkillRanks)
       this.hotbar?.update()
      }`)
   }else if(id.endsWith('/art/ui/v109-art.ts')){
    edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.skill1")return window.lionIcon;const novice = NOVICE_ICONS[id];')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    lion()
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt("Lion Knight", 145, 79, 14,')
    edit("this.stepStatus=buffIcon('step',0);",`this.lionBadge=Lion.badge(this.hotbar.el,1184-bar.anchor.x,bar.buffs.y-bar.anchor.y,keepClickFromGame);
    this.stepStatus=buffIcon('step',0);`)
    edit('bar.buffs.append(this.guardStatus, this.wingStatus, this.burstStatus, this.rootsStatus);','bar.buffs.append(this.guardStatus, this.wingStatus, this.burstStatus, this.rootsStatus,this.lionBadge);')
   }else if(id.endsWith('/logic/skill-details.ts')){
    lion()
    edit('const label = trait ?', 'const label = id===Lion.id?"ธาตุแสง · ปกติ / เสริม":trait ?')
    edit('return String(damage(level));','return id===Lion.id?Lion.percent(level)+"% / "+Lion.percent(level,true)+"%":String(damage(level));')
    edit('else if (trait) delta =','else if(id===Lion.id)delta="+15% ATK"; else if (trait) delta =')
   }else if(id.endsWith('/ui/skill-window.ts')){
    edit('TH.skills.noviceSub : TH.skills.sub;', 'TH.skills.noviceSub : "Lion Knight · ทดลองคลาส 2";')
    edit('กวาดศัตรูเป็นวงกว้างด้านหน้าแล้วผลักให้ถอย','กวาด 160° · 7 ตัว · เดช 1 ขั้น +60% ATK')
   }else if(id.endsWith('/art/world/warrior-ii/strike.mjs')){
    edit('function strike(id,f){','function strike(id,f,custom){')
    edit('sample(w?wolf:lion,f)','sample(custom??(w?wolf:lion),f)')
   }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
    lion()
    s='import {swordPitch} from "./rig.mjs";\n'+s+'\n'+read('sun.js')+'\n'+read('crest.js')
    edit('const f=basic?frameAt(basic,now):0','if(attack?.move.moveId===Lion.id && rig.hands.main)return paintLion(ctx,rig,attack,actor,now,calm);const f=basic?frameAt(basic,now):0')
   }else if(id.endsWith('/art/world/warrior-rig.ts')){
    edit('attack && attack.kind === "basic" && advanced','attack && (attack.kind === "basic" || attack.move.moveId==="warrior.skill1") && advanced')
   }else if(id.endsWith('/art/world/world.ts')){
    lion()
    // The spectral mane extends outside the body-sized hurt flash and camera bounds.
    s=s.replace(/const reach = (reachOf\(\{ self: [^\n]+?strike: p\.rig\.strikeLive\(now\) \}\));/g,
      'const reach = Lion.paintBounds(p.action,$1);')
    // Preserve monster health and shields even when the nearby captions collapse.
    edit('m?.serverHit(now, {','const lionGroup=attacker?.isSelf && spec.moveId===Lion.id; m?.serverHit(now, {')
    edit('const showMain = part.hp > 0 || part.shield === 0;', 'const showMain = !lionGroup && (part.hp > 0 || part.shield === 0);')
    edit('...(spec.broke ? { broke: true } : {}),','...(!lionGroup && spec.broke ? { broke: true } : {}),')
    edit('if (part.shield > 0) {','if (!lionGroup && part.shield > 0) {')
    edit('if (part.bonusPct > 0 && part.hp > 0) {','if (!lionGroup && part.bonusPct > 0 && part.hp > 0) {')
    edit('shown.push([id, m]);','if(!Lion.reduceLabel(m,local))shown.push([id, m]);')
    edit('this.drawNameplates(ctx, view);','this.drawNameplates(ctx, view);if(displaySettings.on("damageNumbers"))Lion.total(ctx,local);')
    edit('if (KNIFE_MOVES.has(a.move.moveId)) {',`if(a.move.moveId===Lion.id){
      const t=(now-a.startAt)*1000
      if(!a.swung&&t>=a.move.beats[0].swingAtMs){a.swung=true;if(this.hears(p))this.cue("basic",2,false,"",p)}
      if(!a.contacted&&t>=a.move.beats[0].atMs){a.contacted=true;if(this.hears(p))this.sweepCue(p,"sweep")}
      continue
    }
    if (KNIFE_MOVES.has(a.move.moveId)) {`)
    edit('this.shakeStrength = look!.shake;','this.shakeStrength = spec.moveId===Lion.id?Lion.shake(attacker):look!.shake;')
   }else return
   return s
  }
 }
}
