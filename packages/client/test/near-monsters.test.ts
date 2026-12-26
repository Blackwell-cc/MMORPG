// (G18.69 แชมป์ E 23 ธ.ค. 2026) เครื่องผู้เล่นเมื่อห้องส่งเฉพาะมอนใกล้ตัว
// AUTO เดินอิสระไม่เห็นเป้า: เดินไปจุดเกิดของชนิดที่ติ๊ก แล้วยืนรอ (ไม่สลับจุด) · แบบรัศมีและติดตามสมาชิกเหมือนเดิม
// พื้นที่ AUTO ที่ส่งให้ห้อง · ปุ่มนำทางเควสไปจุดเกิดเมื่อไม่รู้จักมอนชนิดนั้น · ฮิตและท่าของมอนที่เครื่องไม่มี
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_DEFAULT, AREA_GAP_MS, AreaSync, SITE_CLAIM, SITE_GAP, SITE_GIVE_UP_MS, SITE_SKIP_MS, SITE_WAIT, areaMoved, autoArea, autoSites, huntOrder, siteTaken, siteWait, type AutoSite } from "../src/logic/auto-hunt.ts";
import { planLeg, type AutoWalkHost } from "../src/scenes/auto-walk.ts";
import { MarkArt } from "../src/art/world/archer-mark.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const LEAF = "slime.leaf";
const roam = { ...AUTO_DEFAULT, roam: true, follow: false, targets: [LEAF] };
const sites = autoSites([[LEAF, 1000, 0], [LEAF, 400, 0], ["slime.other", 100, 0]]);
const base = {
  me: { x: 0, y: 0 }, anchor: { x: 0, y: 0 }, mage: false, config: roam,
  mobs: [], drops: [], ready: [], avoid: () => false, clear: () => true, sites,
};

test("G18.69 จุดเกิดจากห้องได้รหัส site:<ลำดับ> คงที่", () => {
  assert.deepEqual(sites.map((s) => s.id), ["site:0", "site:1", "site:2"]);
  assert.deepEqual(sites[1], { id: "site:1", typeId: LEAF, x: 400, y: 0 });
});

test("G18.69 AUTO เดินอิสระไม่เห็นเป้า: ไปจุดเกิดที่ใกล้สุดของชนิดที่ติ๊ก (ชนิดที่ไม่ติ๊กไม่ไป)", () => {
  assert.deepEqual(huntOrder(base), { kind: "approach", id: "site:1", point: sites[1], gap: SITE_GAP });
  assert.equal(huntOrder({ ...base, sites: [] }).kind, "wait", "ห้องไม่มีจุดเกิด (สวิตช์ปิด): รอที่เดิมเหมือนเดิม");
  assert.equal(huntOrder({ ...base, sites: undefined as never }).kind, "wait");
});

test("G18.69 จุดที่เลือกไว้ไม่เปลี่ยน (ไม่เดินสลับสองจุด) · ถึงแล้วยืนรอ · จุดที่เดินไปไม่ได้ข้ามไปจุดถัดไป", () => {
  assert.equal(huntOrder({ ...base, site: "site:0" }).kind === "approach" && (huntOrder({ ...base, site: "site:0" }) as { id: string }).id, "site:0",
    "เลือก site:0 ไว้แล้ว แม้ site:1 ใกล้กว่า");
  assert.deepEqual(huntOrder({ ...base, me: { x: 1000 - SITE_WAIT + 10, y: 0 }, site: "site:0" }), { kind: "wait", site: "site:0" }, "ถึงแล้ว: รอมอนที่จุดนั้นเกิด");
  assert.equal((huntOrder({ ...base, avoid: (id: string) => id === "site:1" }) as { id: string }).id, "site:0", "site:1 เดินไปไม่ได้ (หลบ 3.5 วินาที)");
  assert.equal((huntOrder({ ...base, site: "site:2" }) as { id: string }).id, "site:1", "จุดที่เลือกไว้ไม่ใช่ชนิดที่ติ๊กแล้ว: เลือกใหม่");
  const dead = { id: "m1", typeId: LEAF, x: 1000, y: 0, hp: 0, maxHp: 10 };
  assert.deepEqual(huntOrder({ ...base, mobs: [dead], me: { x: 980, y: 0 }, site: "site:0" }), { kind: "wait", site: "site:0" }, "มอนที่จุดนั้นตาย: ยืนรอ");
});

