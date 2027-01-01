// (G10.87 แชมป์ 1 ม.ค. 2027) จุดสำรวจทุกจุดของเควสจริงมีของให้เดินไปหา และกดสำรวจครั้งเดียวจบ
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MAIN_QUEST_DATA, MAIN_QUEST_REACH, mainQuestPoint, type MainQuestAction, type MainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_MS, SURVEY_POINTS, surveyPoint } from "@upclass/shared/data/survey.ts";
import * as MAPS from "@upclass/shared/data/maps.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { SURVEY_ART, surveyArt, surveySpots, type SurveySprite } from "../src/logic/survey-spots.ts";
import { CAMERA_ZOOM } from "../src/logic/camera-zoom.ts";
import { clearOf, surveyMarkBox } from "../src/art/world/survey-point.ts";
import { surveyBar, surveyOf, surveyWords } from "../src/logic/survey.ts";
import { MainQuestControl, type MainQuestHost } from "../src/scenes/main-quest-control.ts";

const PUBLIC = new URL("../public/", import.meta.url);
const ART_SOURCE = readFileSync(new URL("../src/art/world/map-art.ts", import.meta.url), "utf8");
const artDir = (mapId: string): string => {
  const dir = ART_SOURCE.match(new RegExp(`"${mapId}": "(art/[^"]+)"`))?.[1];
  assert.ok(dir, `${mapId} มีโฟลเดอร์ภาพ`);
  return dir;
};
const spritesOf = (mapId: string) => JSON.parse(readFileSync(new URL(artDir(mapId) + "manifest.json", PUBLIC), "utf8")).sprites as Record<string, SurveySprite>;
const layoutOf = (mapId: string): MapLayout => {
  const found = [...Object.values(MAPS.MAP_LAYOUTS), ...(Object.values(MAPS) as unknown as MapLayout[])].find((m) => m?.id === mapId && Array.isArray(m.props));
  assert.ok(found, `${mapId} มีผัง`);
  return found;
};
const mapIds = [...new Set(SURVEY_POINTS.map((p) => p.mapId))];
const BODY = 18;

test("ทุกขั้นตรวจนอกเมืองเป็นจุดสำรวจ เอกสารในเมืองไม่ใช่", () => {
  let outside = 0;
  let town = 0;
  for (const q of MAIN_QUEST_DATA as readonly any[]) for (const o of q.objectives) {
    if (o.kind !== "inspect-confirm") {
      assert.equal(surveyPoint(q.id, o.key), undefined, `${q.id} ${o.key}`);
      continue;
    }
    const point = mainQuestPoint(o.target);
    const inTown = point.mapId === "town-01";
    assert.equal(surveyPoint(q.id, o.key)?.id, inTown ? undefined : point.id, `${q.id} ${o.key}`);
    inTown ? town++ : outside++;
  }
  assert.ok(outside >= 89 && town === 2, `นอกเมือง ${outside} เมือง ${town}`);
});

for (const mapId of mapIds) {
  test(`${mapId}: ทุกจุดมีของ ภาพมีจริง ยืนสำรวจได้ และของไม่จมในที่ชน`, () => {
    const layout = layoutOf(mapId);
    const sprites = spritesOf(mapId);
    const world = compileCollision(layout);
    const points = SURVEY_POINTS.filter((p) => p.mapId === mapId);
    const spots = surveySpots(layout, sprites);
    assert.deepEqual(spots.map((s) => s.pointId), points.map((p) => p.id));
    points.forEach((p, i) => {
      const s = spots[i]!;
      assert.equal(isBlocked(world, p.x, p.y, BODY), false, `${p.id}: จุดยืนเดินถึงได้`);
      assert.ok(Math.hypot(s.x - p.x, s.y - p.y) <= MAIN_QUEST_REACH, `${p.id}: เห็นของในระยะสำรวจ`);
      assert.ok(s.height >= 80 && s.height <= 160, `${p.id}: สูงครึ่งตัวถึงหนึ่งตัวคน (${s.height})`);
      if (!s.sprite) return;
      assert.ok(existsSync(new URL(artDir(mapId) + sprites[s.sprite]!.file, PUBLIC)), `${p.id}: มีไฟล์ ${sprites[s.sprite]!.file}`);
      assert.equal(isBlocked(world, s.x, s.y, 14), false, `${p.id}: ของไม่ซ้อนที่ชน`);
    });
    // ตารางชี้ภาพที่มีจริงทุกชื่อ และจุดติดกันไม่ใช่ของชิ้นเดิม
    (SURVEY_ART[mapId] ?? []).forEach(([art], n) => {
      const file = sprites[surveyArt(mapId, n, sprites)!.sprite]!.file;
      assert.ok(file.includes(`/${art}.`) || file.startsWith(`${art}.`), `${mapId} ${art} → ${file}`);
    });
    assert.ok(SURVEY_ART[mapId], `${mapId} เลือกของไว้แล้ว`);
    const added = spots.filter((s) => s.sprite).map((s) => s.sprite);
    if (added.length > 1) assert.ok(new Set(added).size >= Math.min(added.length, 2), `${mapId}: ของไม่เหมือนกันหมด`);
  });
}

