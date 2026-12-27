// (G16.51) เสียงต้องติดเองจากการกดครั้งไหนก็ได้ และกลับมาเองเมื่อหลุด ไม่ต้องรีเฟรช
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SFX_FILES, SFX_RETRY_MS, SfxBank, SfxLoadGate, sfxFor } from "../src/art/world/sfx-bank.ts";
import { BLOCKED_TEXT, GESTURES, HINT_MS, NUDGE_MS, PageAudio, silentByChoice, STUCK_MS } from "../src/logic/page-audio.ts";
import { SOUND_DEFAULTS, SoundStore } from "../src/logic/sound-settings.ts";

/** AudioContext ปลอม: allow = เบราว์เซอร์ยอมให้เสียงเดินไหมตอน resume() */
class FakeAudio extends EventTarget {
  state = "suspended";
  currentTime = 0;
  resumes = 0;
  allow = true;
  refuse: "reject" | "hang" = "reject";
  resume(): Promise<void> {
    this.resumes++;
    if (!this.allow) return this.refuse === "reject" ? Promise.reject(new Error("NotAllowedError")) : new Promise(() => undefined);
    this.go("running");
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.go("closed");
    return Promise.resolve();
  }
  go(state: string): void {
    if (this.state === state) return;
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

function page(first: Partial<FakeAudio> = {}) {
  const made: FakeAudio[] = [];
  const timers: { f: () => void; ms: number }[] = [];
  const env = { now: 0, hidden: false };
  const win = new EventTarget();
  const doc = new EventTarget();
  const audio = new PageAudio({
    create: () => {
      const a = Object.assign(new FakeAudio(), made.length === 0 ? first : {});
      made.push(a);
      return a as unknown as AudioContext;
    },
    now: () => env.now,
    hidden: () => env.hidden,
    later: (f, ms) => void timers.push({ f, ms }),
  });
  audio.start(win, doc);
  const press = (type: string = "pointerdown") => win.dispatchEvent(new Event(type));
  const fire = () => timers.splice(0).forEach((t) => t.f());
  return { audio, made, timers, env, win, doc, press, fire };
}

test("first resume refused, the next press starts the sound; a resume that never answers does not block later tries", () => {
  for (const refuse of ["reject", "hang"] as const) {
    const p = page({ allow: false, refuse });
    p.press();
    assert.equal(p.audio.running, false);
    p.made[0]!.allow = true;
    p.env.now = 200;
    p.press();
    assert.equal(p.audio.running, true, refuse);
    assert.equal(p.made.length, 1, "ใช้ตัวเดิม");
  }
});

test("every kind of press counts, touch needs the release: all listeners are on window in the capture phase", () => {
  for (const type of GESTURES) {
    const p = page();
    p.press(type);
    assert.equal(p.audio.running, true, type);
  }
  const seen: { type: string; capture: boolean }[] = [];
  const win = { addEventListener: (type: string, _f: unknown, o?: { capture?: boolean }) => void seen.push({ type, capture: !!o?.capture }), removeEventListener() {} };
  const audio = new PageAudio({ create: () => new FakeAudio() as unknown as AudioContext, now: () => 0, hidden: () => false, later: () => undefined });
  audio.start(win as unknown as Window, undefined);
  audio.start(win as unknown as Window, undefined);
  // ปุ่มบนหน้าเกมหยุด pointerdown ขาขึ้น (keepClickFromGame): ขาลงที่ window มาก่อนเสมอ
  assert.deepEqual(seen.filter((s) => s.capture).map((s) => s.type), [...GESTURES], "ฟังครั้งเดียว และเป็นขาลงทั้งหมด");
});

test("interrupted (phone call, headset): tried at once, and again by the next press", () => {
  const p = page();
  p.press();
  const a = p.made[0]!;
  a.allow = false;
  a.go("interrupted");
  assert.equal(a.resumes, 2, "ลองปลุกทันที");
  a.allow = true;
  p.press("click");
  assert.equal(p.audio.running, true);
  assert.equal(p.made.length, 1);
});

test("closed context: the next press makes a new one and every user gets it", () => {
  const p = page();
  const got: unknown[] = [];
  p.audio.subscribe((a) => got.push(a));
  p.press();
  p.env.now = NUDGE_MS;
  void p.made[0]!.close();
  p.env.now = 5000;
  p.press();
  assert.equal(p.made.length, 2);
  assert.equal(p.audio.running, true);
  assert.deepEqual(got, p.made);
});

test("a new world (map or class change) gets the running context at once, without another press", () => {
  const p = page();
  const off = p.audio.subscribe(() => undefined);
  p.press();
  off();
  let now: AudioContext | undefined;
  p.audio.subscribe((a) => (now = a));
  assert.equal(now?.state, "running");
  assert.equal(p.made.length, 1);
});

test("stuck: says running but its clock stands still, or refuses for seconds → a new context, less and less often", () => {
  const p = page();
  p.press();
  p.press();
  p.made[0]!.currentTime = 1;
  p.env.now = 10_000;
  p.press();
  assert.equal(p.made.length, 1, "นาฬิกาเดิน = ปกติ");
  p.env.now += STUCK_MS;
  p.press();
  assert.equal(p.made.length, 2);
  assert.equal(p.made[0]!.state, "closed", "ไม่ทิ้งตัวเก่าไว้");
  p.press();
  p.env.now += STUCK_MS;
  p.press();
  assert.equal(p.made.length, 2, "รอบถัดไปรอนานขึ้น");
  p.env.now += STUCK_MS;
  p.press();
  assert.equal(p.made.length, 3);

  const q = page({ allow: false });
  q.press();
  q.env.now = STUCK_MS;
  q.press();
  assert.equal(q.made.length, 2);
  assert.equal(q.audio.running, true);
});

test("back to the tab: tries once more, not while hidden; sounds asking in between are held to one try per second", () => {
  const p = page({ allow: false });
  const a = p.made[0]!;
  p.audio.nudge();
  p.audio.nudge();
  assert.equal(a.resumes, 1);
  p.env.hidden = true;
  p.doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(a.resumes, 1);
  p.env.hidden = false;
  a.allow = true;
  p.doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(p.audio.running, true);
  a.go("suspended");
  p.env.now += NUDGE_MS;
  p.win.dispatchEvent(new Event("pageshow"));
  assert.equal(p.audio.running, true);
});

test("no audio device while loading: the game goes on and a later press tries to make one", () => {
  let broken = true;
  const p = new PageAudio({
    create: () => {
      if (broken) throw new Error("no device");
      return new FakeAudio() as unknown as AudioContext;
    },
    now: () => 0,
    hidden: () => false,
    later: () => undefined,
  });
  const win = new EventTarget();
  p.start(win, new EventTarget());
  win.dispatchEvent(new Event("click"));
  assert.equal(p.state, "none");
  broken = false;
  win.dispatchEvent(new Event("click"));
  assert.equal(p.running, true);
});

test("hint: once, only when still blocked, never when the player (or ?mute=1) turned sound off", () => {
  const run = (o: { allow?: boolean; audible?: boolean; press?: boolean; hide?: boolean }) => {
    const p = page({ allow: o.allow ?? false });
    const shown: string[] = [];
    if (o.press) p.press();
    p.env.hidden = !!o.hide;
    p.audio.watchBlocked(() => o.audible ?? true, (t) => shown.push(t));
    assert.equal(p.timers[0]!.ms, HINT_MS);
    p.fire();
    return { p, shown };
  };
  const blocked = run({});
  assert.deepEqual(blocked.shown, [BLOCKED_TEXT]);
  blocked.p.audio.watchBlocked(() => true, (t) => blocked.shown.push(t));
  blocked.p.fire();
  assert.equal(blocked.shown.length, 1, "ครั้งเดียวต่อการเปิดหน้า");
  assert.deepEqual(run({ audible: false }).shown, []);
  assert.deepEqual(run({ allow: true, press: true }).shown, []);
  const hidden = run({ hide: true });
  assert.deepEqual(hidden.shown, []);
  hidden.p.env.hidden = false;
  hidden.p.fire();
  assert.equal(hidden.shown.length, 1, "กลับมาแล้วยังเงียบ จึงบอก");
  assert.equal(new SoundStore(undefined, true).audible, false, "?mute=1 ไม่ขึ้นคำใบ้");
});

test("silent because of the saved settings is told as such", () => {
  assert.equal(silentByChoice(SOUND_DEFAULTS), undefined);
  assert.match(silentByChoice({ ...SOUND_DEFAULTS, on: false })!, /F7/);
  assert.match(silentByChoice({ ...SOUND_DEFAULTS, master: 0 })!, /0/);
  assert.match(silentByChoice({ ...SOUND_DEFAULTS, combat: 0, steps: 0, pickup: 0 })!, /0/);
  assert.equal(silentByChoice({ ...SOUND_DEFAULTS, combat: 0 }), undefined);
});

// ---------- ไฟล์เสียง ----------
const decode = { decodeAudioData: async (b: ArrayBuffer) => ({ length: b.byteLength }) as unknown as AudioBuffer } as unknown as BaseAudioContext;
const ok = { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
const settle = () => new Promise((r) => setTimeout(r, 5));

test("a sound file that failed is asked for again with longer pauses, only that file, and then plays", async () => {
  const asked: string[] = [];
  const waits: number[] = [];
  let bad = 2;
  const bank = new SfxBank("/x/", async (url) => {
    asked.push(url);
    if (url.includes("coin_m1") && bad-- > 0) throw new Error("offline");
    return ok;
  }, async (ms) => void waits.push(ms));
  await bank.load(decode);
  await settle();
  assert.equal(asked.length, SFX_FILES.length + 2);
  assert.deepEqual(waits, SFX_RETRY_MS.slice(0, 2));
  assert.equal(bank.failed, 0);
  assert.ok(bank.choose(sfxFor("buy", 0, false)!.pool));
});

test("a file that never comes is given up after the last pause; a hanging one frees the first round", async () => {
  let asked = 0;
  const bank = new SfxBank("/x/", (url) => {
    if (!url.includes("coin_m1")) return Promise.resolve(ok);
    asked++;
    return new Promise(() => undefined);
  }, async () => undefined, 5);
  await bank.load(decode);
  assert.equal(bank.failed, 1);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(asked, 1 + SFX_RETRY_MS.length);
  assert.ok(SFX_RETRY_MS.every((ms, i) => i === 0 || ms > SFX_RETRY_MS[i - 1]!));
});

test("the load gate follows the newest context", () => {
  const got: unknown[] = [];
  const gate = new SfxLoadGate({ load: (a) => (got.push(a), Promise.resolve()) });
  const a = {} as BaseAudioContext, b = {} as BaseAudioContext;
  gate.want(a);
  gate.want(b);
  gate.allow();
  assert.equal(got[0], b);
});

test("wiring: one context for the page, nobody else makes, closes or resumes one", () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const world = read("art/world/world.ts");
  assert.doesNotMatch(world, /new AudioContext|\.resume\(\)|audio\?*\.close\(\)/);
  assert.match(world, /PAGE_AUDIO\.subscribe\(\(a\) => this\.useAudio\(a\)\)/);
  assert.match(world, /export function prepareAudio\(\): void \{[^}]*PAGE_AUDIO\.start\(\);/);
  assert.match(read("game-start.ts"), /audio: \{ noAudio: true \}/);
  const scene = read("scenes/FieldScene.ts");
  assert.match(scene, /if \(soundSettings\.testMute\) return;/);
  assert.match(scene, /this\.world\.arrived\?\.\(\);\n\s*this\.watchSound\(\);/);
});