test("G18.73 roam with nothing to hit: nearest free site outside my own view first, then as before", () => {
  const far = autoSites([[LEAF, 1000, 0], [LEAF, 400, 0], [LEAF, 2600, 0], [LEAF, -3000, 0]]);
  const seen = (p: { x: number }) => Math.abs(p.x) <= 1950;
  assert.equal((huntOrder({ ...base, sites: far, seen }) as { id: string }).id, "site:2", "site:1 is nearer but in view (a free monster there would be visible)");
  assert.equal((huntOrder({ ...base, sites: far, seen, taken: (s) => s.id === "site:2" }) as { id: string }).id, "site:3", "another player is nearer to site:2");
  assert.equal((huntOrder({ ...base, sites: far, seen: () => true }) as { id: string }).id, "site:1", "every site in view: nearest, as in G18.69");
  assert.deepEqual(huntOrder({ ...base, sites: far, seen, taken: () => true }), { kind: "wait" }, "every site has a nearer player: wait here, do not follow them");
  assert.equal((huntOrder({ ...base, sites: far, seen, site: "site:0" }) as { id: string }).id, "site:0", "a chosen free site stays even in view");
  assert.equal((huntOrder({ ...base, sites: far, seen, site: "site:0", taken: (s) => s.id === "site:0" }) as { id: string }).id, "site:2", "chosen site taken by a nearer player: choose again");
  assert.equal(huntOrder({ ...base, sites: [], seen, taken: () => true }).kind, "wait", "near switch off (no sites): unchanged");
});

test("G18.73 waiting at a site: give up after SITE_GIVE_UP_MS with nothing to hit", () => {
  assert.equal(SITE_GIVE_UP_MS, 5000);
  assert.equal(SITE_SKIP_MS, 15_000);
  const wait = { kind: "wait", site: "site:4" } as const;
  assert.deepEqual(siteWait(wait, undefined, 1000), { waitAt: 1000 });
  assert.deepEqual(siteWait(wait, 1000, 1000 + SITE_GIVE_UP_MS - 1), { waitAt: 1000 });
  assert.deepEqual(siteWait(wait, 1000, 1000 + SITE_GIVE_UP_MS), { give: "site:4" });
  assert.deepEqual(siteWait({ kind: "wait" }, 1000, 99_000), {}, "waiting without a site (radius, follow, near off): no timer");
  assert.deepEqual(siteWait({ kind: "approach", id: "m1", point: { x: 0, y: 0 }, gap: 1 }, 1000, 99_000), {}, "a target appeared: timer resets");
});

test("G18.73 a site is taken only by a nearer player within SITE_CLAIM (equal distance: lower id)", () => {
  const s = { x: 0, y: 0 };
  assert.equal(siteTaken({ id: "pb", x: 500, y: 0 }, [{ id: "pa", x: 400, y: 0 }], s), true);
  assert.equal(siteTaken({ id: "pa", x: 400, y: 0 }, [{ id: "pb", x: 500, y: 0 }], s), false);
  assert.equal(siteTaken({ id: "pb", x: 300, y: 0 }, [{ id: "pa", x: 0, y: 300 }], s), true, "tie: lower id keeps it");
  assert.equal(siteTaken({ id: "pa", x: 300, y: 0 }, [{ id: "pb", x: 0, y: 300 }], s), false);
  assert.equal(siteTaken({ id: "pb", x: 5000, y: 0 }, [{ id: "pa", x: SITE_CLAIM + 1, y: 0 }], s), false, "a nearer player who is still far away does not claim it");
});

test("G18.73 two players on roam starting together never head for the same site", () => {
  const S = autoSites([[LEAF, 600, 0], [LEAF, -900, 0], [LEAF, 0, 1300], [LEAF, 1500, 900]]);
  type P = { id: string; x: number; y: number; site?: string | undefined; waitAt?: number | undefined; avoid: Map<string, number>; visits: string[] };
  const pl: P[] = [{ id: "pa", x: 0, y: 0, avoid: new Map(), visits: [] }, { id: "pb", x: 0, y: 0, avoid: new Map(), visits: [] }];
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
  for (let t = 0; t <= 60_000; t += 140) {
    for (const p of pl) {
      for (const [k, until] of p.avoid) if (until <= t) p.avoid.delete(k);
      const taken = (s: AutoSite) => siteTaken(p, pl.filter((o) => o !== p), s);
      const order = huntOrder({ ...base, sites: S, me: p, anchor: p, site: p.site, avoid: (id: string) => p.avoid.has(id), taken, seen: () => false });
      if (order.kind === "approach") {
        if (p.site !== order.id) p.visits.push(order.id);
        p.site = order.id;
        const d = dist(p, order.point);
        const stepLen = Math.min(31, Math.max(0, d - order.gap));
        p.x += ((order.point.x - p.x) / d) * stepLen;
        p.y += ((order.point.y - p.y) / d) * stepLen;
      } else if (order.kind === "wait" && order.site) p.site = order.site;
      const w = siteWait(order, p.waitAt, t);
      if (w.give) {
        p.avoid.set(w.give, t + SITE_SKIP_MS);
        p.site = undefined;
        p.waitAt = undefined;
      } else p.waitAt = w.waitAt;
    }
    if (pl[0]!.site && pl[1]!.site) assert.notEqual(pl[0]!.site, pl[1]!.site, `same site at t=${t}`);
  }
  assert.deepEqual(pl.map((p) => p.visits[0]), ["site:0", "site:1"], "first choice splits (equal distance: lower id keeps the nearest)");
  assert.ok(pl.every((p) => p.visits.length >= 3), `both move on after giving up: ${pl.map((p) => p.visits.join(" ")).join(" | ")}`);
});

