import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const name='virtual:gale06'
function rig(){
 const base=read('../../packages/client/src/art/world/codex/assassin/assassin.mjs')
 const end=base.indexOf('// previews/assassin-rig/attack.mjs')
 if(end<1)throw Error('Check the Assassin skeleton')
 const images={gale:'../gale-dancer-sop-01/idle-01.png',approved:'../assassin-concept/02-A-intermediate.png',partsAtlas:'../assassin-rig/parts.png',shadow:'../../art/final/warrior-v8/shadow.png'}
 const imports=Object.entries(images).map(([k,path])=>'import tex_'+k+' from "/@fs/'+fileURLToPath(new URL(path,import.meta.url)).replaceAll('\\','/')+'?url"')
 const sources='const sources={'+Object.keys(images).map(k=>k+':tex_'+k).join(',')+'}'
 // Exclude the review-only target. The real field supplies monster art and impacts.
 const effects=read('../gale-dancer-fx-05/wind.js')
 const wind=effects.slice(0,effects.indexOf(' const tint='))+
  effects.slice(effects.indexOf(' function glow('),effects.indexOf(' function enemy('))+
  effects.slice(effects.indexOf(' // Resample')).replace('for(const h of events(t,mode))impact(c,t,h)','').replace('return {paint,time,events,enemy,blade,cuts,hits}', 'return {paint,impact}')
 return [...imports,sources,base.slice(0,end),read('../gale-dancer-rig-03/gale.js'),read('../gale-dancer-attack-04/combo.js'),wind,read('field.js')].join('\n')
}
export function galePlugin(){
 return {
  name:'gale-field',enforce:'pre',
  resolveId(id){if(id===name)return '\0'+id},
  load(id){if(id==='\0'+name)return rig()},
  transform(src,id){
   const edit=(a,b)=>{
    if(src.split(a).length!==2)throw Error('Gale field hook changed: '+a)
    src=src.replace(a,()=>b)
   }
   if(id.endsWith('/logic/text-th.ts'))return src.replace(/help: "WASD\/[^"]+"/,'help: "Gale Dancer   ·   WASD / คลิกขวา เคลื่อนที่   ·   V เดิน / วิ่ง   ·   คลิกซ้ายฟัน   ·   O สลับชุด   ·   Shift พุ่ง"')
   if(id.endsWith('/shared/src/data/moves.ts'))return src+'\n'+read('timing.mjs')+'\nsyncCombo(ASSASSIN_BASIC);'
   if(id.endsWith('/art/world/assassin-art.ts')){
    edit('const times=move?', 'if(!move && p.isSelf){Gale.drawPlayer(c,p,b,now,calm,a,ms,alive,moving,worn,ASSASSIN_SCALE,UNIT);return;} const times=move?')
    edit('art.rig.draw(c,dressed(art.img,bits,equipped,head),kit(bits,equipped),w/2,h*.95,Math.min(w/335,h/496),1,art.rig.pose(0,0));','Gale.portrait(c,w,h,kit(bits,equipped));')
   }else if(id.endsWith('/art/world/world.ts')){
    const mark='this.mark.impact(ctx,this.monsters,now,rigCalm);'
    edit(mark,mark+' Gale.sparks(ctx,now,rigCalm,UNIT);')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    edit('this.moves.next(dir, now, stale)','this.moves.next(Gale.direction(dir,mine.assassinTrial), now, stale)')
    edit('const speedScale = pose.kind !== "alive" ? 0 : guardFactor','const speedScale = pose.kind !== "alive" ? 0 : (mine.assassinTrial && Math.hypot(stepDir.x,stepDir.y) < .65 ? .38 : 1)*guardFactor')
    edit('this.hitLog.push({',`if(at&&e.targetKind==="monster"&&e.damage>0&&!e.dodged&&this.actionActors.get(e.actionId)===this.link.sessionId&&this.actionMoves.get(e.actionId)==="assassin.basic") Gale.contact(e,at,this.selfPos());
    this.hitLog.push({`)
   }else return
   return 'import * as Gale from "'+name+'";\n'+src
  }
 }
}
