// แก้บั๊กการเล่นและการควบคุม 28 ธ.ค. 2026: G2.22 G2.23 G5.112 G5.113 G5.115 G11.55 G11.58 G17.44 G15.53
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { AwayWatch } from "../src/logic/away.ts";
import { isStreamProp } from "../src/logic/auto-water.ts";
import { clearTarget, sightFor } from "../src/logic/clear-target.ts";
import { shotTarget } from "../src/logic/soft-target.ts";
import { FRAME_BROKEN, FRAME_FAILS_TO_TELL, FrameGuard } from "../src/logic/frame-guard.ts";
import { InputSender } from "../src/logic/input.ts";
import { collisionFor } from "../src/logic/map-collision.ts";
import { SkillQueue } from "../src/logic/skill-queue.ts";
import { STICK_ZONE, touchLayout } from "../src/logic/touch-layout.ts";
import { ChatControl } from "../src/scenes/chat-control.ts";
import { methodText, sceneText, sceneWith } from "./scene-methods.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r/g, "");

// ---------- G2.22 ----------

const page = () => {
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false });
  return { win: win as any, doc: doc as any, fire: (t: EventTarget, type: string) => t.dispatchEvent(new Event(type)) };
};
const walker = () => {
  const sent: unknown[] = [], moves = new InputSender();
  moves.next({ x: 1, y: 0 }, 0);
  const s = sceneWith(["private stopWalkAway("], {});
  Object.assign(s, {
    auto: { active: false }, input: { keyboard: { resetKeys() {} } }, moves, transferTo: undefined,
    link: { status: "connected", sendInput: (m: unknown) => sent.push(m) }, serverDelay: { sent() {} },
  });
  return { s, sent, moves };
};

test("G2.22 leaving the page tells the room to stop once, and coming back lets the walk go on", () => {
  const p = page(), { s, sent } = walker();
  const watch = new AwayWatch(() => s.stopWalkAway(), p);
  p.fire(p.win, "blur");
  p.doc.hidden = true;
  p.fire(p.doc, "visibilitychange");
  assert.deepEqual(sent, [{ seq: 2, moveX: 0, moveY: 0 }], "one stop for blur and hidden together");
  assert.equal(watch.away, true);
  p.doc.hidden = false;
  p.fire(p.doc, "visibilitychange");
  assert.equal(watch.away, false);
  p.fire(p.win, "blur");
  assert.equal(sent.length, 1, "standing still: nothing to send");
  p.fire(p.win, "pointerdown");
  assert.equal(watch.away, false, "a tap means the player is here");
  watch.destroy();
  p.fire(p.win, "blur");
  assert.equal(watch.away, false);
});