test("G18.69 เห็นเป้าแล้วตีเป้า ไม่ไปจุดเกิด · ติดตามสมาชิกและแบบรัศมีไม่ใช้จุดเกิด", () => {
  const live = { id: "m1", typeId: LEAF, x: 100, y: 0, hp: 10, maxHp: 10 };
  assert.equal(huntOrder({ ...base, mobs: [live] }).kind, "attack");
  assert.deepEqual(huntOrder({ ...base, config: { ...roam, follow: true } }), { kind: "wait" }, "ติดตามสมาชิกมาก่อน");
  const radius = { ...roam, roam: false, back: true };
  assert.deepEqual(huntOrder({ ...base, config: radius }), { kind: "wait" }, "แบบรัศมี: ไม่ออกนอกวง");
  assert.equal((huntOrder({ ...base, config: radius, me: { x: 300, y: 0 } }) as { id: string }).id, "home", "แบบรัศมี: กลับจุดเริ่มเหมือนเดิม");
});

test("G18.69 พื้นที่ AUTO ที่ส่งให้ห้อง: แบบรัศมีเท่านั้น (รัศมีเป็นหน่วยโลก) · ส่งใหม่เมื่อขยับเกิน 150 หรือรัศมีเปลี่ยน", () => {
  assert.equal(autoArea(roam, { x: 1, y: 2 }), undefined);
  assert.deepEqual(autoArea({ ...roam, roam: false, radius: 15 }, { x: 100.4, y: 200.6 }), { x: 100, y: 201, r: 15 * 64 });
  const a = { x: 0, y: 0, r: 640 };
  assert.equal(areaMoved(undefined, undefined), false);
  assert.equal(areaMoved(undefined, a), true);
  assert.equal(areaMoved(a, undefined), true);
  assert.equal(areaMoved(a, { ...a }), false);
  assert.equal(areaMoved(a, { ...a, x: 100 }), false);
  assert.equal(areaMoved(a, { ...a, x: 151 }), true);
  assert.equal(areaMoved(a, { ...a, r: 704 }), true);
});

test("G18.69 ส่งพื้นที่ไม่ถี่กว่า 1 วินาที · ปิดส่งทันที · ส่งไม่ได้ (หลุด) ลองใหม่รอบหน้า", () => {
  const sent: unknown[] = [];
  let up = true;
  const send = (x: unknown) => (up ? (sent.push(x), true) : false);
  const s = new AreaSync();
  const a = { x: 0, y: 0, r: 640 };
  s.push(undefined, 0, send);
  assert.deepEqual(sent, [], "ยังไม่มีพื้นที่: ไม่ส่งปิด");
  s.push(a, 0, send);
  s.push(a, 100, send);
  assert.deepEqual(sent, [a], "ซ้ำ: ไม่ส่ง");
  const moved = { ...a, x: 400 };
  s.push(moved, AREA_GAP_MS - 1, send);
  assert.equal(sent.length, 1, "ถี่เกิน");
  s.push(moved, AREA_GAP_MS, send);
  assert.deepEqual(sent, [a, moved]);
  s.push(undefined, AREA_GAP_MS + 1, send);
  assert.deepEqual(sent, [a, moved, undefined], "หยุด AUTO: ปิดทันที");
  assert.equal(s.on, false);
  up = false;
  s.push(a, 5000, send);
  assert.equal(s.on, false, "หลุดอยู่: ยังไม่นับว่าส่ง");
  up = true;
  s.push(a, 5001, send);
  assert.equal(s.on, true);
  up = false;
  s.push(undefined, 5002, send);
  assert.equal(s.on, true, "ปิดไม่สำเร็จ: ยังต้องปิดอีก");
  up = true;
  s.push(undefined, 5003, send);
  assert.equal(s.on, false);
});

