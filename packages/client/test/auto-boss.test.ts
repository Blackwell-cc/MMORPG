// (G12.35 เจ้าของสั่ง 31 ธ.ค. 2026) AUTO ตีบอสทุ่งเหมือนมอนอื่น ติ๊กไว้ตั้งแต่แรก · เอาติ๊กออก = เดินออกจากลาน
// ทุกข้อไล่จากทะเบียนกลาง: บอสหรือมอนใหม่ที่ AUTO ตีไม่ได้ = แดง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { BOSS_ARENA, FIELD_BOSSES, bossTypesOf, fieldBoss, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { AUTO_DEFAULT, AUTO_DEFAULT_SKILLS, huntOrder, isHuntSkill, movesCaster } from "../src/logic/auto-hunt.ts";
import { BOSS_AWAY_MS, BOSS_CLEAR, BOSS_IN_ID, BOSS_LEVEL_GAP, BOSS_SKIP_MS, BOSS_STAND, BossAway, BossFalls, BossHomes, bossHome, targetsAtLevel, throughArena } from "../src/logic/auto-boss.ts";
import { StallWatch } from "../src/logic/auto-live.ts";
import { autoKey, autoOldKey, loadAuto, saveAuto, type AutoStore } from "../src/logic/auto-save.ts";
import { itemSources } from "../src/logic/bag-v88.ts";
import { monsterUnder } from "../src/logic/click-attack.ts";
import { collisionFor } from "../src/logic/map-collision.ts";
import { FIRST_MAP } from "@upclass/shared/constants.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const me = { x: 0, y: 0 };
const mob = (id: string, typeId: string, x: number, o: object = {}) => ({ id, typeId, hp: 100, maxHp: 100, x, y: 0, ...o });
const pick = (o: Partial<Parameters<typeof huntOrder>[0]>, hitting: string[] = []) => {
  const r = huntOrder({ me, anchor: me, config: { ...AUTO_DEFAULT, targets: ["slime.leaf"] }, mage: false, mobs: [], drops: [], ready: [], avoid: () => false, clear: () => true, threat: (id) => hitting.includes(id), ...o });
  return r.kind === "attack" ? r.target.id : r.kind === "approach" ? "to " + r.id : r.kind;
};
const store = (init: Record<string, unknown> = {}): AutoStore => {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};
const bossIds = FIELD_BOSSES.map((b) => b.type.typeId);

test("every monster marked as a boss has a full row in the registry", () => {
  for (const def of Object.values(MONSTER_TYPES)) if (def.boss) assert.ok(fieldBoss(def.typeId), `${def.typeId}: add a row in shared/data/field-bosses.ts`);
  assert.equal(new Set(bossIds).size, bossIds.length);
  const views = /BOSS_VIEWS[^{]*\{([^}]*)\}/.exec(read("../src/art/world/world.ts"))![1]!;
  for (const b of FIELD_BOSSES) {
    const id = b.type.typeId, map = MAP_LAYOUTS[b.mapId];
    assert.ok(isFieldBoss(id) && b.type.boss, id);
    assert.equal(!!MONSTER_TYPES[id], b.open, id);
    assert.ok(b.homes.length && b.loot.length && b.fallMs > 0, id);
    // แมพที่สวิตช์ยังปิดไม่มีผัง: ตรวจตอนรันด้วยสวิตช์ชุดออนไลน์
    if (map) for (const h of b.homes) assert.ok(!isBlocked(collisionFor(b.mapId, FIRST_MAP), h.x, h.y, b.type.bodyRadius), `${id}: home is blocked`);
    assert.ok(views.includes(`"${id}"`), `${id}: no picture in BOSS_VIEWS`);
    assert.equal(bossTypesOf(b.mapId).includes(id), b.open, id);
    // คลิกกลางตัวและใกล้ขอบบนโดน · นอกตัวไม่โดน
    const at = [{ id, x: 500, y: 900, alive: true }], up = 900 - b.body.up;
    for (const y of [up, up - b.body.ry * 0.9]) assert.equal(monsterUnder({ x: 500, y }, at), id, id);
    assert.equal(monsterUnder({ x: 500 + b.body.rx * 1.05, y: up }, at), undefined, id);
    if (b.open) assert.ok(itemSources(b.loot[0]!.id).some((s) => s.monsterTypeId === id && s.mapIds[0] === b.mapId), id);
  }
});

