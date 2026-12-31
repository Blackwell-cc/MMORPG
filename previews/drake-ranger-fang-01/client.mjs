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
      if(id==='\0virtual:penetration')return read('./penetration.js')+'\n'+read('./legacy.js')
      if(id==='\0virtual:drake05'){
        const body=sub(base.load(id),'moving,weight,now,calm,shadow){','moving,weight,now,calm,shadow,charge,flame){')
        const rig=sub(body,'if(t>=194&&t<free)chargeFX(c,r,t,calm)',
          'if(t>=194&&t<free){if(flame===2)gatherVine(c,r,charge,calm);else if(flame)gatherFire(c,r,charge,calm);else{chargeFX(c,r,t,calm);if(charge!=null)gatherFang(c,r,charge,calm)}}')
        return rig+'\n'+read('./fang.js')+'\n'+read('./sky.js')+'\n'+read('./flare.js')+'\n'+read('./blood.js')+'\n'+read('./cataclysm.js')+'\n'+read('./vine.js')+'\n'+read('./scales.js')+'\n'+read('./roots.js')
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
      if(id.endsWith('/logic/hotbar-items.ts')){
        edit('BRAND,RAIN,BURST,SEED,THORNS,ROOTS','BRAND,RAIN,THORNS,ROOTS,BURST,SEED')
      }else if(id.endsWith('/net/connection.ts')){
        edit('this.room = room;', 'this.room = room; room.onMessage("drakeSeal",DrakePanel.onSeal); room.onMessage("drakeLegacy",DrakePanel.showShared); room.onMessage("drakeRank",DrakePanel.showRank); room.onMessage("drakeBlood",DrakePanel.showBlood); room.onMessage("drakeScales",DrakePanel.showScales);')
      }else if(id.endsWith('/art/world/world.ts')){
        edit('this.drawTownTags(ctx, view, now);','this.archer.skyFront(ctx,now,rigCalm); this.archer.scalesFront(ctx,this.players,rigCalm); this.drawTownTags(ctx, view, now);')
        edit('this.archer.front(ctx, now, rigCalm, this.monsters);',`this.archer.front(ctx, now, rigCalm, this.monsters);
        ctx.save(); ctx.scale(1/UNIT,1/UNIT); DrakePanel.draw(ctx,this.monsters,rigCalm); DrakePanel.drawShared(ctx,this.players,rigCalm); ctx.restore();`)
      }else if(id.endsWith('/scenes/FieldScene.ts')){
        edit('this.arrival = undefined;', 'this.arrival = undefined; if(this.rangedPlayer()?.archerTrial) DrakePanel.mount(this);')
        edit('if (e.huntMark &&','if(e.drakePierce && e.drakePierce.owner===this.link.sessionId)DrakePanel.record(e); if (e.huntMark &&')
      }
      if(s.includes('DrakePanel.'))s='import * as DrakePanel from "virtual:penetration";\n'+s
      if(id.endsWith('/scenes/FieldScene.ts')){
        edit('if (id === WING.id || id === BURST.id || id === ROOTS.id) {',`if(id===ROOTS.id && !DrakePanel.canBind()){
          this.hud.notice("ต้องเปิดเกล็ดคืนชีพ Lv.5 ก่อนใช้พันธนาการมังกรบรรพกาล","info")
          return false
        }
        if (id === WING.id || id === BURST.id || id === ROOTS.id) {`)
        edit('return this.link.sendAttack({kind:"skill",skillId:id,requestId:this.newRequestId(),aimX:0,aimY:0});',
          'return this.link.sendAttack({kind:"skill",skillId:id,requestId:this.newRequestId(),aimX:0,aimY:0,...(id===ROOTS.id&&this.rangedLock?{targetId:this.rangedLock}:{})});')
        edit('if (id === RAIN.id && this.serverNow + GAME_RULES.inputBufferMs < this.rainReady)',`if(id===RAIN.id && DrakePanel.bloodRank()<5){
          this.hud.notice("ต้องเปิดเลือดมังกรเดือด Lv.5 ก่อนใช้มังกรถล่มพิภพ","info")
          return false
        }
        if (id === RAIN.id && this.serverNow + GAME_RULES.inputBufferMs < this.rainReady)`)
        edit('if (this.serverNow < this.tempestReady) return false;', 'if(DrakePanel.rank()<5){this.hud.notice("ต้องเปิดแรงทะลวง Lv.5 ก่อนใช้ศรมังกรผ่าเวหา","info");return false}if(this.serverNow<this.tempestReady)return false;')
        edit('มานาไม่พอสำหรับศรพายุเวหา','มานาไม่พอสำหรับศรมังกรผ่าเวหา')
        edit('if (e.huntMark &&',`if(e.drakeLegacy?.owner===this.link.sessionId)DrakePanel.onSharedHit(e)
        if(e.drakeScales){
            const g=e.drakeScales
            this.world.archer.scalesFx.set(g.owner,{...g,start:performance.now(),self:g.owner===this.link.sessionId})
          }
        if(e.drakeRoots){
          const r=e.drakeRoots,a=this.world.archer
          if(!a.rootFx.has(e.actionId))a.rootFx.set(e.actionId,{...r,start:performance.now()-(r.at-r.started),victims:new Map()})
          const f=a.rootFx.get(e.actionId)
          f.victims.set(e.targetId,r)
          if(f.wave!==r.wave||!f.pulse){f.wave=r.wave;f.pulse=performance.now()}
          if(r.owner===this.link.sessionId){
            DrakePanel.record(e)
            if(r.burst){
              a.fractures.delete(e.targetId)
              a.skyBursts.push({x:r.tx,y:r.ty,start:performance.now()})
            }
          }
        }
        if(e.drakeVine){
          const v=e.drakeVine,fx=this.world.archer.vineFx
          if(v.owner===this.link.sessionId)DrakePanel.record(e)
          if(!fx.has(e.actionId))fx.set(e.actionId,{x:v.x,y:v.y,start:performance.now(),victims:new Map()})
          fx.get(e.actionId).victims.set(e.targetId,v)
        }
        if(e.drakeCataclysm?.owner===this.link.sessionId && e.drakeCataclysm){
          DrakePanel.record(e)
          if(e.drakeCataclysm.burst){
            this.world.archer.fractures.delete(e.targetId)
            this.world.archer.skyBursts.push({...e.drakeCataclysm,start:performance.now()})
          }
        }
        if(e.drakeBlood?.owner===this.link.sessionId && e.drakeBlood){
          this.world.archer.bloodFx.set(e.targetId,{...e.drakeBlood,start:performance.now()})
        }
        if(e.drakeFlare){
          const f=e.drakeFlare
          if(f.owner===this.link.sessionId)DrakePanel.record(e)
          const fx=this.world.archer.flareFx
          if(!fx.has(e.actionId))fx.set(e.actionId,{...f,start:performance.now()-(f.phase===2?f.delay:0)})
        }
        if(e.drakeSky?.burst && e.drakeSky.owner===this.link.sessionId){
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
        s=s.replace('THORNS.needs.rank','5')
          .replace(/effect: .ยิงปกติแรงขึ้น .+FIRE_BURST.+/, 'effect: "ยิงปกติโดนครบ 3 นัดเพิ่มรอยร้าว 1 ชั้น",')
          .replace(/value: r => .+burstDurationMs.+/, 'value: r => "โจมตี +20% · เร็ว +15% · 12 วิ" },')
          .replace(/effect: .ตรึงมอนใกล้ตัว.+/, 'effect: "บีบรัดรอบเป้า 4 ครั้ง ตรึง 2.5 วิ รอยร้าวแตกครั้งสุดท้าย รับโล่ 5 วิ",')
          .replace(/value: r => .โล่ .+rootShieldPct.+/, 'value: r => (85+10*r)+"% × 4 · โล่ "+rootShieldPct(r)+"%" },')
          .replace(/effect: .หนามแตกใส่ศัตรู.+/, 'effect: "ดึงเข้าหาจุดกระทบ ช้าลง 2 วิ เพิ่ม 1 รอยร้าว บอสไม่ถูกดึง",')
          .replace(/value: r => .+thornPercent.+/, 'value: r => (130+10*r)+"% · ช้าลง "+(20+Math.round(20*(r-1)/9))+"%" },')
          .replace(/effect: .ยิงศรลมกว้าง.+/, 'effect: "ศรทะลุแนว แตกคมลมสองข้าง รอยร้าว 5 วิ เพิ่มดาเมจผู้ยิง 4% ต่อชั้น สูงสุด 3 ชั้น",')
          .replace(/effect: .ฝนศรตก .+/, 'effect: "ศรไฟ 3 ระลอก มังกรปิดท้าย ระเบิดรอยร้าว 3 ชั้น",')
          .replace(/value: r => .+rainPercent.+/, 'value: r => "150% × 3 + 280% · รอยร้าว +150%" },')
          .replace(/effect: .ระเบิดเมื่อกระทบ รัศมี .+/, 'effect: "ปะทุซ้ำที่จุดเดิมหลัง 0.45 วิ ติดตราไฟและเพิ่ม 1 รอยร้าวต่อชุด",')
          .replace(/value: r => .เป้าหลัก .\{brandPercent.+/, 'value: r => (135+10*r)+"% + "+(60+5*r)+"% · "+(5+Math.round((r-1)/9))+" ตัว" },')
          .replace(/value: r => .ดาเมจ .\{piercePercent.+/, 'value: r => piercePercent(r)+"% · คมลม "+(25+r*5)+"% · "+(5+Math.round((r-1)*2/9))+" ตัว" },')
      }else if(id.endsWith('/art/hud/art-hud.ts')){
        edit('this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");','if(!DrakePanel.toggleBoard())this.skillWindow.toggle(this.stats?.equipmentClass === "archer" || this.stats?.rangedPortrait?.job === "Archer");')
        s='import * as DrakePanel from "virtual:penetration";\nconst fangTile=new Image();fangTile.src="/fang-icons.png";\n'+s
        edit('P.txt(this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 15,','P.txt(this.stats?.rangedPortrait?.job==="Archer"?"Drake Ranger":this.stats?.jobLabel ?? this.stats?.rangedPortrait?.job ?? TH.r8.className, 145, 79, 13,')
        edit('const def = skill.codexId;',`if(id==="archer.drakeSeal"&&fangTile.naturalWidth){
          const w=fangTile.naturalWidth/3,h=fangTile.naturalHeight/4
          P.clip(x+3,y+3,62,62,10,()=>c.drawImage(fangTile,w*2,h*3,w,h,x+3,y+3,62,62));return
        }
        if((id===PIERCE.id||id===TEMPEST.id||id===BRAND.id||id===RAIN.id||id===THORNS.id||id===ROOTS.id) && fangTile.naturalWidth){
          P.clip(x+3,y+3,62,62,10,()=>c.drawImage(fangTile,id===TEMPEST.id||id===RAIN.id||id===ROOTS.id?fangTile.naturalWidth*2/3:0,id===THORNS.id||id===ROOTS.id?fangTile.naturalHeight/2:id===BRAND.id||id===RAIN.id?fangTile.naturalHeight/4:0,fangTile.naturalWidth/3,fangTile.naturalHeight/4,x+3,y+3,62,62));return
        }
        const def = skill.codexId;`)
        s=s.replace(/: def.id===ROOTS.id .+/,': def.id===ROOTS.id ? "ตรึง 2.5 วิ · 135% × 4 · โล่ 16% · รอ 15 วิ"')
        s=s.replace(/: def.id===THORNS.id .+/,': def.id===THORNS.id ? "ดึง 6 ตัว · ช้า 40% นาน 2 วิ · รอยร้าว +1 · รอ 3 วิ"')
        s=s.replace(/: def.id===RAIN.id .+/,': def.id===RAIN.id ? "ศรเพลิง 3 ระลอก · มังกรปิดท้าย · รอ 14 วิ"')
        s=s.replace(/: def.id===BRAND.id .+/,': def.id===BRAND.id ? "ปะทุ 2 ครั้ง · 6 ตัว · รอยร้าว 1 ชั้น · รอ 2 วิ" : "กดค้างเพื่อยิงต่อเนื่อง";')
        s=s.replace(/: def.id===TEMPEST.id .+/,': def.id===TEMPEST.id ? "ทะลุ 10 ตัว · แตก 3 ชั้น +150% · รอ 10 วิ"')
        s=s.replace(/: def.id===PIERCE.id .+/,': def.id===PIERCE.id ? "ชาร์จ 0.55 วิ · ทะลุ "+(5+Math.round((rank-1)*2/9))+" ตัว · รอยร้าว +4% × 3 ชั้น · รอ 1.5 วิ"')
      }else if(id.endsWith('/art/world/archer-art.ts')){
        edit('private bodies =','rootFx=new Map(); scalesFx=new Map(); vineFx=new Map(); bloodFx=new Map(); flareFx=new Map(); skyBursts=[]; fractures = new Map(); private bodies =')
        edit('b.drake05 = e.moveId===ARCHER_BASIC.moveId','b.drake05 = (e.moveId===ARCHER_BASIC.moveId || e.moveId===PIERCE.id || e.moveId===TEMPEST.id || e.moveId===BRAND.id || e.moveId===RAIN.id || e.moveId===THORNS.id)')
        edit('b.cast = { start, rate:eventRate(e)', 'b.cast = { cataclysm:e.moveId===RAIN.id,flare:e.moveId===BRAND.id||e.moveId===RAIN.id,skyShot:e.moveId===TEMPEST.id,start, rate:eventRate(e)')
        if(!s.includes('ARCHER_TEMPEST,'))edit('TEMPEST, ARCHER_PIERCE,','TEMPEST, ARCHER_TEMPEST, ARCHER_PIERCE,')
        edit('RAIN, BRAND, ARCHER_BRAND,','RAIN, ARCHER_RAIN, FIRE_RAIN, BRAND, ARCHER_BRAND,')
        edit('b.cast.fire ? ARCHER_BRAND :','b.cast.cataclysm ? ARCHER_RAIN : b.cast.fire ? ARCHER_BRAND :')
        edit('const ms = b.cast ? poseAt(',`const shotMove=b.cast?.thorns?ARCHER_THORNS:b.cast?.cataclysm?ARCHER_RAIN:b.cast?.flare?ARCHER_BRAND:b.cast?.skyShot?ARCHER_TEMPEST:ARCHER_PIERCE
    const drawMs=shotMove.beats[0].atMs
    const fangAge=(b.cast?.thorns||b.cast?.flare||b.cast?.pierce) && b.drake05 ? Math.max(0,castMs(b.cast,now)) : null
    const ms=fangAge!==null ? Drake.fangPose(fangAge,drawMs,shotMove.durationMs) : b.cast ? poseAt(`)
        edit('now,calm,img.shadow);','now,calm,img.shadow,fangAge===null?null:fangAge/drawMs,b.cast?.thorns?2:!!b.cast?.flare);')
        edit('windSeal(c,','if(cast.thorns) Drake.vineSeal(c,(now-cast.start)*cast.rate,calm,ARCHER_THORNS.beats[0].atMs/1000);else if(cast.cataclysm) Drake.cataclysmSeal(c,(now-cast.start)*cast.rate,calm,ARCHER_RAIN.beats[0].atMs/1000);else if(cast.flare) Drake.flareSeal(c,(now-cast.start)*cast.rate,calm,ARCHER_BRAND.beats[0].atMs/1000);else if(cast.skyShot) Drake.skySeal(c,(now-cast.start)*cast.rate,calm,ARCHER_TEMPEST.beats[0].atMs/1000);else if(body.drake05 && cast.pierce) Drake.fangSeal(c,(now-cast.start)*cast.rate,calm,ARCHER_PIERCE.beats[0].atMs/1000);else windSeal(c,')
        edit('pierce ? ARCHER_PIERCE : volley','pierce ? ARCHER_TEMPEST : volley')
        edit('b.cast.pierce ? ARCHER_PIERCE :','b.cast.pierce ? (b.cast.skyShot ? ARCHER_TEMPEST : ARCHER_PIERCE) :')
        edit('windDraw(c,castMs(b.cast,now)/ARCHER_PIERCE.beats','windDraw(c,castMs(b.cast,now)/ARCHER_TEMPEST.beats')
        edit('local(b,1); thornFlight(c,b.d,now-b.started,calm);','local(b,1); Drake.vineArrow(c,now-b.started,calm);')
        edit('this.thorns.impact(thorns,hitIndex,now);','if(!thorns.vine)this.thorns.impact(thorns,hitIndex,now);')
        edit('this.thorns.draw(c,now,calm);','Drake.forestdraw(c,this.rootFx,monsters,calm);Drake.drawVines(c,this.vineFx,monsters,calm);this.thorns.draw(c,now,calm);')
        edit('local(b,1); fireFlight(c,b.d,now-b.started,calm);','local(b,1); Drake.fireLance(c,b.d,now-b.started,calm);')
        edit('this.fire.impact(targetId,t ? aim(t) : undefined,fire,now,hitIndex>0);','this.fire.impact(targetId,t ? aim(t) : undefined,{...fire,finisher:true},now,true);')
        edit('if (this.fire.active) this.fire.draw','Drake.drawFlare(c,this.flareFx,calm); if (this.fire.active) this.fire.draw')
        edit('drawRain(c,f,now,calm,true)','Drake.cataclysmGround(c,f,now,calm,FIRE_RAIN)')
        edit('drawRain(c,rain,now,calm,false)','{ Drake.cataclysmArrows(c,rain,now,calm,FIRE_RAIN); Drake.cataclysmImpact(c,rain,now,calm,FIRE_RAIN) }')
        // Draw the dragon above the monster labels. Keep the ordinary arrow below them.
        edit('if (!drawWindArrow(c,flight,now,calm))', 'if (!flight.ray.sky && !drawWindArrow(c,flight,now,calm))')
        edit('private bodies =',`scalesFront(c,players,calm){
          if(!this.rootFx.size&&!this.scalesFx.size)return
          c.save();c.scale(1/UNIT,1/UNIT)
          Drake.forestCrest(c,this.rootFx,players,calm)\n          Drake.drawScales(c,this.scalesFx,players,calm)
          c.restore()
        }
        skyFront(c,now,calm){
          if(!this.wind.size && !this.rains.size)return
          c.save();c.scale(1/UNIT,1/UNIT)
          for(const rain of this.rains.values())Drake.cataclysmDragon(c,rain,now,calm,FIRE_RAIN)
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
        edit('!this.thorns.active &&','!this.rootFx.size && !this.vineFx.size && !this.bloodFx.size && !this.flareFx.size && !this.skyBursts.length && !this.fractures.size && !this.thorns.active &&')
        edit('else strike(c,{age:(now-f.at)*1000},calm,zero);\n      c.restore();\n    }','else strike(c,{age:(now-f.at)*1000},calm,zero);\n      c.restore();\n    }\n    Drake.drawFractures(c,this.fractures,position,calm); Drake.skyBursts(c,this.skyBursts,calm); Drake.drawBlood(c,this.bloodFx,position,calm);')
      }
      if(s!==src)return s
    }
  }
}
