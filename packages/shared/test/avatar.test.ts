// (G11.61) หน้าตาผู้เล่นในข้อความเดียว: อาชีพจริง ทรง และชุด · อ่านไม่ได้ = ไม่รู้ ห้ามเดา
import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarOfPlayer, avatarText, DEFAULT_LOOK, JOB_NAMES, jobAndLevel, jobNameOf, readAvatar, type AvatarJob } from "../src/avatar.ts";
import { CLASS_KITS } from "../src/data/items.ts";

test("ทุกอาชีพ: เขียนแล้วอ่านกลับได้อาชีพ ทรง และชุดเดิม", () => {
  for (const job of Object.keys(JOB_NAMES) as AvatarJob[]) {
    const kit = new Map<string, string>(CLASS_KITS[job] ?? []);
    const a = readAvatar(avatarText(job, "F02:6:1", (slot) => kit.get(slot)))!;
    assert.equal(a.job, job);
    assert.equal(a.look, "F02:6:1");
    for (const [slot, item] of Object.entries(a.gear)) assert.equal(item, kit.get(slot));
    assert.equal(jobAndLevel(avatarText(job, "F02:6:1", () => undefined), 13), `${JOB_NAMES[job]} · Lv. 13`);
  }
});

test("สถานะในห้อง → อาชีพปัจจุบัน · เปลี่ยนอาชีพหรือชุดแล้วข้อความเปลี่ยน", () => {
  const gear = new Map([["body", "item.x"]]);
  assert.equal(jobNameOf(avatarOfPlayer({ novice: true, appearance: "M01:3:0" })), "Novice");
  assert.equal(jobNameOf(avatarOfPlayer({ archerTrial: true })), "Archer");
  assert.equal(jobNameOf(avatarOfPlayer({ mageTrial: true })), "Mage");
  assert.equal(jobNameOf(avatarOfPlayer({ assassinTrial: true })), "Assassin");
  // (G1.40) Cleric ใช้คทาชุดเดียวกับ Mage แต่มีช่องของตัวเอง และหน้าที่เลือกยังอยู่ครบ
  const cleric = readAvatar(avatarOfPlayer({ mageTrial: true, clericTrial: true, appearance: "F02:6:1" }))!;
  assert.deepEqual([cleric.job, cleric.look], ["cleric", "F02:6:1"]);
  assert.equal(jobNameOf(avatarOfPlayer({})), "Warrior");
  assert.equal(readAvatar(avatarOfPlayer({ gear }))!.gear.body, "item.x");
  assert.notEqual(avatarOfPlayer({ gear }), avatarOfPlayer({}));
  assert.equal(readAvatar(avatarOfPlayer({ appearance: "bad" }))!.look, DEFAULT_LOOK);
});

test("ไม่ได้ส่งมาหรือผิดรูป = ไม่บอกอาชีพ แสดงเลเวลอย่างเดียว", () => {
  for (const raw of [undefined, null, "", 5, "warrior", "ninja|M01:3:0|||||", "toString|M01:3:0|||||", "warrior|bad|||||", "warrior|M01:3:0||||", `warrior|M01:3:0|${"x".repeat(500)}||||`]) {
    assert.equal(readAvatar(raw), undefined, String(raw));
    assert.equal(jobAndLevel(raw, 7), "Lv. 7");
  }
});