test("AUTO with the first settings attacks every monster and boss in the data, near and from afar, for every reach", () => {
  for (const typeId of Object.keys(MONSTER_TYPES)) {
    const { config } = loadAuto(store(), "p", "some-map", [typeId, "slime.leaf"], FIRST_MAP.id);
    assert.ok(config.targets.includes(typeId), typeId);
    for (const kind of [{ mage: false }, { mage: true }, { mage: false, archer: true }, { mage: false, melee: 100 }]) {
      assert.equal(pick({ ...kind, config, mobs: [mob("m", typeId, 60)] }), "m", typeId);
      assert.equal(pick({ ...kind, config, mobs: [mob("m", typeId, 900)] }), "to m", typeId);
    }
  }
});

test("a ticked boss comes before every other monster, also those that hit us, and while others fight it; one we started is finished first", () => {
  for (const id of bossIds) {
    const config = { ...AUTO_DEFAULT, targets: ["slime.leaf", id], fair: true };
    assert.equal(pick({ config, mobs: [mob("s", "slime.leaf", 60), mob("b", id, 700)] }), "to b", id);
    assert.equal(pick({ config, mobs: [mob("b", id, 100, { hp: 50 })], contested: () => true }), "b", id);
    assert.equal(pick({ config, mobs: [mob("s", "slime.leaf", 60), mob("b", id, 700)] }, ["s"]), "to b", id);
    assert.equal(pick({ config, mobs: [mob("s", "slime.leaf", 60, { hp: 40 }), mob("b", id, 100)], focus: "s" }), "s", "finish the one we started");
    assert.equal(pick({ config, mobs: [mob("b", id, 1000)] }), "wait", "outside the hunt circle");
    assert.equal(pick({ config, skipBoss: true, mobs: [mob("b", id, 60)] }, ["b"]), "wait", "about to stop: walk out, no fight");
  }
});

test("an unticked boss is never fought, except when standing still was chosen and it hits us", () => {
  for (const id of bossIds) {
    assert.equal(pick({ mobs: [mob("b", id, 60)] }), "wait", id);
    assert.equal(pick({ mobs: [mob("b", id, 60)] }, ["b"]), "wait", id);
    const hold = { ...AUTO_DEFAULT, targets: ["slime.leaf"], hold: true };
    assert.equal(pick({ config: hold, mobs: [mob("b", id, 60)] }), "wait", id);
    assert.equal(pick({ config: hold, mobs: [mob("b", id, 60)] }, ["b"]), "b", id);
  }
});