test("G18.69 ปุ่มนำทางเควส: ไม่รู้จักมอนชนิดนั้นเลย (อยู่ไกลเกินที่ห้องส่ง) เดินไปจุดเกิดที่ใกล้สุด · ยังรู้จักตัวที่ตายก็ไปที่นั่นเหมือนเดิม", () => {
  const host: Pick<AutoWalkHost, "mapId" | "me" | "links" | "npcs" | "monsters" | "monsterPos" | "drops" | "sites"> = {
    mapId: () => "meadow-01",
    me: () => ({ x: 0, y: 0 }),
    links: () => [],
    npcs: () => [],
    monsters: () => [],
    monsterPos: () => undefined,
    drops: () => [],
    sites: () => [[LEAF, 900, 900], [LEAF, 300, 300], ["slime.other", 50, 50]],
  };
  const target = { kind: "monster", mapId: "meadow-01", typeId: LEAF } as const;
  const leg = planLeg(target, host)!;
  assert.deepEqual({ x: leg.walk.x, y: leg.walk.y, kind: leg.walk.kind, id: leg.walk.id, final: leg.final }, { x: 300, y: 300, kind: "ground", id: "site:1", final: true });
  const dead = planLeg(target, { ...host, monsters: () => [{ id: "m9", typeId: LEAF, x: 700, y: 0, alive: false }] })!;
  assert.equal(dead.walk.id, "m9");
  assert.equal(planLeg(target, { ...host, sites: () => [] }), undefined, "ไม่มีจุดเกิด: เหมือนเดิม");
  assert.equal(planLeg(target, { ...host, sites: undefined }), undefined);
});

test("G18.69 ฮิตและท่าของมอนที่เครื่องไม่มี: ตัวรับทุกตัวข้ามหรือใช้ตำแหน่งในข้อความ ไม่ล้ม ไม่ลอยเลขผิดที่", () => {
  // ตราล่า (Archer): มอนไม่อยู่ในเครื่อง ใช้จุดในข้อความ
  const mark = new MarkArt();
  const ctx: any = new Proxy({}, {
    get: (o: any, k) => (k in o ? o[k] : () => ctx),
    set: (o: any, k, v) => ((o[k] = v), true),
  });
  mark.confirm("ghost", { casterId: "me", count: 3, bonusPct: 20, x: 640, y: 320 }, undefined, 1);
  assert.doesNotThrow(() => mark.impact(ctx, new Map(), 1.1, false));
  assert.doesNotThrow(() => mark.label(ctx, new Map(), 1.1, false, 1, "12px sans-serif", { x: 0, y: 0 }, true));
  // ฉาก: ไม่มีตำแหน่ง = ไม่ลอยเลข · ภาพกะพริบใช้ ?. · ตำแหน่งหาจากมอนที่มีหรือผู้เล่นเท่านั้น
  const scene = src("scenes/FieldScene.ts");
  const onHit = scene.slice(scene.indexOf("  private onHit(e: HitEvent): void {"), scene.indexOf("  private onReward(e: RewardEvent): void {"));
  assert.ok(onHit.indexOf("if (!at) return;") > 0 && onHit.indexOf("if (!at) return;") < onHit.indexOf("this.world.showDamage("));
  assert.match(onHit, /this\.monsters\.get\(e\.targetId\)\?\.sprite\.flashHit/);
  assert.match(scene, /return this\.remotePos\(this\.monsters\.get\(id\)\) \?\? this\.remotePos\(this\.others\.get\(id\)\);/);
  // ตัววาดโลก: ท่ามอนที่ไม่มีตัวข้าม · วงเตือนไม่มีตัวก็ยังเตือน · ลูกศรหาเป้าไม่เจอไม่ยิง
  const world = src("art/world/world.ts");
  assert.match(world, /if \(!slime \|\| !move \|\| move\.telegraphed\) return;/);
  assert.match(world, /const target=targetId \? this\.monsters\.get\(targetId\) : undefined;\n/);
  assert.match(world, /\n    \} else if \(fx && target && targetId/);
  // (G5.97) Fire Ball I ระเบิดครั้งเดียวที่มอนเป้า · ไม่มีทั้งเป้าและตัวที่โดนในเครื่อง = ไม่วาด
  assert.match(world, /const focus=\(fx\.action\.targetId && this\.monsters\.get\(fx\.action\.targetId\)\) \|\| target;\n      if\(focus && fx\.burstAt===undefined\)/);
  assert.match(src("art/world/archer-art.ts"), /const t = monsters\.get\(e\.targetId\);\n    if \(!t && !e\.air\) return;/);
});

