import {drakePlugin} from '../drake-ranger-fx-05/trial-plugin.mjs'
import {readFileSync} from 'node:fs'
import {sub,profile,elementProfile} from './patch.mjs'
import {fieldBoard} from './board.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const atlas=readFileSync(new URL('../drake-ranger-board-01/icons.png',import.meta.url))
export function trialPlugin(){
  const base=drakePlugin()
  return {...base,
    resolveId(id){return id==='virtual:penetration'?'\0'+id:base.resolveId(id)},
    load(id){
      if(id==='\0virtual:penetration')return read('./penetration.js')
      if(id==='\0virtual:drake05'){
        const body=sub(base.load(id),'moving,weight,now,calm,shadow){','moving,weight,now,calm,shadow,charge){')
        const rig=sub(body,'if(t>=194&&t<free)chargeFX(c,r,t,calm)',
          'if(t>=194&&t<free){chargeFX(c,r,t,calm);if(charge!=null)gatherFang(c,r,charge,calm)}')
        return rig+'\n'+read('./fang.js')+'\n'+read('./sky.js')
      }
    },
    configureServer(server){
      const html=fieldBoard()
      server.middlewares.use('/drake-board.html',(req,res)=>{
        res.setHeader('Content-Type','text/html; charset=utf-8')
        res.setHeader('Cache-Control','no-store')
        res.end(html)
      })
      server.middlewares.use('/fang-icons.png',(req,res)=>{
        res.setHeader('Content-Type','image/png')
        res.end(atlas)
      })
    },
    transform(src,id){
      if(id.endsWith('/shared/src/data/archer.ts'))return profile(src)
      if(id.endsWith('/shared/src/rules/elements.ts'))return elementProfile(src)
      let s=(base.transform(src,id)??src)
      if(id.endsWith('/art/world/archer-art.ts'))s=s.replaceAll('\r\n','\n')
      const edit=(a,b)=>{s=sub(s,a,b)}
      if(id.endsWith('/net/connection.ts')){
        edit('this.room = room;', 'this.room = room; room.onMessage("drakeRank",DrakePanel.showRank);')
      }else if(id.endsWith('/art/world/world.ts')){
        edit('this.drawTownTags(ctx, view, now);','this.archer.skyFront(ctx,now,rigCalm); this.drawTownTags(ctx, view, now);')
        edit('this.archer.front(ctx, now, rigCalm, this.monsters);',`this.archer.front(ctx, now, rigCalm, this.monsters);
        ctx.save(); ctx.scale(1/UNIT,1/UNIT); DrakePanel.draw(ctx,this.monsters,rigCalm); ctx.restore();`)
      }else if(id.endsWith('/scenes/FieldScene.ts')){
        edit('this.arrival = undefined;', 'this.arrival = undefined; if(this.rangedPlayer()?.archerTrial) DrakePanel.mount(this);')
        edit('if (e.huntMark &&','if(e.drakePierce && e.drakePierce.owner===this.link.sessionId)DrakePanel.record(e); if (e.huntMark &&')
      }
      if(s.includes('DrakePanel.'))s='import * as DrakePanel from "virtual:penetration";\n'+s
      if(id.endsWith('/scenes/FieldScene.ts')){
        edit('if (this.serverNow < this.tempestReady) return false;', 'if(DrakePanel.rank()<5){this.hud.notice("ต้องเปิดแรงทะลวง Lv.5 ก่อนใช้ศรมังกรผ่าเวหา","info");return false}if(this.serverNow<this.tempestReady)return false;')
        edit('มานาไม่พอสำหรับศรพายุเวหา','มานาไม่พอสำหรับศรมังกรผ่าเวหา')
        edit('if (e.huntMark &&',`if(e.drakeSky?.burst && e.drakeSky.owner===this.link.sessionId){
          this.world.archer.fractures.delete(e.targetId)
          this.world.archer.skyBursts.push({...e.drakeSky,start:performance.now()})
        }
        if(e.drakeFang?.owner===this.link.sessionId && e.drakeFang){
          const start=performance.now(), end=start+Math.min(5000,Math.max(0,e.drakeFang.until-this.serverNow))
          this.world.archer.fractures.set(e.targetId,{...e.drakeFang,start,end})
        }
        if(e.killed)this.world.archer.fractures.delete(e.targetId)
        if (e.huntMark &&`)
        edit('this.knownSkillRanks = { ...g.skillRanks };','this.knownSkillRanks = { ...g.skillRanks }; PIERCE.mpCost=13+Math.round(6*(Math.max(1,g.skillRanks[PIERCE.id]??1)-1)/9);')
      }else if(id.endsWith('/logic/archer-skills.ts')){
        s=s.replace(/effect: .ยิงศรลมกว้าง.+/, 'effect: "ศรทะลุแนว แตกคมลมสองข้าง รอยร้าว 5 วิ เพิ่มดาเมจผู้ยิง 4% ต่อชั้น สูงสุด 3 ชั้น",')
          .replace(/value: r => .ดาเมจ .\{piercePercent.+/, 'value: r => piercePercent(r)+"% · คมลม "+(25+r*5)+"% · "+(5+Math.round((r-1)*2/9))+" ตัว" },')
      }else if(id.endsWith('/art/hud/art-hud.ts')){
        edit('this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");','if(!DrakePanel.toggleBoard())this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");')
        s='import * as DrakePanel from "virtual:penetration";\nconst fangTile=new Image();fangTile.src="/fang-icons.png";\n'+s
        edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt(this.stats?.rangedPortrait?.job==="Archer"?"Drake Ranger":this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 13,')
        edit('const def = skill.codexId;',`if((id===PIERCE.id||id===TEMPEST.id) && fangTile.naturalWidth){
          P.clip(x+3,y+3,62,62,10,()=>c.drawImage(fangTile,id===TEMPEST.id?fangTile.naturalWidth*2/3:0,0,fangTile.naturalWidth/3,fangTile.naturalHeight/4,x+3,y+3,62,62));return
        }
        const def = skill.codexId;`)
        s=s.replace(/: def.id===TEMPEST.id .+/,': def.id===TEMPEST.id ? "ทะลุ 10 ตัว · แตก 3 ชั้น +150% · รอ 10 วิ"')
        s=s.replace(/: def.id===PIERCE.id .+/,': def.id===PIERCE.id ? "ชาร์จ 0.55 วิ · ทะลุ "+(5+Math.round((rank-1)*2/9))+" ตัว · รอยร้าว +4% × 3 ชั้น · รอ 1.5 วิ"')
      }else if(id.endsWith('/art/world/archer-art.ts')){
        edit('private bodies =','skyBursts=[]; fractures = new Map(); private bodies =')
        edit('b.drake05 = e.moveId===ARCHER_BASIC.moveId','b.drake05 = (e.moveId===ARCHER_BASIC.moveId || e.moveId===PIERCE.id || e.moveId===TEMPEST.id)')
        edit('b.cast = { start, rate:eventRate(e)', 'b.cast = { skyShot:e.moveId===TEMPEST.id,start, rate:eventRate(e)')
        if(!s.includes('ARCHER_TEMPEST,'))edit('TEMPEST, ARCHER_PIERCE,','TEMPEST, ARCHER_TEMPEST, ARCHER_PIERCE,')
        edit('const ms = b.cast ? poseAt(',`const shotMove=b.cast?.skyShot?ARCHER_TEMPEST:ARCHER_PIERCE
    const drawMs=shotMove.beats[0].atMs
    const fangAge=b.cast?.pierce && b.drake05 ? Math.max(0,castMs(b.cast,now)) : null
    const ms=fangAge!==null ? Drake.fangPose(fangAge,drawMs,shotMove.durationMs) : b.cast ? poseAt(`)
        edit('now,calm,img.shadow);','now,calm,img.shadow,fangAge===null?null:fangAge/drawMs);')
        edit('windSeal(c,','if(cast.skyShot) Drake.skySeal(c,(now-cast.start)*cast.rate,calm,ARCHER_TEMPEST.beats[0].atMs/1000);else if(body.drake05 && cast.pierce) Drake.fangSeal(c,(now-cast.start)*cast.rate,calm,ARCHER_PIERCE.beats[0].atMs/1000);else windSeal(c,')
        edit('pierce ? ARCHER_PIERCE : volley','pierce ? ARCHER_TEMPEST : volley')
        edit('b.cast.pierce ? ARCHER_PIERCE :','b.cast.pierce ? (b.cast.skyShot ? ARCHER_TEMPEST : ARCHER_PIERCE) :')
        edit('windDraw(c,castMs(b.cast,now)/ARCHER_PIERCE.beats','windDraw(c,castMs(b.cast,now)/ARCHER_TEMPEST.beats')
        // Draw the dragon above the monster labels. Keep the ordinary arrow below them.
        edit('if (!drawWindArrow(c,flight,now,calm))', 'if (!flight.ray.sky && !drawWindArrow(c,flight,now,calm))')
        edit('private bodies =',`skyFront(c,now,calm){
          if(!this.wind.size)return
          c.save();c.scale(1/UNIT,1/UNIT)
          for(const [id,flight] of this.wind){
            if(flight.ray.sky&&!drawWindArrow(c,flight,now,calm))this.wind.delete(id)
          }
          c.restore()
        }
        private bodies =`)
        edit('windFlight(c,length,','if(r.sky)Drake.skyDragon(c,length,now-w.started,fade,calm);else Drake.fangArrow(c,length,')
        edit('if (hitIndex+1 >= PIERCE_PATH.targets) w.stop = along;',`const rank=this.fractures.get(targetId)?.level??1
        if(hitIndex+1>=(r.sky||5+Math.round((rank-1)*2/9)))w.stop=Math.min(w.stop,along+48)`)
        edit('if (f.pierce) windBurst(c,(now-f.at)/.25,true,calm);','if (f.pierce) Drake.fangRelease(c,(now-f.at)/.25,calm);')
        edit('...aim(t), pierce:true,','...aim(t), pierce:true, skyShot:r.sky, wing:this.fractures.get(targetId)?.wing,')
        edit('if (f.pierce) windBurst(c,(now-f.at)/(calm ? .112 : .31),false,calm);','if(f.skyShot) Drake.skyStrike(c,(now-f.at)/.3,calm);else if (f.pierce) Drake.fangHit(c,(now-f.at)/(calm ? .112 : .31),calm,f.wing);')
        edit('!this.thorns.active &&','!this.skyBursts.length && !this.fractures.size && !this.thorns.active &&')
        edit('else strike(c,{age:(now-f.at)*1000},calm,zero);\n      c.restore();\n    }','else strike(c,{age:(now-f.at)*1000},calm,zero);\n      c.restore();\n    }\n    Drake.drawFractures(c,this.fractures,position,calm); Drake.skyBursts(c,this.skyBursts,calm);')
      }
      if(s!==src)return s
    }
  }
}
