// (G5.128 เจ้าของสั่ง 30 ธ.ค. 2026) แถบลัดและ AUTO ของ Cleric: แยกจาก Mage · ตัวเก่าได้สกิลที่เรียนแล้วครั้งเดียว · ฮีล โล่ วิหาร ใช้ถูกจังหวะ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { book, byId, cooldownMs, firstSlot, keyOf, radius, spellId, supports } from "@upclass/shared/data/cleric-plan.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { cleanHotbar, type HotbarSave } from "@upclass/shared/hotbar.ts";
import { classOfSkill, skillCooldownMs, skillOf } from "@upclass/shared/data/class-books.ts";
import { BLESSING_REACH, BuffClock, CLERIC_BUFF_MS, dueBuff, dueHeal, HEAL_WALK, healWalk, type BuffScene, type Friend } from "../src/logic/auto-buff.ts";
import { AUTO_DEFAULT, AUTO_DEFAULT_SKILLS, AUTO_SAVE_VERSION, autoBuffs, autoLoad, huntingSkills, isAutoBuff, isHuntSkill } from "../src/logic/auto-hunt.ts";
import { HotbarItems, hotbarJob } from "../src/logic/hotbar-items.ts";
import { shotTarget } from "../src/logic/soft-target.ts";
import { iconCut, sheetIconOf } from "../src/logic/skill-icon.ts";
import { skillMpOf } from "../src/logic/novice-tree.ts";
import { SkillQueue } from "../src/logic/skill-queue.ts";
import { sceneWith } from "./scene-methods.ts";

