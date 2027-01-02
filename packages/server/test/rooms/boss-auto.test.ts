// (G12.35 แชมป์ 31 ธ.ค. 2026) เจ้าของสั่ง: AUTO ต้องตีบอสทุกตัวด้วยสกิลของทุกอาชีพ และตามมอนใหม่เอง
// ไล่จากทะเบียน (FIELD_BOSSES, MAP_LAYOUTS, CLASS_SKILLS) ไม่มีรายชื่อเขียนมือ: เพิ่มบอส มอน แมพ หรืออาชีพแล้ว AUTO ตีไม่ได้ = แดงที่นี่
// แมพที่ปิดอยู่ไม่มีห้องให้ลอง · รันครบทุกแมพด้วยสวิตช์ชุดเดียวกับเกมจริง
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP } from "@upclass/shared";
import { CLASS_SKILLS, SKILL_CLASSES } from "@upclass/shared/data/class-books.ts";
import { BOSS_ARENA, FIELD_BOSSES, bossTypesOf, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { isTownDummy } from "@upclass/shared/data/town-dummy.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bossArena, buildFor } from "./auto-player.ts";
import { bootFreePort } from "./boot-free-port.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const load = (f: string) => import(new URL(`../../../client/src/logic/${f}.ts`, import.meta.url).href) as Promise<any>;
const open = FIELD_BOSSES.filter((b) => b.open && MAP_LAYOUTS[b.mapId]);
let hunt: any, save: any, tree: any;
const noise = console.warn;
before(async () => {
  console.warn = () => {};
  hunt = await load("auto-hunt");
  save = await load("auto-save");
  tree = await load("novice-tree");
});
after(() => { console.warn = noise; });

test("ทุกแมพที่เปิด: มอนทุกชนิดที่เกิดในห้องจริงและบอสของแมพ AUTO ตีเองตั้งแต่ยังไม่ตั้งอะไร", async () => {
  const services = createDurableServices(":memory:", { sqlite: { checkpointWorker: false } } as never) as any;
  const server = await bootFreePort(createServer(services));
  const clock = { t: 1_000_000 };
  let maps = 0;
  try {
    for (const map of Object.values(MAP_LAYOUTS)) {
      const name = map.id === TOWN_MAP_ID ? undefined : roomForMap(map.id);
      if (!name) continue;
      configureFieldRoom({ manualClock: clock, arrivalGuardMs: 0, ...(map.id === FIRST_MAP.id && { questLevelBands: true }) });
      const room = (await server.createRoom(name, {})) as any;
      const types = new Set<string>(bossTypesOf(map.id));
      for (const m of room.state.monsters.values()) if (!isTownDummy(m)) types.add(m.typeId);
      if (!types.size) continue;
      maps++;
      // บอสที่ห้องนี้เรียกออกมา ต้องอยู่ในทะเบียนของแมพนี้ (และกลับกัน)
      assert.deepEqual([room.oak, room.mini].filter(Boolean).map(cal => cal.boss.type.typeId), bossTypesOf(map.id), `${map.id}: บอสของห้องกับทะเบียน`);
      const store = { length: 0, key: () => null, getItem: () => null, setItem() {} };
      const { config } = save.loadAuto(store, "x", map.id, [...types], FIRST_MAP.id);
      for (const typeId of types) {
        const mob = { id: "m", typeId, x: 1100, y: 1000, hp: 100, maxHp: 100, mode: "idle" };
        const order = hunt.huntOrder({ me: { x: 1000, y: 1000 }, anchor: { x: 1000, y: 1000 }, config, mage: false, mobs: [mob], drops: [], ready: [], avoid: () => false, clear: () => true });
        assert.equal(order.kind, "attack", `${map.id}: AUTO ไม่ตี ${typeId}`);
      }
    }
    assert.ok(maps > 0);
  } finally {
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
    resetFieldRoomConfig();
  }
});

for (const boss of open) {
  const id = boss.type.typeId, level = boss.type.level!;
  for (const job of SKILL_CLASSES) {
    test(`${id}: AUTO ของ ${job} เลเวล ${level} ตีบอสด้วยทุกท่าที่เรียน ไม่ยืนค้าง`, async () => {
      const a = await bossArena(boss);
      try {
        const p = await a.add(buildFor(job, level), "Auto" + job);
        // G6.194 ท่ารากแยกปฐพีอาจล้มผู้เล่นในฮิตเดียว ให้มีช่วงทดสอบกินยาก่อนเข้าปะทะ
        if(id==="guardian-hollowwood")p.rt().state.hp=Math.round(p.rt().state.maxHp*.4);
        p.start();
        assert.ok(p.auto.active, [...p.log.notes].join(" / "));
        // A mini-boss can die and leave the room during this sample. Keep its original brain.
        const opponent=a.boss()!;
        await a.run(40_000);
        const attacks = p.actives.filter((s) => hunt.isHuntSkill(s) && !hunt.isAutoBuff(s));
        const said = JSON.stringify(p.log);
        assert.ok(p.log.damage > opponent.state.maxHp * 0.02, "ตีบอสเข้า " + said);
        assert.ok(attacks.length > 0);
        for (const s of attacks) assert.ok(p.log.atBoss[tree.skillMoveOf(s)], `ไม่ได้ใช้ ${s} ` + said);
        assert.ok(p.log.idleMax < 2_500, "ยืนนิ่ง " + said);
        assert.ok(p.log.walkMax < 2 * BOSS_ARENA, "เดินวนไม่ได้ตี " + said);
        assert.ok(Object.values(p.log.rejected).every((n) => n < 10), "กดท่าที่ห้องไม่รับซ้ำ " + said);
        assert.ok(p.log.potions[ITEM.hpPotionM]! > 0, "กินยาตามเส้นที่ตั้ง " + said);
      } finally {
        await a.close();
      }
    });
  }

  // บอสพุ่งไปได้ถึงขอบลาน ห้องไม่นับดาเมจจากนอกลาน และบอสคืนเลือดเต็มเมื่อไม่มีใครสู้อยู่ในลาน 20 วินาที
  test(`${id}: บอสอยู่ชิดขอบลานและเราอยู่นอกลาน AUTO ของทุกอาชีพกลับเข้าลานแล้วตีเข้า`, async () => {
    for (const job of SKILL_CLASSES) {
      const a = await bossArena(boss, { others: false });
      try {
        const { home } = a.boss()!, world = (a.room as any).cfg.collision;
        const free = (p: { x: number; y: number }) => p.x > 60 && p.y > 60 && p.x < world.width - 60 && p.y < world.height - 60 && !isBlocked(world, p.x, p.y, 40);
        const at = (r: number, k: number) => ({ x: home.x + r * Math.cos(k * Math.PI / 24), y: home.y + r * Math.sin(k * Math.PI / 24) });
        const k = Array.from({ length: 48 }, (_, i) => i).find((i) => [680, 720, 760, 800, 860].every((r) => free(at(r, i))));
        assert.ok(k !== undefined, "ไม่มีที่ว่างที่ขอบลาน");
        const p = await a.add(buildFor(job, level), "AutoEdge", at(300, k));
        p.start();
        for (let i = 0; i < 40 && !p.log.damage; i++) await a.run(500);
        assert.ok(p.log.damage > 0, `${job}: เปิดบอส`);
        const before = p.log.damage, me = p.rt().state, b = a.boss()!.state;
        Object.assign(b, { ...at(770, k) });
        Object.assign(me, { ...at(860, k), hp: me.maxHp });
        // ดูทุกครึ่งวินาที: ท่าพุ่งของนักรบพาทะลุบอสออกนอกลานได้ชั่วครู่แล้วเดินกลับเอง จึงไม่ดูแค่จังหวะสุดท้าย (G2.29)
        const inside: boolean[] = [];
        for (let i = 0; i < 24; i++) { me.hp = me.maxHp; await a.run(500); inside.push(Math.hypot(me.x - home.x, me.y - home.y) <= BOSS_ARENA); }
        assert.ok(inside.slice(0, 6).includes(true), `${job}: ไม่กลับเข้าลานใน 3 วินาที`);
        assert.ok(inside.filter(Boolean).length >= 18, `${job}: อยู่นอกลานนาน ${inside.map(Number).join("")}`);
        assert.ok(p.log.damage > before, `${job}: ตีไม่เข้า`);
      } finally {
        await a.close();
      }
    }
  });

  for(const site of (boss.everyMs ? boss.homes.map((_,i)=>i) : [0]))
  test(`${id}: Cleric รักษาเพื่อนในปาร์ตี้ระหว่าง AUTO และได้นับเป็นส่วนร่วม (ลาน ${site+1})`, async () => {
    const a = await bossArena(boss,{site});
    try {
      const cleric = buildFor("cleric", level);
      cleric.skills = { ...cleric.skills, "cleric.blessing": Math.max(1, cleric.skills["cleric.blessing"] ?? 0) };
      const healer = await a.add(cleric, "AutoHeal"), fighter = await a.add(buildFor("warrior", level), "AutoFight");
      await a.party();
      healer.start();
      fighter.start();
      if(boss.everyMs){
        // G6.197 เริ่มวัดการฮีลเมื่อทั้งคู่เข้าต่อสู้ ก่อนบอสรองล้มหรือฝ่ายใดเสียชีวิต
        const ready=()=>fighter.log.damage && healer.log.damage && healer.auto.active && fighter.auto.active;
        for(let i=0;i<80 && !ready();i++)await a.run(250);
        assert.ok(ready());
      }else await a.run(20_000);
      // เพื่อนเลือดต่ำ ไม่มียา: คนรักษาต้องร่ายให้เอง
      a.keepOn = false;
      for (let i = 0; i < 40 && !(healer.log.healsOnFriend && a.boss()!.healedBy.get(healer.playerId)! > 0); i++) {
        fighter.setBag([]);
        const s = fighter.rt().state;
        if (s.hp > 0) s.hp = Math.round(s.maxHp * 0.4);
        healer.rt().state.hp = healer.rt().state.maxHp;
        await a.run(1_000);
      }
      assert.ok(healer.log.healsOnFriend > 0, JSON.stringify(healer.log));
      assert.ok(a.boss()!.healedBy.get(healer.playerId)! > 0);
      assert.ok(healer.log.damage > 0, "ยังตีบอสด้วย");
    } finally {
      await a.close();
    }
  });

  for (const site of (id==="amber-cobra"||id==="crystal-geode"||id==="pollen-lotus"?boss.homes.map((_,i)=>i):[undefined]))
  for (const job of ["warrior", "archer"] as const)
  test(`${id}: กระเป๋าเต็มระหว่างสู้ AUTO ของ ${job} พาเดินออกจากลานก่อนแล้วหยุด${site===undefined?"":" (ลาน "+(site+1)+")"}`, async () => {
    const a = await bossArena(boss,site===undefined?{}:{site});
    try {
      const p = await a.add(buildFor(job, level), "AutoBag");
      p.start();
      // เลือดเต็มตลอด: เทสต์นี้ดูการเดินออก ไม่ใช่การรอด
      for (let i = 0; i < 15; i++) { p.rt().state.hp = p.rt().state.maxHp; await a.run(1_000); }
      assert.ok(p.auto.active, JSON.stringify(p.log));
      assert.ok(p.log.damage > 0);
      a.keepOn = false;
      const far = () => Math.hypot(p.rt().state.x - a.boss()!.home.x, p.rt().state.y - a.boss()!.home.y);
      for (let i = 0; i < 40 && p.auto.active; i++) {
        p.setBag([{ stackId: "x", itemTypeId: ITEM.hpPotionM, qty: 5_000 }]);
        p.rt().state.hp = p.rt().state.maxHp;
        await a.run(1_000);
      }
      assert.equal(p.auto.active, false, "หยุดเอง");
      assert.ok(far() > BOSS_ARENA, `หยุดห่างกลางลาน ${Math.round(far())} ` + JSON.stringify([[...p.log.notes], p.log.downs, a.clock.t - a.t0, p.rt().state.hp]));
    } finally {
      await a.close();
    }
  });
}

// (G12.35 + G12.37) ลานบอสที่กินถึงประตูย้ายแมพ: บอสที่ยืนในวงประตูไม่ใช่เป้า แต่ถ้าตีเรา (เอาติ๊กออก) ยังต้องเดินหนี
for (const boss of open) {
  const near = boss.homes.flatMap((home) => (MAP_LAYOUTS[boss.mapId]!.links ?? []).filter((l) => l.to && Math.hypot(l.x - home.x, l.y - home.y) < BOSS_ARENA).map((gate) => ({ home, gate })))[0];
  if (!near) continue;
  test(`${boss.type.typeId}: เอาติ๊กออกแล้วบอสตีจากในวงประตู AUTO เดินออกจากลาน ไม่เข้าประตู`, async () => {
    const a = await bossArena(boss, { others: false });
    try {
      const level = boss.type.level ?? 10, { home, gate } = near, p = await a.add(buildFor("warrior", level), "AutoGate", { x: gate.x + (home.x - gate.x) * 0.6, y: gate.y + (home.y - gate.y) * 0.6 });
      p.start();
      const c = p.auto.config;
      p.auto.config = { ...c, targets: c.targets.filter((t: string) => t !== boss.type.typeId) };
      const far = () => Math.hypot(p.rt().state.x - home.x, p.rt().state.y - home.y);
      assert.ok(far() < BOSS_ARENA);
      for (let i = 0; i < 240 && far() <= BOSS_ARENA; i++) {
        const b = a.boss()!.state;
        b.x = gate.x; b.y = gate.y;
        p.struck(boss.type.typeId);
        p.rt().state.hp = p.rt().state.maxHp;
        await a.run(100);
        assert.ok(Math.hypot(p.rt().state.x - gate.x, p.rt().state.y - gate.y) > gate.radius, "ไม่เดินเข้าประตู");
      }
      assert.ok(far() > BOSS_ARENA, `ยังอยู่ในลาน ${Math.round(far())}`);
      assert.ok(p.auto.active, "AUTO ยังล่าต่อ");
    } finally {
      await a.close();
    }
  });
}

test("ทุกบอสที่ตั้งธงไว้มีอยู่ในทะเบียน และทุกอาชีพมีสมุดสกิล", () => {
  assert.ok(open.length > 0 && open.every((b) => isFieldBoss(b.type.typeId)));
  for (const job of SKILL_CLASSES) assert.ok(CLASS_SKILLS[job].book.size > 0);
});
