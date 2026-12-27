import type { SparState } from "@upclass/shared/sparring.ts";
import { DuelSeat } from "../../src/social/sparring.ts";
// (G3.12) สนามตีหุ่นทุกอาชีพ ไม่ผ่านเน็ต: ตีปกติและทุกสกิลโดนหุ่นได้ ดาเมจเท่าตีมอนจริงเลเวลเดียวกันไม่มีธาตุ
// หุ่นไม่ตาย ไม่ขยับ ไม่สตัน ไม่มีของหรือ EXP · ฮิตเดิมไม่นับซ้ำ · มานาถูกหักตามปกติ
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { C2S, S2C, type HitEvent, type RejectedEvent } from "@upclass/shared";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { TOWN_DUMMY, type DummyRound } from "@upclass/shared/data/town-dummy.ts";
import { WARRIOR_SKILLS } from "@upclass/shared/data/warrior.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { DashMotor } from "../../src/rooms/dash.ts";
import { MonsterBrain } from "../../src/rooms/monsters.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { DummyBout, dummyState } from "../../src/town/dummy-bout.ts";
import { LinkWatcher } from "../../src/world/links.ts";

before(() => setNoviceMode(true));
after(() => setNoviceMode(false));

const world = compileCollision(TOWN_01);
type Job = "novice" | "warrior" | "archer" | "mage";
interface Sent { type: string; msg: any }

function bout(job: Job, opts: { sid?:string; duelOf?:(sid:string)=>DuelSeat|undefined; opponent?:()=>DummyBout; level?: number; away?: number; random?: () => number } = {}) {
  const clock = { t: 5_000_000 };
  const level = opts.level ?? 12;
  const learned: Record<string, number> = {};
  for (const id of [...ARCHER_SKILL_BOOK.keys(), ...MAGE_SKILL_BOOK.keys(), ...Object.keys(WARRIOR_SKILLS), ...NOVICE_SKILL_BOOK.keys()]) learned[id] = 1;
  // The final spell needs 20 invested points in its own school.
  if(job==="mage") for(const skill of MAGE_SKILL_BOOK.values()) learned[skill.id]=skill.maxRank;
  const growth = new GrowthSeat({ jobId: job, jobLevel: 10, jobExp: 0, record: { statsAdded: {}, skillsLearned: learned } as any }, level);
  const st = new PlayerState();
  st.level = level;
  st.novice = job === "novice";
  st.starterOutfit = true;
  st.mageTrial = job === "mage";
  st.archerTrial = job === "archer";
  growth.configureTrial(st.mageTrial || st.archerTrial, st.archerTrial);
  st.hp = st.maxHp = seatCombatStats(growth, level).maxHp;
  st.x = TOWN_DUMMY.x + (opts.away ?? (job === "mage" || job === "archer" ? 300 : 90));
  st.y = TOWN_DUMMY.y;
  const mine: Sent[] = [];
  const shown: Sent[] = [];
  const client = { sessionId: "me", send: (type: string, msg: unknown) => mine.push({ type, msg }) } as any;
  const clients = Object.assign([client], { getById: (id: string) => (id === "me" ? client : undefined) }) as any;
  const fighter = { sessionId: opts.sid??"me", playerId: "p1", state: st, dash: new DashMotor(), growth, move: { x: 0, y: 0 }, saves: Promise.resolve() };
  const b = new DummyBout(fighter, {
    ...(opts.duelOf?{duelOf:opts.duelOf,opponent:opts.opponent!}:{}),
    dummy: TOWN_DUMMY, layout: TOWN_01, collision: world, random: opts.random ?? (() => 0.5), manualClock: clock,
    exits: new LinkWatcher("town-01", TOWN_01), clients, show: (type, msg) => shown.push({ type, msg }),
  }, clock.t);
  let n = 0;
  const run = (ms: number) => {
    for (let i = 0; i < ms / 50; i++) {
      clock.t += 50;
      b.tick(clock.t, 0.05);
    }
  };
  const attack = (skillId?: string, requestId = `r${++n}`) => {
    b.attack(client, { requestId, kind: skillId ? "skill" : "basic", ...(skillId ? { skillId } : {}), targetId: opts.duelOf ? "rival" : TOWN_DUMMY.id, aimX: TOWN_DUMMY.x, aimY: TOWN_DUMMY.y });
    return requestId;
  };
  const hits = () => shown.filter((s) => s.type === S2C.hit).map((s) => s.msg as HitEvent);
  const rounds = () => mine.filter((s) => s.type === S2C.dummyMeter).map((s) => s.msg as DummyRound);
  const refused = () => mine.filter((s) => s.type === S2C.rejected).map((s) => (s.msg as RejectedEvent).reason);
  return { b, st, growth, fighter, clock, client, run, attack, hits, rounds, refused, shown, mine };
}

