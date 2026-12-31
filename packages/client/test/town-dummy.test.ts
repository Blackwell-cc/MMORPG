// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) หุ่นวัดดาเมจฝั่งหน้าจอ: กรอบผล การคลิก ภาพ และสิ่งที่ต้องไม่เห็นหุ่นเป็นมอน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOWN_DUMMY, countDummyHit } from "@upclass/shared/data/town-dummy.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, npcsOnMap } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { RouteGrid, findRoute, type RoutePoint } from "../src/logic/route.ts";
import { dummyClickCounts, dummyMeterView } from "../src/logic/dummy-meter.ts";
import { monsterUnder } from "../src/logic/click-attack.ts";
import { TownDummyView, dummySway } from "../src/art/world/town-dummy-view.ts";
import { monsterCaption, monsterLevelCaption, monsterNameColor } from "../src/art/world/monster-mark.ts";
import { LEVEL_GAP_BASE } from "../src/logic/level-color.ts";

const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("ที่ตั้งไม่ขวางทางเดิน: เส้นทางระหว่างจุดเกิด คน และประตูทุกคู่ในเมืองห่างหุ่นเกิน 100", () => {
  const grid = new RouteGrid(compileCollision(TOWN_01), { radius: PLAYER.bodyRadius });
  const stops: RoutePoint[] = [TOWN_01.spawn, ...npcsOnMap(TOWN_01.id).map((n) => ({ x: n.x, y: n.y + 60 })), ...(TOWN_01.links ?? []).map((l) => l.arrive)];
  const gap = (a: RoutePoint, b: RoutePoint) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((TOWN_DUMMY.x - a.x) * dx + (TOWN_DUMMY.y - a.y) * dy) / len)) : 0;
    return Math.hypot(TOWN_DUMMY.x - a.x - t * dx, TOWN_DUMMY.y - a.y - t * dy);
  };
  let routes = 0;
  for (const from of stops) for (const to of stops) {
    const path = from === to ? undefined : findRoute(grid, from, to);
    if (!path) continue;
    routes++;
    let prev = from;
    for (const p of path) {
      assert.ok(gap(prev, p) > 100, `${from.x},${from.y} ไป ${to.x},${to.y} ห่างหุ่น ${Math.round(gap(prev, p))}`);
      prev = p;
    }
  }
  assert.ok(routes > 200, `${routes} เส้นทาง`);
});

test("กรอบผล: รวม ต่อวินาที แรงสุด จากห้อง · เกิน 5 วินาทีบอกว่าจบรอบและคงผลเดิมไว้", () => {
  assert.equal(dummyMeterView(undefined, 0), undefined, "ยังไม่ตี = ไม่มีกรอบ");
  let r = countDummyHit(undefined, 700, 10_000, 9_800);
  r = countDummyHit(r, 1300, 11_800, 11_600);
  assert.deepEqual(dummyMeterView(r, 11_900), { total: "2,000", dps: "1,000", best: "1,300", note: "โดน 2 ครั้ง", over: false });
  assert.equal(dummyMeterView(r, 16_800)!.over, false, "ครบ 5 วินาทีพอดียังไม่จบ");
  const over = dummyMeterView(r, 16_801)!;
  assert.deepEqual([over.over, over.total, over.dps, over.best], [true, "2,000", "1,000", "1,300"]);
  assert.match(over.note, /ตีอีกครั้งเพื่อเริ่มใหม่/);
});

test("คลิกของสายประชิดในเมือง: บนตัวหุ่นหรือยืนชิดหุ่น = ตี · คลิกพื้นไกลหุ่น = ไม่ฟันลม · NPC ไม่อยู่ในเขตคลิก", () => {
  const far = { x: TOWN_DUMMY.x + 250, y: TOWN_DUMMY.y };
  const beside = { x: TOWN_DUMMY.x + 100, y: TOWN_DUMMY.y };
  assert.ok(dummyClickCounts({ x: TOWN_DUMMY.x, y: TOWN_DUMMY.y - 60 }, far), "คลิกตัวหุ่น");
  assert.ok(!dummyClickCounts({ x: far.x + 60, y: far.y }, far), "คลิกพื้นข้างตัวเอง");
  assert.ok(dummyClickCounts({ x: TOWN_DUMMY.x + 400, y: TOWN_DUMMY.y }, beside), "ยืนชิดหุ่น คลิกตรงไหนก็ตี");
  assert.ok(npcsOnMap(TOWN_DUMMY.mapId).length > 5);
  for (const n of npcsOnMap(TOWN_DUMMY.mapId)) assert.ok(!dummyClickCounts(NPC_BY_ID.get(n.id)!, far), n.name);
});