test("unticked: walks out of the arena, hunts nothing inside, and ends when the boss is calm, dead or long out of sight", () => {
  for (const b of FIELD_BOSSES) for (const home of b.homes) {
    const id = b.type.typeId, a = new BossAway(), at = { x: home.x - 130, y: home.y }, yes = () => true;
    const boss = (o: object = {}) => ({ id, typeId: id, hp: 900, maxHp: 1000, x: home.x - 30, y: home.y - 40, mode: "chase", ...o });
    a.update([boss()], () => false, 0);
    assert.equal(a.step(at, yes, yes), undefined, "a boss that does not hit us is ignored");
    a.update([boss()], () => true, 0);
    assert.deepEqual(a.home, home);
    const goal = a.step(at, yes, yes)!;
    assert.ok(Math.hypot(goal.x - home.x, goal.y - home.y) > BOSS_ARENA);
    assert.equal(a.step(at, yes, yes), goal, "keeps the same way out");
    a.fail();
    assert.notDeepEqual(a.step(at, yes, yes), goal, "a blocked way is not tried again");
    assert.equal(a.step({ x: home.x + BOSS_CLEAR, y: home.y }, yes, yes), undefined, "outside");
    a.update([boss()], () => false, 10_000);
    assert.ok(a.home, "others still fight it");
    a.update([], () => false, 10_000 + BOSS_AWAY_MS);
    assert.ok(a.home);
    a.update([], () => false, 10_001 + BOSS_AWAY_MS);
    assert.equal(a.home, undefined);
    for (const end of [boss({ hp: 0, mode: "dead" }), boss({ hp: 1000, mode: "idle" })]) {
      a.update([boss()], () => true, 0);
      a.update([end], () => false, 9000);
      assert.equal(a.home, undefined);
    }
  }
  const off = (p: { x: number }) => p.x > 50;
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 60)], off }), "wait", "no target inside the arena");
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 60)], off }, ["s"]), "s", "one that hits us at the edge is fought");
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 400)], off }, ["s"]), "wait", "but we do not walk back in for it");
  assert.deepEqual(bossHome({ typeId: "not.listed", x: 5, y: 6 }), { x: 5, y: 6 }, "a boss without a row: around where it stands");
});

test("a ticked boss is fought from inside its arena only: walk back in first, and no dash while it stands at the edge", () => {
  const dash = AUTO_DEFAULT_SKILLS.filter((s) => isHuntSkill(s) && movesCaster(s)), still = AUTO_DEFAULT_SKILLS.find((s) => isHuntSkill(s) && !movesCaster(s))!;
  assert.ok(dash.length && still);
  for (const b of FIELD_BOSSES) {
    const id = b.type.typeId, home = { x: 0, y: 0 }, config = { ...AUTO_DEFAULT, targets: [id], roam: true };
    const fight = (x: number, bossX: number, o: object = {}) => huntOrder({ me: { x, y: 0 }, anchor: home, config, mage: false, mobs: [{ ...mob("b", id, 0), x: bossX, y: 0 }], drops: [], ready: [...dash, still].map((s) => ({ id: s, reach: 400 })), avoid: () => false, clear: () => true, arena: () => home, ...o });
    const out = fight(BOSS_ARENA + 7, BOSS_ARENA - 20);
    assert.ok(out.kind === "approach" && out.id === BOSS_IN_ID && out.point.x === BOSS_STAND.back, id);
    const edge = fight(BOSS_STAND.back, BOSS_ARENA - 20);
    assert.ok(edge.kind === "attack" && edge.skill === still, `${id}: dash at the edge`);
    const mid = fight(100, 0);
    assert.ok(mid.kind === "attack" && mid.skill === dash[0], `${id}: dash is fine in the middle`);
    assert.equal(fight(BOSS_ARENA + 7, BOSS_ARENA - 20, { avoid: (x: string) => x === BOSS_IN_ID }).kind, "attack", "the way back is blocked: do not stand still");
  }
  // บอสที่มีหลายลาน: จำลานที่เห็นตอนสงบ แม้พุ่งไปใกล้ลานอื่น
  const many = FIELD_BOSSES.find((b) => b.homes.length > 1)!, homes = new BossHomes(), id = many.type.typeId, [one, two] = many.homes;
  const seen = (p: object, hp: number) => ({ id, typeId: id, maxHp: 100, hp, mode: "idle", ...p }) as never;
  homes.note([seen({ x: one!.x, y: one!.y }, 100)]);
  homes.note([seen({ x: two!.x, y: two!.y }, 60)]);
  assert.deepEqual(homes.of(seen({ x: two!.x, y: two!.y }, 60)), one);
  homes.note([seen({ x: two!.x, y: two!.y }, 100)]);
  assert.deepEqual(homes.of(seen({ x: one!.x, y: one!.y }, 60)), two);
});