const src = (p: string) => readFileSync(new URL("../" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const NINE = firstSlot.map(spellId);
const HEALS = ["cleric.blessing", "cleric.tide"], BUFFS = ["cleric.shield", "cleric.temple"];
const ATTACKS = NINE.filter((id) => !HEALS.includes(id) && !BUFFS.includes(id));
const RANKS = Object.fromEntries(NINE.map((id) => [id, 1]));
const potion = { kind: "item" as const, id: ITEM.hpPotionM }, mana = { kind: "item" as const, id: ITEM.mpPotionM };
const skill = (id: string) => ({ kind: "skill" as const, id });
const store = () => {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
};
/** เข้าเกมหนึ่งครั้ง: รู้อาชีพ → เซิร์ฟเวอร์ส่งแถบที่จำไว้ */
function enter(server: { saved?: HotbarSave | undefined }, ranks: Record<string, number>, storage = store()) {
  const bar = new HotbarItems(storage);
  bar.connect((layout) => { server.saved = cleanHotbar(JSON.parse(JSON.stringify(layout))); });
  bar.setJob("cleric");
  bar.jobKnown(ranks);
  bar.fromServer(server.saved ? { layout: server.saved } : {});
  return bar;
}

test("a Cleric gets a bar of its own although the room marks it as a caster like the Mage", () => {
  const growth = { jobId: "cleric", combat: { profile: "novice" } };
  assert.equal(hotbarJob(growth, { mageTrial: true }), "cleric");
  // (G1.40) หน้าตาเป็นหน้าที่ผู้เล่นเลือก อาชีพอยู่ที่ clericTrial · หน้าตาอย่างเดียวไม่บอกอาชีพ
  const looks = { mageTrial: true, clericTrial: true, appearance: "F02:6:1" }, mageWithSun = { mageTrial: true, clericTrial: false, appearance: "cleric.sun" };
  assert.equal(hotbarJob(undefined, looks), "cleric");
  assert.equal(hotbarJob(undefined, mageWithSun), "mage");
  assert.equal(hotbarJob({ jobId: "mage", combat: { profile: "novice" } }, { mageTrial: true }), "mage");
  assert.equal(cleanHotbar({ job: "cleric", slots: {} })?.job, "cleric");
});

test("a Cleric who learned skills before the update gets them once, around the potions already there; removed skills stay out", () => {
  const server: { saved?: HotbarSave | undefined } = { saved: { job: "mage", slots: { "3": potion, "7": mana } } };
  const ranks = { "cleric.lance": 5, "cleric.verdict": 2, "cleric.blessing": 1, "cleric.faith": 3 };
  const first = enter(server, ranks);
  assert.deepEqual(first.entries(), { "1": skill("cleric.lance"), "2": skill("cleric.verdict"), "3": potion, "4": skill("cleric.blessing"), "7": mana }, "ยาอยู่ช่องเดิม สกิลติดตัวไม่ลง");
  assert.deepEqual(first.takeFilled(), ["cleric.lance", "cleric.verdict", "cleric.blessing"]);
  assert.deepEqual(first.takeFilled(), [], "บอกผู้เล่นครั้งเดียว");
  assert.equal(server.saved?.job, "cleric");
  // เอาออกเอง แล้วเข้าใหม่จากเครื่องอื่น: ไม่กลับมา
  first.clear("2");
  const again = enter(server, ranks);
  assert.equal(again.keyOfSkill("cleric.verdict"), undefined);
  assert.deepEqual(again.takeFilled(), []);
  assert.deepEqual(again.entries(), first.entries());
  // เรียนเพิ่มทีหลัง: ลงช่องว่างแรกเหมือนอาชีพอื่น
  assert.deepEqual(again.learned(ranks, { ...ranks, "cleric.stream": 1 }).placed, [{ key: "2", id: "cleric.stream" }]);
});

test("a bar the server has never saved is filled once too, and a room change does not fill it again", () => {
  const server: { saved?: HotbarSave | undefined } = {};
  const bar = enter(server, RANKS);
  assert.equal(NINE.every((id) => bar.keyOfSkill(id)), true, "ครบ 9 ท่า");
  bar.takeFilled();
  const key = bar.keyOfSkill("cleric.sun")!;
  bar.clear(key);
  bar.jobKnown(RANKS);
  bar.fromServer({ layout: server.saved! });
  assert.equal(bar.keyOfSkill("cleric.sun"), undefined);
  assert.deepEqual(bar.takeFilled(), []);
});

test("AUTO: five attacks in bar order, two heals and two shields apart; saves before v9 tick all nine once", () => {
  assert.deepEqual(ATTACKS.filter(isHuntSkill), ATTACKS);
  assert.deepEqual([...HEALS, ...BUFFS].filter((id) => isAutoBuff(id) && !isHuntSkill(id)), [...HEALS, ...BUFFS]);
  assert.ok(NINE.every((id) => AUTO_DEFAULT_SKILLS.includes(id)));
  const bar = { "1": skill("cleric.blessing"), "2": skill("cleric.verdict"), "3": skill("cleric.lance"), "4": skill("cleric.temple"), "5": potion };
  assert.deepEqual(huntingSkills(AUTO_DEFAULT, bar, RANKS), ["cleric.verdict", "cleric.lance"]);
  assert.deepEqual(autoBuffs(AUTO_DEFAULT, bar, RANKS), ["cleric.blessing", "cleric.temple"]);
  const old = autoLoad({ skills: ["warrior.skill1"], v: 7 }).skills;
  assert.ok(NINE.every((id) => old.includes(id)));
  assert.deepEqual(autoLoad({ skills: [], v: 7 }).skills, [], "ว่าง = ผู้เล่นเลือกเอง");
  assert.ok(AUTO_SAVE_VERSION >= 9);
  assert.deepEqual(autoLoad({ skills: ["cleric.lance"], v: AUTO_SAVE_VERSION }).skills, ["cleric.lance"], "เอาออกเองแล้วไม่กลับมา");
});

const scene = (o: Partial<BuffScene> = {}): BuffScene => ({ now: 10_000, serverNow: 500_000, me: { hp: 100, maxHp: 100 }, mp: 200, rank: () => 1, ready: () => true, foe: 100, clock: new BuffClock(), ...o });
const friend = (o: Partial<Friend> = {}): Friend => ({ id: "f1", hp: 30, maxHp: 100, away: 300, clear: true, ...o });
const at = (hp: number, o: Partial<BuffScene> = {}) => scene({ me: { hp, maxHp: 100 }, ...o });

test("heals: only below the player's line, never at full health, for me or a party member in reach", () => {
  assert.equal(dueHeal(HEALS, at(100), 95), undefined, "เลือดเต็มไม่ร่ายทิ้ง");
  assert.equal(dueHeal(HEALS, at(55), 55), undefined, "ไม่ต่ำกว่าเส้น");
  assert.deepEqual(dueHeal(HEALS, at(54), 55), { skill: "cleric.blessing" });
  assert.deepEqual(dueHeal(HEALS, at(54, { foe: undefined }), 55), { skill: "cleric.blessing" }, "ฮีลได้แม้ไม่ได้สู้");
  assert.deepEqual(dueHeal(HEALS, at(100), 55, [friend()]), { skill: "cleric.blessing", ally: "f1" });
  assert.deepEqual(dueHeal(HEALS, at(50), 55, [friend()]), { skill: "cleric.blessing", ally: "f1" }, "คนที่เหลือเลือดน้อยสุดก่อน");
  assert.equal(dueHeal(HEALS, at(100), 55, [friend({ away: BLESSING_REACH + 1 })]), undefined);
  assert.equal(dueHeal(HEALS, at(100), 55, [friend({ clear: false })]), undefined, "มีของบัง");
  assert.equal(dueHeal(HEALS, at(100), 55, [friend({ hp: 0 })]), undefined, "ล้มแล้ว ฮีลไม่ได้");
  assert.equal(dueHeal([], at(10), 55), undefined, "เอาออกจาก AUTO แล้ว");
  assert.equal(dueHeal(["cleric.shield"], at(10), 55), undefined);
});

test("G12.45 a hurt friend behind a wall or out of reach: walk there, only when the heal is ready", () => {
  const walk = (f: Partial<Friend>, o: Partial<BuffScene> = {}, ids = HEALS) => healWalk(ids, at(100, o), 55, [friend(f)])?.id;
  assert.equal(walk({ clear: false }), "f1", "มีของบัง");
  assert.equal(walk({ away: BLESSING_REACH + 1 }), "f1", "ไกลเกินฮีล");
  assert.equal(walk({}), undefined, "ฮีลถึงอยู่แล้ว ไม่ต้องเดิน");
  assert.equal(walk({ clear: false, away: HEAL_WALK + 1 }), undefined, "ไกลมาก ไม่ตามไป");
  assert.equal(walk({ clear: false, hp: 60 }), undefined, "ไม่ต่ำกว่าเส้น");
  assert.equal(walk({ clear: false, hp: 0 }), undefined, "ล้มแล้ว");
  assert.equal(walk({ clear: false }, { mp: 0 }), undefined, "มานาไม่พอ สู้ต่อ");
  assert.equal(walk({ clear: false }, { ready: () => false }), undefined, "ติดคูลดาวน์ สู้ต่อ");
  assert.equal(walk({ clear: false }, {}, ["cleric.tide"]), undefined, "เอาพรแห่งวารีออกจาก AUTO");
  assert.equal(healWalk(HEALS, at(100), 55, [friend({ clear: false }), friend({ id: "f2", hp: 10, clear: false })])?.id, "f2", "เลือดน้อยสุดก่อน");
});

test("heals: the water ring when two are hurt near me, or while the single heal is not ready; mana and cooldown respected", () => {
  assert.deepEqual(dueHeal(HEALS, at(40), 55, [friend({ away: radius.tide })]), { skill: "cleric.tide" });
  assert.deepEqual(dueHeal(HEALS, at(40, { ready: (id) => id !== "cleric.blessing" }), 55), { skill: "cleric.tide" });
  assert.equal(dueHeal(HEALS, at(100, { ready: (id) => id !== "cleric.blessing" }), 55, [friend()]), undefined, "เพื่อนอยู่นอกวงน้ำ ไม่ร่ายทิ้ง");
  assert.deepEqual(dueHeal(HEALS, at(40, { ready: (id) => id !== "cleric.tide" }), 55, [friend({ away: 100, hp: 10 })]), { skill: "cleric.blessing", ally: "f1" });
  assert.equal(dueHeal(HEALS, at(40, { mp: byId.blessing.mp - 1 }), 55), undefined);
  const clock = new BuffClock();
  clock.asked("cleric.blessing", 9_900);
  clock.asked("cleric.tide", 9_900);
  assert.equal(dueHeal(HEALS, at(40, { clock }), 55), undefined, "เพิ่งขอไป รอเซิร์ฟเวอร์ตอบ");
});

test("shield and temple: while fighting and only after the last one ended", () => {
  assert.equal(dueBuff(BUFFS, scene({ foe: undefined })), undefined);
  assert.equal(dueBuff(BUFFS, scene()), "cleric.shield");
  assert.equal(dueBuff(HEALS, at(10)), undefined, "ฮีลไม่ปนกับบัฟ");
  const clock = new BuffClock();
  clock.acted({ moveId: "cleric.shield", resolvesAt: 500_000 });
  assert.equal(dueBuff(BUFFS, scene({ clock })), "cleric.temple");
  clock.acted({ moveId: "cleric.temple", resolvesAt: 500_000 });
  assert.equal(dueBuff(BUFFS, scene({ clock })), undefined);
  assert.equal(dueBuff(BUFFS, scene({ clock, serverNow: 500_000 + CLERIC_BUFF_MS["cleric.temple"]! })), "cleric.temple");
  assert.equal(dueBuff(["cleric.temple"], scene({ foe: radius.temple + 1 })), undefined, "มอนยังไม่ถึงวง และยังไม่เจ็บ");
  assert.equal(dueBuff(["cleric.temple"], at(80, { foe: radius.temple + 1 })), "cleric.temple", "โดนยิงไกล");
});

test("shield and temple lengths, and the friend reach, match the server's code", () => {
  const room = src("../server/src/rooms/cleric-light.ts");
  assert.match(room, /this\.friends\(rt, rt\.state, PARTY_BUFF_REACH\)/);
  assert.equal(BLESSING_REACH, 500);
  assert.match(room, new RegExp(`end: this\\.now \\+ ${CLERIC_BUFF_MS["cleric.shield"]}\\b`));
  assert.match(room, new RegExp(`${CLERIC_BUFF_MS["cleric.temple"]}\\b`));
});

test("the shared table shows the cooldown the server uses, shorter with the bell passive", () => {
  for (const key of firstSlot) {
    assert.equal(skillCooldownMs(spellId(key)), cooldownMs(key, 0));
    assert.equal(skillCooldownMs(spellId(key), { "cleric.bell": 5 }), cooldownMs(key, 5));
  }
});

test("each Cleric icon cuts its own cell without touching the neighbours", () => {
  const seen = new Set<string>();
  for (const id of book.keys()) {
    const icon = sheetIconOf(id)!;
    const cut = iconCut(icon);
    seen.add(`${icon.cell}`);
    const col = icon.cell % 4, row = Math.floor(icon.cell / 4);
    assert.ok(cut.x > col / 4 && cut.x + cut.w < (col + 1) / 4 && cut.y > row / 4 && cut.y + cut.h < (row + 1) / 4, id);
  }
  assert.equal(seen.size, book.size);
});

// ---------- ร่ายจริงจากฉาก (เมท็อดตัวจริงของ FieldScene) ----------
const mob = (id: string, x: number) => ({ id, x, y: 0, alive: true });
function field(o: Record<string, unknown> = {}, hidden: string[] = []) {
  const sent: any[] = [], notices: string[] = [];
  const s = sceneWith(["private mpFor(", "private castCleric(", "private castSpell(", "private pressMage541(", "private runMageQueue(", "private mageFree(", "private onRejected("], {
    classOfSkill, skillMpOf, skillOf, clericKeyOf: keyOf, clericSupports: supports, BLESSING_REACH, shotTarget, MAGE_RANGE: 500, handsAllowCast: () => true,
    MAGE_BUSY: "busy", MAGE_CASTING: "casting", SHOT_BLOCKED: "blocked", RIVAL_FAR: "คู่ประลองอยู่ไกลเกินไป", QUIET_REJECTS: new Set(["transferring"]), rejectText: (r: string) => r,
  });
  let n = 0;
  Object.assign(s, {
    knownSkillRanks: RANKS, isMage541: () => true, selfPos: () => ({ x: 0, y: 0 }), selfPose: { kind: "alive" }, serverNow: 1000, rangedReady: 0, clericReady: new Map(), knownMp: 100,
    bossApart: () => false, rangedPlayer: () => ({}), activeGear: () => ({}), targetCandidates: () => [mob("near", 120), mob("far", 300)], shotClear: (_a: unknown, t: { id?: string }) => !hidden.includes(t.id ?? ""),
    clickAttack: { target: undefined }, releaseRanged(this: any) { this.rangedLock = undefined; this.rangedRequest = undefined; }, newRequestId: () => "r" + ++n, stopMapWalk() {}, mageQueue: new SkillQueue(),
    link: { status: "connected", sendAttack: (m: any) => (sent.push(m), true), state: { players: new Map([["f1", { id: "p1", name: "มะลิ", hp: 40, maxHp: 100, x: 200, y: 0 }], ["f2", { id: "p2", name: "ไกล", hp: 40, maxHp: 100, x: 900, y: 0 }]]) } },
    hud: { notice: (t: string) => notices.push(t) }, auto: { active: false, refused() {} }, rangedNoticeAt: 0, clericCastUntil: 0, ...o,
  });
  return { s, sent, notices };
}

test("casting: all nine leave the bar with the message the server reads; attacks aim at a monster, supports do not need one", () => {
  for (const id of NINE) {
    const { s, sent } = field();
    assert.equal(s.pressMage541(id), "casting", id);
    assert.deepEqual([sent.length, sent[0].kind, sent[0].skillId, sent[0].targetId], [1, "skill", id, ATTACKS.includes(id) ? "near" : undefined]);
    const alone = field({ targetCandidates: () => [] });
    assert.equal(alone.s.pressMage541(id), ATTACKS.includes(id) ? "ไม่พบมอนสเตอร์ในระยะร่าย" : "casting", id);
  }
});

test("casting: the chosen friend gets the blessing only, the shield covers the party by itself (G5.209); AUTO names its own receiver", () => {
  for (const id of NINE) {
    const { s, sent } = field({ clericFriend: "f1" });
    s.pressMage541(id);
    assert.equal(sent[0].targetId, id === "cleric.blessing" ? "f1" : ATTACKS.includes(id) ? "near" : undefined, id);
  }
  const far = field({ clericFriend: "f2" });
  assert.match(far.s.pressMage541("cleric.blessing"), /ไกล อยู่ไกลเกินไป/);
  assert.equal(far.sent.length, 0);
  const auto = field({ clericFriend: "f1" });
  assert.equal(auto.s.castSpell("cleric.blessing", ""), "casting");
  assert.equal(auto.sent[0].targetId, undefined, "AUTO ไม่ใช้เพื่อนที่เลือกค้างไว้ เซิร์ฟเวอร์ให้คนที่เจ็บที่สุด");
});

test("G10.92 casting in town: attacks reach the training dummy, heals and shields stay in the field, and nothing is sent away from the dummy", () => {
  for (const id of NINE) {
    const at = field({ town: true, atDummy: true, targetCandidates: () => [mob("town-dummy", 90)] });
    const said = at.s.pressMage541(id);
    if (ATTACKS.includes(id)) assert.deepEqual([said, at.sent[0].targetId], ["casting", "town-dummy"], id);
    else { assert.match(said, /ในทุ่งล่าเท่านั้น/, id); assert.equal(at.sent.length, 0); }
    const away = field({ town: true, atDummy: false });
    assert.match(away.s.pressMage541(id), /ทุ่งล่า/, id);
    assert.equal(away.sent.length, 0, id);
  }
});

test("casting: every refusal says why and sends nothing", () => {
  const says = (o: Record<string, unknown>, hidden: string[] = [], id = "cleric.lance") => {
    const { s, sent } = field(o, hidden);
    const said = s.castSpell(id);
    assert.equal(sent.length, 0, said);
    return said;
  };
  assert.equal(says({ knownSkillRanks: {} }), "ต้องเรียนสกิลนี้ก่อน");
  assert.equal(says({ clericReady: new Map([["cleric.lance", 1500]]) }), "สกิลยังติดคูลดาวน์");
  assert.equal(says({ knownMp: byId.lance.mp - 1 }), "มานาไม่พอ");
  assert.equal(says({ rangedReady: 1200 }), "busy");
  assert.equal(says({}, ["near", "far"]), "blocked");
  assert.match(says({ town: true }), /ทุ่งล่า/);
  assert.match(says({ rivalId: "r1", targetCandidates: () => [] }), /คู่ประลองอยู่ไกล/);
  for (const id of NINE) assert.equal(says({ rivalId: "r1", duelHeld: "การประลองจบแล้ว" }, [], id), "การประลองจบแล้ว", id);
  assert.match(says({}, [], "cleric.faith"), /ติดตัว/);
});

test("G11.97 casting in a duel: all nine work in the field and in town; attacks aim at the rival, heals and the shield stay on the caster", () => {
  for (const town of [false, true]) for (const id of NINE) {
    const { s, sent } = field({ town, rivalId: "r1", clericFriend: "f1", targetCandidates: () => [mob("r1", 200)] });
    assert.equal(s.pressMage541(id), "casting", id);
    assert.deepEqual([sent.length, sent[0].skillId, sent[0].targetId], [1, id, ATTACKS.includes(id) ? "r1" : undefined], `${town} ${id}`);
  }
});

test("casting: a second key during a cast waits its turn; a refusal from the server frees the next cast and says why", () => {
  const { s, sent, notices } = field();
  s.pressMage541("cleric.lance");
  assert.notEqual(s.pressMage541("cleric.verdict"), "casting");
  s.serverNow = s.rangedReady;
  s.runMageQueue();
  assert.deepEqual(sent.map((m) => m.skillId), ["cleric.lance", "cleric.verdict"]);
  s.onRejected({ requestId: sent[1].requestId, reason: "mage-no-target" });
  assert.deepEqual([s.rangedReady, s.clericRequest, s.clericCastUntil, notices.at(-1)], [s.serverNow + 180, undefined, 0, "blocked"]);
});

test("wiring: the bar owns the keys; the board only draws, learns, drags and picks a friend", () => {
  const light = src("playtest/cleric-light.ts"), field = src("src/scenes/FieldScene.ts");
  assert.doesNotMatch(light, /Digit|Numpad|Key\[RTY\]|sendAttack/, "ปุ่มเลขและการร่ายเป็นของแถบลัด");
  assert.match(light, /drag: \(key, e\) => s\.hud\.beginSkillDrag\?\.\(spellId\(key\), e\)/);
  assert.match(field, /spellClass==="mage" \|\| spellClass==="cleric"/);
  assert.match(field, /if \(performance\.now\(\) >= this\.clericCastUntil\) \{\s*this\.link\.cancelMage/, "ปล่อยล็อกเป้าไม่ยกเลิกเวทที่ร่ายอยู่");
  assert.match(field, /this\.potions\.slots\.jobKnown\(this\.knownSkillRanks\);[^\n]*\n\s*this\.showFilled\(\);/);
  assert.match(field, /l\.on\("hotbar", \(e\) => \{ this\.potions\.slots\.fromServer\(e\); this\.showFilled\(\); \}\)/);
});

test("phone: touch buttons draw their icons again when the icon sheet arrives, and the friend picker stays out of the way", () => {
  // จอสัมผัสไม่วาดแถบลัด จึงต้องนับภาพที่มาถึงแยก ไม่เช่นนั้นปุ่มค้างรูปดาบ (เจอตอนลองจริง 30 ธ.ค. 2026)
  const hud = readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8").replace(/\r/g, "");
  assert.match(hud, /version: this\.hotbarDraws\.full \+ this\.skillArtLoads/);
  assert.match(hud, /atlas\.onload=this\.skillArtArrived;/);
  assert.match(hud, /skillArtArrived = \(\): void => \{\n\s+this\.hotbarDirty = true;\n\s+this\.skillArtLoads\+\+;/);
  const layer = readFileSync(new URL("../playtest/cleric-light.ts", import.meta.url), "utf8").replace(/\r/g, "");
  assert.match(layer, /recipient\.hidden = recipient\.length < 2 \|\| !!board \|\| !!s\.social\?\.duel \|\| !!s\.hud\.windowOpen\?\.\(\);/);
});
