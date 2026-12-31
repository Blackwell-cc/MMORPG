import {profile,elementProfile,sub} from './patch.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const path=f=>fileURLToPath(new URL(f,import.meta.url))
const read=f=>readFileSync(path(f),'utf8').replaceAll('\r\n','\n')
const root='../nightstalker-board-01/'
function makeBoard(){
 const out='../../node_modules/.cache/moon-all/'
 execFileSync(process.execPath,[path(root+'build.cjs'),path(out)])
 const source=read(root+'board.js')
 const script=source.slice(0,source.indexOf("const key='upclass-"))
  .replace("ui.frame.hidden=true;open.hidden=false;open.focus()","leave()")
  .replace("const fit=()=>{stage.style.transform","const fit=()=>{const top=barTop();stage.style.top=top/2+'px';stage.style.transform")
  .replace('(innerHeight-20)','(top-16)')
  .replace('ui.confirm.disabled=false','ui.confirm.disabled=false;fieldControls()')
  .replace("base?openBase(n)","base?showBase(n)")
 return sub(read(out+'index.html'),source,script+read('panel.js'))
}
export function plugins(){
 const board=makeBoard()
 const atlas=readFileSync(path(root+'icons.png'))
 return [{
  name:'moon-volley',enforce:'pre',
  configureServer(server){
   server.middlewares.use((req,res,next)=>{
    if(req.url==='/moon-board.html'){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(board)}
    else if(req.url==='/moon-icons.png'){res.setHeader('Content-Type','image/png');res.end(atlas)}
    else next()
   })
  },
  resolveId(id){if(id==='virtual:moon')return '\0'+id},
  load(id){if(id==='\0virtual:moon')return [read('book.mjs'),read('../nightstalker-volley-01/visuals.js'),read('field.js'),read('fx.js')].join('\n')},
  transform(src,id){
   if(id.endsWith('/data/archer.ts'))return profile(src)
   if(id.endsWith('/rules/elements.ts'))return elementProfile(src)
   let s=src.replaceAll('\r\n','\n')
   const edit=(a,b)=>s=sub(s,a,b)
   if(id.endsWith('/art/world/archer-art.ts')){
    const rigShot='night.body(c,pose,images,k,side,ms,!!b.cast,moving,weight,now,calm,b.walked);'
    edit(rigShot,'Moon.twins(c,p.id,side,UNIT,()=>{'+rigShot+'});'+rigShot)
    edit('b.nightShot = !!night && e.moveId === ARCHER_BASIC.moveId','b.nightShot = !!night')
    edit('if (body.wingMs > 0) {','if (body.wingMs > 0 && !night) {')
    edit('const reach = Math.min(SHAFT,','const reach = e.arrowIndex>=3 ? 0 : Math.min(SHAFT,')
    s=s.replace(/if \(hitIndex === 1 \|\| hitIndex === 2\) \{[^}]+\}/,'')
    edit('if (hitIndex >= ARCHER_VOLLEY.beats.length) {','if(b.arrowIndex!==undefined) Moon.trail(b,end); else if (hitIndex >= ARCHER_VOLLEY.beats.length) {')
    edit('windSeal(c,(now-cast.start)*cast.rate,','if(cast.volley)Moon.seal(c,(now-cast.start)*cast.rate,calm);else if(!night)windSeal(c,(now-cast.start)*cast.rate,')
    edit('local(b);\n      if (night && b.nightShot)', 'if(b.arrowIndex!==undefined){Moon.bolt(c,b,d-step,calm);continue;} local(b);\n      if (night && b.nightShot)')
   }else if(id.endsWith('/art/world/world.ts')){
    edit('this.mark.label(ctx,','Moon.echoCaption(ctx,local,rigCalm);this.mark.label(ctx,')
    edit('this.drawTownTags(ctx, view, now);','Moon.labels(ctx,this.monsters,now,rigCalm,lowered); this.drawTownTags(ctx, view, now);')
    const a='this.archer.front(ctx, now, rigCalm, this.monsters);'
    edit(a,a+' ctx.save();ctx.scale(1/UNIT,1/UNIT); Moon.paint(ctx,this.monsters,rigCalm);Moon.drawFX(ctx,this.monsters,rigCalm);ctx.restore();')
   }else if(id.endsWith('/net/connection.ts')){
    edit('this.room = room;', 'this.room = room; room.onMessage("lunarFx",Moon.receive);')
   }else if(id.endsWith('/logic/hotbar-items.ts')){
    edit('[VOLLEY,PIERCE,WING,TEMPEST,BRAND,RAIN,BURST,SEED,THORNS,ROOTS]', '[VOLLEY,TEMPEST,BRAND,RAIN,SEED,THORNS,WING]')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    edit('if (skillId===SEED.id) return cooldownFace(this.selfAttackUntil-performance.now(),this.rangedPeriod);','if (skillId===SEED.id) return cooldownFace((this.moonTrapAt||0)-this.serverNow,3000);')
    edit('if (click) this.thornQueuedUntil', 'if (click && !HOTBAR_KEY_NAMES.some(([name])=>this.keys[name].isDown)) this.thornQueuedUntil')
    edit('this.tempestQueuedUntil = id === TEMPEST.id ? now + 850 : 0;', 'this.tempestQueuedUntil = id === TEMPEST.id ? now + ARCHER_BASIC.durationMs + 850 : 0;')
    edit('manual && now < this.tempestQueuedUntil &&', 'manual && this.knownSkillRanks?.[TEMPEST.id] && (now < this.tempestQueuedUntil || this.holdingArcher(TEMPEST.id)) &&')
    edit('มานาไม่พอสำหรับศรพายุเวหา','มานาไม่พอสำหรับจันทราพิฆาต')
    edit('const wantsSeed = manual &&','const wantsSeed = this.serverNow>=(this.moonTrapAt||0) && manual &&')
    edit('if (e.moveId === THORNS.id) this.thornReady =','if(e.moveId===SEED.id)this.moonTrapAt=e.startedAt+3000; if (e.moveId === THORNS.id) this.thornReady =')
    edit('this.arrival = undefined;', 'this.arrival = undefined; if(this.rangedPlayer()?.archerTrial) Moon.mount(this);')
    edit('if (e.huntMark &&','if(e.moon?.owner===this.link.sessionId)Moon.record(e); if (e.huntMark &&')
    edit('this.knownSkillRanks = { ...g.skillRanks };','this.knownSkillRanks = { ...g.skillRanks }; for(const i of Moon.keys){const def=ARCHER_SKILL_BOOK.get(Moon.ids[i]);if(def)def.mpCost=Moon.mp(i,g.skillRanks[def.id]||1)}Moon.sync()')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    edit('this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");','if(!Moon.toggle())this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");')
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt(this.stats?.rangedPortrait?.job==="Archer"?"Nightstalker":this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 13,')
    edit('else setArcherIcon(art,id);','else if(id==="wing")art.style.background="url(/moon-icons.png) 100% 100% / 300% 400%";else setArcherIcon(art,id);')
    edit('"ระยะยิงและความเร็วเดิน +" + wingPercent(rank) + "%"','"โจมตีเร็วขึ้น "+Math.round(Moon.step(rank,10,25))+"% · ดาเมจคริ +"+(5+rank*5)+"% · ยิงปกติครบ 3 นัดเพิ่มตรา"')
    edit('const info = def.id===WING.id ?', 'const info = Moon.ids.includes(def.id) ? Moon.names[Moon.ids.indexOf(def.id)]+" · "+def.mpCost+" MP · รอ "+Moon.cd[Moon.ids.indexOf(def.id)]+" วิ" : def.id===WING.id ?')
    edit('const def = skill.codexId;',`if(Moon.ids.includes(id)&&Moon.icon.naturalWidth){const i=Moon.ids.indexOf(id);
     P.clip(x+3,y+3,62,62,10,()=>c.drawImage(Moon.icon,i%3*Moon.icon.naturalWidth/3,Math.floor(i/3)*Moon.icon.naturalHeight/4,Moon.icon.naturalWidth/3,Moon.icon.naturalHeight/4,x+3,y+3,62,62));return
    } const def = skill.codexId;`)
   }else if(id.endsWith('/logic/archer-skills.ts')){
    s=s.replace(/effect: .ยิง 3 ดอก ศรแรก.+/,'effect:"ยิงหน้าไม้ 3 ดอก เงาแยกอีก 4 เป้า สะสมตราจันทรา 1 ชั้น",')
     .replace(/value: r => .ดอกละ .+/, 'value:r=>volleyPercent(r)+"% × 3 · เงา "+volleyEchoPct(r)+"%" },')
   }else return
   return (s.includes('Moon.')?'import * as Moon from "virtual:moon";\n':'')+s
  }
 }]
}
