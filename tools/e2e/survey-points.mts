// (G10.87 แชมป์ ทีม C 1 ม.ค. 2027) จุดสำรวจของเควสในเบราว์เซอร์จริง: ของ แสง ไอคอน กด E ครั้งเดียว แถบ 4 วินาที ยกเลิกเมื่อขยับ AUTO สำรวจเอง และมือถือ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/survey-points.mts [--client http://127.0.0.1:5312] [--out <folder>] [--only <map,map>]
//   (G10.95) --look = ถ่ายภาพจุดสำรวจทุกจุดของแมพที่เลือก (ย้ายตัวไปยืนทีละจุด) ไว้ดูด้วยตาว่าอยู่ข้างของสำคัญ ไม่ทับมอน
//   แมพนอกทุ่งเปิดด้วยสวิตช์ UPCLASS_* ใน shared/data/west-access.ts: ตั้ง =1 ทุกตัวทั้งตอนเปิด vite และตอนรันไฟล์นี้
// Throwaway save, one page at a time, always muted. Waits for D:/upclass-tmp/browser.lock and gives it back.
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matchMaker } from "@colyseus/core";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { MAIN_QUEST_GOALS } from "@upclass/shared/data/main-quests.ts";
import { QUEST_CATALOGUE } from "@upclass/shared/data/quest-catalogue.ts";
import { SURVEY_MS, SURVEY_POINTS, surveyPoint } from "@upclass/shared/data/survey.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312");
const LOCK = "D:/upclass-tmp/browser.lock";
const ALL = ["meadow-01", "hollowwood-01", "windmill-bluff-01", "crystal-cavern-01", "moon-mirror-01", "sun-ruins-01", "frostglass-basin-01", "jadecrag-valley-01"];
const MAPS = opt("only", ALL.join(",")).split(",").filter(Boolean);
const data = QUEST_CATALOGUE as readonly any[];
const goalOf = (o: any): number => o.goal ?? (MAIN_QUEST_GOALS as Record<string, number>)[o.goalParameter] ?? 1;

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C survey-points ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "upclass-survey-e2e-"));
const out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite"));
const port = await freePort();
const server = createServer(services);
await server.listen(port);
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

let seats = 0;
/** ผู้เล่นใหม่ที่เควสชี้มาที่จุดสำรวจแรกของแมพ */
async function seat(mapId: string) {
  const found = data.flatMap((q) => q.objectives.map((o: any) => ({ q, o, at: surveyPoint(q.id, o.key) }))).find((x) => x.at?.mapId === mapId)!;
  const { q, o, at } = found;
  const key = randomUUID(), name = `S${++seats}${mapId.replace(/[^a-z]/g, "").slice(0, 7)}`;
  const id = (await services.save.loadOrCreatePlayer(key, name)).playerId;
  const level = Math.max(2, q.minPlayerLevel ?? 1, q.recommendedLevel?.[0] ?? 1);
  await services.save.applyKillReward({ playerId: id, rewardId: `${key}-level`, expGained: EXP_TO_NEXT.slice(0, level - 1).reduce((a, b) => a + b, 0), newLevel: level, newExp: 0 } as never);
  const step = async (questId: string, goal: number) => { for (let i = 0; i < goal; i++) await services.save.advanceQuest({ playerId: id, questId, goal, eventId: `${questId}-${i}` }); };
  await step("guild-journey", 3);
  const lane = q.lane ?? "main", done = new Set<string>();
  const finish = async (x: any): Promise<void> => {
    if (!x || done.has(x.id)) return;
    done.add(x.id);
    for (const p of x.prerequisites ?? []) await finish(data.find((d) => d.id === p));
    await step(x.id, 2);
  };
  for (const x of data) { if (x.id === q.id) break; if ((x.lane ?? "main") === lane || x.episode <= 6) await finish(x); }
  for (const p of q.prerequisites ?? []) await finish(data.find((d) => d.id === p));
  await step(q.id, 1);
  for (const x of q.objectives) { if (x.key === o.key) break; await step(`${q.id}.${x.key}`, goalOf(x)); }
  if (lane !== "main") await services.save.selectMainQuestLane!({ playerId: id, lane, requestId: randomUUID() });
  await services.save.setLastMap(id, mapId, { x: at.x + 105, y: at.y + 20 });
  return { key, name, id, at, quest: q.id as string, objective: o.key as string };
}
const runtimeOf = async (playerId: string): Promise<any> => {
  for (const { roomId } of await matchMaker.query({})) for (const rt of (matchMaker.getLocalRoomById(roomId) as any)?.runtimes?.values?.() ?? []) if (rt.playerId === playerId) return rt;
  return undefined;
};

