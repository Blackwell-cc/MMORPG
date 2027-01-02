// (G6.155 แชมป์ 31 ธ.ค. 2026) ลูกหลง: ล่ามอนทั่วไปข้างบอสแล้วท่าวงกว้างแตะบอส ต้องไม่ถูกลากเข้าศึก
// ไล่ทุกบอสที่เปิด ทุกอาชีพ ทุกท่าจากทะเบียน (FIELD_BOSSES, SKILL_CLASSES) ไม่มีรายชื่อเขียนมือ
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { C2S } from "@upclass/shared";
import { CLASS_SKILLS, SKILL_CLASSES } from "@upclass/shared/data/class-books.ts";
import { BOSS_ARENA, FIELD_BOSSES, GUARDIAN_FIELD, OAK_FIELD, type FieldBossDef } from "@upclass/shared/data/field-bosses.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { WEST_OPEN, HOLLOWWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { bossArena, buildFor, type Arena, type Person } from "./auto-player.ts";
import { newRequestId } from "./helpers.ts";
import { order as soulState } from "../../src/rooms/soul/index.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapOpen = (b: FieldBossDef) => b.mapId === OAK_FIELD.mapId || (b.mapId === GUARDIAN_FIELD.mapId ? HOLLOWWOOD_OPEN : WEST_OPEN);
const open = FIELD_BOSSES.filter((b) => b.open && MAP_LAYOUTS[b.mapId] && mapOpen(b));
const load = (f: string) => import(new URL(`../../../client/src/logic/${f}.ts`, import.meta.url).href) as Promise<any>;
let hunt: any, tree: any;
const noise = console.warn;
before(async () => { console.warn = () => {}; hunt = await load("auto-hunt"); tree = await load("novice-tree"); });
after(() => { console.warn = noise; });

/** (G6.230) ท่ากดใช้ที่ไม่มีดาเมจตรงตอนร่าย: ทหารกระดูกตีเอง · โล่กระดูกตีตอนแตก → ตรวจเป็นท่ารอบตัว */
const NO_DIRECT = new Set(["soul.keeper", "soul.ward"]);

type Aim = "boss" | "mob" | "ground-boss" | "self";