test("G18.69 ฉากต่อสายครบ: ขอจุดเกิดครั้งเดียวต่อห้อง · ส่งพื้นที่เฉพาะตอนต่ออยู่ · AUTO หยุดแล้วส่งปิด · ชนิดมอนรวมจุดเกิด", () => {
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /l\.on\("monsterSites", \(e\) => \{ this\.monsterSites = e; \}\)/);
  assert.match(scene, /const sitesKey = `\$\{state\.mapId\}\|\$\{this\.link\.sessionId\}`;/);
  assert.equal(scene.split("sites: () => this.siteRows(),").length - 1, 2, "AUTO และปุ่มนำทาง");
  assert.match(scene, /sendArea: area => this\.link\.status === "connected" && this\.transferTo === undefined && \(this\.link\.sendAutoArea\?\.\(area\) \?\? false\)/);
  assert.match(scene, /this\.monsterSites\.mapId === this\.mapId \? this\.monsterSites\.sites : \[\]/, "จุดเกิดของแมพอื่นไม่ใช้");
  const control = src("scenes/auto-control.ts");
  assert.match(control, /this\.run = undefined;\n    this\.syncArea\(undefined, performance\.now\(\)\);/);
  assert.match(control, /if \(this\.area\.on\) this\.syncArea\(undefined, now\);/);
  // (G18.73) ชนิดจากจุดเกิดยังอยู่ ผ่าน huntTypes (ตรวจละเอียดใน auto-near-keep.test.ts)
  assert.match(control, /const sites = this\.host\.sites\?\.\(\) \?\? \[\];\n\s+const ids = huntTypes\(known, sites\.map\(\(\[typeId\]\) => typeId\)/);
  const net = src("net/connection.ts");
  assert.match(net, /requestMonsterSites\(\): boolean \{\n    if \(this\.state\?\.nearMonsters !== true\) return false;/, "ห้องที่ไม่บอกว่ารับ (เซิร์ฟเวอร์เก่า เมือง สวิตช์ปิด): ไม่ส่ง ไม่ถูกตัดวน");
  assert.match(net, /sendAutoArea\(area: AutoAreaMessage \| undefined\): boolean \{\n    if \(this\.state\?\.nearMonsters !== true\) return false;\n    return this\.send\(C2S\.autoArea, area \?\? \{\}\);/);
});

test("G18.69 กับ G12.17: เป้าที่เสียเลือดหลุดวงข้ามน้ำยังตีให้จบก่อน แม้มีจุดเกิด · ตายแล้วกลับวง ไม่ไปจุดเกิด (แบบรัศมี)", async () => {
  const { MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
  const { waterBetween } = await import("../src/logic/auto-water.ts");
  const water = waterBetween(MEADOW_01.id)!;
  const anchor = { x: 4390, y: 2770 };
  const config = { ...AUTO_DEFAULT, targets: ["crab.pebble"], radius: 5 };
  const crabSites = autoSites([["crab.pebble", 6000, 3000], ["crab.pebble", 4100, 2300]]);
  const crab = { id: "band-m17", typeId: "crab.pebble", x: 4274, y: 2436, hp: 25, maxHp: 218, shield: 0, shieldMax: 120 };
  const plan = (cfg: typeof config, mobs: typeof crab[]) => huntOrder({ me: { x: 4344, y: 2366 }, anchor, config: cfg, mage: false, archer: true, archerReach: 500,
    focus: "band-m17", mobs, drops: [], ready: [], avoid: () => false, clear: () => true, water, sites: crabSites });
  assert.equal(plan(config, [crab]).kind, "attack", "G12.17: ตีให้จบก่อน");
  const after = plan(config, []);
  assert.ok(after.kind === "approach" && after.id === "home", "ตายแล้ว: กลับวง (แบบรัศมีไม่ใช้จุดเกิด)");
  const roamCfg = { ...config, roam: true };
  assert.equal(plan(roamCfg, [crab]).kind, "attack", "เดินอิสระ: เห็นเป้าที่สู้อยู่ ตีก่อน");
  const next = plan(roamCfg, []);
  assert.ok(next.kind === "approach" && next.id === "site:1", "เดินอิสระ: ไม่มีเป้าแล้วจึงไปจุดเกิดที่ใกล้สุด");
});
