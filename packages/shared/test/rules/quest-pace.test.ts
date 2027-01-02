import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_DATA as ALL_QUESTS, MAIN_QUEST_GOALS } from "../../src/data/main-quests.ts";
import { MAIN_QUEST_EXP, QUEST_EXP_SHARE, mainQuestReward, questMinLevel } from "../../src/data/quest-pace.ts";
import { EXP_TO_NEXT, MAX_LEVEL, expToNextLevel, huntExpPct } from "../../src/data/progression.ts";
import { applyJobExpGain } from "../../src/rules/growth.ts";
import { applyExpGain } from "../../src/rules/progression.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";

/** ตาราง EXP ของ G5.80 ใช้กับตอน 2–6 เท่านั้น · ตอน 7 ขึ้นไปและสายเสริม (G10.73) ใช้ค่าตามข้อมูลเควส ตรวจแยกข้างล่าง */
const MAIN_QUEST_DATA = ALL_QUESTS.filter((q) => q.episode <= 6);
const toLv10 = EXP_TO_NEXT.slice(0, 9).reduce((s, n) => s + n, 0);

test("G5.80 ทุกตอนของเควสหลักมีแถวในตาราง EXP และตารางไม่มีรหัสเกิน", () => {
  assert.deepEqual(Object.keys(MAIN_QUEST_EXP), MAIN_QUEST_DATA.map((q) => q.id));
});

test("G5.80 เปลี่ยนเฉพาะ EXP: เหรียญและของรางวัลเท่าข้อมูลเควสเดิม", () => {
  for (const q of MAIN_QUEST_DATA) {
    const r = mainQuestReward(q);
    assert.equal(r.coins, q.reward.coins);
    assert.deepEqual(r.items, q.reward.items);
    assert.deepEqual([r.baseExp, r.jobExp], [MAIN_QUEST_EXP[q.id]!.base, MAIN_QUEST_EXP[q.id]!.job]);
  }
});

test("G5.80 ตอนหลังให้มากกว่าหรือเท่าตอนก่อนยกเว้นตอนปิดเรื่อง และตอน 2–5 อย่างเดียวยังไม่ถึง Lv 10 (G4.31 เควสให้ราว 9 ใน 10)", () => {
  const base = MAIN_QUEST_DATA.map((q) => MAIN_QUEST_EXP[q.id]!.base);
  for (let i = 1; i < base.length - 1; i++) assert.ok(base[i]! > base[i - 1]!);
  // (G4.31) ตอนสุดท้ายส่งตอน Lv 9–10 แล้ว รางวัลของมันจึงไปอยู่ที่ Lv 10→11
  const total = base.slice(0, -1).reduce((s, n) => s + n, 0);
  assert.ok(total < toLv10, "ต้องล่ามอนด้วย");
  // (G10.86 เจ้าของสั่งลด 1 ม.ค. 2027) เดิมราว 90% ของทาง เหลือราวครึ่ง ที่เหลือมาจากล่ามอน
  assert.ok(total > toLv10 * 0.4 && total < toLv10 * 0.6, `เควส 2–5 ให้ ${total} จาก ${toLv10}`);
});

test("G5.80 เควสที่ไม่มีในตารางใช้ค่าตามข้อมูลของมัน", () => {
  const reward = { experience: 7, jobExperience: 3, coins: 1, items: [] };
  assert.deepEqual(mainQuestReward({ id: "later", reward }), { baseExp: 7, jobExp: 3, coins: 1, items: [] });
});

test("G10.86 ทำเควสต่อกันช่วงแรก: มอนของแต่ละตอนสูงกว่าตัวไม่เกิน 2 เลเวล จบเรื่องที่ Lv 8–9 แล้วล่าต่อจนเลือกอาชีพ", () => {
  // จบบทเรียน Lv 2 · EXP จากมอนของเควสเอง (ตัวละราว 14 + 3 × (Lv − 2)) กับมอนระหว่างทางอีก 0.3–1.5 เท่า
  for (const passing of [1.3, 2.5]) {
    let hero = { level: 2, exp: 0 }, job = { jobLevel: 1, jobExp: 15 };
    for (const q of MAIN_QUEST_DATA) {
      const hunt = q.objectives.find((o) => o.kind === "kill")!.target as { minLevel: number; maxLevel: number; quantity: number };
      assert.ok(hero.level >= hunt.minLevel - 2 && hero.level <= hunt.maxLevel + 1, `${q.id} (มอน Lv ${hunt.minLevel}–${hunt.maxLevel}) รับตอน Lv ${hero.level}`);
      const kills = Math.round(hunt.quantity * passing * (14 + 3 * ((hunt.minLevel + hunt.maxLevel) / 2 - 2)));
      const pay = mainQuestReward(q);
      hero = applyExpGain(hero.level, hero.exp, kills + pay.baseExp);
      job = applyJobExpGain(job.jobLevel, job.jobExp, Math.floor(kills / 2) + pay.jobExp);
      assert.ok(Math.abs(job.jobLevel - hero.level) <= 1, `${q.id} Lv ${hero.level} Job ${job.jobLevel}`);
    }
    assert.ok(hero.level === 8 || hero.level === 9, `จบเรื่องที่ Lv ${hero.level}`);
  }
});

