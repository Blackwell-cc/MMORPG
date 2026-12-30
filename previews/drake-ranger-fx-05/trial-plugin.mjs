// This plugin is loaded only by the local test launcher. Fail visibly on a changed client.
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
function replace(src,from,to){
  if(src.split(from).length!==2)throw Error('Review hook changed: '+from)
  return src.replace(from,()=>to)
}
export function drakePlugin(){
  const name='virtual:drake05'
  return {
    name:'drake-local',enforce:'pre',
    resolveId(id){if(id===name)return '\0'+id},
    load(id){
      if(id!=='\0'+name)return
      const parts=read('../drake-ranger-rig-03/parts.js')
      const shot=replace(read('../drake-ranger-shot-04/shot.js'),'const r=poseFor(t,drake,bits&16)','const r=arguments[4]??poseFor(t,drake,bits&16)')
      return [
        'import * as A from "/src/art/world/codex/archer/archer.mjs"',
        'import drakeUrl from "/@fs/'+filePath('../drake-ranger-sop-01/idle-02.png')+'?url"',
        'const sources={drake:drakeUrl},state={bare:false}',
        replace(parts,'art.tailor = A.prepare(art,\'forest\')','art.tailor = {}'),
        shot, read('effects.js'),read('field.js')
      ].join('\n')
    },
    transform(src,id){
      if(id.endsWith('/codex/archer/archer.mjs'))return src+'\nexport {joint,brush,under,sleeve,trouser,boot,cloth,leather,glove,solve,track,shot,at,fingers,ends,tension};'
      if(!id.endsWith('/art/world/archer-art.ts'))return
      const edit=(from,to)=>{src=replace(src,from,to)}
      edit('if (b && (e.targetId', 'if (b) b.drake05 = e.moveId===ARCHER_BASIC.moveId && Drake.enabled; if (b && (e.targetId')
      edit('rig.actor(c,images,"archer",kit,194,498,1,1,false,{pose});','if(Drake.enabled && hasMain(bits)){c.save(); c.translate(194,498); Drake.body(c,pose,1,1,0,false,false,0,0,true,null); c.restore()}else rig.actor(c,images,"archer",kit,194,498,1,1,false,{pose});')
      edit('if (b.cast && hasMain(p.rigBits)) {','if (Drake.enabled && (!b.cast || b.drake05) && hasMain(p.rigBits)) { if (b.cast && ms>=free) b.cast.angle=pose.elevation; Drake.body(c,pose,k,side,ms,!!b.cast,moving,weight,now,calm,img.shadow); } else if (b.cast && hasMain(p.rigBits)) {')
      edit('this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e,','this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e, drake05:drakeShot,')
      edit('if (!e.fireArrow && !e.seedArrow && !e.thornArrow && !e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle });',
        'const drakeShot=Drake.enabled && !e.fireArrow && !e.seedArrow && !e.thornArrow && e.arrowIndex===undefined; if (!e.fireArrow && !e.seedArrow && !e.thornArrow && !e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle,drake05:drakeShot });')
      edit('this.impacts.push({ ...end, angle:b.angle, at:now });','this.impacts.push({ ...end, angle:b.angle, at:now, drake05:b.drake05 });')
      edit('now-b.at < (b.pierce ? .25 : .135)','now-b.at < (b.drake05 ? .235 : b.pierce ? .25 : .135)')
      edit('else release(c,(now-f.at)*1000,calm,zero);','else if(f.drake05) Drake.muzzle(c,(now-f.at)/.235,calm); else release(c,(now-f.at)*1000,calm,zero);')
      edit('if (b.arrowIndex !== undefined) {','if(b.drake05){ Drake.flightFX(c,b.d/scale,now-b.started,calm); c.restore(); continue; } if (b.arrowIndex !== undefined) {')
      edit('now-b.at < (calm ? .112 : .31)','now-b.at < (b.drake05 ? (calm?.21:.46) : calm ? .112 : .31)')
      edit('else strike(c,{age:(now-f.at)*1000},calm,zero);','else if(f.drake05) Drake.impactFX(c,(now-f.at)/(calm?.21:.46),calm); else strike(c,{age:(now-f.at)*1000},calm,zero);')
      return 'import * as Drake from "'+name+'";\n'+src
    }
  }
}
import {fileURLToPath} from 'node:url'
function filePath(file){return fileURLToPath(new URL(file,import.meta.url)).replaceAll('\\','/')}