test("G2.22 AUTO keeps walking while the page is hidden, and nothing is sent during a map change", () => {
  const { s, sent, moves } = walker();
  s.auto.active = true;
  s.stopWalkAway();
  assert.deepEqual(moves.current, { x: 1, y: 0 });
  s.auto.active = false;
  s.transferTo = "town-01";
  s.stopWalkAway();
  assert.deepEqual(sent, []);
  // เดินตามคลิก นำทาง และเดินต่อหลังพุ่ง ผ่าน controlDir ทางเดียว
  assert.match(sceneText, /const away = !!this\.awayWatch\?\.away && !this\.auto\.active;\n(?:.*\n){0,4}\s+const dir = canMove && !thrustHold && !away \? this\.controlDir\(/);
  assert.match(sceneText, /this\.awayWatch\?\.destroy\(\);/);
});

// ---------- G2.23 ----------

test("G2.23 the AUTO window lets key releases through, so a move key let go inside it does not stay held", () => {
  const list = /for \(const type of \[([^\]]+)\]\) \{\n\s+d\.addEventListener\(type, e => e\.stopPropagation\(\)\);/.exec(src("ui/auto-window.ts"));
  assert.ok(list, "the list of events the window keeps");
  assert.match(list[1]!, /"pointerdown"/);
  assert.doesNotMatch(list[1]!, /"keyup"/);
});

// ---------- G5.113 ----------

const at = (id: string, x: number, y = 0) => ({ id, x, y, alive: true });

test("G5.113 the nearest target with a clear line is chosen, and the chosen one goes first", () => {
  const me = { x: 0, y: 0 }, mobs = [at("far", 300), at("near", 100), at("mid", 200)];
  const but = (...hidden: string[]) => (t: { id: string }) => !hidden.includes(t.id);
  assert.equal(clearTarget(me, mobs, but()).target?.id, "near");
  assert.equal(clearTarget(me, mobs, but("near")).target?.id, "mid");
  assert.equal(clearTarget(me, mobs, but(), "far").target?.id, "far");
  assert.equal(clearTarget(me, mobs, but("far"), "far").target?.id, "near", "the chosen one is behind a wall: the nearest clear one");
  assert.equal(clearTarget(me, mobs, but(), "gone").target?.id, "near");
  const none = clearTarget(me, mobs, () => false);
  assert.equal(none.target, undefined);
  assert.equal(none.nearest?.id, "near");
  assert.deepEqual(clearTarget(me, [], () => true), {});
});

test("G5.113 sight is the server's: streams do not block in the meadow, trees and rocks do", () => {
  const sight = sightFor(MEADOW_01.id, MEADOW_01), walls = collisionFor(MEADOW_01.id, MEADOW_01);
  let water = 0, solid = 0;
  for (let y = 200; y < MEADOW_01.height - 200; y += 90) for (let x = 200; x < MEADOW_01.width - 600; x += 90) {
    const a = { x, y }, b = { x: x + 400, y };
    if (isBlocked(walls, a.x, a.y, 18) || isBlocked(walls, b.x, b.y, 18)) continue;
    const seen = lineOfSight(sight, a, b), dry = lineOfSight(walls, a, b);
    if (dry) assert.ok(seen, "never stricter than the full collision");
    if (seen && !dry) water++;
    if (!seen) solid++;
  }
  assert.ok(MEADOW_01.props.some((p) => isStreamProp(p.id)));
  assert.ok(water > 0 && solid > 0, `${water} over water, ${solid} blocked`);
  assert.equal(sightFor("town-01", MEADOW_01), collisionFor("town-01", MEADOW_01));
});

const mageScene = (mobs: ReturnType<typeof at>[], hidden: string[]) => {
  const sent: any[] = [], notices: string[] = [];
  const s = sceneWith(["private mpFor(", "private castMage541(", "private castSpell(", "private pressMage541(", "private runMageQueue(", "private mageFree(", "private onRejected("], {
    MAGE_SKILL_BOOK: new Map([["fire", { startRank: 1 }], ["ice", { startRank: 1 }]]), classOfSkill: () => "mage", skillMpOf: () => 5,
    trialMageAttack: () => ({ mp: 5, move: { targeting: "enemy" } }),
    trialMageCooldownId: (id: string) => id, handsAllowCast: () => true, MAGE_RANGE: 500, shotTarget,
    MAGE_BUSY: "busy", MAGE_CASTING: "casting", SHOT_BLOCKED: "blocked", QUIET_REJECTS: new Set(["transferring"]), rejectText: (r: string) => r,
  });
  let n = 0;
  Object.assign(s, {
    knownSkillRanks: { fire: 1, ice: 1 }, isMage541: () => true, selfPos: () => ({ x: 0, y: 0 }), selfPose: { kind: "alive" }, transferTo: undefined,
    serverNow: 1000, rangedReady: 0, mage541Ready: new Map(), knownMp: 50, rangedPlayer: () => ({}), activeGear: () => ({}),
    bossApart: () => false, targetCandidates: () => mobs, shotClear: (_a: unknown, t: { id: string }) => !hidden.includes(t.id), clickAttack: { target: undefined },
    releaseRanged(this: any) { this.rangedLock = undefined; this.rangedRequest = undefined; }, newRequestId: () => "r" + ++n, stopMapWalk() {}, mageQueue: new SkillQueue(),
    link: { status: "connected", sendAttack: (m: any) => (sent.push(m), true) }, hud: { notice: (t: string) => notices.push(t) },
    auto: { active: false, refused() {} }, rangedNoticeAt: 0,
  });
  return { s, sent, notices };
};

test("G5.113 a Mage skill skips a hidden monster; all hidden = a message and attacks stay free", () => {
  const a = mageScene([at("tree", 100), at("open", 200)], ["tree"]);
  assert.equal(a.s.pressMage541("fire"), "casting");
  assert.equal(a.sent[0].targetId, "open");
  const b = mageScene([at("tree", 100)], ["tree"]);
  assert.equal(b.s.pressMage541("fire"), "blocked");
  assert.deepEqual([b.sent.length, b.s.rangedReady, b.s.skillBusyUntil], [0, 0, undefined]);
  assert.match(sceneText, /const SHOT_BLOCKED = "ขยับให้พ้นสิ่งกีดขวางหรือเข้าใกล้เป้าหมาย";/);
});

test("G5.113 a second skill pressed during a cast goes to the monster the player clicked", () => {
  const { s, sent } = mageScene([at("near", 100), at("clicked", 300)], []);
  s.clickAttack.target = "clicked";
  s.rangedLock = "clicked";
  s.pressMage541("fire");
  assert.notEqual(s.pressMage541("ice"), "casting");
  s.serverNow = s.rangedReady;
  s.runMageQueue();
  assert.deepEqual(sent.map((m) => m.targetId), ["clicked", "clicked"]);
});

test("G5.113 a refused Mage skill frees attacks after 0.18 s and says why when the window is closed", () => {
  const { s, sent, notices } = mageScene([at("a", 100)], []);
  s.pressMage541("fire");
  assert.equal(s.rangedReady, 2300);
  s.onRejected({ requestId: sent[0].requestId, reason: "mage-no-target" });
  assert.deepEqual([s.rangedReady, s.rangedRequest, s.skillBusyUntil], [1180, undefined, 0]);
  assert.deepEqual(notices, ["blocked"]);
});

test("G5.113 Archer skills and shots without a chosen target use the same choice", () => {
  assert.match(methodText("private rangedInput("), /shotTarget\(me, this\.targetCandidates\(\), reach \+ \.01, \(t\) => this\.shotClear\(me, t\), this\.bossApart\);\n\s+const selected = \(pick\.target \?\? pick\.nearest\)\?\.id;/);
});

// ---------- G5.112 ----------

test("G5.112 the Mage window hides only for a cast from its own button, and a hidden window does not count as open", () => {
  const from = sceneText.indexOf("if(e.requestId===this.mage541Request) {");
  const branch = sceneText.slice(from, sceneText.indexOf("\n          }\n", from) + 12);
  const doc = { documentElement: { classList: { contains: () => false } }, querySelector: () => null, activeElement: null };
  const s = sceneWith(["private touchBlocked(", "private get mageWindowOpen(", "private pressMage541(", "private castSpell("], { document: doc, classOfSkill: () => "mage", MAGE_BUSY: "busy", MAGE_CASTING: "casting" },
    `confirm(e) { ${branch} }`);
  Object.assign(s, {
    cameraZoomBlocked: () => false, hud: {}, social: {}, party: {}, auto: {}, selfPose: { kind: "alive" }, mageQueue: new SkillQueue(), serverNow: 0, rangedReady: 0,
    castMage541: () => "casting", mage541Window: { panel: { hidden: false }, showResult() {}, hide() { this.panel.hidden = true; } },
  });
  const cast = (fromWindow: boolean) => {
    s.pressMage541("fire", fromWindow);
    s.mage541Request = "r";
    s.confirm({ requestId: "r", actionId: "a" });
  };
  assert.equal(s.touchBlocked(), true);
  cast(false);
  assert.equal(s.mage541Window.panel.hidden, false, "a cast from the bar leaves the window alone");
  cast(true);
  assert.equal(s.mage541Window.panel.hidden, true);
  assert.equal(s.touchBlocked(), false, "phone buttons are back");
  assert.match(readFileSync(new URL("../src/scenes/mage-541-picker.ts", import.meta.url), "utf8"), /hide\(\)\{career\?\.close\(\);panel\.hidden=true;\}/, "(G5.88) hiding also closes the career page");
  assert.match(methodText("private openMage541("), /cast:id=>this\.pressMage541\(id,true\)/);
  assert.doesNotMatch(sceneText, /windowOpen\?\.\(\) \|\| this\.mage541Window\b/);
});

test("G5.112 G15.53 a refusal in the Mage window shows a Thai reason, never the raw code", () => {
  // (G15.72) ผลอัปสกิลไปทุกผังที่ฉากเปิดเองทางเดียว: Mage และ Cleric
  assert.match(sceneText, /this\.showLearnResult\(e\.ok,[^\n]*\(e\.reason && TH\.skills\.reasons\[e\.reason\]\) \|\| TH\.skills\.fail\)/);
  assert.match(methodText("private showLearnResult("), /mage541Window\?\.outcome\(ok, text\);\s+this\.events\.emit\("cleric:learned", ok, text\);/);
  // (G4.47) ผลรีเซ็ตไปทุกผังที่ฉากเปิดเองทางเดียว: Mage และ Cleric
  assert.match(sceneText, /else if \(kind === "reset"\) this\.showResetResult\(text\);/);
  assert.match(methodText("private showResetResult("), /mage541Window\?\.resetOutcome\(text\);\s+this\.events\.emit\("cleric:reset", text\);/);
});

// ---------- G5.115 ----------

test("G5.115 a new room starts every cooldown again, a reconnect to the same room keeps them", () => {
  const clear = methodText("private clearWorld(");
  for (const line of ["this.mage541Ready.clear();", "this.breathReadyAt = this.skillBusyUntil = 0;", "this.mageQueue.clear();", "this.swordQueue.clear();", "this.gate.reset();"]) assert.ok(clear.includes(line), line);
  const back = methodText("private onReconnected(");
  assert.doesNotMatch(back, /Ready\b|ReadyAt|clearWorld|gate\.reset/);
  assert.equal(sceneText.split("this.clearWorld();").length, 2, "only a change of room clears the world");
});

test("G5.117 a lost answer to the class choice frees the button after a reconnect or a change of room", () => {
  assert.match(methodText("private onReconnected("), /this\.classNoAnswer\(\);\n  \}\n$/);
  assert.match(methodText("private onRoomChanged("), /this\.classNoAnswer\(\);\n  \}\n$/);
  assert.match(methodText("private classNoAnswer("), /classPathPage\?\.noAnswer\(\);\n\s+this\.novicePanel\?\.noAnswer\(\);/);
});