const later = ALL_QUESTS.filter((q) => q.episode > 6);
const story = later.filter((q) => !("lane" in q));

test("G10.86 ตอน 7+ และเควสแมพให้ EXP เป็นส่วนของเลเวลที่แนะนำ เหรียญและของเท่าข้อมูลเควส", () => {
  assert.equal(story.length, 36);
  let last = mainQuestReward(MAIN_QUEST_DATA.at(-1)!).baseExp;
  for (const q of story) {
    const pay = mainQuestReward(q), need = expToNextLevel(q.recommendedLevel[0]);
    assert.ok(pay.baseExp > last, q.id);
    last = pay.baseExp;
    assert.ok(pay.baseExp >= need * (QUEST_EXP_SHARE.story - 1) / 100 && pay.baseExp <= need * 0.33, `${q.id} ${pay.baseExp} / ${need}`);
  }
  for (const q of later.filter((x) => "category" in x && x.category === "regional")) {
    const pay = mainQuestReward(q), pct = (100 * pay.baseExp) / expToNextLevel(Math.min(q.recommendedLevel[0],MAX_LEVEL-1));
    assert.ok(pct >= 11.5 && pct <= 23, `${q.id} ${pct.toFixed(0)}%`);
  }
  for (const q of later) {
    const pay = mainQuestReward(q);
    assert.deepEqual([pay.coins, pay.items], [q.reward.coins, q.reward.items], q.id);
    assert.ok(pay.jobExp === Math.floor(pay.baseExp / 2), q.id);
  }
});

test("G10.86 ตัวละคร Lv 48 ได้ไม่เกิน 20% ของเลเวลจากเควสไหนก็ตาม", () => {
  for (const q of ALL_QUESTS) assert.ok(mainQuestReward(q).baseExp <= expToNextLevel(48) * 0.2, `${q.id} ${mainQuestReward(q).baseExp}`);
});

test("G10.86 รับเควสหลักตอน 7+ ได้เมื่อเลเวลต่ำกว่าที่แนะนำไม่เกิน 2 และไล่ขึ้นตามตอน · ตอน 2–6 ไม่จำกัด", () => {
  for (const q of MAIN_QUEST_DATA) assert.equal(questMinLevel(q), 1, q.id);
  let last = 10;
  for (const q of story) {
    const at = questMinLevel(q);
    assert.ok(at >= last && at <= q.recommendedLevel[0] && at >= q.recommendedLevel[0] - 2, `${q.id} ${at}`);
    last = at;
  }
  for (const q of later) if ("minPlayerLevel" in q) assert.equal(questMinLevel(q), q.minPlayerLevel, q.id);
});

test("G10.86 ทำเควสหลักกับเควสแมพทุกงานไม่ถึง Lv 50 เอง ต้องล่าด้วย แต่เควสไม่ช้ากว่าล่าล้วนมาก", () => {
  const exp = (lv: number) => { const near = Object.values(MONSTER_TYPES).filter((m) => Math.abs((m.level ?? 1) - lv) <= 1 && m.exp > 0 && m.exp < 400); return near.reduce((s, m) => s + m.exp, 0) / near.length; };
  const PER_MIN = 25, WALK_MIN = 2.2;
  const clock = (quests: typeof later[number][]) => {
    let hero = { level: 10, exp: 0 }, minutes = 0, paid = 0;
    const left = [...quests];
    while (hero.level < MAX_LEVEL) {
      const i = left.findIndex((q) => hero.level >= questMinLevel(q));
      let gain = PER_MIN * exp(hero.level), spent = 1;
      if (i >= 0) {
        const q = left.splice(i, 1)[0]!, o = q.objectives.find((x) => x.kind === "kill") as unknown as { goalParameter: string; target: { typeId: string } };
        const n = MAIN_QUEST_GOALS[o.goalParameter]!;
        gain = n * MONSTER_TYPES[o.target.typeId]!.exp;
        spent = WALK_MIN + n / PER_MIN;
        const pay = mainQuestReward(q).baseExp;
        paid += pay;
        hero = applyExpGain(hero.level, hero.exp, pay);
      }
      hero = applyExpGain(hero.level, hero.exp, Math.floor((gain * huntExpPct(hero.level)) / 100));
      minutes += spent;
    }
    return { minutes, paid };
  };
  const all = EXP_TO_NEXT.slice(9, MAX_LEVEL - 1).reduce((s, n) => s + n, 0);
  const none = clock([]), main = clock(story);
  assert.ok(main.paid > all * 0.12 && main.paid < all * 0.25, `เควสหลัก ${Math.round((100 * main.paid) / all)}%`);
  assert.ok(main.minutes < none.minutes * 1.1, `เควสหลัก ${Math.round(main.minutes)} นาที ล่าล้วน ${Math.round(none.minutes)}`);
});