/** ลานที่มีบอสกับมอนธรรมดา 1 ตัวยืนติดบอส · สั่งท่าทีละครั้งแล้วดูว่าใครโดน */
async function stage(def: FieldBossDef) {
  const a = await bossArena(def);
  const room = a.room as any, boss = a.boss()!, world = room.cfg.collision;
  const mob = [...room.monsterBrains.values()].find((m: any) => m !== boss && !m.def.boss && m.alive)!;
  for (const [id, m] of [...room.monsterBrains]) if (m !== boss && m !== mob) { room.monsterBrains.delete(id); room.state.monsters.delete(id); }
  mob.state.maxHp = mob.state.hp = 1e9; // ตัวที่ล่าต้องอยู่ครบทุกท่า
  const home = { ...boss.home }, R = boss.def.bodyRadius;
  const at = (r: number, k: number) => ({ x: home.x + r * Math.cos(k * Math.PI / 12), y: home.y + r * Math.sin(k * Math.PI / 12) });
  const k = Array.from({ length: 24 }, (_, i) => i).find((i) => [R + 14, R + 60, R + 110].every((r) => !isBlocked(world, at(r, i).x, at(r, i).y, 26)) && lineOfSight(world, at(R + 110, i), home));
  assert.ok(k !== undefined, "ที่ว่างข้างบอส");
  const spot = { mob: at(R + 14, k), me: at(R + 60, k), far: at(R + 14, k + 12), near: at(R + 22, k) };
  const hits: { id: string; damage: number }[] = [];
  const send = room.sendMonsterHit.bind(room);
  room.sendMonsterHit = (rt: any, m: any, hit: any, ...rest: any[]) => { hits.push({ id: m.id, damage: hit.damage }); return send(rt, m, hit, ...rest); };
  const paid: string[] = [];
  const grant = room.grantKillExp.bind(room);
  room.grantKillExp = (rt: any, id: string, ...rest: any[]) => { if (id === boss.id) paid.push(rt.playerId); return grant(rt, id, ...rest); };

  const cast = async (p: Person, skill: string | undefined, aim: Aim, opt: { me?: { x: number; y: number }; mob?: { x: number; y: number }; ms?: number } = {}) => {
    const rt = p.rt(), me = opt.me ?? spot.me, m = opt.mob ?? spot.mob;
    room.pendingHits = room.pendingHits.filter((h: any) => h.sessionId !== p.sid);
    Object.assign(rt, { actionEndsAt: 0, buffered: null, thrust: null });
    rt.skillReadyAt.clear();
    if (p.job === "soul-binder") Object.assign(soulState(rt), { souls: 10, ready: {}, events: [], units: [] }); // ฉากนี้ดูแค่ว่าโดนใคร
    rt.growth.mp = 9_999;
    Object.assign(rt.state, { ...me, hp: rt.state.maxHp });
    assert.ok(mob.alive);
    const hold = () => { Object.assign(mob.state, { ...m, hp: mob.state.maxHp, stunUntil: a.clock.t + 500 }); if (boss.alive) Object.assign(boss.state, { ...home, stunUntil: a.clock.t + 500 }); rt.state.hp = rt.state.maxHp; };
    hold();
    const point = aim === "boss" || aim === "ground-boss" ? home : aim === "mob" ? m : me;
    const from = hits.length;
    room.messages[C2S.attack](room.clients.getById(p.sid), {
      requestId: newRequestId("stray"), kind: skill ? "skill" : "basic", ...(skill && { skillId: tree.skillMoveOf(skill) }),
      aimX: Math.round(point.x), aimY: Math.round(point.y), ...(aim === "boss" ? { targetId: boss.id } : aim === "mob" ? { targetId: mob.id } : {}),
    });
    for (let t = 0; t < (opt.ms ?? (p.job === "cleric" ? 7_500 : 3_600)); t += 50) { hold(); room.advance(50); }
    await new Promise((r) => setImmediate(r));
    const mine = hits.slice(from);
    return { boss: mine.filter((h) => h.id === boss.id), mob: mine.filter((h) => h.id === mob.id) };
  };
  const calm = () => ({ hp: boss.state.hp, shield: boss.state.shield, mode: boss.state.mode, target: (boss as any).targetSession, dealt: [...boss.damageBy], fighters: [...boss.fighterIds()], meant: [...boss.meant] });
  /** ท่าที่ทำดาเมจ และตีปกติ (undefined) */
  const attacks = (p: Person): (string | undefined)[] => [undefined, ...p.actives.filter((s) => hunt.isHuntSkill(s) && !hunt.isAutoBuff(s) && !NO_DIRECT.has(s))];
  /** ท่าที่เหลือ: บัฟ รักษา และท่ารอบตัว (ไม่มีเป้า เล็งที่ตัวเอง) */
  const selfCasts = (p: Person): string[] => p.actives.filter((s) => !attacks(p).includes(s));
  return { a, room, boss, mob, home, spot, cast, calm, attacks, selfCasts, hits, paid };
}
const using = async (def: FieldBossDef, run: (s: Awaited<ReturnType<typeof stage>>) => Promise<void>) => {
  const s = await stage(def);
  try { await run(s); } finally { await s.a.close(); }
};
/** ผู้เล่นเลเวลเท่าบอสที่มีสกิลครบทุกอย่างเต็มระดับ (เวทขั้นสูงมีด่านแต้ม) */
const add = (a: Arena, job: NoviceClass, name: string) => {
  const build = buildFor(job, a.bossDef.type.level!);
  build.skills = Object.fromEntries([...CLASS_SKILLS[job].book.values()].map((d) => [d.id, d.maxRank]));
  return a.add(build, name);
};

