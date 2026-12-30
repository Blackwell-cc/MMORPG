// (G12.33 เจ้าของสั่ง 30 ธ.ค. 2026 "AUTO ตีกลับเสมอ") กระเป๋าใกล้เต็มหรือเหตุหยุดอื่น: สู้ตัวที่ตีเราให้จบก่อน แล้วค่อยหยุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEM } from "@upclass/shared/data/items.ts";
import { AUTO_DEFAULT, defendChoice, huntOrder, huntSupplies, type AutoChoice } from "../src/logic/auto-hunt.ts";
import { END_CALM_MS, endingStep, type AutoEnding } from "../src/logic/auto-live.ts";

const me = { x: 0, y: 0 };
const mob = (id: string, x: number, o: object = {}) => ({ id, typeId: "slime.leaf", hp: 100, maxHp: 100, x, y: 0, ...o });
const config = (o: Partial<AutoChoice> = {}): AutoChoice => defendChoice({ ...AUTO_DEFAULT, targets: ["slime.leaf"], ...o });
const ask = (o: Partial<Parameters<typeof huntOrder>[0]>, hitting: string[] = []) => huntOrder({ me, anchor: me, config: config(), mage: false, mobs: [], drops: [],
  ready: [], avoid: () => false, clear: () => true, threat: (id) => hitting.includes(id), defend: true, ...o });
const target = (o: Partial<Parameters<typeof huntOrder>[0]>, hitting: string[] = []) => { const r = ask(o, hitting); return r.kind === "attack" ? r.target.id : r.kind === "approach" ? r.id : r.kind; };

test("while ending, only who hits us is fought, ticked or not; a calm ticked monster beside us is left alone", () => {
  assert.equal(target({ mobs: [mob("calm", 50)] }), "wait");
  assert.equal(target({ mobs: [mob("calm", 50), mob("g", 100, { typeId: "goblin.rookie" })] }, ["g"]), "g");
  assert.equal(target({ mobs: [mob("far", 400)] }, ["far"]), "far", "a ranged attacker is walked to");
  assert.equal(target({ mobs: [mob("mine", 80, { hp: 30 }), mob("calm", 50)], focus: "mine" }), "mine", "the one we already wounded is finished");
  assert.equal(target({ mobs: [mob("full", 80)], focus: "full" }), "wait", "one we only aimed at is not started");
});

test("while ending there is no walk home and no walk to spawn points", () => {
  assert.equal(target({ anchor: { x: 500, y: 0 } }), "wait");
  assert.equal(target({ config: config({ roam: true }), sites: [{ id: "site:1", typeId: "slime.leaf", x: 900, y: 0 }] as never }), "wait");
});

test("defending may always use the basic attack; beside a map gate it does not walk", () => {
  assert.equal(target({ config: config({ basic: false }), mobs: [mob("a", 100)] }, ["a"]), "a");
  const still = defendChoice({ ...AUTO_DEFAULT }, true);
  assert.equal(target({ config: still, mobs: [mob("a", 100)] }, ["a"]), "a");
  assert.equal(target({ config: still, mobs: [mob("a", 400)] }, ["a"]), "wait");
});

test("AUTO stops at once when nothing is on us, and a moment after the last attacker otherwise", () => {
  const end = (): AutoEnding => ({ why: "กระเป๋าใกล้เต็ม", since: 1000 });
  assert.equal(endingStep(end(), false, false, 1000), true, "calm: stop as before");
  const chased = end();
  assert.equal(endingStep(chased, false, true, 1000), false, "one is running at us");
  assert.equal(endingStep(chased, false, true, 1000 + END_CALM_MS), true, "it never came");
  const fought = end();
  assert.equal(endingStep(fought, true, true, 9000), false);
  assert.equal(endingStep(fought, false, false, 9000 + END_CALM_MS - 1), false, "the rest of the pack may still arrive");
  assert.equal(endingStep(fought, true, false, 11_000), false, "it did");
  assert.equal(endingStep(fought, false, false, 11_000 + END_CALM_MS), true);
});

test("a nearly full bag still says which potion to drink", () => {
  const bag = [{ itemTypeId: ITEM.hpPotionS, qty: 9000 }];
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, { hp: 10, maxHp: 100 }, 100, 100, bag), { stop: "กระเป๋าใกล้เต็ม", use: ITEM.hpPotionS });
  assert.deepEqual(huntSupplies(AUTO_DEFAULT, { hp: 100, maxHp: 100 }, 100, 100, bag), { stop: "กระเป๋าใกล้เต็ม" });
});

test("wiring: reasons the character can still fight through finish first; the player's own stop, death and leaving stop at once", () => {
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  for (const why of ["กระเป๋าเต็ม", "อยู่ใกล้ประตูย้ายแผนที่", "ออกจากปาร์ตี้", "เปลี่ยนการติดตาม", "ไม่พบสมาชิกที่ติดตาม"]) assert.match(src, new RegExp(`this\\.finish\\("${why}"`), why);
  assert.match(src, /if \(supplies\.stop\) this\.finish\(supplies\.stop, now\);/);
  for (const why of ["หยุดล่าแล้ว", "ตัวละครล้ม", "ออกจากพื้นที่ล่า"]) assert.match(src, new RegExp(`this\\.stop\\("${why}"\\)`), why);
  assert.match(src, /if \(endingStep\(r\.ending, [^\n]+\) return this\.stop\(r\.ending\.why\);/);
  assert.match(src, /const starved = !c\.basic && [^\n]+mp < skillMpOf\(id\)\);/);
});
