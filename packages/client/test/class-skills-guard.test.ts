// (G5.128 เจ้าของสั่ง 30 ธ.ค. 2026) กันอาชีพใหม่ตกหล่น: ทุกอาชีพใน FIRST_CLASSES ต้องกดใช้สกิลได้ครบ วางบนแถบได้ AUTO รู้จัก
// มีไอคอน ชื่อ มานา คูลดาวน์ และเรียนแล้วลงช่องกับ AUTO เอง · เทสต์นี้ไม่ผ่าน = ทำ docs/new-class-checklist.md ไม่ครบ อย่าแก้ที่เทสต์
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLASS_SKILLS, SKILL_CLASSES, castableSkills, classOfSkill, skillCooldownMs, skillDetail, skillOf } from "@upclass/shared/data/class-books.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { cleanHotbar, HOTBAR_JOBS, HOTBAR_SLOTS } from "@upclass/shared/hotbar.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { skillArt } from "../src/art/ui/v109-art.ts";
import { AUTO_DEFAULT_SKILLS, autoChoice, autoSkillOk, isAutoBuff, isHuntSkill, skillDef } from "../src/logic/auto-hunt.ts";
import { classSkillTip } from "../src/logic/class-skill-tip.ts";
import { HotbarItems, hotbarJob, isPlaceableSkill } from "../src/logic/hotbar-items.ts";
import { sheetIconOf, type SkillSheet } from "../src/logic/skill-icon.ts";
import { isSkillMove } from "../src/logic/warrior-skills.ts";
import { skillNameOf } from "../src/scenes/hotbar-control.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const scene = read("../src/scenes/FieldScene.ts");
const ids = (job: FirstClass) => castableSkills(job).map((s) => s.id);

/** ทางที่ฉากใช้ส่งสกิลของแต่ละอาชีพ · อาชีพใหม่ต้องเติมที่นี่หลังต่อการร่ายใน FieldScene แล้ว (ไม่เติม = typecheck ไม่ผ่าน) */
const CASTS: Readonly<Record<FirstClass, (id: string) => boolean>> = {
  warrior: isSkillMove,
  assassin: isSkillMove,
  archer: (id) => ARCHER_SKILL_BOOK.has(id) && /this\.queueArcher\(id\)/.test(scene),
  mage: (id) => !!trialMageAttack(id, 1) && /this\.castMage541\(id\)/.test(scene),
  "soul-binder": (id)=>classOfSkill(id)==="soul-binder",
  cleric: (id) => classOfSkill(id) === "cleric" && /classOfSkill\(id\) === "cleric" \? this\.castCleric\(id, ally\)/.test(scene),
};
/** สกิลที่ไม่มีคูลดาวน์ของตัวเองโดยตั้งใจ (ยิงซ้ำเมื่อจบท่า) */
const NO_COOLDOWN = ["archer.seed"];
/** ล่อมอนทั้งวงมาหาเรา: ผู้เล่นกดเอง AUTO ไม่ใช้โดยตั้งใจ (ก่อน G5.128) */
const BY_HAND = ["warrior.rally"];
const SHEETS: Readonly<Record<SkillSheet, string>> = {
  mage: "../src/art/world/mage-class1.webp",
  assassin: "../../../previews/assassin-skill-board/icons-v2.png",
  "soul-binder":"../src/art/soul/atlas.png",
  cleric: "../../../previews/cleric-skill-board/icons.png",
};