for (const def of open) for (const job of SKILL_CLASSES) {
  test(`${def.type.typeId}: ${job} ล่ามอนข้างบอส ทุกท่าไม่แตะบอส จนกว่าจะตั้งใจตี`, async () => {
    await using(def, async ({ a, boss, spot, cast, calm, attacks, selfCasts }) => {
      const p = await add(a, job, "Stray" + job), other = await add(a, "warrior", "Fighter");
      const list = attacks(p), around = selfCasts(p);
      const book = [...CLASS_SKILLS[job].book.values()].filter((d) => d.kind !== "passive").map((d) => d.id);
      assert.deepEqual([...list.filter((s) => s), ...around].sort(), book.sort(), "ลองครบทุกท่าของอาชีพ");
      // บอสพักอยู่: ลูกหลงไม่ปลุก · แล้วมีคนอื่นสู้อยู่: ลูกหลงไม่ลากเข้าศึก
      for (const fight of [false, true]) {
        if (fight) boss.onDamaged(other.playerId, other.sid, 1);
        const was = calm();
        for (const skill of list) {
          const got = await cast(p, skill, "mob");
          assert.deepEqual(got.boss, [], `${skill ?? "ตีปกติ"}: ลูกหลงโดนบอส`);
          assert.ok(got.mob.some((h) => h.damage > 0), `${skill ?? "ตีปกติ"}: มอนที่ล่าต้องโดนตามเดิม`);
          assert.deepEqual({ ...calm(), mode: was.mode }, was, `${skill ?? "ตีปกติ"}: บอสเปลี่ยน`);
        }
        for (const skill of around) {
          assert.deepEqual((await cast(p, skill, "self")).boss, [], `${skill}: ลูกหลงโดนบอส`);
          assert.deepEqual({ ...calm(), mode: was.mode }, was, `${skill}: บอสเปลี่ยน`);
        }
      }
      // ตั้งใจตี: ทุกท่าตีบอสเข้า แม้เป็นท่าแรกของศึก
      for (const skill of list) {
        boss.damageBy.delete(p.playerId);
        boss.meant.delete(p.playerId);
        boss.state.hp = boss.state.maxHp;
        const got = await cast(p, skill, "boss", { me: spot.near, mob: spot.far }); // ชิดบอส มอนไม่บังลูกธนู
        assert.ok(got.boss.some((h) => h.damage > 0), `${skill ?? "ตีปกติ"}: ตั้งใจตีแล้วไม่เข้า`);
        assert.ok(boss.meant.has(p.playerId) && boss.damageBy.get(p.playerId)! > 0);
      }
      // อยู่ในศึกแล้ว: ท่าวงกว้างใส่มอนข้าง ๆ โดนบอสด้วยเหมือนเดิม (ยืนยันว่ารอบแรกอยู่ในระยะโดนจริง)
      const wide: string[] = [];
      for (const skill of list) {
        boss.state.hp = boss.state.maxHp;
        if ((await cast(p, skill, "mob")).boss.some((h) => h.damage > 0)) wide.push(skill ?? "basic");
      }
      for (const skill of around) if ((await cast(p, skill, "self")).boss.some((h) => h.damage > 0)) wide.push(skill);
      if (process.env.STRAY_LIST) console.log("WIDE", def.type.typeId, job, wide.join(" "));
      assert.ok(wide.length > 0, "ไม่มีท่าไหนแตะบอสเลย ฉากนี้ไม่ได้ทดสอบลูกหลง");
    });
  });
}

