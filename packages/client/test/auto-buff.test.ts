// (G12.23) บัฟทุกอาชีพเลือกใส่ AUTO ได้ · ร่ายเมื่อหมดหรือใกล้หมด มานาพอ และกำลังสู้ ไม่ร่ายซ้ำระหว่างยังมีผล
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { ARCHER_SKILL_BOOK, ROOT_GUARD, WING_TIME } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { warriorGuardBuff } from "@upclass/shared/data/warrior.ts";
import { AUTO_DEFAULT, AUTO_DEFAULT_SKILLS, autoBuffs, autoChoice, autoSkillOk, canHunt, huntingSkills, isAutoBuff, isHuntSkill } from "../src/logic/auto-hunt.ts";
import { BUFF_ASK_MS, BUFF_FIGHT, BUFF_RENEW_MS, BuffClock, MAGE_BUFF_MS, VALOR_BUFF_MS, dueBuff, instantBuff, type BuffScene } from "../src/logic/auto-buff.ts";

const src = (p: string) => readFileSync(new URL("../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const BUFFS = ["warrior.guard", "warrior.valor", "archer.wing", "archer.burst", "archer.roots", "mage541.shield", "mage541.haste", "mage541.power", "novice.breath"];
const scene = (o: Partial<BuffScene> = {}): BuffScene => ({ now: 10_000, serverNow: 500_000, me: { hp: 100, maxHp: 100 }, mp: 100, rank: () => 1, ready: () => true, foe: 100, clock: new BuffClock(), ...o });

test("every class can tick its buffs; passives, Slow Field and Reveal stay out", () => {
  const all = [SKILL_BY_ID, ARCHER_SKILL_BOOK, MAGE_SKILL_BOOK, NOVICE_SKILL_BOOK].flatMap((b) => [...b.values()] as { id: string; kind: string }[]);
  assert.deepEqual(all.filter((s) => isAutoBuff(s.id)).map((s) => s.id).sort(), [...BUFFS].sort());
  for (const id of BUFFS) {
    assert.ok(autoSkillOk(id), id);
    assert.equal(isHuntSkill(id), false, id + " is never an attack");
  }
  for (const s of all) if (s.kind === "passive") assert.equal(autoSkillOk(s.id), false, s.id);
  for (const id of ["mage541.slow", "mage541.reveal"]) assert.equal(autoSkillOk(id), false, id);
});

test("buffs start unticked, and ticking every skill still fits in the save", () => {
  for (const id of BUFFS) assert.equal(AUTO_DEFAULT_SKILLS.includes(id), false, id);
  const all = [...AUTO_DEFAULT_SKILLS, ...BUFFS, "warrior.rally"];
  assert.deepEqual(autoChoice({ skills: all }).skills, all);
});

test("ticked buffs on the bar are listed apart from the attacks", () => {
  const bar = { "1": { kind: "skill", id: "warrior.skill1" }, "2": { kind: "skill", id: "warrior.valor" }, "3": { kind: "skill", id: "warrior.guard" }, "4": { kind: "skill", id: "warrior.rally" } } as const;
  const ranks = { "warrior.skill1": 1, "warrior.guard": 2, "warrior.valor": 1, "warrior.rally": 1 };
  const c = { ...AUTO_DEFAULT, skills: ["warrior.skill1", "warrior.guard", "warrior.valor", "warrior.rally"] };
  assert.deepEqual(autoBuffs(c, bar, ranks), ["warrior.valor", "warrior.guard"], "bar order");
  assert.deepEqual(huntingSkills(c, bar, ranks), ["warrior.skill1", "warrior.rally"], "a buff is no longer thrown at a monster");
  assert.deepEqual(autoBuffs(c, bar, { ...ranks, "warrior.guard": 0 }), ["warrior.valor"], "not learned");
  assert.deepEqual(autoBuffs({ ...c, skills: ["warrior.skill1"] }, bar, ranks), [], "not ticked");
  assert.ok(canHunt({ ...c, basic: false, skills: BUFFS }, []), "buffs alone cannot hunt");
});

test("cast when missing or about to end, not while active", () => {
  const until = (ms: number) => scene({ me: { hp: 100, maxHp: 100, guardUntil: 500_000 + ms } });
  assert.equal(dueBuff(["warrior.guard"], scene()), "warrior.guard");
  assert.equal(dueBuff(["warrior.guard"], until(5000)), undefined);
  assert.equal(dueBuff(["warrior.guard"], until(BUFF_RENEW_MS + 1)), undefined);
  assert.equal(dueBuff(["warrior.guard"], until(BUFF_RENEW_MS)), "warrior.guard");
  for (const [id, field] of [["archer.wing", "wingUntil"], ["archer.burst", "burstUntil"], ["archer.roots", "rootShieldUntil"]] as const) {
    assert.equal(dueBuff([id], scene()), id);
    assert.equal(dueBuff([id], scene({ me: { hp: 1, maxHp: 1, [field]: 503_000 } })), undefined, id);
  }
  // ตัวแรกยังมีผล ข้ามไปตัวถัดไปบนแถบ
  assert.equal(dueBuff(["warrior.guard", "warrior.valor"], until(5000)), "warrior.valor");
});

test("never without mana, during its cooldown, or away from a fight", () => {
  assert.equal(dueBuff(["warrior.guard"], scene({ mp: 9 })), undefined);
  assert.equal(dueBuff(["warrior.guard"], scene({ mp: 10 })), "warrior.guard");
  assert.equal(dueBuff(["warrior.guard"], scene({ mp: undefined })), undefined);
  assert.equal(dueBuff(["warrior.guard"], scene({ ready: () => false })), undefined);
  assert.equal(dueBuff(["warrior.guard"], scene({ foe: undefined })), undefined);
  assert.equal(dueBuff(["warrior.guard"], scene({ foe: BUFF_FIGHT + 1 })), undefined);
  assert.equal(dueBuff(["archer.roots"], scene({ foe: ROOT_GUARD.radius + 1 })), undefined, "the short root shield waits for a close monster");
  assert.equal(dueBuff(["archer.roots"], scene({ foe: ROOT_GUARD.radius })), "archer.roots");
});

test("asked once, then waits for the server before asking again", () => {
  const clock = new BuffClock();
  clock.asked("archer.wing", 10_000);
  assert.equal(dueBuff(["archer.wing"], scene({ clock, now: 10_140 })), undefined);
  assert.equal(dueBuff(["archer.wing"], scene({ clock, now: 10_000 + BUFF_ASK_MS })), "archer.wing", "the request was lost: try again");
});

test("banner and Mage buffs are timed from our own confirmed casts, by hand or by AUTO", () => {
  const clock = new BuffClock();
  const at = (serverNow: number, id: string) => dueBuff([id], scene({ clock, serverNow }));
  for (const id of Object.keys(MAGE_BUFF_MS)) {
    clock.acted({ moveId: id, resolvesAt: 500_000 });
    assert.equal(at(500_100, id), undefined, id);
    assert.equal(at(500_000 + MAGE_BUFF_MS[id]! - BUFF_RENEW_MS, id), id);
  }
  clock.acted({ moveId: "warrior.valor", resolvesAt: 500_000 }, 1);
  assert.equal(at(500_000 + VALOR_BUFF_MS, "warrior.valor"), "warrior.valor");
  clock.acted({ moveId: "warrior.valor", resolvesAt: 500_000 }, 10);
  assert.equal(at(500_000 + VALOR_BUFF_MS, "warrior.valor"), undefined, "level 10: 15 seconds");
  clock.acted({ moveId: "warrior.skill1", resolvesAt: 500_000 });
  clock.clear();
  assert.equal(at(500_100, "warrior.valor"), "warrior.valor", "a fall or a new room ends every buff");
});

test("the Novice breath heals only what is missing, also between fights", () => {
  const hurt = (hp: number, rank = 1) => dueBuff(["novice.breath"], scene({ me: { hp, maxHp: 200 }, foe: undefined, rank: () => rank }));
  assert.equal(hurt(200), undefined);
  assert.equal(hurt(171), undefined, "15% of 200 = 30");
  assert.equal(hurt(170), "novice.breath");
  assert.equal(hurt(170, 3), undefined, "level 3 heals 25%");
  assert.equal(hurt(150, 3), "novice.breath");
});

test("one minute of hunting: few casts, buff up almost all the time, no cast while it is active", () => {
  // จำลองเซิร์ฟเวอร์: ตั้งโล่ (ผล 432 ms หลังเริ่ม คูลดาวน์ 12 วิ) · ปีกหนุนศร (ผลทันที 60 วิ)
  const guard = { until: 0, ready: 0, casts: 0 }, wing = { until: 0, ready: 0, casts: 0 };
  const clock = new BuffClock();
  let mp = 200;
  for (let t = 1_000; t < 61_000; t += 140) {
    const id = dueBuff(["warrior.guard", "archer.wing"], { ...scene({ clock, mp }), now: t, serverNow: t,
      me: { hp: 100, maxHp: 100, guardUntil: guard.until, wingUntil: wing.until }, ready: (s) => t >= (s === "archer.wing" ? wing : guard).ready });
    if (!id) continue;
    const b = id === "archer.wing" ? wing : guard;
    assert.ok(b.until - t <= BUFF_RENEW_MS, "never cast while active");
    b.casts += 1;
    clock.asked(id, t);
    if (b === wing) { wing.until = t + WING_TIME.durationMs; wing.ready = t + WING_TIME.cooldownMs; mp -= 8; }
    else { guard.until = t + 432 + warriorGuardBuff(1).durationMs; guard.ready = t + 12_000; mp -= 10; }
  }
  assert.equal(guard.casts, 5);
  assert.equal(wing.casts, 1);
  assert.equal(mp, 200 - 50 - 8);
});

test("buff times match the server's code", () => {
  const room = readFileSync(new URL("../../server/src/rooms/FieldRoom.ts", import.meta.url), "utf8");
  for (const [id, ms] of Object.entries(MAGE_BUFF_MS)) {
    const key = id.slice("mage541.".length);
    assert.ok(room.includes(`buff.${key}=this.now+${ms};`), id);
  }
  assert.ok(room.includes(`until: h.at + (h.cast.tier === 2 ? B.valor.seconds * 1000 : ${VALOR_BUFF_MS})`));
});

test("wiring: AUTO casts through the same paths as the bar", () => {
  const field = src("src/scenes/FieldScene.ts"), control = src("src/scenes/auto-control.ts");
  assert.match(field, /if \(order\.kind === "buff"\) return this\.castAutoBuff\(order\.skill, me, now\);/);
  assert.match(field, /if \(own\) this\.auto\.acted\(e\);/);
  assert.match(control, /if \(buff && h\.act\(\{kind:"buff",skill:buff\},now\)\) \{\s*this\.buffs\.asked\(buff, now\);/);
  assert.deepEqual(BUFFS.filter(instantBuff).sort(), ["archer.burst", "archer.roots", "archer.wing", "novice.breath"]);
});