function hasIcon(id: string): boolean {
  const sheet = sheetIconOf(id);
  if (sheet) return sheet.cell >= 0 && sheet.cell < sheet.columns * sheet.rows && existsSync(new URL(SHEETS[sheet.sheet], import.meta.url));
  const arrow = ARCHER_SKILL_BOOK.get(id);
  if (arrow) {
    const art = /export const ART[^{]*\{([\s\S]*?)\};/.exec(read("../src/ui/archer-skill-board.ts"))?.[1] ?? "";
    return arrow.codexId === "tempest" || new RegExp(`\\b${arrow.codexId}:`).test(art);
  }
  const file = skillArt(id);
  return !!file && existsSync(new URL(`../public/${file.replace(/^\//, "")}`, import.meta.url));
}

test("G5.128 every class has a row in the shared skill table and no skill id belongs to two classes", () => {
  for (const job of FIRST_CLASSES) {
    assert.ok(CLASS_SKILLS[job], `${job}: ไม่มีแถวใน data/class-books.ts`);
    assert.ok(ids(job).length > 0, `${job}: ไม่มีสกิลกดใช้`);
  }
  const all = SKILL_CLASSES.flatMap((job) => [...CLASS_SKILLS[job].book.keys()]);
  assert.equal(new Set(all).size, all.length);
});

for (const job of FIRST_CLASSES) {
  test(`G5.128 ${job}: every castable skill can be used, placed, drawn, named, priced and picked by AUTO`, () => {
    for (const id of ids(job)) {
      assert.equal(classOfSkill(id), job, id);
      assert.ok(CASTS[job](id), `${id}: ฉากไม่มีทางส่งสกิลนี้ (FieldScene)`);
      assert.equal(isPlaceableSkill(id, {}, job === "archer"), false, `${id}: ยังไม่เรียน วางไม่ได้`);
      assert.equal(isPlaceableSkill(id, { [id]: 1 }, job === "archer"), true, `${id}: เรียนแล้วต้องวางบนแถบได้`);
      assert.ok(autoSkillOk(id), `${id}: AUTO ไม่รู้จัก`);
      if (BY_HAND.includes(id)) assert.ok(!isHuntSkill(id) && !isAutoBuff(id), id);
      else assert.ok(isHuntSkill(id) !== isAutoBuff(id), `${id}: ต้องเป็นท่าตีมอนหรือบัฟ/ฮีล อย่างใดอย่างหนึ่ง`);
      if (isHuntSkill(id)) assert.ok(AUTO_DEFAULT_SKILLS.includes(id), `${id}: ผู้เล่นใหม่ต้องได้ท่าโจมตีติ๊กไว้`);
      assert.ok(autoChoice({ skills: [id] }).skills.includes(id), `${id}: ค่า AUTO ที่บันทึกอ่านกลับไม่ได้`);
      assert.ok(hasIcon(id), `${id}: ไม่มีไอคอน (logic/skill-icon.ts)`);
      const def = skillOf(id)!;
      assert.equal(skillDef(id), def);
      assert.ok(def.name && skillNameOf(id) === def.name, `${id}: ไม่มีชื่อ`);
      assert.ok(def.mpCost > 0 && skillMpCost(id, 1) === def.mpCost, `${id}: มานา`);
      assert.ok(skillCooldownMs(id, { [id]: 1 }) > 0 || NO_COOLDOWN.includes(id), `${id}: ไม่มีคูลดาวน์`);
      if (CLASS_SKILLS[job].detail) {
        assert.ok(skillDetail(id), `${id}: ไม่มีคำอธิบาย`);
        const tip = classSkillTip(id, { [id]: 2 })!;
        assert.equal(tip.name, `${def.name} · Lv. 2`);
        assert.match(tip.lines.join("\n"), new RegExp(`${skillMpCost(id, 2)} MP`));
      }
    }
  });

  test(`G5.128 ${job}: skills learned one by one go to the first empty slots by themselves, on this class's own saved bar`, () => {
    const own = hotbarJob({ jobId: job, combat: { profile: "novice" } });
    // Warrior ใช้แถบ "base" ร่วมกับ Novice (ตัวละครเดียวกัน แถบต่อเนื่อง) · อาชีพอื่นต้องมีแถบของตัวเอง
    assert.equal(own, job === "warrior" ? undefined : job, `${job}: hotbarJob ไม่รู้จัก`);
    assert.ok((HOTBAR_JOBS as readonly string[]).includes(own ?? "base"), `${job}: เซิร์ฟเวอร์ไม่รับแถบของอาชีพนี้`);
    const bar = new HotbarItems({ getItem: () => "{}", setItem: () => undefined });
    bar.setJob(own);
    for (const key of HOTBAR_SLOTS) bar.clear(key);
    let before: Record<string, number> = {};
    ids(job).forEach((id, i) => {
      const after = { ...before, [id]: 1 };
      const { fresh, placed, full } = bar.learned(before, after);
      assert.deepEqual([fresh, placed, full], [[id], [{ key: HOTBAR_SLOTS[i], id }], []], id);
      before = after;
    });
    const saved = { job: own ?? ("base" as const), slots: bar.entries() };
    assert.deepEqual(cleanHotbar(JSON.parse(JSON.stringify(saved)))?.slots, saved.slots, `${job}: เซิร์ฟเวอร์ตัดสกิลทิ้งจากแถบที่จำ`);
  });
}

test("G5.128 the checklist for a new class exists and names this test", () => {
  assert.match(read("../../../docs/new-class-checklist.md"), /class-skills-guard\.test\.ts/);
});