test("ท่าที่ไม่มีเป้า: สกิลเล็งบนตัวบอส = ตั้งใจตี · ท่ารอบตัว เล็งที่อื่น หรือตีปกติ = ลูกหลง", async () => {
  const seen: string[] = [];
  for (const job of SKILL_CLASSES) await using(open[0]!, async ({ a, boss, spot, cast, attacks, selfCasts }) => {
    const p = await add(a, job, "G" + job);
    for (const skill of [...attacks(p), ...selfCasts(p)]) {
      const away = await cast(p, skill, "self");
      assert.deepEqual(away.boss, [], `${skill ?? "ตีปกติ"}: ไม่ได้เล็งบอส`);
      assert.equal(boss.fighterIds().size, 0);
      const aimed = await cast(p, skill, "ground-boss", { mob: spot.far }); // มอนอยู่หลังบอส ไม่บังลูก
      if (aimed.boss.some((h) => h.damage > 0)) seen.push(`${job}:${skill ?? "basic"}`);
      boss.damageBy.clear();
      boss.meant.clear();
      boss.state.hp = boss.state.maxHp;
    }
  });
  if (process.env.STRAY_LIST) console.log("GROUND", seen.join(" "));
  for (const want of ["warrior:warrior.thrust", "warrior:warrior.cleave", "assassin:assassin.mist"]) assert.ok(seen.includes(want), `${want} · ${seen}`);
  assert.deepEqual(seen.filter((s) => s.endsWith(":basic")), []);
});

test("ลูกหลงไม่กินลูกธนู: บอสขวางหน้ามอนที่ล็อกไว้ ธนูผ่านไปโดนมอน", async () => {
  await using(open[0]!, async ({ a, home, spot, cast }) => {
    const p = await add(a, "archer", "Arrow");
    const back = { x: 2 * home.x - spot.me.x, y: 2 * home.y - spot.me.y };
    assert.ok(lineOfSight((a.room as any).cfg.sight, back, spot.mob));
    const got = await cast(p, undefined, "mob", { me: back });
    assert.deepEqual(got.boss, []);
    assert.ok(got.mob.some((h) => h.damage > 0));
  });
});

test("Soul Binder: ตีบอสครบสามจังหวะได้วิญญาณ 1 ดวง ไม่ถี่กว่า 4 วินาที (G5.252) · ทหารกระดูกตีบอสเฉพาะที่ตั้งใจตีแล้ว", async () => {
  await using(open[0]!, async ({ a, room, boss, mob, home, spot, cast, hits }) => {
    const p = await add(a, "soul-binder", "Lantern"), rt = p.rt(), o = soulState(rt);
    await cast(p, "soul.keeper", "self");
    assert.equal(o.units.length, 1);
    assert.equal(hits.some((h) => h.id === boss.id), false, "ยังไม่ตั้งใจตี ทหารไม่แตะบอส");
    Object.assign(o, { souls: 0 });
    const gains: number[] = [];
    let last = 0;
    for (let t = 0; t < 15_000; t += 50) {
      Object.assign(boss.state, { ...home, hp: boss.state.maxHp, stunUntil: a.clock.t + 500 });
      Object.assign(mob.state, { ...spot.far, hp: mob.state.maxHp, stunUntil: a.clock.t + 500 });
      Object.assign(rt.state, { ...spot.near, hp: rt.state.maxHp });
      if (a.clock.t >= rt.actionEndsAt) room.messages[C2S.attack](room.clients.getById(p.sid), { requestId: newRequestId("combo"), kind: "basic", targetId: boss.id, aimX: Math.round(home.x), aimY: Math.round(home.y) });
      room.advance(50);
      if (o.souls > last) gains.push(a.clock.t);
      last = o.souls;
    }
    assert.ok(gains.length === 3 || gains.length === 4, `${gains.length} ดวงใน 15 วิ`);
    gains.slice(1).forEach((t, i) => assert.ok(t - gains[i]! >= 4000, "ถี่เกินไป"));
  });
});