test("แมพหรือเควสที่เพิ่มทีหลังและยังไม่ได้เลือกของ: ใช้ของที่แมพมี · ไม่มีภาพเลยก็ไม่พัง", () => {
  const layout = { ...layoutOf("jadecrag-valley-01"), id: "future-map" };
  const points: MainQuestPoint[] = [{ id: "new-1", mapId: "future-map", x: 588, y: 2228, label: "ใหม่" }];
  const sprites = spritesOf("jadecrag-valley-01");
  const [spot] = surveySpots(layout, sprites, points);
  assert.match(sprites[spot!.sprite!]!.file, /cairn/);
  assert.deepEqual(surveySpots(layout, {}, points), [{ pointId: "new-1", x: 588, y: 2228, height: 0 }]);
  assert.deepEqual(surveySpots({ ...layout, id: "no-quest" }, sprites), []);
  // แมพเดิมที่มีจุดเพิ่มเกินรายการ: วนของเดิม
  assert.ok(surveyArt("meadow-01", 7, spritesOf("meadow-01")));
});

test("แถบเวลาใช้เวลาของเซิร์ฟเวอร์", () => {
  assert.deepEqual(surveyBar(10_000 + SURVEY_MS, 10_000), { seconds: 4, fraction: 0 });
  assert.deepEqual(surveyBar(12_000, 10_000), { seconds: 2, fraction: 0.5 });
  assert.deepEqual(surveyBar(10_000, 11_000), { seconds: 1, fraction: 1 });
});

test("ไอคอนและแถบเลื่อนพ้นปุ่มและขอบจอ ที่ว่างอยู่แล้วไม่ขยับ", () => {
  const panel = { x: 0, y: 0, w: 320, h: 210 }, edge = { x: -900, y: -900, w: 900, h: 3000 };
  const overlaps = (b: { left: number; right: number; top: number; bottom: number }, r: typeof panel) => b.left < r.x + r.w && b.right > r.x && b.top < r.y + r.h && b.bottom > r.y;
  for (const [x, y] of [[20, 190], [300, 200], [310, 100], [5, 400], [700, 300]] as const) {
    const s = surveyMarkBox({ point: { id: "p", x, y }, bar: { seconds: 2, fraction: 0.5 } });
    const at = { left: x + s.left, right: x + s.right, top: y + s.top, bottom: y + s.bottom };
    const { dx, dy } = clearOf(at, [panel, edge]);
    const moved = { left: at.left + dx, right: at.right + dx, top: at.top + dy, bottom: at.bottom + dy };
    assert.ok(!overlaps(moved, panel) && !overlaps(moved, edge), `${x},${y}`);
    if (x === 700) assert.deepEqual([dx, dy], [0, 0]);
  }
});

const AT = surveyPoint("main-return-03", "inspect-front")!;
const MINA: MainQuestPoint = { id: "mina", mapId: "town-01", x: 0, y: 0, label: "มีนา" };
const quest = (status: "active" | "ready"): MainQuestView => ({
  questId: "main-return-03", episode: 3, title: "ป้ายเก่า", status, npc: MINA, canAccept: false, canSubmit: status === "ready",
  dialogue: status === "active" ? [{ speaker: "ผู้เล่น", text: "ป้ายยังอยู่" }, { speaker: "ไค", text: "ดูดี ๆ" }] : [],
  ...(status === "active" ? { objective: { key: "inspect-front", label: "ป้ายเก่า", progress: 0, goal: 1, target: AT } } : {}),
});
function scene() {
  const sent: MainQuestAction[] = [], log: string[] = [];
  let me = { x: AT.x + 30, y: AT.y };
  const host: MainQuestHost = {
    connected: () => true, position: () => me, mapId: () => "meadow-01", navigate: (p) => log.push("ไป " + p.id),
    send: (a) => { sent.push(a); return true; }, requestId: () => "r" + sent.length, notice: (t) => log.push("เตือน " + t),
    talk: (_id, title) => log.push("หน้าคุย " + title), halt: () => log.push("หยุดเดิน"), say: (t) => log.push("พูด " + t), good: (t) => log.push("ดี " + t),
  };
  const c = new MainQuestControl(host);
  c.receive(quest("active"));
  return { c, sent, log, move: (x: number) => { me = { x, y: AT.y }; } };
}
const start = (s: ReturnType<typeof scene>) => s.c.surveyStarted({ requestId: s.sent.at(-1)!.requestId, questId: "main-return-03", objectiveKey: "inspect-front", until: 9000 });