async function play(mapId: string, width: number, height: number, touch: boolean, run: (page: any, tag: string, me: Awaited<ReturnType<typeof seat>>) => Promise<void>) {
  const me = await seat(mapId), tag = `${mapId}-${width}x${height}`;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  try {
    await page.addInitScript("globalThis.__name = (f) => f");
    await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: me.name, key: me.key });
    await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
    await page.goto(`${CLIENT}/?port=${port}&slot=${me.name}&name=${me.name}&mute=1${touch ? "&touch=1" : ""}`, { timeout: 120_000 });
    await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
    await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 60_000 });
    const notice = page.locator(".un-window .un-go");
    if (await notice.isVisible()) await notice.click();
    await page.waitForFunction(() => (window as any).__upclass.mainQuest()?.surveyPoint, null, { timeout: 15_000 });
    // ไม่ให้ล้มระหว่างถ่ายภาพกลางฝูง · การยกเลิกเพราะล้มตรวจในเทสต์เซิร์ฟเวอร์
    const alive = setInterval(async () => { const rt = await runtimeOf(me.id); if (rt && rt.state.hp > 0) rt.state.hp = rt.state.maxHp; }, 100);
    try { await run(page, tag, me); } finally { clearInterval(alive); }
  } catch (e) {
    check(`${tag} finished`, false, String(e).slice(0, 400));
    console.log(await page.evaluate(() => { const u = (window as any).__upclass; return JSON.stringify({ quest: u?.mainQuest?.()?.view, pos: u?.predicted?.(), map: u?.scene?.mapId }).slice(0, 900); }).catch(() => ""));
    await page.screenshot({ path: join(out, `${tag}-stuck.jpg`), type: "jpeg", quality: 85 }).catch(() => {});
  }
  await page.close();
}
const quest = (page: any) => page.evaluate(() => { const q = (window as any).__upclass.mainQuest(); return { label: q.guide?.label, surveying: q.surveying, until: q.surveyUntil, point: q.surveyPoint?.id, status: q.view?.status, objective: q.view?.objective?.key, auto: (window as any).__upclass.scene.auto.active }; });
const shot = (page: any, tag: string, name: string) => page.screenshot({ path: join(out, `${tag}-${name}.jpg`), type: "jpeg", quality: 88 });
const started = (page: any) => page.waitForFunction(() => (window as any).__upclass.mainQuest().surveyUntil !== undefined, null, { timeout: 8000 });
const ended = (page: any) => page.waitForFunction(() => !(window as any).__upclass.mainQuest().surveying, null, { timeout: 9000 });