const SKILLS: Record<Job, string[]> = {
  novice: [...NOVICE_SKILL_BOOK.values()].filter((s) => s.kind === "active" && s.move).map((s) => s.id),
  warrior: Object.keys(WARRIOR_SKILLS),
  archer: [...ARCHER_SKILL_BOOK.values()].filter((s) => s.kind === "active").map((s) => s.id),
  mage: [...MAGE_SKILL_BOOK.values()].filter((s) => trialMageAttack(s.id, 1)).map((s) => s.id),
};
/** สกิลที่ไม่ทำดาเมจเอง (บัฟ โล่ ท้าทาย) ใช้ได้แต่ไม่มีฮิต */
const NO_DAMAGE = new Set(["warrior.guard", "warrior.rally", "warrior.valor", "archer.wing", "archer.burst", "archer.roots"]);

for (const job of ["novice", "warrior", "archer", "mage"] as const) {
  test(`${job}: ตีปกติและทุกสกิลใช้กับหุ่นได้ หุ่นไม่ตายไม่ขยับ`, () => {
    const g = bout(job);
    g.attack();
    g.run(2000);
    assert.deepEqual(g.refused(), []);
    assert.ok(g.hits().length >= 1 && g.hits().every((h) => h.damage > 0), "ตีปกติโดน");
    assert.ok(SKILLS[job].length > 0);
    for (const id of SKILLS[job]) {
      g.growth.mp = g.growth.maxMp = 500;
      const spell=job==="mage" ? trialMageAttack(id,1) : undefined;
      // Self-centered attacks (Frost Nova) need the dummy within the blast.
      const distance=spell?.move.targeting==="self" ? spell.size-20 : job==="mage" || job==="archer" ? 300 : 90;
      g.st.x=TOWN_DUMMY.x+distance;
      const before = g.hits().length;
      const refused = g.refused().length;
      g.attack(id);
      g.run(4000);
      assert.equal(g.refused().length, refused, `${id} ไม่ถูกปฏิเสธ: ${g.refused().at(-1)}`);
      const landed = g.hits().slice(before);
      const support = NO_DAMAGE.has(id);
      assert.equal(landed.length > 0, !support, `${id} ฮิต ${landed.length}`);
      g.run(26_000);
    }
    for (const h of g.hits()) {
      assert.equal(h.targetId, TOWN_DUMMY.id);
      assert.equal(h.killed, false);
      assert.equal(h.hpAfter, TOWN_DUMMY.shownHp);
      assert.equal(h.knockback, undefined);
      assert.equal(h.stunUntil, undefined);
      assert.equal(h.element, undefined, "หุ่นไม่มีธาตุ");
    }
    const m = g.b["monsterBrains"].get(TOWN_DUMMY.id)!;
    assert.deepEqual([m.state.x, m.state.y, m.state.mode, m.alive], [TOWN_DUMMY.x, TOWN_DUMMY.y, "idle", true]);
    assert.equal(g.st.exp, 0);
  });

  test(`${job}: ดาเมจตีปกติเท่ากับตีมอนจริงเลเวลเดียวกันที่ไม่มีธาตุ`, () => {
    for (const level of [3, 12, 30]) {
      const dummy = bout(job, { level });
      const real = bout(job, { level });
      const brain = new MonsterBrain(TOWN_DUMMY.id, { ...SLIME_LEAF, level, element: "normal", maxHp: 90_000, shield: undefined }, TOWN_DUMMY, real.b as any, null, undefined, false);
      real.b["monsterBrains"].set(TOWN_DUMMY.id, brain);
      for (const g of [dummy, real]) {
        g.attack();
        g.run(1500);
      }
      assert.ok(dummy.hits().length > 0);
      assert.deepEqual(dummy.hits().map((h) => h.damage), real.hits().map((h) => h.damage), `Lv ${level}`);
    }
  });
}

test("เปลี่ยนอาชีพกับครูข้างหุ่นแล้วตีต่อได้ทันที ด้วยท่าของอาชีพใหม่", () => {
  for (const job of ["warrior", "archer", "mage"] as const) {
    const g = bout("novice");
    g.attack();
    g.run(2000);
    const before = g.hits().length;
    assert.ok(before > 0);
    // ช่องที่ changeFirstClass เขียนลงผู้เล่นคนเดิม (growth/change-job.ts)
    g.growth.jobId = job;
    g.st.novice = false;
    g.st.mageTrial = job === "mage";
    g.st.archerTrial = job === "archer";
    g.growth.configureTrial(g.st.mageTrial || g.st.archerTrial, g.st.archerTrial);
    g.growth.mp = g.growth.maxMp = 500;
    g.attack();
    g.run(2000);
    const basic = g.hits().length;
    assert.ok(basic > before, `${job} ตีปกติ`);
    g.attack(SKILLS[job].find((id) => !NO_DAMAGE.has(id))!);
    g.run(4000);
    assert.ok(g.hits().length > basic, `${job} สกิล`);
    assert.deepEqual(g.refused(), [], job);
  }
});

