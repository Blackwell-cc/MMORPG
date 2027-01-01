// (G9.123 แชมป์ · เจ้าของแจ้ง 31 ธ.ค. 2026) จอโหลดค้างที่ 15% ตอนข้ามแมพ
// เหตุจริง: ภาพเวทของ Cleric ที่ยังไม่จบ (ฮีล ตราแสง มอนช้า) วาดต่อตอนห้องใหม่ยังไม่ส่งรายชื่อผู้เล่น/มอน
//   → อ่าน state.players ที่ยังไม่มี → พังระหว่างวาด (นอก FrameGuard ของฉาก) → ลูปของ Phaser หยุดถาวร
import { FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { LIGHT_EVENT } from "@upclass/shared/data/cleric.ts";

(globalThis as any).matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { connectCleric } = await import("../playtest/cleric-light.ts");

(FakeEl.prototype as any).getContext = () => ctx();
/** ctx ที่รับทุกคำสั่งวาด */
const ctx = () => new Proxy({ globalAlpha: 1 } as any, { get: (t, k) => (k in t ? t[k] : () => ctx()), set: (t, k, v) => ((t[k] = v), true) });

function scene(jobId = "archer") {
  const heard = new Map<string, (e: any) => void>();
  const events = new EventEmitter(), linkEvents = new EventEmitter();
  const room = { name: "field", onMessage: (type: string, fn: (e: any) => void) => { heard.set(type, fn); return () => heard.delete(type); } };
  const old = { players: new Map([["me", { x: 10, y: 10 }]]), monsters: new Map([["m1", { x: 20, y: 20, hp: 5 }]]) };
  const link: any = { room, state: old, sessionId: "me", on: (k: string, fn: (e: any) => void) => { linkEvents.on(k, fn); return () => linkEvents.off(k, fn); } };
  const s: any = {
    link, events, world: {}, serverNow: 0, lastGrowth: { jobId, skillRanks: {} },
    cameras: { main: { worldView: { left: 0, right: 800, top: 0, bottom: 600 } } }, hud: { notice() {} }, game: { canvas: {} },
  };
  return { s, link, events, say: (e: any) => heard.get(LIGHT_EVENT)!(e) };
}

test("G9.123 Cleric light left over from the old map does not break drawing while the new room has no players yet", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const { s, link, events, say } = scene();
  const gameEvents = new EventEmitter();
  connectCleric({ scene: { getScenes: () => [s] }, events: gameEvents } as any);
  t.mock.timers.tick(150);
  assert.equal(events.listenerCount("cleric:paint"), 1, "ต่อกับฉากแล้ว");
  // ฮีลเพิ่งขึ้น ตัวมอนยังช้าอยู่ แล้วก้าวเข้าประตู
  say({ kind: "aid", id: "cleric.blessing", action: "a1", actor: "me", target: "me", amount: 9 });
  say({ kind: "slow", action: "a2", actor: "me", targets: ["m1"], ms: 4000 });
  for (const front of [false, true]) events.emit("cleric:paint", ctx(), front, false, new Map(), new Map());
  // Colyseus สร้างวัตถุสถานะก่อน รายชื่อผู้เล่นและมอนมาทีหลัง
  for (const state of [{}, { players: undefined, monsters: undefined }, undefined]) {
    link.state = state;
    for (const front of [false, true]) assert.doesNotThrow(() => events.emit("cleric:paint", ctx(), front, false, new Map(), new Map()));
  }
  gameEvents.emit("destroy");
});

test("G9.123 the Cleric's own heal-target list survives a map change: the new room has a state before it has players", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  (globalThis as any).Option ??= class extends FakeEl { constructor(text: string, value: string) { super("option"); this.textContent = text; this.value = value; } };
  const { s, link, events } = scene("cleric");
  const gameEvents = new EventEmitter();
  connectCleric({ scene: { getScenes: () => [s] }, events: gameEvents } as any);
  t.mock.timers.tick(150);
  assert.equal(events.listenerCount("postupdate"), 1, "ผังของ Cleric ต่อกับฉากแล้ว");
  for (const state of [{}, { players: undefined }, undefined]) {
    link.state = state;
    assert.doesNotThrow(() => events.emit("postupdate"));
  }
  link.state = { players: new Map([["me", { id: "p", x: 1, y: 1, hp: 1 }]]), monsters: new Map() };
  assert.doesNotThrow(() => events.emit("postupdate"), "รายชื่อมาแล้วทำงานต่อ");
  gameEvents.emit("destroy");
});

test("G9.123 one frame that fails while drawing does not stop the game loop: the engine asks for the next frame", async () => {
  const { FrameGuard, FRAME_FAILS_TO_TELL } = await import("../src/logic/frame-guard.ts");
  const logged: unknown[] = [], told: boolean[] = [];
  let bad = 1, drawn = 0;
  const game = { step(this: unknown, _t: number, _d: number) { assert.equal(this, game); if (bad-- > 0) throw new TypeError("Cannot read properties of undefined (reading 'get')"); drawn++; } };
  new FrameGuard((e) => logged.push(e), (on) => told.push(on)).wrapStep(game);
  // แบบเดียวกับ Phaser: ขอเฟรมถัดไปหลังก้าวจบเท่านั้น ข้อผิดพลาดที่หลุดออกมา = ไม่มีเฟรมถัดไป
  const loop = (n: number) => { for (let i = 0; i < n; i++) game.step(i * 16, 16); };
  assert.doesNotThrow(() => loop(5));
  assert.deepEqual([drawn, logged.length, told], [4, 1, []]);
  bad = FRAME_FAILS_TO_TELL;
  loop(FRAME_FAILS_TO_TELL + 1);
  assert.deepEqual([told, logged.length], [[true, false], 1], "พังนานบอกผู้เล่น หายแล้วปิดเอง ลงคอนโซลครั้งเดียวต่อชนิด");
});

test("G9.123 the guard sits around the whole engine step before the loop starts, and the drawing surface is reset after a failure", async () => {
  const { readFileSync } = await import("node:fs");
  const src = (p: string) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
  assert.match(src("src/game-start.ts"), /postBoot: \(g\) => \{\s*const guard = new FrameGuard\([\s\S]*?guard\.wrapStep\(g\);\s*startHiddenLoop\(g, \(step\) => guard\.run\(step\)\)/);
  // Phaser: postBoot ถูกเรียกก่อน loop.start(this.step.bind(this))
  const phaser = src("node_modules/phaser/src/core/Game.js");
  assert.ok(phaser.indexOf("this.config.postBoot(this)") > 0 && phaser.indexOf("this.config.postBoot(this)") < phaser.indexOf("this.loop.start(this.step.bind(this))"));
  assert.match(src("src/art/world/world.ts"), /this\.render\(\);\s*\} catch \(err\) \{[\s\S]*?this\.ctx\.reset\(\);[\s\S]*?throw err;/);
});
