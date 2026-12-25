// (G18.83 แชมป์ ทีม H) สรุปผลของเครื่องมือวัดเครื่องช้า (tools/e2e/frame-groups.mjs): กลุ่มโค้ดจากตัวอย่าง CPU เฟรมช้า เวลาเธรด
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
// @ts-expect-error เครื่องมือ .mjs ไม่มีชนิด
import { codePath, frameGroup, frameStats, groupProfile, threadBusy } from "../../../tools/e2e/frame-groups.mjs";

const ORIGIN = "http://localhost:5555";

test("codePath: Vite dev urls become short paths; browser functions have none", () => {
  assert.equal(codePath(`${ORIGIN}/src/art/world/world.ts?t=123`), "client/art/world/world.ts");
  assert.equal(codePath(`${ORIGIN}/@fs/D:/MMORPG/packages/shared/src/data/maps.ts`), "shared/data/maps.ts");
  assert.equal(codePath(`${ORIGIN}/node_modules/.vite/deps/phaser.js?v=ab12`), "deps/phaser.js");
  assert.equal(codePath(`${ORIGIN}/node_modules/.vite/deps/@colyseus_sdk.js?v=ab12`), "deps/@colyseus_sdk.js");
  assert.equal(codePath(""), "");
});

test("frameGroup: world.ts and the Codex painters split by function name; generic painter helpers pass to the caller", () => {
  assert.equal(frameGroup("client/art/world/world.ts", "drawNameplates"), "labels");
  assert.equal(frameGroup("client/art/world/world.ts", "drawWarrior"), "characters");
  assert.equal(frameGroup("client/art/world/world.ts", "showDamage"), "effects");
  assert.equal(frameGroup("client/art/world/world.ts", "render"), "world");
  assert.equal(frameGroup("client/art/world/codex/painters.js", "paintNumbers"), "labels");
  assert.equal(frameGroup("client/art/world/codex/painters.js", "ellipse"), undefined);
  assert.equal(frameGroup("client/art/world/slime.ts", "draw"), "monsters");
  assert.equal(frameGroup("client/art/world/map-art.ts", "drawTiles"), "ground");
  assert.equal(frameGroup("client/art/hud/art-hud.ts", "update"), "hud");
  assert.equal(frameGroup("client/net/link.ts", "onMessage"), "network");
  assert.equal(frameGroup("deps/@colyseus_sdk.js", "decode"), "network");
  assert.equal(frameGroup("client/scenes/FieldScene.ts", "update"), "logic");
  assert.equal(frameGroup("shared/rules/collision.ts", "blocked"), "logic");
  assert.equal(frameGroup("deps/phaser.js", "step"), undefined);
  assert.equal(frameGroup("", "drawImage"), undefined);
});

test("frameGroup: every client source file falls in some group (none silently lost)", () => {
  const root = new URL("../src/", import.meta.url);
  const files: string[] = [];
  const walk = (dir: URL, rel: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(new URL(`${e.name}/`, dir), `${rel}${e.name}/`);
      else if (/\.(ts|mjs|js)$/.test(e.name) && !/\.d\.m?ts$/.test(e.name)) files.push(`client/${rel}${e.name}`);
    }
  };
  walk(root, "");
  assert.ok(files.length > 200, `${files.length} files`);
  // painters.js: ตัวช่วยกลางไม่มีกลุ่มโดยตั้งใจ (นับให้ผู้เรียก)
  const lost = files.filter((f) => !/codex\/painters\.js$/.test(f) && !frameGroup(f, "someFunction"));
  assert.deepEqual(lost, []);
});

/** โปรไฟล์จำลอง: ต้นไม้ (root → rAF ของ Phaser → FieldScene.update → world.render → ...) ตัวอย่างห่างกัน 1 ms */
function profile() {
  const f = (id: number, functionName: string, url: string, children: number[] = [], extra = {}) => ({
    id, callFrame: { functionName, url, lineNumber: id * 10, columnNumber: 0, scriptId: "1" }, children, ...extra,
  });
  const nodes = [
    f(1, "(root)", "", [2, 20, 30, 31, 40]),
    f(2, "step", `${ORIGIN}/node_modules/.vite/deps/phaser.js?v=1`, [3, 9]),
    f(3, "update", `${ORIGIN}/src/scenes/FieldScene.ts`, [4]),
    f(4, "render", `${ORIGIN}/src/art/world/world.ts`, [5, 7, 8], { positionTicks: [{ line: 1500, ticks: 2 }, { line: 1520, ticks: 1 }] }),
    f(5, "drawNameplates", `${ORIGIN}/src/art/world/world.ts`, [6]),
    f(6, "fillText", ""),
    f(7, "draw", `${ORIGIN}/src/art/world/slime.ts`, [10]),
    f(8, "drawImage", ""),
    f(9, "renderWebGL", `${ORIGIN}/node_modules/.vite/deps/phaser.js?v=1`),
    f(10, "ellipse", `${ORIGIN}/src/art/world/codex/painters.js`),
    f(20, "onmessage", `${ORIGIN}/node_modules/.vite/deps/@colyseus_sdk.js?v=1`, [21]),
    f(21, "onHit", `${ORIGIN}/src/scenes/FieldScene.ts`, [22]),
    f(22, "showDamage", `${ORIGIN}/src/art/world/world.ts`),
    f(30, "(garbage collector)", ""),
    f(31, "(program)", ""),
    f(40, "(idle)", ""),
  ];
  // ตัวอย่าง: ป้าย 4 · มอน 2 (1 ใน ellipse ของ painters = นับให้ slime) · render เอง 3 (drawImage 1 + ตัวเอง 2) · Phaser 1
  //   ข้อความ: onHit→showDamage 2 (effects, ผ่านเครือข่าย) · GC 1 · program 1 · idle 5
  const samples = [6, 6, 6, 5, 7, 10, 8, 4, 4, 9, 22, 22, 30, 31, 40, 40, 40, 40, 40];
  return { nodes, samples, timeDeltas: samples.map(() => 1000), startTime: 0, endTime: samples.length * 1000 };
}

