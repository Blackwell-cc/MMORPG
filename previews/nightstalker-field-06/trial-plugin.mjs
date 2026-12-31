// Only the localhost Vite instance loads these hooks. Fail on changed upstream anchors.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
function replace(src,from,to){
  if(src.split(from).length!==2)throw Error('Nightstalker hook changed: '+from)
  return src.replace(from,()=>to)
}
const name='virtual:nightstalker06'
export function nightPlugin(){
  return {
    name:'nightstalker-field',enforce:'pre',
    resolveId(id){if(id===name)return '\0'+id},
    load(id){
      if(id!=='\0'+name)return
      const parts=read('../nightstalker-rig-03/parts.js')
      const effects=read('../nightstalker-fx-05/effects.js')
      const [start,end]=['function flare(', '// A cached twilight'].map(key=>effects.indexOf(key))
      if(start<0||end<=start)throw Error('Review effect boundaries')
      const image=fileURLToPath(new URL('../nightstalker-sop-01/idle-01.png',import.meta.url)).replaceAll('\\','/')
      return [
        'import * as A from "/src/art/world/codex/archer/archer.mjs"',
        'import night from "/@fs/'+image+'?url"',
        'const sources={night},state={bare:false,gait:"idle",range:0,result:"hit"}',
        replace(parts,"art.tailor = A.prepare(art,'forest')","art.tailor = {}"),
        read('../nightstalker-shot-04/shot.js'),
        'function painter(c){const contact=292,launch={x:0,y:0}',
        effects.slice(start,end),
        'return {lightShot,lightTip}}',read('field.js')
      ].join('\n')
    },
    transform(src,id){
      const edit=(from,to)=>{src=replace(src,from,to)}
      if(id.endsWith('/codex/archer/archer.mjs')){
        edit('glove3(r.left, true, true);','if(!layers?.twoHands) glove3(r.left, true, true);')
        const mantle='if (!layers?.chest) mantle(c, img, r, k.shoulders);'
        edit(mantle,mantle+' layers?.clothes?.(c,r);')
        return src+'\nexport {joint,brush,fist,hunter,profiles,scale,under,sleeve,trouser,boot,cloth,leather,glove};'
      }
      if(!id.endsWith('/art/world/archer-art.ts'))return
      edit('if (b && (e.targetId', 'if (b) b.night06 = e.moveId===ARCHER_BASIC.moveId && Night.enabled; if (b && (e.targetId')
      const portrait='rig.actor(c,images,"archer",kit,194,498,1,1,false,{pose});'
      edit(portrait,'if(Night.enabled && hasMain(bits)){c.save(); c.translate(194,498); Night.body(c,pose,images,1,1,0,false,false,0,0,true,0); c.restore()}else '+portrait)
      edit('if (b.cast && hasMain(p.rigBits)) {',`if (Night.enabled && (!b.cast || b.night06) && hasMain(p.rigBits)) {
        if(b.cast && ms>=free) b.cast.angle=pose.elevation
        Night.body(c,pose,images,k,side,ms,!!b.cast,moving,weight,now,calm,b.walked)
      } else if (b.cast && hasMain(p.rigBits)) {`)
      edit('this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e,','this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e, night06,')
      edit('if (!e.fireArrow && !e.seedArrow && !e.thornArrow && !e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle });',
        'const night06=Night.enabled && !e.fireArrow && !e.seedArrow && !e.thornArrow && e.arrowIndex===undefined; if (!e.fireArrow && !e.seedArrow && !e.thornArrow && !e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle,night06 });')
      edit('this.impacts.push({ ...end, angle:b.angle, at:now });','this.impacts.push({ ...end, angle:b.angle, at:now, night06:b.night06 });')
      edit('else release(c,(now-f.at)*1000,calm,zero);','else if(f.night06) Night.muzzle(c,(now-f.at)*1000,calm); else release(c,(now-f.at)*1000,calm,zero);')
      edit('if (b.arrowIndex !== undefined) {','if(b.night06){ Night.flight(c,b.d/scale,calm); c.restore(); continue; } if (b.arrowIndex !== undefined) {')
      edit('else strike(c,{age:(now-f.at)*1000},calm,zero);','else if(f.night06) Night.impact(c,(now-f.at)*1000,calm); else strike(c,{age:(now-f.at)*1000},calm,zero);')
      return 'import * as Night from "'+name+'";\n'+src
    }
  }
}