test("นับรอบ: รวม แรงสุด ต่อวินาที · หยุดเกิน 5 วินาทีเริ่มรอบใหม่ · คำขอเดิมไม่นับซ้ำ", () => {
  const g = bout("warrior");
  const id = g.attack();
  g.run(1000);
  g.attack(undefined, id); // เน็ตไม่ดีส่งซ้ำ
  g.run(1000);
  assert.equal(g.hits().length, 1);
  for (let i = 0; i < 5; i++) {
    g.attack();
    g.run(700);
  }
  const r = g.rounds().at(-1)!;
  assert.equal(r.round, 1);
  assert.equal(r.hits, g.hits().length);
  assert.equal(r.total, g.hits().reduce((s, h) => s + h.damage, 0));
  assert.equal(r.best, Math.max(...g.hits().map((h) => h.damage)));
  g.run(5200);
  g.attack();
  g.run(1000);
  assert.deepEqual([g.rounds().at(-1)!.round, g.rounds().at(-1)!.hits], [2, 1]);
});

test("มานาหักตามปกติ มานาไม่พอตีสกิลไม่ได้ และมานาฟื้นระหว่างตีหุ่น", () => {
  const g = bout("warrior");
  const full = g.growth.mp;
  g.attack("warrior.skill1");
  g.run(100);
  assert.ok(g.growth.mp < full, "หักมานา");
  g.growth.mp = 0;
  g.run(12_000);
  assert.ok(g.growth.mp > 0, "มานาฟื้น");
  g.growth.mp = 0;
  g.attack("warrior.skill1");
  assert.deepEqual(g.refused(), ["no-mp"]);
});

test("ยกเลิกการร่าย: ท่าที่ยังไม่ปล่อยไม่ทำดาเมจ · เดินออกแล้วท่าที่รอคิวไม่เริ่ม", () => {
  const g = bout("mage");
  g.attack();
  g.b.cancelCast(g.client);
  g.run(2000);
  assert.equal(g.hits().length, 0);
  const w = bout("warrior");
  w.attack();
  w.run(2000);
  w.b["runtimes"].get("me")!.buffered = { requestId: "late", kind: "basic", aimX: 0, aimY: 0 } as any;
  w.b["runtimes"].get("me")!.actionEndsAt = w.clock.t + 500;
  w.st.x = TOWN_DUMMY.x + 900;
  w.run(1000);
  assert.equal(w.b["runtimes"].get("me")!.buffered, null);
});

test("หุ่นที่ทุกคนเห็น: เลือดเต็ม ยืนที่ตั้ง", () => {
  const s = dummyState();
  assert.deepEqual([s.id, s.typeId, s.x, s.y, s.hp, s.maxHp, s.mode], [TOWN_DUMMY.id, TOWN_DUMMY.typeId, TOWN_DUMMY.x, TOWN_DUMMY.y, TOWN_DUMMY.shownHp, TOWN_DUMMY.shownHp, "idle"]);
  void C2S;
});

// G11.46 Run each real move against a player target with real defence.
function paired(job: Job, away: number){
  const foe=bout("warrior",{away:0,sid:"rival"});
  const s:SparState={x:TOWN_DUMMY.x,y:TOWN_DUMMY.y,start:5_000_000,end:5_060_000,
    fighters:[{sid:"me",hp:500,maxHp:500},{sid:"rival",hp:500,maxHp:500}],winner:null};
  const a=new DuelSeat(s,0), b=new DuelSeat(s,1);
  let active=true;
  const g=bout(job,{away,duelOf:sid=>active?(sid==="me"?a:b):undefined,opponent:()=>foe.b});
  g.growth.mp=g.growth.maxMp=500;
  return {g,foe,s,stop:()=>{active=false}};
}
for(const job of ["warrior","novice","mage","archer"] as const) {
  test("G11.46 actual player target and skills "+job,()=>{
    for(const id of [undefined,...SKILLS[job]]){
      const spell=job==="mage" && id ? trialMageAttack(id,1) : undefined;
      const {g,foe,s}=paired(job,spell?.move.targeting==="self"?spell.size-20:job==="mage"||job==="archer"?300:90);
      const before=foe.st.hp;
      g.attack(id);
      g.run(4000);
      assert.deepEqual(g.refused(),[],String(id));
      assert.equal(g.hits().length>0,!NO_DAMAGE.has(id??""),String(id));
      assert.equal(s.fighters[1].hp<500,!NO_DAMAGE.has(id??""),String(id));
      assert.equal(foe.st.hp,before);
      assert.equal(g.st.exp,0);
      assert.equal(g.rounds().length,0);
      for(const h of g.hits()){
        assert.equal(h.targetKind,"player");
        assert.equal(h.targetId,"rival");
        assert.equal(h.killed,false);
      }
    }
  });
}
test("G11.46 countdown and cancel interrupt outstanding attacks",()=>{
  const {g,s,stop}=paired("warrior",80);
  s.start+=5000;
  g.attack();
  assert.deepEqual(g.refused(),["busy"]);
  g.run(5050);
  g.attack();
  stop();
  g.run(1000);
  assert.equal(g.hits().length,0);
  assert.equal(g.rounds().length,0);
});
test("G11.46 movement respects radius even during countdown",()=>{
  const {g,s}=paired("warrior",80);
  s.x=g.st.x-959;
  s.start+=5000;
  g.fighter.move.x=1;
  g.run(500);
  assert.ok(g.st.x-s.x<=960);
  g.fighter.move.x=-1;
  g.run(300);
  assert.ok(g.st.x-s.x<950);
});
