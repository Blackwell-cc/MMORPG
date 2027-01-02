import {LOTUS_OPEN} from "@upclass/shared/data/pollen-lotus.ts";
import {GEODE_OPEN} from "@upclass/shared/data/crystal-geode.ts";
import {COBRA_OPEN} from "@upclass/shared/data/amber-cobra.ts";
import {MARSHAL_OPEN} from "@upclass/shared/data/mill-marshal.ts";
import {BELL_OPEN} from "@upclass/shared/data/bell-bison.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {FIELD_BOSSES,BOSS_ARENA} from "@upclass/shared/data/field-bosses.ts";
import {SLIME_LEAF} from "@upclass/shared/data/slime.ts";
import {SURVEY_POINTS} from "@upclass/shared/data/survey.ts";
import {MAP_LAYOUTS} from "@upclass/shared/data/maps.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {reachFrom,canopyOf} from "@upclass/shared/data/field-crowd.ts";
import {FARM_BASE_RULES} from "@upclass/shared/data/farm-crowd.ts";
import {distance} from "@upclass/shared/rules/geometry.ts";
import {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import {createDurableServices} from "../../src/persistence/index.ts";
import {calendarFor,lotusFor,geodeFor,cobraFor,marshalFor,bellFor,glasswingFor,dewdropFor,twinpineFor,bastionFor} from "../../src/rooms/oakheart.ts";

for(const factory of [dewdropFor,glasswingFor,twinpineFor,bastionFor,...(BELL_OPEN?[bellFor]:[]),...(MARSHAL_OPEN?[marshalFor]:[]),...(COBRA_OPEN?[cobraFor]:[]),...(GEODE_OPEN?[geodeFor]:[]),...(LOTUS_OPEN?[lotusFor]:[])]){
  const calendar=factory({save:{}});
  test(calendar.boss.type.name+" • reachable hidden sites, no gate camping, no consecutive repeats",{skip:!MAP_LAYOUTS[calendar.boss.mapId]},()=>{ // แมพเปิดด้วยสวิตช์
    const map=MAP_LAYOUTS[calendar.boss.mapId]!;
    const collision=compileCollision(map),reachable=reachFrom(collision,map.spawn);
    const covered=canopyOf(map,FARM_BASE_RULES);
    const sites=calendar.homes;
    // The smaller Watchtower map has three clearings outside the protected quest areas.
    const tower=calendar.bastion;
    // The Stairs have gates on every side once all their neighbours are open.
    const gateGap=tower||calendar.pine||calendar.marshal||calendar.geode?BOSS_ARENA:1100;
    assert.equal(sites.length,tower?3:5);
    for(const [i,p] of sites.entries()){
      assert.ok(reachable(p.x,p.y) && !covered(p) && !isBlocked(collision,p.x,p.y,tower?150:205));
      assert.ok(distance(p,map.spawn)>950);
      assert.ok(SURVEY_POINTS.every(q=>q.mapId!==map.id || distance(p,q)>BOSS_ARENA));
      for(const gate of map.links??[]){
        assert.ok(distance(p,gate)>gateGap && (!gate.arrive || distance(p,gate.arrive)>gateGap));
      }
      for(const b of FIELD_BOSSES.filter(b=>b.mapId===map.id && !b.everyMs)){
        assert.ok(b.homes.every(h=>distance(h,p)>2*BOSS_ARENA));
      }
      const c=factory({save:{}});
      c.tickHourly(0,()=>(i+.5)/sites.length);
      assert.equal(c.data.visit?.site,i);
      c.finish(100);
      c.tickHourly(3600100,()=>0);
      assert.notEqual(c.data.visit?.site,i);
    }
    calendar.tickHourly(0,()=>0,[sites[0]!]);
    assert.notEqual(calendar.data.visit?.site,0);
  });
}

test("Independent hourly clocks survive SQLite restart, even while the Queen is active",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"secret-boss-"));
  const open=()=>createDurableServices(join(dir,"world.sqlite"),{sqlite:{checkpointWorker:false}});
  let services=open();
  try{
    const now=1800000000000, hour=3600000;
    const queen=calendarFor(services,false,true);
    assert.ok(queen.defeat(now,"stairs",()=>0));
    const id=queen.data.visit!.id;
    const factories=[dewdropFor,glasswingFor,twinpineFor,bastionFor,...(BELL_OPEN?[bellFor]:[]),...(MARSHAL_OPEN?[marshalFor]:[]),...(COBRA_OPEN?[cobraFor]:[]),...(GEODE_OPEN?[geodeFor]:[]),...(LOTUS_OPEN?[lotusFor]:[])];
    for(const [i,f] of factories.entries()){
      const c=f(services);
      c.tickHourly(now,()=>.99);
      c.finish(now+1000+i);
      assert.equal(c.data.next,now+1000+i+hour);
    }
    calendarFor(services).finish(now);
    await services.save.close();
    services=open();
    assert.equal(calendarFor(services,false,true).data.visit?.id,id);
    const active=factories.map((f,i)=>{
      const c=f(services),due=now+1000+i+hour;
      assert.equal(c.data.lastSite,c.homes.length-1);
      c.tickHourly(due-1);
      assert.equal(Boolean(c.data.visit),false);
      c.tickHourly(due,()=>.99);
      assert.equal(c.data.visit?.site,c.homes.length-2);
      return c.data.visit;
    });
    await services.save.close();
    services=open();
    // (G6.200) รุ่นก่อนหน้าอ่าน site ตรง ๆ และมีจุดเดียว: เซฟต้องเป็น 0 เสมอ จุดจริงอยู่ใน spot
    for(const [i,f] of factories.entries()){
      const pick=[dewdropFor,glasswingFor,twinpineFor,bastionFor,bellFor,marshalFor,cobraFor,geodeFor,lotusFor].map(fn=>fn===f);
      const raw=services.oak!.read(false,false,false,...pick)!.visit!;
      assert.equal(raw.site,0);
      assert.equal(raw.spot,f({save:{}}).homes.length-2);
    }
    for(const [i,f] of factories.entries()){
      const c=f(services);
      c.tickHourly(now+3*hour,()=>0);
      assert.deepEqual(c.data.visit,active[i]);
    }
  }finally{await services.save.close();rmSync(dir,{recursive:true,force:true});}
});

// (G6.198 เจ้าของเลือก 1 ม.ค. 2027) บอสรองรายชั่วโมง ×1.5 · บอสใหญ่และมอนทั่วไปเท่าเลขในท่า
test("Hourly mini bosses hit harder once before defense, big bosses and normal mobs unchanged",()=>{
  const stop=new Error("reached defense");
  assert.deepEqual(FIELD_BOSSES.filter(b=>b.everyMs).map(b=>[b.type.typeId,b.hitPct]),[["meadow-dewdrop",150],["hollow-glasswing",150],["stairs-twinpine",150],["tower-bastion",150],["camp-bell",125],["mill-marshal",150],["amber-cobra",125],["crystal-geode",125],["pollen-lotus",150]]);
  for(const [def,want] of [[SLIME_LEAF,31],...FIELD_BOSSES.map(b=>[b.type,b.everyMs?31*b.hitPct!/100:31])] as [typeof SLIME_LEAF,number][]){
    let raw=0;
    const room={evades:()=>false,defend:(_:unknown,n:number)=>{raw=n;throw stop;}};
    const hit=Reflect.get(FieldRoom.prototype,"hitPlayer");
    assert.throws(()=>hit.call(room,"p",{state:{hp:200}},{},31,{x:0,y:0},def.codexKey,{def}),e=>e===stop);
    assert.equal(raw,want,def.typeId);
  }
});