test("saved settings: bosses are ticked for players from before, and what a player unticks stays unticked", () => {
  const boss = bossTypesOf(FIRST_MAP.id)[0]!, types = [...FIELD_MONSTER_TYPE_IDS, boss], [a, b] = FIELD_MONSTER_TYPE_IDS as [string, string];
  const targets = (s: AutoStore, t: readonly string[] = types) => loadAuto(s, "p", FIRST_MAP.id, t, FIRST_MAP.id).config.targets;
  assert.deepEqual(targets(store()), types, "nobody saved anything");
  for (const old of [store({ [autoKey("p")]: { v: 9, targets: { [FIRST_MAP.id]: [a] } } }), store({ [autoOldKey(FIRST_MAP.id, "p")]: { v: 9, targets: [a] } })])
    assert.deepEqual(targets(old), [a, boss], "saved before: own choice kept, boss added");
  const s = store();
  const config = loadAuto(s, "p", FIRST_MAP.id, types, FIRST_MAP.id).config;
  saveAuto(s, "p", FIRST_MAP.id, { ...config, targets: types.filter((t) => t !== boss && t !== b) }, types);
  assert.deepEqual(targets(s), types.filter((t) => t !== boss && t !== b));
  assert.deepEqual(targets(s, [...types, "new.monster"]), [...types.filter((t) => t !== boss && t !== b), "new.monster"], "a monster added later is ticked by itself");
  saveAuto(s, "p", "other-map", config, ["x.y"]);
  saveAuto(s, "p", FIRST_MAP.id, { ...config, targets: [a] });
  assert.deepEqual(targets(s), types.filter((t) => t !== boss && t !== b), "types not all known yet: the unticked list is left alone");
});

test("a boss that refills its shield is not given up on; one that cannot be hurt at all is, after 20 s", () => {
  const run = (life: (t: number) => { hp: number; shield: number }, refills: boolean) => {
    const w = new StallWatch();
    for (let t = 0; t <= 60_000; t += 500) if (w.attack({ id: "b", ...life(t) }, t, refills)) return t;
    return undefined;
  };
  // โล่หมด เลือดลงถึง 70% แล้วโล่เต็มใหม่ ผู้เล่นคนเดียวตีโล่นานเกิน 20 วินาที
  const boss = (t: number) => t < 10_000 ? { hp: 1160 - t / 250, shield: 0 } : { hp: 1120, shield: 270 - (t - 10_000) / 250 };
  assert.ok(run(boss, false) !== undefined);
  assert.equal(run(boss, true), undefined);
  assert.equal(run(() => ({ hp: 1000, shield: 100 }), true), 20_000);
});

test("no page of the game names a boss by hand: everything is read from the registry", () => {
  const src = new URL("../src/", import.meta.url), own = /(oak|guardian|queen|boar)-(view|rig|size)\.|^art\/world\/world\.ts$/;
  const files = (readdirSync(src, { recursive: true }) as string[]).map((f) => f.replaceAll("\\", "/")).filter((f) => /\.(ts|mjs)$/.test(f) && !own.test(f));
  assert.ok(files.length > 100);
  for (const f of files) {
    const text = readFileSync(new URL(f, src), "utf8");
    for (const id of bossIds) assert.ok(!text.includes(`"${id}"`), `${f} names ${id}`);
    assert.doesNotMatch(text, /\b(OAK|GUARDIAN|QUEEN|BOAR)_(ID|HOME)\b/, f);
  }
});

test("(G12.40) AUTO does not start a boss far above the character, unless only bosses are ticked", () => {
  const src = read("../src/scenes/auto-control.ts");
  assert.match(src, /targetsAtLevel\(live\.targets, cur\.me\?\.level \?\? 99\)/);
  for (const b of FIELD_BOSSES.filter((x) => x.open)) {
    const id = b.type.typeId, level = b.type.level!, all = ["slime.leaf", id];
    assert.deepEqual(targetsAtLevel(all, level - BOSS_LEVEL_GAP - 1), ["slime.leaf"], id + ": too low");
    assert.deepEqual(targetsAtLevel(all, level - BOSS_LEVEL_GAP), all, id + ": close enough");
    assert.deepEqual(targetsAtLevel([id], 1), [id], id + ": the player ticked only the boss");
  }
});