test("ออกจากลานหรือบอสรีเซ็ต: กลับมาต้องตั้งใจตีใหม่ · ส่วนร่วมที่ทำไว้ก่อนออกยังอยู่", async () => {
  await using(open[0]!, async ({ a, room, boss, home, cast, attacks }) => {
    const p = await add(a, "warrior", "Leaver");
    let wide: string | undefined;
    await cast(p, undefined, "boss");
    const dealt = boss.damageBy.get(p.playerId)!;
    assert.ok(dealt > 0);
    for (const s of attacks(p)) if (s && !wide && (await cast(p, s, "mob")).boss.length > 0) wide = s;
    assert.ok(wide, "ในศึกแล้วนับ");
    const sum = boss.damageBy.get(p.playerId)!;
    Object.assign(p.rt().state, { x: home.x + BOSS_ARENA + 40, y: home.y });
    room.advance(50);
    assert.equal(boss.meant.size, 0);
    assert.deepEqual((await cast(p, wide, "mob")).boss, [], "เดินกลับมาแล้วเป็นลูกหลง");
    assert.equal(boss.damageBy.get(p.playerId), sum, "ส่วนร่วมเดิมไม่หาย");
    await cast(p, undefined, "boss");
    assert.ok(boss.meant.has(p.playerId));
    (boss as any).resetArena();
    assert.equal(boss.meant.size, 0);
    assert.deepEqual((await cast(p, wide, "mob")).boss, [], "หลังรีเซ็ต");
    assert.equal(boss.fighterIds().size, 0);
  });
});

test("ปาร์ตี้: เพื่อนสู้บอสอยู่ ลูกหลงของเราไม่นับและไม่ได้รางวัล · รักษาเพื่อนยังนับตามเดิม", async () => {
  await using(open[0]!, async ({ a, room, boss, home, spot, cast, attacks, paid }) => {
    const level = a.bossDef.type.level!, build = buildFor("cleric", level);
    build.skills = { ...build.skills, "cleric.blessing": Math.max(1, build.skills["cleric.blessing"] ?? 0) };
    const fighter = await add(a, "warrior", "Fighter"), hunter = await add(a, "mage", "Hunter"), healer = await a.add(build, "Healer");
    await a.party();
    await cast(fighter, undefined, "boss");
    for (const skill of attacks(hunter)) await cast(hunter, skill, "mob");
    assert.deepEqual([...boss.fighterIds()], [fighter.playerId]);
    const f = fighter.rt().state, h = healer.rt();
    Object.assign(f, { ...spot.me, hp: Math.round(f.maxHp / 2) });
    Object.assign(h.state, { x: spot.me.x + 20, y: spot.me.y });
    h.growth.mp = 999;
    room.messages[C2S.attack](room.clients.getById(healer.sid), { requestId: newRequestId("heal"), kind: "skill", skillId: "cleric.blessing", targetId: fighter.sid, aimX: Math.round(f.x), aimY: Math.round(f.y) });
    for (let t = 0; t < 1_500; t += 50) { boss.state.stunUntil = a.clock.t + 500; room.advance(50); }
    assert.ok(boss.healedBy.get(healer.playerId)! > 0, "รักษาเพื่อนนับเป็นส่วนร่วม");
    // คนรักษาอยู่ในศึกแล้ว แต่ลูกหลงของเขาไม่กลายเป็นดาเมจ
    await cast(healer, undefined, "mob");
    assert.equal(boss.damageBy.has(healer.playerId), false);
    boss.healedBy.set(healer.playerId, boss.state.maxHp);
    boss.state.shield = 0;
    boss.state.hp = 1;
    for (const p of [hunter, healer]) Object.assign(p.rt().state, { ...home, hp: p.rt().state.maxHp });
    await cast(fighter, undefined, "boss");
    assert.equal(boss.alive, false);
    assert.deepEqual([...paid].sort(), [fighter.playerId, healer.playerId].sort(), "คนล่ามอนข้าง ๆ ไม่ได้รางวัลบอส");
  });
});
