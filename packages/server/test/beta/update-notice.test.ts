// (G17.42 แชมป์ 27 ธ.ค. 2026) ประกาศอัปเดตในเซิร์ฟเวอร์โหมดจริงบนพอร์ตว่าง เซฟชั่วคราว
// รุ่นและรายการตอนเข้าห้อง · หน้ารุ่นเก่าได้บรรทัดแชต · ไฟล์ประกาศ (มาใหม่ เปลี่ยน ลบ เสีย คนเข้าทีหลัง) · คำสั่ง announce
import { test, after, before, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ColyseusTestServer } from "@colyseus/testing";
import { ROOM_FIELD, S2C, type ChatEvent } from "@upclass/shared";
import { FIRST_MAP } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { closingText, OLD_PAGE_TEXT, PAGE_BUILD_META, UPDATE_NEWS, type UpdateNoticeEvent } from "@upclass/shared/update-news.ts";
import { stampPages } from "../../../../tools/beta-client-build.mjs";
import * as tool from "../../../../tools/update-notice.mjs";
import { createServer } from "../../src/app.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { MovedSite, setMovedSite } from "../../src/beta/moved-site.ts";
import { NOTICE_FILE, englishNews, parseNotice, readPageBuild, setUpdateNotice, UpdateNotice, updateNotice } from "../../src/beta/update-notice.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const CODE = "UPC-TEST-CODE1";
const dir = mkdtempSync(join(tmpdir(), "upclass-notice-"));
const dist = join(dir, "dist");
const file = join(dir, NOTICE_FILE);
mkdirSync(dist);
writeFileSync(join(dist, "index.html"), '<!doctype html><html><head lang="th"><title>x</title></head><body></body></html>');
writeFileSync(join(dist, "characters.html"), "<!doctype html><html><head><title>y</title></head></html>");
writeFileSync(join(dist, "app.js"), "<head>");
const stamped = stampPages(dist, "build222");

const lines: string[] = [];
let colyseus: ColyseusTestServer;
let port = 0;