test("(G2.17 + G3.12) คลิกหุ่น = เลือกเป็นเป้าแบบเดียวกับมอนในทุ่ง · ธนูและเวทไม่ยิงลมในเมือง · คลิก NPC ไม่นับ", () => {
  const beside = { x: TOWN_DUMMY.x + 100, y: TOWN_DUMMY.y };
  assert.ok(!dummyClickCounts({ x: TOWN_DUMMY.x + 400, y: TOWN_DUMMY.y }), "ไม่ใส่ตำแหน่งตัวเรา = ต้องคลิกที่ตัวหุ่น");
  assert.ok(dummyClickCounts({ x: TOWN_DUMMY.x + 400, y: TOWN_DUMMY.y }, beside));
  assert.equal(monsterUnder({ x: TOWN_DUMMY.x, y: TOWN_DUMMY.y }, [{ id: TOWN_DUMMY.id, x: TOWN_DUMMY.x, y: TOWN_DUMMY.y, alive: true }]), TOWN_DUMMY.id);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.leftClick = this\.peaceful \? undefined : /, "ในเมืองจำคลิกเฉพาะตอนใกล้หุ่น");
  assert.match(scene, /const held = aimed && \(pointer\.leftButtonDown\(\)/, "กดค้างที่อื่นในเมืองไม่ยิงลม");
  assert.match(scene, /if \(hit \|\| !this\.atDummy\) \{\s+this\.basicQueuedAt = Number\.NEGATIVE_INFINITY;\s+this\.leftClick = undefined;/, "คลิก NPC ไม่กลายเป็นตีหุ่น");
});

test("ภาพหุ่น: เอนตามแรงตีแล้วหยุดใน 0.5 วินาที ไม่ตาย ไม่มีหลอด · ใช้ภาพฟางเดิมไฟล์เดียว", () => {
  assert.equal(dummySway(Number.POSITIVE_INFINITY, 0.75, 0), 0, "ยังไม่เคยโดน");
  assert.ok(dummySway(0, 0.53, 0) > 0.1 && dummySway(0, 0.53, Math.PI) < -0.1, "เอนไปทางที่โดนตี");
  assert.ok(dummySway(0, 0.75, 0) > dummySway(0, 0.53, 0), "คริติคอลเอนแรงกว่า");
  assert.equal(dummySway(0.5, 0.75, 0), 0);
  const v = new TownDummyView(TOWN_DUMMY.id, TOWN_DUMMY.typeId);
  v.setHp(TOWN_DUMMY.shownHp, TOWN_DUMMY.shownHp);
  v.hit(1, 0.75, 0, false);
  v.tick(1.2);
  assert.ok(v.alive && !v.hidden);
  v.drawBar();
  const art = src("art/world/town-dummy-view.ts");
  assert.match(art, /art\/final\/six-fields\/props\/straw\.webp", import\.meta\.url/);
});

test("ป้ายชื่อ: หุ่นวัดดาเมจ ไม่มีเลเวล สีขาวทุกเลเวลของเรา", () => {
  assert.equal(monsterCaption(TOWN_DUMMY.typeId, 0), "หุ่นวัดดาเมจ");
  assert.equal(monsterLevelCaption(TOWN_DUMMY.typeId, 0), "");
  assert.equal(monsterNameColor(TOWN_DUMMY.typeId, 0), LEVEL_GAP_BASE);
  assert.equal(monsterCaption("no-such-type"), "");
});

test("AUTO มองไม่เห็นหุ่น ทั้งรายการชนิดและเป้า และยังเปิดในเมืองไม่ได้", () => {
  const auto = src("scenes/auto-control.ts");
  assert.match(auto, /state\?\.monsters\?\.forEach\(m => \{ if \(!isTownDummy\(m\)\) known\.add\(m\.typeId\); \}\)/);
  assert.match(auto, /m\.mode !== "dead" && m\.hp > 0 && !isTownDummy\(m\) && !behindGate\(gates, me, m, arm\)\) mobs\.push\(m\)/);
  assert.equal((auto.match(/monsters\??\.forEach\(/g) ?? []).length, 3, "ที่อ่านมอนใหม่ต้องกันหุ่นด้วย");
  assert.match(auto, /state\.monsters\.forEach\(\(m\) => \{ if \(isFieldBoss\(m\.typeId\) && /, "จุดที่สามรับเฉพาะบอสทุ่ง (G12.35)");
  assert.match(src("scenes/FieldScene.ts"), /inField: \(\) => !this\.town,/);
});

test("ฉาก: ต่อสู้ในเมืองเปิดเฉพาะใกล้หุ่น · NPC ได้คลิกก่อน · หุ่นไม่อยู่บนแผนที่ย่อและการเตรียมภาพมอน", () => {
  const f = src("scenes/FieldScene.ts");
  assert.match(f, /private get peaceful\(\): boolean \{ return this\.town && !this\.atDummy && !this\.social\?\.duel; \}/);
  assert.match(f, /this\.handleTownInput\(now, connected, esc\);\s*if \(this\.atDummy\) this\.handleDummyInput\(/);
  assert.match(f, /if \(hit \|\| !this\.atDummy\) \{\s+this\.basicQueuedAt = Number\.NEGATIVE_INFINITY;/);
  assert.match(f, /return sid && !this\.peaceful \? this\.link\.state/, "Archer/Mage");
  assert.match(f, /if \(m\.mode !== "dead" && !isTownDummy\(m\)\) monsters\.push/);
  assert.match(f, /if \(!isTownDummy\(m\)\) types\.add\(m\.typeId\)/);
  assert.match(f, /panel\.update\(this\.atDummy \? dummyMeterView\(this\.dummyRound, this\.serverNow\) : undefined\);/, "เดินออก = กรอบหาย");
});