test("wiring: the scene code follows the ticks, and a stop in the middle of a boss fight leaves the arena first", () => {
  const src = read("../src/scenes/auto-control.ts");
  assert.match(src, /const shun = r\.ending \? bosses : bosses\.filter\(m => !c\.targets\.includes\(m\.typeId\) \|\| /);
  assert.match(src, /skipBoss:!!r\.ending,arena:m=>this\.homes\.of\(m\),/);
  assert.match(src, /known = new Set<string>\(\[\.\.\.first, \.\.\.bossTypesOf\(mapId\)\]\)/);
  assert.match(src, /this\.stall\.attack\(order\.target, now, isFieldBoss\(order\.target\.typeId\)\)/);
  assert.doesNotMatch(src + read("../vite.config.ts"), /AUTO_BOSS/);
});

test("(G12.42) two falls to the same boss: AUTO leaves that boss alone for 10 minutes, for every boss in the registry", () => {
  for (const [i, id] of bossIds.entries()) {
    const other = bossIds[(i + 1) % bossIds.length]!, f = new BossFalls();
    f.hurt(id, 1000);
    assert.equal(f.fell(1100), undefined, "the first fall says nothing");
    assert.equal(f.skips(id, 1200), false);
    f.hurt(id, 50_000);
    assert.equal(f.fell(54_000), id, "a small monster may land the last hit");
    assert.deepEqual([f.skips(id, 54_001), f.skips(other, 54_001)], [true, false]);
    f.hurt(id, 60_000);
    assert.equal(f.fell(60_001), undefined, "told once only");
    assert.equal(f.skips(id, 54_000 + BOSS_SKIP_MS - 1), true);
    assert.equal(f.skips(id, 54_000 + BOSS_SKIP_MS), false);
    f.hurt(id, 2_000_000);
    assert.equal(f.fell(2_000_001), undefined, "counting starts over after the 10 minutes");
    f.forgive(id);
    f.hurt(id, 2_100_000);
    assert.equal(f.fell(2_100_001), undefined, "a click on the boss clears the count");
    f.hurt(other, 2_200_000);
    assert.equal(f.fell(2_200_001), undefined, "another boss has its own count");
    assert.equal(f.fell(2_200_002), undefined, "a fall without a boss");
    f.hurt(id, 2_300_000);
    assert.equal(f.fell(2_310_000), undefined, "the boss hit us long before the fall");
  }
});

test("(G12.42) a boss left alone: hunts the others, hits back when the boss hits first", () => {
  for (const id of bossIds) {
    const config = { ...AUTO_DEFAULT, targets: ["slime.leaf", id] }, spare = (t: string) => t === id;
    const mobs = [mob("s", "slime.leaf", 300), mob("b", id, 60)];
    assert.equal(pick({ config, mobs, spare }), "to s", id);
    assert.equal(pick({ config, mobs: [mobs[1]!], spare }), "wait", id);
    assert.equal(pick({ config, mobs, spare }, ["b"]), "b", id);
    assert.equal(pick({ config, mobs }), "b", id);
  }
});

test("(G12.42) wiring: falls are counted from the hit that killed us, and a click or a tap on the boss clears them", () => {
  const src = read("../src/scenes/auto-control.ts"), scene = read("../src/scenes/FieldScene.ts");
  assert.match(src, /spare:id=>this\.bossFalls\.skips\(id,now\)/);
  assert.match(src, /if \(!this\.run && now - this\.fellAt > 2000\) return;/);
  assert.match(scene, /if \(e\.killed\) this\.auto\.fell\(\);/);
  assert.equal(scene.match(/this\.auto\.pointed\(/g)?.length, 2, "mouse and touch");
});

test("(G12.43) a boss left alone: AUTO walks out of its arena, hit or not, and stays out until the skip ends", () => {
  for (const b of FIELD_BOSSES) for (const home of b.homes) {
    const id = b.type.typeId, a = new BossAway(), yes = () => true, arenas = [{ ...home }], at = { x: home.x + 60, y: home.y };
    const calm = { id: "b", typeId: id, hp: 1000, maxHp: 1000, ...home, mode: "idle" }, angry = { ...calm, hp: 400, mode: "chase" };
    a.update([angry], () => true, 0, () => home, arenas, at);
    const goal = a.step(at, yes, yes)!;
    assert.ok(Math.hypot(goal.x - home.x, goal.y - home.y) > BOSS_ARENA, id);
    for (const t of [1000, 5 * BOSS_AWAY_MS]) for (const seen of [[calm], []]) {
      a.update(seen, () => false, t, () => home, arenas, goal);
      assert.deepEqual([a.home, a.goal], [home, goal], "calm or out of sight: still away, hunting around the way out");
    }
    assert.equal(a.step(goal, yes, yes), undefined, "outside: free to hunt");
    a.update([calm], () => false, 400_000, () => home, [], goal);
    assert.equal(a.home, undefined, "the skip is over");
    a.update([calm], () => false, 400_001, () => home, arenas, at);
    assert.ok(a.step(at, yes, yes), "stood up next to a calm boss: walk out too");
    a.clear();
    a.update([calm], () => false, 400_002, () => home, arenas, goal);
    assert.equal(a.home, undefined, "outside already: nothing to walk away from");
  }
});

test("(G12.43) the arena of a skipped boss is remembered per map, and given back by a click, a kill or the time", () => {
  for (const b of FIELD_BOSSES) {
    const id = b.type.typeId, home = b.homes[0]!, f = new BossFalls(), fall = (t: number) => { f.hurt(id, t); f.fell(t); };
    f.note(id, "here", home);
    fall(1);
    assert.deepEqual(f.arenas("here", 2), []);
    fall(3);
    assert.deepEqual(f.arenas("here", 4), [home]);
    assert.deepEqual(f.arenas("elsewhere", 4), []);
    assert.deepEqual(f.arenas("here", 3 + BOSS_SKIP_MS), []);
    fall(1_000_000); fall(1_000_001);
    f.forgive(id);
    assert.deepEqual(f.arenas("here", 1_000_002), []);
  }
});

test("(G12.43) no target inside the arena or straight across it; the boss at the edge does not pull us back in", () => {
  const h = { x: 0, y: 0 }, out = { x: BOSS_CLEAR, y: 0 };
  assert.equal(throughArena(out, { x: 300, y: 0 }, [h]), true);
  assert.equal(throughArena(out, { x: -BOSS_CLEAR - 50, y: 0 }, [h]), true, "the far side");
  assert.equal(throughArena(out, { x: BOSS_CLEAR + 200, y: 100 }, [h]), false);
  assert.equal(throughArena(out, { x: BOSS_CLEAR, y: 250 }, [h]), false, "along the edge");
  assert.equal(throughArena(out, { x: 300, y: 0 }, []), false);
  for (const id of bossIds) {
    const config = { ...AUTO_DEFAULT, targets: ["slime.leaf", id] }, spare = (t: string) => t === id;
    const at = { x: BOSS_CLEAR, y: 0 }, b = { ...mob("b", id, 0), x: BOSS_CLEAR - 60 };
    const o = { me: at, anchor: at, config, spare, arena: () => h, off: (p: { x: number; y: number }) => throughArena(at, p, [h]), mobs: [b] };
    assert.equal(pick(o, ["b"]), "b", id + ": in reach and hitting us, hit back from here");
    assert.equal(pick(o), "wait", id);
  }
});

test("(G12.43) wiring: standing still keeps hitting back only, the others leave", () => {
  const src = read("../src/scenes/auto-control.ts");
  assert.match(src, /const arenas = r\.ending \|\| c\.hold \? \[\] : this\.bossFalls\.arenas\(r\.mapId, now\);/);
  assert.match(src, /!c\.hold && this\.bossFalls\.skips\(m\.typeId, now\)/);
  assert.match(src, /throughArena\(me, p, arenas\)/);
});