// ---------- G11.55 · G11.58 ----------

test("G11.55 an invite does not count as an open window, a trade does", () => {
  assert.match(src("scenes/social-control.ts"), /return this\.interaction\.trading \|\| this\.panel\.isOpen/);
  assert.match(src("ui/player-interaction.ts"), /get trading\(\) \{\n\s+return this\.current\?\.phase === "trade";/);
  assert.match(src("ui/player-interaction.ts"), /root\.dataset\.phase = v\.phase;/);
  assert.match(src("ui/touch-ui.ts"), /'\.peer-card:not\(\[data-phase="invite"\]\)'/);
});

test("G11.55 the invite card covers no stick and no button on 390x844 and 844x390, with or without a notch", () => {
  const css = src("ui/player-interaction.css");
  const base = /\.peer-card \{[^}]*top: (\d+)%;[^}]*width: min\((\d+)px, (\d+)%\)/.exec(css)!;
  const side = /orientation:landscape\) and \(max-height:500px\)\{\.peer-card\[data-phase="invite"\]\{top:(\d+)px;width:clamp\((\d+)px,calc\(100vw - (\d+)px\),(\d+)px\)\}/.exec(css)!;
  assert.ok(base && side);
  /** การ์ดคำเชิญ: หัว ชื่อ 1–2 บรรทัด คำอธิบาย 2–3 บรรทัด ปุ่ม 46 px รวมแล้วไม่เกินนี้ */
  const CARD_HEIGHT = 300;
  for (const [w, h, notch] of [[390, 844, 0], [844, 390, 0], [844, 390, 47], [667, 375, 0]] as const) {
    const wide = w > h;
    const width = wide ? Math.min(+side[4]!, Math.max(+side[2]!, w - +side[3]!)) : Math.min(+base[2]!, (w * +base[3]!) / 100);
    const top = wide ? +side[1]! : (h * +base[1]!) / 100;
    const card = { l: (w - width) / 2, r: (w + width) / 2, t: top, b: top + CARD_HEIGHT };
    const boxes = Object.entries(touchLayout(w, h)).map(([id, b]) => ({ id, l: w - notch - b.right - b.size / 2, r: w - notch - b.right + b.size / 2, t: h - b.bottom - b.size / 2, b: h - b.bottom + b.size / 2 }));
    boxes.push({ id: "stick", l: notch, r: notch + STICK_ZONE.width, t: h - STICK_ZONE.height, b: h });
    for (const b of boxes) assert.ok(card.r <= b.l || card.l >= b.r || card.b <= b.t || card.t >= b.b, `${b.id} at ${w}x${h} notch ${notch}`);
  }
});

