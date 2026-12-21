import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { FIRST_HUNT, firstHuntOffer } from "../src/logic/quest-offer.ts";
import { MAIN_QUEST_CUES } from "@upclass/shared/data/main-quests.ts";
import { clerkDialogue, storyPortrait } from "../src/logic/quest-dialogue.ts";
import { TUTORIAL_ORDER } from "../src/logic/tutorial.ts";

test("G10.39 clerk invites before joining, collects the report only at the end", () => {
  const welcome = clerkDialogue("join-guild")!.join(" ");
  const report = clerkDialogue("report-guild")!.join(" ");
  assert.match(welcome, /เควสฝึกออกล่า/);
  assert.deepEqual(FIRST_HUNT.goals.map(g=>[g.icon,g.count]), [[{monster:"slime.leaf"},"5 ตัว"],[{item:"mat.slime-jelly"},"1 ชิ้น"]]);
  assert.match(FIRST_HUNT.goals[1]!.title, /เยลลี่สไลม์.*โทบี้/);
  assert.equal(FIRST_HUNT.title, "ชื่อแรกในสมุด");
  assert.deepEqual(firstHuntOffer(true).goals.map(g => g.count), ["5 / 5 ตัว", "1 / 1 ชิ้น"]);
  assert.equal(FIRST_HUNT.goals[0]!.count, "5 ตัว");
  assert.deepEqual(FIRST_HUNT.reward,{baseExp:30,jobExp:15,coins:60,items:[{itemTypeId:"potion.hp-s",qty:10},{itemTypeId:"potion.mp-s",qty:10}]});
  assert.doesNotMatch(welcome, /สมัคร|ลงชื่อ|ดาบ|เงินซื้อยา/);
  assert.match(report, /ส่งเควสเพื่อรับ 30 EXP, 15 Job EXP, 60 เหรียญ/);
  assert.match(report, /ยาฟื้นพลังขวดเล็ก 10 ขวด/);
  assert.match(report, /ยาฟื้นมานาขวดเล็ก 10 ขวด/);
  assert.doesNotMatch(report, /สมัคร/);
  for (const step of TUTORIAL_ORDER) {
    const script = clerkDialogue(step)!;
    assert.ok(script.every(text => text.trim()));
    assert.doesNotMatch(script.join(" "), /กระดานภารกิจ|ลงชื่อเรียบร้อย/);
  }
  assert.equal(clerkDialogue("done"), undefined);
  assert.equal(clerkDialogue(undefined), undefined);
});

test("G10.43 every story speaker has an asset or the player/system renderer", () => {
  const speakers = new Set(MAIN_QUEST_CUES.map(c => c.speaker));
  assert.ok(speakers.has("มีนา") && speakers.has("ผู้เล่น") && speakers.has("ระบบ"));
  for (const name of speakers) {
    const face = storyPortrait(name + " — บทพูด");
    assert.ok(face, name);
    if (face.sprite === "player" || face.sprite === "crest") continue;
    assert.ok(existsSync(new URL("../public/art/v81/npc/portraits/" + face.sprite + ".webp", import.meta.url)), name);
  }
  assert.equal(storyPortrait("มีนา — ค่ะ")?.sprite, "guild-clerk");
  assert.equal(storyPortrait("ยินดีต้อนรับ"), undefined);
  assert.equal(storyPortrait("คนอื่น — ค่ะ"), undefined);
});