test("groupProfile: each sample goes to the deepest game frame with a group; browser calls count for their caller", () => {
  const r = groupProfile(profile(), { frames: 2 });
  const g = Object.fromEntries(r.groups.map((x: { group: string; ms: number }) => [x.group, x.ms]));
  assert.deepEqual(g, { labels: 4, world: 2 + 1, monsters: 2, effects: 2, phaser: 1, gc: 1, browser: 1 });
  assert.equal(r.busyMsPerFrame, 7, "14 ms ไม่ว่าง (ไม่นับ idle 5) / 2 เฟรม");
  assert.equal(r.idleMsPerFrame, 2.5);
  assert.equal(r.networkAllMsPerFrame, 1, "ทุกอย่างที่วิ่งจากข้อความเซิร์ฟเวอร์: 2 ms / 2 เฟรม");
  assert.deepEqual(r.topFns[0], { group: "labels", fn: "drawNameplates", path: "client/art/world/world.ts", line: 51, ms: 4, msPerFrame: 2 });
  assert.deepEqual(r.nativeTop.labels, [{ name: "fillText", msPerFrame: 1.5 }]);
  assert.deepEqual(r.nativeTop.world, [{ name: "drawImage", msPerFrame: 0.5 }]);
  assert.deepEqual(r.worldLines[0], { fn: "render", line: 1500, msPerFrame: 1 });
  const pctSum = r.groups.reduce((s: number, x: { pct: number }) => s + x.pct, 0);
  assert.ok(Math.abs(pctSum - 100) < 0.5, String(pctSum));
});

test("frameStats: median, p95, frames over 33 and 50 ms, and the first seconds kept apart", () => {
  // 100 เฟรม: 90 เฟรมปกติ 16.7 · 6 เฟรม 40 · 4 เฟรม 80 (2 ใน 5 วินาทีแรก)
  const rows: number[][] = [];
  let t = 0;
  for (let i = 0; i < 100; i++) {
    const gap = i < 2 || i >= 98 ? 80 : i >= 92 ? 40 : 16.7;
    t += gap;
    rows.push([i < 2 ? t : 6000 + t, gap, 3]);
  }
  const s = frameStats(rows, { from: 0 });
  assert.equal(s.frames, 100);
  assert.equal(s.median, 16.7);
  assert.equal(s.p95, 40);
  assert.equal(s.max, 80);
  assert.equal(s.over33, 10);
  assert.equal(s.over50, 4);
  assert.deepEqual(s.firstSeconds, { ms: 5000, over50: 2, worst: 80 });
  assert.deepEqual(s.after, { over33: 8, over50: 2 });
});

test("threadBusy: busy time per thread between the page's marks, overlaps counted once, per frame", () => {
  const ev = [
    { ph: "M", name: "process_name", pid: 1, tid: 0, args: { name: "Renderer" } },
    { ph: "M", name: "thread_name", pid: 1, tid: 1, args: { name: "CrRendererMain" } },
    { ph: "M", name: "process_name", pid: 2, tid: 0, args: { name: "GPU Process" } },
    { ph: "M", name: "thread_name", pid: 2, tid: 5, args: { name: "CrGpuMain" } },
    { ph: "R", name: "sl-from", cat: "blink.user_timing", pid: 1, tid: 1, ts: 1_000_000 },
    { ph: "R", name: "sl-to", cat: "blink.user_timing", pid: 1, tid: 1, ts: 1_100_000 },
    { ph: "X", cat: "toplevel", pid: 1, tid: 1, ts: 990_000, dur: 20_000 },
    { ph: "X", cat: "toplevel", pid: 1, tid: 1, ts: 1_005_000, dur: 10_000 },
    { ph: "X", cat: "toplevel", pid: 2, tid: 5, ts: 1_050_000, dur: 60_000 },
  ];
  const r = threadBusy(ev, { fromMark: "sl-from", toMark: "sl-to", frames: 5 });
  assert.equal(r.spanMs, 100);
  assert.deepEqual(r.threads, [
    { name: "gpu/CrGpuMain", msPerFrame: 10, busyPct: 50 },
    { name: "page/CrRendererMain", msPerFrame: 3, busyPct: 15 },
  ]);
  assert.match(threadBusy(ev, { fromMark: "x", toMark: "y" }).error, /ไม่พบ/);
});