test("G11.58 a chat message the server refuses goes back to the box once, a sent one does not", () => {
  const on = new Map<string, (e: any) => void>(), sent: any[] = [], back: any[] = [];
  let hooks: any, n = 0;
  const link: any = { status: "connected", sendChat: (m: any) => (sent.push(m), true), on: (k: string, fn: any) => (on.set(k, fn), () => {}) };
  new ChatControl({ link, panel: { bind: (h: any) => (hooks = h), giveBack: (m: any) => back.push(m) } as any, newRequestId: () => "c" + ++n, notice() {}, selfId: () => "me" });
  hooks.send({ channel: "world" }, "สวัสดี");
  hooks.send({ channel: "world" }, "อีกครั้ง");
  on.get("chatResult")!({ requestId: "c1", ok: true });
  on.get("chatResult")!({ requestId: "c2", ok: false, reason: "rate-limited" });
  on.get("chatResult")!({ requestId: "c2", ok: false, reason: "rate-limited" });
  assert.deepEqual(back.map((m) => m.text), ["อีกครั้ง"]);
});

// ---------- G17.44 ----------

test("G17.44 one broken frame is skipped and logged once per kind, a long row asks for a refresh", () => {
  const logs: string[] = [], told: boolean[] = [];
  const g = new FrameGuard((e) => logs.push(String(e)), (on) => told.push(on));
  let ran = 0;
  g.run(() => { throw new TypeError("monster 12 is gone"); });
  g.run(() => { throw new TypeError("monster 99 is gone"); });
  g.run(() => { ran++; });
  assert.equal(ran, 1);
  assert.equal(logs.length, 1);
  for (let i = 0; i < FRAME_FAILS_TO_TELL - 1; i++) g.run(() => { throw new Error("x"); });
  assert.deepEqual(told, []);
  g.run(() => { throw new Error("x"); });
  g.run(() => { throw new Error("x"); });
  assert.deepEqual(told, [true], "told once");
  g.run(() => {});
  assert.deepEqual(told, [true, false], "playing again takes the message away");
  assert.equal(logs.length, 2);
  const bad = new FrameGuard(() => {}, () => { throw new Error("no screen"); });
  for (let i = 0; i <= FRAME_FAILS_TO_TELL; i++) bad.run(() => { throw new Error("x"); });
  assert.match(methodText("override update("), /this\.frameGuard\.run\(\(\) => this\.frame\(delta\)\);/);
  assert.match(sceneText, /if \(on\) this\.hud\.setConnection\("stopped", FRAME_BROKEN\.text, FRAME_BROKEN\.hint, FRAME_BROKEN\.action\);/);
  assert.match(FRAME_BROKEN.hint, /รีเฟรช/);
});

// ---------- G15.53 ----------

test("G15.53 players are never told to run a command, and phones are not told to press F7", () => {
  const code = (p: string) => src(p).replace(/\/\/[^\n]*/g, "");
  assert.doesNotMatch(code("logic/text-th.ts"), /npm run/);
  assert.doesNotMatch(code("net/connection.ts"), /"[^"\n]*npm run/);
  for (const line of sceneText.split("\n")) if (/notice\(.*กด F7/.test(line)) assert.match(line, /soundWords\(/);
  assert.match(sceneText, /this\.hud\.notice\(soundWords\(quiet\), "info"\)/);
  for (const line of src("ui/atlas.ts").split("\n")) if (/คลิกขวา/.test(line) && !/^\s*(\/\/|\/\*|\*)/.test(line)) assert.match(line, /handWords\(/);
});
