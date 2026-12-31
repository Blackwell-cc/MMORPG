import {nightPlugin} from '../nightstalker-field-06/trial-plugin.mjs'
import {profile,elementProfile,sub} from './patch.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const path=f=>fileURLToPath(new URL(f,import.meta.url))
const read=f=>readFileSync(path(f),'utf8').replaceAll('\r\n','\n')
const root='../nightstalker-board-01/'
function makeBoard(){
 const out='../../node_modules/.cache/moon-board/'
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
 return [nightPlugin(),{
  name:'moon-volley',enforce:'pre',
  configureServer(server){
   server.middlewares.use((req,res,next)=>{
    if(req.url==='/moon-board.html'){res.setHeader('Content-Type','text/html;charset=utf-8');res.end(board)}
    else if(req.url==='/moon-icons.png'){res.setHeader('Content-Type','image/png');res.end(atlas)}
    else next()
   })
  },
  resolveId(id){if(id==='virtual:moon')return '\0'+id},
  load(id){if(id==='\0virtual:moon')return read('visuals.js')+'\n'+read('field.js')},
  transform(src,id){
   if(id.endsWith('/data/archer.ts'))return profile(src)
   if(id.endsWith('/rules/elements.ts'))return elementProfile(src)
   let s=src.replaceAll('\r\n','\n')
   const edit=(a,b)=>s=sub(s,a,b)
   if(id.endsWith('/art/world/archer-art.ts')){
    edit('b.night06 = e.moveId===ARCHER_BASIC.moveId','b.night06 = (e.moveId===ARCHER_BASIC.moveId || e.moveId===VOLLEY.id)')
    edit('const reach = Math.min(SHAFT,','const reach = e.arrowIndex>=3 ? 0 : Math.min(SHAFT,')
    s=s.replace(/if \(hitIndex === 1 \|\| hitIndex === 2\) \{[^}]+\}/,'')
    edit('if (hitIndex >= ARCHER_VOLLEY.beats.length) {','if(b.arrowIndex!==undefined) Moon.trail(b,end); else if (hitIndex >= ARCHER_VOLLEY.beats.length) {')
    edit('windSeal(c,(now-cast.start)*cast.rate,','if(cast.volley)Moon.seal(c,(now-cast.start)*cast.rate,calm);else windSeal(c,(now-cast.start)*cast.rate,')
    edit('local(b);\n      if(b.night06)', 'if(b.arrowIndex!==undefined){Moon.bolt(c,b,d-step,calm);continue;} local(b);\n      if(b.night06)')
   }else if(id.endsWith('/art/world/world.ts')){
    edit('this.drawTownTags(ctx, view, now);','Moon.labels(ctx,this.monsters,now,rigCalm,lowered); this.drawTownTags(ctx, view, now);')
    const a='this.archer.front(ctx, now, rigCalm, this.monsters);'
    edit(a,a+' ctx.save();ctx.scale(1/UNIT,1/UNIT); Moon.paint(ctx,this.monsters,rigCalm);ctx.restore();')
   }else if(id.endsWith('/scenes/FieldScene.ts')){
    edit('this.arrival = undefined;', 'this.arrival = undefined; if(this.rangedPlayer()?.archerTrial) Moon.mount(this);')
    edit('if (e.huntMark &&','if(e.moon?.owner===this.link.sessionId)Moon.record(e); if (e.huntMark &&')
    edit('this.knownSkillRanks = { ...g.skillRanks };','this.knownSkillRanks = { ...g.skillRanks }; if(g.skillRanks[VOLLEY.id]){VOLLEY.mpCost=13+Math.round((g.skillRanks[VOLLEY.id]-1)*6/9);Moon.sync()}')
   }else if(id.endsWith('/art/hud/art-hud.ts')){
    edit('this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");','if(!Moon.toggle())this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");')
    edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt(this.stats?.rangedPortrait?.job==="Archer"?"Nightstalker":this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 13,')
    edit('const def = skill.codexId;',`if(id===VOLLEY.id&&Moon.icon.naturalWidth){
     P.clip(x+3,y+3,62,62,10,()=>c.drawImage(Moon.icon,0,0,Moon.icon.naturalWidth/3,Moon.icon.naturalHeight/4,x+3,y+3,62,62));return
    } const def = skill.codexId;`)
   }else if(id.endsWith('/logic/archer-skills.ts')){
    s=s.replace(/effect: .ยิง 3 ดอก ศรแรก.+/,'effect:"ยิงหน้าไม้ 3 ดอก เงาแยกอีก 4 เป้า สะสมตราจันทรา 1 ชั้น",')
     .replace(/value: r => .ดอกละ .+/, 'value:r=>volleyPercent(r)+"% × 3 · เงา "+volleyEchoPct(r)+"%" },')
   }else return
   return (s.includes('Moon.')?'import * as Moon from "virtual:moon";\n':'')+s
  }
 }]
}