before(async () => {
  const cfg = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: CODE, UPCLASS_CLIENT_DIST: dist, UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"), UPCLASS_VERSION: "ver222" });
  const server = createServer(createMemoryServices(), betaServerSetup(cfg, { log: (l) => lines.push(l) }));
  port = await freePort();
  await server.listen(port);
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  setUpdateNotice(undefined);
  resetEntry();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
let n = 0;

async function enter(t: TestContext, roomName: string, extra: Record<string, unknown> = {}) {
  for (const m of ["log", "info", "warn", "error"] as const) t.mock.method(console, m, () => {});
  const i = ++n;
  configureEntry(roomName === ROOM_TOWN ? { newCharacterMap: TOWN_MAP_ID } : { newCharacterMap: FIRST_MAP.id }); // ตัวใหม่เกิดในแมพที่จะเข้า
  const room = await colyseus.sdk.joinOrCreate(roomName, { playerKey: `notice-test-player-key-${i}`, inviteCode: CODE, name: `ประกาศ${i}`, ...extra });
  const notices: UpdateNoticeEvent[] = [];
  const chats: ChatEvent[] = [];
  room.onMessage("*", () => {});
  room.onMessage(S2C.updateNotice, (e: UpdateNoticeEvent) => notices.push(e));
  room.onMessage(S2C.chat, (e: ChatEvent) => e.fromName === "ประกาศ" && chats.push(e));
  await wait();
  return { room, notices, chats };
}
const write = (minutes: number, id = "close-1") => writeFileSync(file, JSON.stringify({ id, closesAt: Date.now() + minutes * 60_000 }));

test("ประทับรุ่นลงหน้า .html ทุกหน้า ซ้ำได้ ไม่แตะไฟล์อื่น · เซิร์ฟเวอร์อ่านกลับได้ · ไม่ประทับ = ไม่รู้รุ่น", () => {
  assert.deepEqual(stamped, ["characters.html", "index.html"]);
  assert.equal(readPageBuild(dist), "build222");
  assert.equal(readFileSync(join(dist, "app.js"), "utf8"), "<head>");
  const other = join(dir, "dist2");
  mkdirSync(other);
  writeFileSync(join(other, "index.html"), "<html><head></head></html>");
  assert.equal(readPageBuild(other), undefined);
  assert.equal(readPageBuild(join(dir, "none")), undefined);
  stampPages(other, "one");
  stampPages(other, "two");
  const html = readFileSync(join(other, "index.html"), "utf8");
  assert.equal(html, `<html><head><meta name="${PAGE_BUILD_META}" content="two"></head></html>`);
  assert.deepEqual(stampPages(other, 'x"><script>'), [], "รุ่นแปลกไม่ถูกเขียนลงหน้า");
});

test("เข้าเมืองและทุ่ง: หน้าที่บอก pageBuild ได้รุ่นกับรายการล่าสุด · หน้ารุ่นเก่าได้บรรทัดแชตครั้งเดียว ไม่ได้ข้อความที่ไม่รู้จัก", async (t) => {
  for (const name of [ROOM_TOWN, ROOM_FIELD]) {
    const a = await enter(t, name, { pageBuild: "build111" });
    assert.deepEqual(a.notices, [{ version: "ver222", build: "build222", news: englishNews(UPDATE_NEWS[0]!), errors: true, visits: true }]);
    assert.equal(a.chats.length, 0);
    await a.room.leave();
  }
  // (G17.73) ย้ายมาชื่อเว็บใหม่: บอกชื่อตอนเข้าห้อง (ป้ายใหญ่ขึ้นที่หน้าเกม)
  setMovedSite(new MovedSite("https://old.example", "https://new.example"));
  const moved = await enter(t, ROOM_TOWN, { pageBuild: "build111" });
  setMovedSite(undefined);
  assert.equal(moved.notices[0]?.site, "new.example");
  await moved.room.leave();
  const old = await enter(t, ROOM_FIELD);
  assert.equal(old.notices.length, 0);
  assert.deepEqual(old.chats.map((c) => c.text), [OLD_PAGE_TEXT]);
  await old.room.leave();
});

test("ไฟล์ประกาศ: มาใหม่ คนเข้าทีหลัง เปลี่ยน ไฟล์เสีย ลบ · ถึงทั้งเมืองและทุ่ง · /health และ /beta บอกตรงกัน", async (t) => {
  const hub = updateNotice()!;
  const health = async () => (await (await fetch(`http://localhost:${port}/health`)).json()) as { updateNotice: { id: string } | null };
  const a = await enter(t, ROOM_FIELD, { pageBuild: "" });
  const b = await enter(t, ROOM_TOWN, { pageBuild: "build222" });
  const old = await enter(t, ROOM_FIELD);
  assert.equal((await health()).updateNotice, null);

  await hub.check();
  await wait();
  assert.equal(a.notices.length, 1, "ไม่มีไฟล์ = เงียบ");

  write(5);
  await hub.check();
  await hub.check();
  await wait();
  for (const p of [a, b]) {
    assert.equal(p.notices.length, 2, "บอกครั้งเดียวต่อการเปลี่ยน");
    const last = p.notices.at(-1)!;
    assert.equal(last.closing?.id, "close-1");
    assert.ok(Math.abs(last.closing!.leftMs - 300_000) < 5000);
    assert.equal(last.news, undefined);
  }
  assert.deepEqual(old.chats.map((c) => c.text), [OLD_PAGE_TEXT, closingText(5)]);
  assert.equal((await health()).updateNotice?.id, "close-1");
  const info = (await (await fetch(`http://localhost:${port}/beta`)).json()) as { build: string; closing: { id: string }; news: { id: string } };
  assert.equal(info.build, "build222");
  assert.equal(info.closing.id, "close-1");
  assert.equal(info.news.id, UPDATE_NEWS[0]!.id);

  const late = await enter(t, ROOM_TOWN, { pageBuild: "build222" });
  assert.equal(late.notices[0]?.closing?.id, "close-1", "คนเข้าทีหลังเห็นด้วย");

  write(1, "close-2");
  await hub.check();
  await wait();
  assert.equal(a.notices.at(-1)?.closing?.id, "close-2");
  assert.equal(old.chats.at(-1)?.text, closingText(1));

  writeFileSync(file, "{พัง");
  await hub.check();
  await wait();
  assert.equal(a.notices.at(-1)?.closing, undefined, "ไฟล์เสีย = ไม่มีประกาศ");
  const count = a.notices.length;
  rmSync(file);
  await hub.check();
  await wait();
  assert.equal(a.notices.length, count, "ลบไฟล์ที่เสียอยู่แล้ว = ไม่มีอะไรเปลี่ยน");

  write(5, "close-3");
  await hub.check();
  rmSync(file);
  await hub.check();
  await wait();
  assert.equal(a.notices.at(-2)?.closing?.id, "close-3");
  assert.equal(a.notices.at(-1)?.closing, undefined, "ลบไฟล์ = ยกเลิก");
  assert.equal((await health()).updateNotice, null);
  for (const p of [a, b, old, late]) await p.room.leave();
  assert.ok(lines.some((l) => l.includes('"ev":"update-notice"') && l.includes("close-3")));
});

test("parseNotice: ผิดรูป ไกลเกิน เลยเวลานานแล้ว ไฟล์ใหญ่ = ไม่มีประกาศ", () => {
  const now = 1_000_000_000;
  const p = (v: unknown) => parseNotice(JSON.stringify(v), now);
  assert.deepEqual(p({ id: "a", closesAt: now + 1000 }), { id: "a", closesAt: now + 1000 });
  assert.ok(p({ id: "a", closesAt: now - 30_000 }), "เพิ่งถึงเวลา ยังไม่ปิด");
  for (const v of [null, [], 5, {}, { id: "a" }, { id: "a", closesAt: "5" }, { id: "<b>", closesAt: now }, { id: "a", closesAt: now - 120_000 }, { id: "a", closesAt: now + 7_200_000 }]) assert.equal(p(v), undefined, JSON.stringify(v));
  assert.equal(parseNotice("", now), undefined);
  assert.equal(parseNotice(JSON.stringify({ id: "a", closesAt: now, x: "y".repeat(5000) }), now), undefined);
});

test("ตัวจับเวลาอ่านไฟล์เองเมื่อเริ่ม และหยุดได้ · เลยเวลาแล้วประกาศหมดอายุเอง", async () => {
  const at = join(dir, "timer.json");
  let now = Date.now();
  const hub = new UpdateNotice({ version: "v", file: at, now: () => now });
  writeFileSync(at, JSON.stringify({ id: "t1", closesAt: now + 60_000 }));
  hub.start(20);
  // (29 ธ.ค.) เครื่องงานหนัก อ่านไฟล์รอบแรกอาจช้ากว่า 80 ms: รอจนอ่านได้ ไม่เกิน 5 วินาที
  for (let i = 0; i < 100 && !hub.closing(); i++) await wait(50);
  assert.equal(hub.closing()?.id, "t1");
  now += 61_000;
  assert.deepEqual(hub.closing(), { id: "t1", leftMs: 0 });
  now += 61_000;
  assert.equal(hub.closing(), undefined);
  hub.stop();
  now -= 122_000;
  await wait(60);
  writeFileSync(at, JSON.stringify({ id: "t2", closesAt: now + 60_000 }));
  await wait(80);
  assert.notEqual(hub.closing()?.id, "t2", "หยุดแล้วไม่อ่านอีก");
  assert.deepEqual(new UpdateNotice({ version: "v", news: UPDATE_NEWS[0] }).info(), {}, "ไม่รู้รุ่นของหน้า = ไม่ส่งรุ่นและรายการ");
});

test("เน็ตหลุดแล้วต่อใหม่: ได้รุ่นและประกาศล่าสุดอีกครั้ง · ออกจากห้องแล้วไม่ส่งต่อ", () => {
  const hub = new UpdateNotice({ version: "v", build: "b", news: UPDATE_NEWS[0] });
  const sent: unknown[] = [];
  const client = { sessionId: "s1", send: (type: string, e: unknown) => sent.push([type, e]) };
  const room = { clients: { getById: () => client } };
  const args = [room, client] as unknown as Parameters<UpdateNotice["back"]>;
  hub.joined(...args, { pageBuild: "a" }, "เอ");
  hub.back(...args);
  assert.deepEqual(sent, Array(2).fill([S2C.updateNotice, { version: "v", build: "b", news: UPDATE_NEWS[0], errors: true, visits: true }]));
  hub.left(...args);
  hub.back(...args);
  assert.equal(sent.length, 2);
});

test("ไฟล์ที่เครื่องมือเขียน เซิร์ฟเวอร์อ่านได้ · จำนวนนาทีที่รับ", () => {
  assert.equal(tool.NOTICE_FILE, NOTICE_FILE);
  const at = tool.noticeFile(join(dir, "tool", "save.sqlite"));
  mkdirSync(join(dir, "tool"));
  const made = tool.writeNotice(at, 5, 5_000_000);
  assert.deepEqual(parseNotice(readFileSync(at, "utf8"), 5_000_000), { id: made.id, closesAt: 5_300_000 });
  // ปิดตอนยังมีคนเล่น: ต้องประกาศจนครบเวลา และไม่ใช่ประกาศเก่า
  assert.match(tool.notDue(at, 5_299_999)!, /ยังไม่ครบเวลา/);
  assert.equal(tool.notDue(at, 5_300_000), undefined);
  assert.equal(tool.notDue(at, 5_300_000 + tool.DUE_MS), undefined);
  assert.match(tool.notDue(at, 5_300_001 + tool.DUE_MS)!, /ประกาศใหม่/);
  // (G17.70) ประกาศสั้นกว่า 5 นาที หรือไม่ได้บอกรายการของรุ่นที่จะเปิด = เปิดไม่ได้
  assert.match(tool.notDue(at, 5_300_000, "new-id")!, /รายการของรุ่นที่จะเปิด/);
  const next = { id: "new-id", date: "2027-01-01", title: "ก", items: ["ข"] };
  tool.writeNotice(at, 5, 5_000_000, next);
  assert.equal(tool.notDue(at, 5_300_000, "new-id"), undefined);
  assert.match(tool.notDue(at, 5_300_000, "other-id")!, /รายการของรุ่นที่จะเปิด/);
  tool.writeNotice(at, 4, 5_000_000, next);
  assert.match(tool.notDue(at, 5_240_000, "new-id")!, /อย่างน้อย 5 นาที/);
  assert.equal(tool.clearNotice(at), true);
  assert.equal(tool.clearNotice(at), false);
  assert.match(tool.notDue(at)!, /ยังไม่ได้ประกาศ/);
  assert.deepEqual(["1", "30", "0", "31", "-5", "5.5", "", "x", undefined].map((v) => tool.readMinutes(v)), [undefined, 30, ...Array(7).fill(undefined)]);
  assert.deepEqual(["4", "5"].map((v) => tool.readMinutes(v)), [undefined, 5]);
});

/** สั่ง beta-update จริงในโปรเซสลูก ด้วยค่าตั้งชั่วคราว (เซฟและพอร์ตของเทสต์) */
function announce(env: string, ...args: string[]): Promise<{ code: number | null; out: string }> {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_") && k !== "NODE_TEST_CONTEXT"));
  return new Promise((done) => {
    const p = spawn(process.execPath, [join(root, "tools/beta-update.mjs"), "announce", "--new", root, "--env", env, "--state", join(dir, "no-state.json"), ...args], { cwd: root, env: clean as NodeJS.ProcessEnv, windowsHide: true });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => done({ code, out }));
  });
}

test("คำสั่ง announce: เขียนไฟล์ข้างเซฟ เซิร์ฟเวอร์อ่านแล้วยืนยัน ไม่หยุดเซิร์ฟเวอร์ · --cancel เอาออก · ใส่ผิด = ไม่เขียน", async () => {
  const env = join(dir, "test.env");
  writeFileSync(env, `UPCLASS_ENV=production\nUPCLASS_INVITE_CODES=${CODE}\nPORT=${port}\nUPCLASS_SAVE_FILE=${join(dir, "unused.sqlite").replaceAll("\\", "/")}\nUPCLASS_CLIENT_DIST=${dist.replaceAll("\\", "/")}\n`);
  updateNotice()!.start(200);
  const bad = await announce(env, "--minutes", "99");
  assert.notEqual(bad.code, 0);
  assert.ok(!existsSync(file));
  const on = await announce(env, "--minutes", "5");
  assert.equal(on.code, 0, on.out);
  assert.match(on.out, /ผู้เล่นเห็นประกาศแล้ว/);
  assert.ok(updateNotice()!.closing());
  const off = await announce(env, "--cancel");
  assert.equal(off.code, 0, off.out);
  assert.match(off.out, /เอาประกาศออกแล้ว/);
  assert.ok(!existsSync(file));
  assert.equal((await fetch(`http://localhost:${port}/health`)).status, 200, "เซิร์ฟเวอร์ยังเปิดอยู่");
});

test("(G17.55) ประกาศพร้อมรายละเอียดของรุ่นใหม่: ลงแชตครั้งเดียวต่อคน ทั้งคนที่อยู่ก่อนและเข้าทีหลัง · รายการผิดกติกา = บอกแค่เวลา", async (t) => {
  const hub = updateNotice()!;
  const next = await tool.nextNews(root);
  const { image: _picture, ...latest } = englishNews(UPDATE_NEWS[0]!); // ประกาศในแชตไม่ใช้ภาพ
  assert.deepEqual(next, { ...latest, items: [...latest.items] });
  assert.ok(next.en, "(G15.81) คำอังกฤษไปกับประกาศ");
  const told = [`อัปเดตรอบนี้ · ${next.title}`, ...next.items.map((i) => `• ${i}`)];
  const a = await enter(t, ROOM_FIELD, { pageBuild: "build222" });
  tool.writeNotice(file, 10, Date.now(), next);
  await hub.check();
  await hub.check();
  const b = await enter(t, ROOM_TOWN, { pageBuild: "build222" });
  for (const p of [a, b]) {
    assert.deepEqual(p.chats.map((c) => c.text), told);
    assert.deepEqual(p.chats.map((c) => c.en), [`This update · ${next.en!.title}`, ...next.en!.items.map((i) => `• ${i}`)]);
    assert.ok(p.notices.at(-1)!.closing);
  }
  await a.room.leave();
  await b.room.leave();
  const bad = [{ ...next, items: ["เข้าได้ที่ https://example.com"] }, { ...next, title: "hello" }, { ...next, items: "ก" }, "ก", null];
  for (const wrong of bad) {
    const plan = parseNotice(JSON.stringify({ id: "close-9", closesAt: 60_000, next: wrong }), 0);
    assert.deepEqual(plan, { id: "close-9", closesAt: 60_000 });
  }
  rmSync(file, { force: true });
  await hub.check();
});

// G15.64: a new deployment must retain the archived ids and add a new latest id.
test("Patch Note release guard rejects missing, repeated and invalid archived entries", async () => {
  const folder = mkdtempSync(join(tmpdir(), "upclass-patch-guard-"));
  const fixture = (name: string, entries: readonly unknown[]) => {
    const path = join(folder, name, "packages", "shared", "src");
    mkdirSync(path, { recursive: true });
    // Real validator, with a unique fixture archive per candidate.
    const source = readFileSync(join(root, "packages/shared/src/update-news.ts"), "utf8");
    const start = source.indexOf("export const UPDATE_NEWS: readonly UpdateNews[] = [");
    const end = source.indexOf("\n];", start) + 3;
    writeFileSync(join(path, "update-news.ts"), source.slice(0, start) + `export const UPDATE_NEWS: readonly UpdateNews[] = ${JSON.stringify(entries)};` + source.slice(end));
    return join(folder, name);
  };
  try {
    const old = UPDATE_NEWS.slice(1);
    const previous = fixture("previous", old);
    assert.equal(await tool.releaseNews(fixture("good", UPDATE_NEWS), previous), UPDATE_NEWS[0]!.id);
    await assert.rejects(tool.releaseNews(fixture("same", old), previous), /Patch Note ของรุ่นใหม่/);
    await assert.rejects(tool.releaseNews(fixture("missing", UPDATE_NEWS.slice(0, -1)), previous), /ย้อนหลังหาย/);
    await assert.rejects(tool.releaseNews(fixture("empty", [])), /ยังไม่มีรายการ/);
    const invalid = [...UPDATE_NEWS.slice(0, -1), { ...UPDATE_NEWS.at(-1), items: ["https://example.com"] }];
    await assert.rejects(tool.releaseNews(fixture("invalid", invalid), previous), /รายการอัปเดตใช้ไม่ได้/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
