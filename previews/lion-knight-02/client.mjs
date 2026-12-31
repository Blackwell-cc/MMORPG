import {readFileSync} from 'node:fs'
import {lionTrial as base} from '../lion-fang-01/client.mjs'
import {skills,growth,change} from './adapter.mjs'
import {ids} from './kit.mjs'
const read=f=>readFileSync(new URL('./'+f,import.meta.url),'utf8')
export function lionTrial(){
 const old=base()
 return {...old,name:'lion-knight-02',
  resolveId(id){if(id==='virtual:royal')return '\0virtual:royal';return old.resolveId(id)},
  load(id){
   if(id==='\0virtual:royal')return ['kit.mjs','status.js'].map(read).join('\n')
   if(id==='\0virtual:lion'){
    let s=old.load(id)
    s=s.replace('window.lionIcon=tile(8)','window.royalIcons=Object.fromEntries('+JSON.stringify(ids)+'.map((id,i)=>[id,tile(i+8)]));window.lionIcon=tile(8)')
    s=s.replace('stacks?\'ดาบ','"ราชันผ่าปฐพีใช้ทั้งหมด เพิ่ม 40% ATK ต่อขั้น",stacks?\'ดาบ')
    s=s.replace('action?.move.moveId!==id','!Kit.ids.includes(action?.move.moveId)').replace('432,base.side','540,base.side').replace('416,base.up','560,base.up')
    s=s.replace('if(!e.lion)return','Kit.castEvent(e,sid);if(!e.lion)return')
     .replace('receipt(e.lion,sid)\n if(!sweep','Kit.hitEvent(e,sid);receipt(e.lion,sid)\n if(!sweep')
     .replace('sweep.n++',';(sweep.pack??=new Set()).add(e.targetId);sweep.n=sweep.pack.size')
     .replace('started<920','started<1480')
    return 'import * as Kit from "virtual:royal";\n'+s
   }
   return old.load(id)
  },
  transform(raw,id){
   if(!/\.(ts|mjs)$/.test(id)||id.includes('node_modules'))return
   const src=raw.replaceAll('\r\n','\n')
   if(id.endsWith('/shared/src/data/growth.ts'))return growth(src)
   if(id.endsWith('/shared/src/data/warrior.ts'))return skills(src)
   let s=old.transform(raw,id)??src
   const edit=(a,b)=>s=change(s,a,b)
   const kit=()=>s='import * as Kit from "virtual:royal";\n'+s
   if(id.endsWith('/scenes/FieldScene.ts')){
    kit()
    edit('this.lionPlaced=this.potions.slots.placeSkill("1",Lion.id,this.knownSkillRanks)',`this.lionPlaced=true
       ;[Kit.fang,Kit.bash,Kit.roar,Kit.guard,Kit.king].forEach((id,i)=>this.potions.slots.placeSkill(String(i+1),id,this.knownSkillRanks))`)
    edit('this.hud.setGuardStatus?.(mine',`Kit.sync(mine,this.serverNow);this.hud.setGuardStatus?.(mine`)
   }else if(id.endsWith('/art/ui/v109-art.ts')){
    edit('if(id==="warrior.skill1")return window.lionIcon;', 'if(window.royalIcons?.[id])return window.royalIcons[id];')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    kit()
    edit('const key=seconds+"/"+defPct;',`const key=seconds+"/"+defPct+"/"+Kit.shieldHp()
    if(this.lionShield!==Kit.shieldHp()){
      this.lionShield=Kit.shieldHp()
      this.statusDirty=true
    }`)
    edit('vitalMeter(c, 138, 64, 224, 25, hp.fill, "health", true, hp.trail, hp.flash);',
     'Kit.lifeBar(vitalMeter,c,138,64,224,25,hp,s.maxHp,true);')
    edit('P.num(hpText(s.hp, s.maxHp), 250, 76, 22,', 'P.num(hpText(s.hp,s.maxHp)+(this.lionShield?" +"+this.lionShield:""),250,76,this.lionShield?19:22,')
    edit('vitalMeter(c, 174, 95, 180, 20, hp.fill, "health", true, hp.trail, hp.flash);',
     'Kit.lifeBar(vitalMeter,c,174,95,180,20,hp,s.maxHp,true);')
    edit('P.num(hpText(s.hp, s.maxHp), 263, 104, 16,', 'P.num(hpText(s.hp,s.maxHp)+(this.lionShield?" +"+this.lionShield:""),263,104,this.lionShield?15:16,')
    s=s.replace('ตั้งโล่\\nDEF +','ปราการราชสีห์\\nลดดาเมจ ').replace('defPct}%\\nเหลือ','defPct}% · ป้องกันการกระเด็น\\nเหลือ')
   }else if(id.endsWith('/logic/skill-tree.ts')){
    const coords=[[84,87],[84,239],[312,239],[84,421],[312,87],[334,359],[334,473],[619,163]]
    const nodes=Object.fromEntries(ids.map((key,i)=>[key,{line:['blade','shield','shield','heart','blade','heart','heart','blade'][i],x:coords[i][0],y:coords[i][1]}]))
    edit(s.slice(s.indexOf('  "warrior.thrust":'),s.indexOf('\n};',s.indexOf('  "warrior.thrust":'))),JSON.stringify(nodes).slice(1,-1))
    s=s.replace('y: 209','y: 183').replace('y: 390','y: 354')
    edit('return SKILLS.filter((s) => s.needs','const all=SKILLS.filter((s) => s.needs')
    edit('met: rankOf(ranks, s.needs!.skillId) >= s.needs!.rank,\n  }));',`met: rankOf(ranks, s.needs!.skillId) >= s.needs!.rank,
  }));
  all.push({from:"warrior.rally",to:"warrior.cleave",rank:3,met:rankOf(ranks,"warrior.rally")>=3})
  return all`)
    edit('const out: Array<{ skillId: string; rank: number }> = [];','if(id==="warrior.cleave")return [{skillId:"warrior.skill1",rank:5},{skillId:"warrior.rally",rank:3}];const out: Array<{ skillId: string; rank: number }> = [];')
   }else if(id.endsWith('/logic/skill-details.ts')){
    kit()
    edit('const move = def.inGame', 'if(Kit.ids.includes(id))return Kit.details(id,actual,planned,milestone);const move = def.inGame')
   }else if(id.endsWith('/ui/skill-window.ts')){
    kit()
    s=s.replace('private selected = "warrior.skill1"','private selected = "warrior.bash"')
    edit('export function effectAtRank(id: string, rank: number) {','export function effectAtRank(id: string, rank: number) {if(Kit.ids.includes(id))return Kit.info[Kit.ids.indexOf(id)];')
    edit('seconds(novice ? novice.cooldownMs : move?.cooldownMs)','seconds(Kit.cds[Kit.ids.indexOf(id)]??novice?.cooldownMs??move?.cooldownMs)')
    edit('dt.kind.textContent = TH.skills.kinds','dt.kind.textContent = id===Kit.king?"ท่าใหญ่":TH.skills.kinds')
    edit('dt.line.textContent = node ?', 'dt.line.textContent = Kit.ids.includes(id)?Kit.elementName(id):node ?')
    edit('drawSkillLink(this.links, a, b, tone,', 'if(l.to===Kit.king&&l.from===Kit.fang){Kit.fork(this.links,a,b);continue}drawSkillLink(this.links, a, b, tone,')
    edit('TH.skills.lv(l.rank), l.met);','TH.skills.lv(l.rank), l.met,{join:l.from==="warrior.rally"&&l.to==="warrior.cleave"});')
    edit('if (chain.length === 0) el("span", "skw-chain-item done", dt.chain).textContent = TH.skills.noNeeds;', 'if (chain.length === 0) el("span", "skw-chain-item done", dt.chain).textContent = Kit.first(id)??TH.skills.noNeeds;')
    s=s.replace('const url = skillArt(id);','if(tree==="warrior")Kit.emblem(btn,id);const url = skillArt(id);')
    edit('this.board = ui.board;','this.board = ui.board;Kit.guide(this.board);')
   }else if(id.endsWith('/art/world/warrior-rig.ts')){
    edit('const def = strikeOf(a.move.moveId, novice);','if(!novice&&a.move.moveId.startsWith("warrior."))return;const def = strikeOf(a.move.moveId, novice);')
    edit('attack.kind === "basic" || attack.move.moveId==="warrior.skill1"','attack.kind === "basic" || attack.kind === "skill"')
   }else if(id.endsWith('/art/world/warrior-ii/rig.mjs')){
    edit('return Math.min(pitch,clearance);','return Math.min(pitch,clearance)+(motion?.plant||0)*Math.max(0,pitch-clearance);')
    edit('pivot(c,b.hand,swordPitch(id,b,motion),()=>{',`if(motion?.plant){
        c.save();c.beginPath();c.rect(-640,-960,1280,964);c.clip()
      }
      pivot(c,b.hand,swordPitch(id,b,motion),()=>{`)
    edit('if(armor)pivot(c,b.hand,b.elbow.a-90+5,()=>{','if(motion?.plant)c.restore();if(armor)pivot(c,b.hand,b.elbow.a-90+5,()=>{')
   }else if(id.endsWith('/art/world/warrior-ii/strike.mjs')){
    edit('f>=(w?128:168)','f>=(custom?.at(-1)[0]??(w?128:168))')
   }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
    kit()
    s+='\n'+read('motion.js')
    edit('if(attack?.move.moveId===Lion.id',`if(attack&&Kit.isCast(attack.move.moveId))return royalPose(ctx,rig,attack,now,calm)
   if(attack?.move.moveId===Lion.id`)
   }else if(id.endsWith('/art/world/world.ts')){
    kit()
    edit('if(a.move.moveId===Lion.id){',`if(Kit.isCast(a.move.moveId)){
      const t=(now-a.startAt)*1000
      if(!a.swung){a.swung=true;if(this.hears(p))this.sweepCue(p,"charge")}
      for(const [i,b] of a.move.beats.entries())if(t>=b.atMs&&!a["royal"+i]){
       a["royal"+i]=true
       if(this.hears(p)){this.sweepCue(p,"sweep");if(a.move.moveId!==Kit.guard)this.cue("basic",i||a.move.moveId===Kit.king?2:1,false,"",p)}
      }
      continue
    }
    if(a.move.moveId===Lion.id){`)
    edit('const caster = local && assassin.has(local) ? local : mage;', 'const caster = local ?? mage;')
    edit('toDemo(p.rig.labelLift(now, calm))','toDemo(Math.max(Kit.labelRise(p.action,now,calm),p.rig.labelLift(now, calm)))')
    edit('this.roots.player(ctx,p,now,rigCalm,false);','if(p.isSelf)Kit.guardFloor(ctx,p,rigCalm);this.roots.player(ctx,p,now,rigCalm,false);')
    edit('vitalMeter(ctx, -52, -145, 104, 11, hp.fill, "life", false, hp.trail, hp.flash);',
     'Kit.lifeBar(vitalMeter,ctx,-52,-145,104,11,hp,p.maxHp,false,p.isSelf);')
    edit('} else m.drawBar(ctx, now);',`} else {
        const dx=Kit.clearFace(caster,m,now,rigCalm,UNIT)
        if(dx){ctx.save();ctx.translate(dx,0)}
        m.drawBar(ctx, now)
        if(dx)ctx.restore()
      }`)
    edit('const lowered = new Set<SlimeView>();','Kit.foreground(ctx,this.selfView(),this.monsters,rigCalm,displaySettings.on("damageNumbers"),now,UNIT);const lowered = new Set<SlimeView>();')
    edit('this.shakeStrength = spec.moveId===Lion.id?Lion.shake(attacker):look!.shake;', 'this.shakeStrength = spec.moveId===Lion.id?Lion.shake(attacker):Kit.isCast(spec.moveId)?Kit.shake(spec.moveId):look!.shake;')
    edit('const lionGroup=attacker?.isSelf && spec.moveId===Lion.id;', 'const lionGroup=Kit.passiveAction(spec.actionId)||attacker?.isSelf && (spec.moveId===Lion.id||Kit.isCast(spec.moveId));')
   }
   return s===src?undefined:s
  }
 }
}