try {
  // ถ่ายภาพอย่างเดียว เปิดพร้อมกันสามแมพ
  const queue = [...MAPS];
  const look = async () => { for (let id = queue.shift(); id; id = queue.shift()) { const mapId = id; await play(mapId, 1366, 768, false, async (page, tag, me) => {
    const rt = await runtimeOf(me.id);
    for (const p of SURVEY_POINTS.filter((x) => x.mapId === mapId)) {
      Object.assign(rt.state, { x: p.x, y: p.y, hp: rt.state.maxHp });
      await page.waitForTimeout(2600);
      await shot(page, mapId, `look-${p.id.replace(/^.*-(\d+)$/, "$1")}`);
    }
  }); } };
  if (process.argv.includes("--look")) await Promise.all([look(), look(), look()]);
  else for (const [i, mapId] of MAPS.entries()) await play(mapId, 1366, 768, false, async (page, tag, me) => {
    await page.waitForTimeout(2500);
    const before = await quest(page);
    check(`${tag} the button says survey`, before.label === "สำรวจ" && before.point === me.at.id, before);
    await shot(page, tag, "1-before");
    if (i === 0) {
      // ขยับระหว่างสำรวจ = หยุด แล้วกดใหม่ได้
      await page.keyboard.press("e");
      await started(page);
      await page.waitForTimeout(700);
      await page.keyboard.down("a"); await page.waitForTimeout(250); await page.keyboard.up("a");
      await ended(page);
      const q = await quest(page);
      check(`${tag} walking stops it, step unchanged`, q.objective === me.objective && q.status === "active", q);
      await shot(page, tag, "2-stopped");
      await page.waitForTimeout(600);
    }
    const from = Date.now();
    await page.keyboard.press("e");
    await started(page);
    await page.keyboard.press("e");
    await page.waitForTimeout(1500);
    check(`${tag} no talk page opened`, !(await page.locator(".talk-dialog:visible, .npc-talk:visible").count()));
    await shot(page, tag, "3-during");
    await ended(page);
    const took = Date.now() - from;
    check(`${tag} took about 4 s`, took >= SURVEY_MS - 100 && took < SURVEY_MS + 2500, took);
    await page.waitForFunction((key: string) => (window as any).__upclass.mainQuest().view?.objective?.key !== key, me.objective);
    await page.waitForTimeout(500);
    const after = await quest(page);
    check(`${tag} step saved`, after.objective !== me.objective && !after.surveying, after);
    await shot(page, tag, "4-after");
  });
  if (!process.argv.includes("--no-extra") && !process.argv.includes("--look")) {
    await play("moon-mirror-01", 1366, 768, false, async (page, tag, me) => {
      await page.waitForTimeout(1500);
      await page.evaluate(() => (window as any).__upclass.scene.auto.press());
      await started(page);
      const at = await page.evaluate(() => (window as any).__upclass.predicted());
      await page.waitForTimeout(1500);
      const mid = await page.evaluate(() => (window as any).__upclass.predicted());
      check(`${tag} AUTO surveys by itself and stands still`, Math.hypot(at.x - mid.x, at.y - mid.y) < 4 && (await quest(page)).auto, { at, mid });
      await shot(page, tag, "auto");
      await page.waitForFunction((key: string) => (window as any).__upclass.mainQuest().view?.objective?.key !== key, me.objective);
      check(`${tag} AUTO still on afterwards`, (await quest(page)).auto);
    });
    for (const [mapId, w, h] of [["jadecrag-valley-01", 393, 676], ["wildwood-01", 844, 390]] as const) await play(mapId, w, h, true, async (page, tag, me) => {
      await page.waitForTimeout(2500);
      await shot(page, tag, "1-before");
      await page.getByRole("button", { name: "สำรวจ" }).first().tap();
      await started(page);
      await page.waitForTimeout(1400);
      await shot(page, tag, "2-during");
      await page.waitForFunction((key: string) => (window as any).__upclass.mainQuest().view?.objective?.key !== key, me.objective);
      check(`${tag} one tap finishes the survey`, true);
      await page.waitForTimeout(400);
      await shot(page, tag, "3-after");
    });
  }
} finally {
  await browser.close();
  await server.gracefullyShutdown(false);
  await services.save.close();
  if (opt("out", "")) rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
console.log(failed ? `${failed} failed` : "all good");
process.exit(failed ? 1 : 0);