test("ถึงจุดแล้วปุ่มเป็นสำรวจ กดครั้งเดียวเริ่มเลยไม่เปิดหน้าคุย บทขึ้นเหนือหัว จบแล้วไปส่งต่อได้", () => {
  const s = scene();
  assert.equal(s.c.guide?.label, "สำรวจ");
  assert.equal(s.c.surveyPoint?.id, AT.id);
  s.c.press(); s.c.press(); s.c.press();
  assert.equal(s.sent.length, 1, "กดรัวส่งครั้งเดียว");
  assert.deepEqual(s.log, ["หยุดเดิน"]);
  assert.equal(s.c.surveyUntil, undefined, "แถบขึ้นเมื่อเซิร์ฟเวอร์เริ่มจับเวลา");
  start(s);
  assert.equal(s.c.surveyUntil, 9000);
  assert.deepEqual([s.c.waiting, s.c.ready, s.c.guide?.label], [true, false, "กำลังสำรวจ"], "E ไม่ทำอะไรระหว่างสำรวจ");
  assert.equal(s.log.at(-1), "พูด ป้ายยังอยู่ ไค: ดูดี ๆ");
  s.c.result({ requestId: s.sent[0]!.requestId, ok: true });
  assert.deepEqual([s.c.surveying, s.c.surveyPoint], [false, undefined], "แสงและไอคอนหายทันที");
  s.c.receive(quest("ready"));
  assert.match(s.log.at(-1)!, /^ดี สำรวจเสร็จแล้ว · ต่อไป: /);
  assert.ok(!s.log.some((l) => l.startsWith("หน้าคุย")));
  s.c.onward()!.onPress();
  assert.equal(s.log.at(-1), "ไป mina");
});

test("เซิร์ฟเวอร์หยุดกลางทาง = บอกเหตุ และกดใหม่ได้ทันที", () => {
  const s = scene();
  s.c.press(); start(s);
  s.c.result({ requestId: s.sent[0]!.requestId, ok: false, reason: "survey-moved" });
  assert.match(s.log.at(-1)!, /^เตือน หยุดสำรวจแล้ว เพราะขยับตัว/);
  assert.equal(s.c.surveyReady, true);
  s.c.press();
  assert.equal(s.sent.length, 2);
  // หลุดระหว่างสำรวจ: ไม่ส่งซ้ำเอง กลับมาแล้วกดใหม่ได้
  s.c.reconnect();
  assert.deepEqual([s.sent.length, s.c.surveying, s.c.surveyReady], [2, false, true]);
  // ข้อมูลเควสที่ส่งมาระหว่างสำรวจ (ขั้นเดิม) ไม่หยุดแถบ
  s.c.press(); start(s);
  s.c.receive(quest("active"));
  assert.equal(s.c.surveying, true);
});

test("ไกลเกินระยะ = นำทาง ไม่ใช่สำรวจ · ขั้นไม่มีบทก็ยังมีข้อความ", () => {
  const s = scene();
  s.move(AT.x + MAIN_QUEST_REACH + 10);
  assert.equal(s.c.surveyReady, false);
  s.c.press();
  assert.deepEqual([s.sent.length, s.log.at(-1)], [0, "ไป " + AT.id]);
  assert.equal(surveyWords({ ...quest("active"), dialogue: [] }), "กำลังดูป้ายเก่า");
  assert.equal(surveyOf(quest("ready")), undefined);
});

test("(G10.95) ยืนสำรวจแล้วเห็นตัวละคร: จุดใกล้ขอบแมพที่กล้องหยุดไม่ไปอยู่ใต้กล่องบนจอ 1366×768", () => {
  const scale = CAMERA_ZOOM.baseScale, W = 1366, H = 768;
  // สถานะซ้ายบน · แชตซ้ายล่าง · แผนที่ย่อและเควสฝั่งขวา · แถบสกิล · ปุ่มบนสุด
  const boxes = [[0, 0, 320, 255], [0, 500, 345, 768], [1035, 0, 1366, 768], [380, 655, 980, 768], [590, 0, 1035, 90]] as const;
  const onScreen = (at: number, world: number, view: number) => {
    const half = view / 2 / scale;
    return (at - Math.min(Math.max(at, half), world - half)) * scale + view / 2;
  };
  for (const p of SURVEY_POINTS) {
    const layout = (Object.values(MAPS) as unknown as MapLayout[]).find((m) => m?.id === p.mapId && Array.isArray(m.props))!;
    const x = onScreen(p.x, layout.width, W), y = onScreen(p.y, layout.height, H);
    for (const [x0, y0, x1, y1] of boxes) assert.ok(x < x0 - 25 || x > x1 + 25 || y < y0 || y - 60 > y1, `${p.mapId} ${p.id} อยู่ที่ ${Math.round(x)},${Math.round(y)} ใต้กล่อง`);
  }
});
