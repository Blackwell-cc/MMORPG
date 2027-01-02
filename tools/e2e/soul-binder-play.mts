// (G12.48 G15.89 แชมป์ 2 ม.ค. 2027) เล่น Soul Binder ในเบราว์เซอร์จริง: แถบสกิลกลาง ปุ่มเลขดื่มยา AUTO ใช้ครบทุกท่า จอคอมและมือถือ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/soul-binder-play.mts [--client http://127.0.0.1:5290] [--size 1366x768] [--secs 75] [--out <folder>]
// เซฟชั่วคราวในเครื่อง เงียบเสมอ ถือล็อกเบราว์เซอร์กลาง
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { castableSkills, CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { growthLedger, SKILL_TREE_REFUND } from "../../packages/server/src/growth/room-growth.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";
import { order as soulOrder } from "../../packages/server/src/rooms/soul/index.mjs";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), SECS = Number(opt("secs", "75")), LEVEL = Number(opt("level", "40")), LOCK = "D:/upclass-tmp/browser.lock";
const MAP = opt("map", "plum-ridge-01"), JOB = opt("job", "soul-binder"), [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number], touch = W < 900;
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await sleep(1000);
writeFileSync(join(LOCK, "who"), `lead soul-binder-play ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "soul-play-")), file = join(temp, "save.sqlite"), out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, JSON.stringify(more)); };

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const services = createDurableServices(file) as any, rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } }) as any });
const port = await freePort();
await server.listen(port, "127.0.0.1");

// แถบที่จัดเอง: ไม่เรียงแบบเดิมของอาชีพ และมียาที่ช่อง 2
const skills = castableSkills(JOB as never).map((s) => s.id), order = [...skills].reverse();
const KEYS = ["1", "3", "4", "5", "6", "7", "8", "9", "0", "b1", "b2"];
const key = randomUUID(), name = "SoulTester", now = Date.now();
const { playerId } = await services.save.loadOrCreatePlayer(key, name);
await services.save.applyKillReward({ playerId, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, LEVEL - 1).reduce((a, b) => a + b, 0), newLevel: LEVEL, newExp: 0 });
if (!(await services.save.changeFirstClass({ playerId, jobId: JOB, level: LEVEL } as never)).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
const db = new DatabaseSync(file, { timeout: 5000 });
const build = buildFor(JOB as never, LEVEL) as any, n = (k: string) => build.stats[k] ?? 0;
db.prepare("UPDATE players SET name_chosen=1, name_key=?, job_level=40, str_added=?, agi_added=?, dex_added=?, vit_added=?, int_added=? WHERE player_id=?").run(playerNameKey(name), n("str"), n("agi"), n("dex"), n("vit"), n("int"), playerId);
await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
for (const [slot, item] of build.gear) db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at) VALUES(?,?,?,?,0,?,?)").run(playerId, slot, key + "-" + slot, item, now, now);
db.prepare("DELETE FROM skill_ranks WHERE player_id=?").run(playerId);
for (const s of (CLASS_SKILLS as any)[JOB].book.values()) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, s.id, Math.min(5, s.maxRank), now);
for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
for (const type of [ITEM.hpPotionS, ITEM.mpPotionS]) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(randomUUID(), playerId, type, 99, now);
const layout = { ...Object.fromEntries(order.map((id, i) => [KEYS[i]!, { kind: "skill", id }])), "2": { kind: "item", id: ITEM.hpPotionS } };
db.prepare("INSERT OR REPLACE INTO player_hotbars(player_id,layout,saved_at) VALUES(?,?,?)").run(playerId, JSON.stringify({ job: JOB, slots: layout }), now);
const homes = (wildCrowdPlans(MAP) as any[]).map((p) => p.home as { x: number; y: number });
const beside = (h: { x: number; y: number }) => homes.filter((o) => Math.hypot(o.x - h.x, o.y - h.y) < 260).length;
const at = homes.reduce((a, b) => (beside(b) > beside(a) ? b : a));
await services.save.setLastMap(playerId, MAP, { x: Math.round(at.x), y: Math.round(at.y) });

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const live = () => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === playerId).at(-1)!;
/** ห้องจดทุกครั้งที่ร่ายสำเร็จ: คูลดาวน์ของท่านั้นเลื่อนไป */
const casts: Record<string, number> = {}; const last: Record<string, number> = {}; let attacks = 0;
const watch = setInterval(() => {
  const x = live(); if (!x) return;
  for (const [id, t] of Object.entries((soulOrder(x.rt) as any).ready as Record<string, number>)) { if (last[id] !== undefined ? t > last[id]! : t > 0) casts["soul." + id] = (casts["soul." + id] ?? 0) + 1; last[id] = t; }
}, 20);
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })).newPage();
  page.setDefaultTimeout(40_000);
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message));
  await page.addInitScript({ content: `globalThis.__name=(f)=>f;localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(key)});
    globalThis.__sent=[];const t=setInterval(()=>{const l=globalThis.__upclass?.scene?.link;if(!l||l.__seen)return;l.__seen=1;const f=l.sendAttack.bind(l);l.sendAttack=(m)=>{const ok=f(m);__sent.push([m.kind,m.skillId??"",!!ok]);return ok}},5);` });
  const shot = (what: string) => page.screenshot({ path: join(out, `${W}x${H}-${what}.png`) });
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
  await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.scene.arrival", undefined, { timeout: 90_000 });
  await sleep(2500);
  for (let i = 0; i < 4 && await page.locator(".un-window .un-go").count(); i++) { await page.locator(".un-window .un-go").first().click(); await sleep(500); }
  await shot("1-bar");
  if (process.argv.includes("--stats")) {
    // (G4.66 G5.250 เจ้าของสั่ง 2 ม.ค. 2027) รีสเตตัสฟรีถึงเลเวล 30 ที่หน้าตัวละคร · ความเร็วตีปกติเทียบ Warrior (--job warrior)
    setInterval(() => { const x = live(); if (x) { x.rt.state.hp = x.rt.state.maxHp; x.rt.death.safeUntil = Number.MAX_SAFE_INTEGER; } }, 20).unref(); // ไม่ให้มอนเลเวล 41 ทำล้มระหว่างลองปุ่ม
    await page.evaluate("for(const c of document.querySelectorAll('.un-window,.gn-window'))c.remove()");
    if (!touch) {
      const ends = new Set<number>(); const count = setInterval(() => { const e = live().rt.comboEndsAt; if (e) ends.add(Math.round(e)); }, 15);
      await page.mouse.move(W / 2 + 90, H / 2); await page.mouse.down(); await sleep(8000); await page.mouse.up(); clearInterval(count);
      const t = [...ends].sort((a, b) => a - b).slice(1);
      console.log("normal attack", JOB, "Lv", LEVEL, "swings/s", ((t.length - 1) / ((t.at(-1)! - t[0]!) / 1000)).toFixed(2), "swings", t.length);
      await sleep(600);
    }
    const added = () => { const r = db.prepare("SELECT str_added s, agi_added a, dex_added d, vit_added v, int_added i, luk_added l FROM players WHERE player_id=?").get(playerId) as any; return Object.values(r).reduce((x: number, y: any) => x + y, 0) as number; };
    const points = () => page.evaluate("__upclass.scene.growthReq?.current?.statPoints??null");
    const was = added(), button = page.locator(".v88-card-reset").first();
    if (touch) { await page.locator(".tch-menu").first().tap(); await sleep(700); await shot("s0-menu"); await page.getByText("ตัวละคร", { exact: true }).first().tap(); } else await page.keyboard.press("c");
    await button.waitFor({ state: "visible" }); await sleep(900); await shot("s1-page");
    await button.click(); await sleep(500); await shot("s2-ask");
    check("the first press only asks", added() === was && (await button.textContent()) === (LEVEL <= 30 ? "กดอีกครั้ง" : "รีเซ็ต"), { was, now: added(), text: await button.textContent() });
    if (LEVEL <= 30) {
      await button.click(); await sleep(1500); await shot("s3-done");
      check("the second press returns every point for free", was > 0 && added() === 0, { was, now: added(), points: await points(), text: await button.textContent() });
    } else check("above 30 nothing is returned without the card", added() === was, { was, now: added() });
    check("no page errors", errors.length === 0, errors);
    throw "done";
  }
  // ที่เห็นบนแถบ = ที่กดแล้วออก
  const bar = await page.evaluate(`[...document.querySelectorAll(".ahud-hit[data-key]")].map(c=>[c.dataset.key,__upclass.scene.hotbar.skillAt(c.dataset.key)??null])`) as [string, string | null][];
  check("the bar shows the arranged layout", bar.filter(([k, id]) => id?.startsWith("soul.") && (layout as any)[k]?.id === id).length >= 5, bar);
  if (process.argv.includes("--drag")) {
    // (เจ้าของสั่ง 2 ม.ค. 2027) จัดแถบได้เหมือนอาชีพอื่น: จากหน้าสกิลลงช่อง สลับช่อง ลากออก และจำไว้หลังเปิดหน้าใหม่
    const skillAt = (k: string) => page.evaluate(`__upclass.scene.hotbar.skillAt("${k}")??null`) as Promise<string | null>;
    const entry = (k: string) => page.evaluate(`__upclass.scene.potions.slots.entry("${k}")?.id??null`) as Promise<string | null>;
    const mid = (sel: string) => page.evaluate(`(()=>{const r=document.querySelector('${sel}')?.getBoundingClientRect();return r&&r.width?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()`) as Promise<{ x: number; y: number } | null>;
    const slot = (k: string) => `.ahud-hit[data-key="${k}"]`, node = (id: string) => `.binder-board .skw-node[data-skill="${id.slice(5)}"]`;
    const drag = async (from: string, to: string | { x: number; y: number }) => {
      const a = await mid(from), b = typeof to === "string" ? await mid(to) : to;
      if (!a || !b) return void check("something to drag", false, { from, to });
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 12, a.y + 12, { steps: 3 }); await page.mouse.move(b.x, b.y, { steps: 12 }); await sleep(120); await page.mouse.up(); await sleep(500);
    };
    await page.keyboard.press("k"); await sleep(1200); await shot("d1-page");
    const over = await page.evaluate(`(()=>{const c=document.querySelector('${slot("5")}').getBoundingClientRect(),e=document.elementFromPoint(c.x+c.width/2,c.y+c.height/2);return e?.className+" "+(e?.dataset?.key??"")})()`);
    console.log("over slot 5:", over);
    const was5 = await skillAt("5"), pick = skills.find((id) => id !== was5)!;
    await drag(node(pick), slot("5"));
    check("skill page to slot 5", await skillAt("5") === pick, { before: was5, pick, after: await skillAt("5") });
    await shot("d2-after-page-drag");
    await page.keyboard.press("k"); await sleep(600);
    const [a6, a7] = [await entry("6"), await entry("7")];
    await drag(slot("6"), slot("7"));
    check("two slots swap", await entry("6") === a7 && await entry("7") === a6, { before: [a6, a7], after: [await entry("6"), await entry("7")] });
    const [a2, a8] = [await entry("2"), await entry("8")];
    await drag(slot("8"), slot("2"));
    check("a skill and the potion swap", await entry("2") === a8 && await entry("8") === a2, { before: [a2, a8], after: [await entry("2"), await entry("8")] });
    const a9 = await entry("9");
    await drag(slot("9"), { x: W / 2, y: H / 2 - 60 });
    check("dragged out of the bar, the slot is empty", a9 !== null && await entry("9") === null, { before: a9, after: await entry("9") });
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"], mine = await Promise.all(keys.map(entry));
    await sleep(1500);
    const row = (db.prepare("SELECT layout FROM player_hotbars WHERE player_id=?").get(playerId) as any)?.layout;
    check("the server keeps the bar", keys.every((k, i) => (JSON.parse(row).slots[k]?.id ?? null) === mine[i]), row);
    await shot("d3-bar");
    await page.evaluate("for(const k of Object.keys(localStorage))if(/hotbar/i.test(k))localStorage.removeItem(k)");
    await page.reload({ timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.scene?.potions?.slots&&!document.querySelector('.ahud-hotbar')?.hidden", undefined, { timeout: 90_000 });
    await sleep(9000);
    const back = await Promise.all(keys.map(entry));
    check("another computer opens the same bar", JSON.stringify(back) === JSON.stringify(mine), { mine, back });
    check("the page had no errors", errors.length === 0, errors.slice(0, 4));
    throw "drag end";
  }
  const press = async (k: string) => {
    if (touch) { const b = await page.evaluate(`(()=>{const c=document.querySelector('.ahud-hit[data-key="${k}"]'),r=c?.getBoundingClientRect();return r&&{x:r.x+r.width/2,y:r.y+r.height/2}})()`) as any; if (b) await page.touchscreen.tap(b.x, b.y); }
    else await page.keyboard.press(k);
  };
  const hp = () => live().rt.state.hp as number;
  live().rt.state.hp = Math.round(live().rt.state.maxHp * 0.3);
  await sleep(600); // หน้าเกมต้องรู้ก่อนว่าเลือดไม่เต็ม
  const before = hp(), qty = () => (db.prepare("SELECT SUM(qty) q FROM item_stacks WHERE player_id=? AND item_type_id=?").get(playerId, ITEM.hpPotionS) as any).q as number, had = qty();
  if (touch) await page.locator("[data-touch=potion1]").first().tap(); else await press("2");
  await sleep(1200);
  check("key 2 drinks the potion placed there", qty() === had - 1 || hp() > before * 1.2, { before, after: hp(), had, now: qty() });
  live().rt.state.hp = live().rt.state.maxHp; live().rt.mp = 9999;
  const barSkills = Object.values(layout as Record<string, { id: string }>).map((v) => v.id);
  // มือถือ: ปุ่มวงกลม 4 ปุ่มแสดงสกิลของหน้าปัจจุบัน แตะแล้วต้องออกท่าที่อยู่บนแถบ
  if (touch) for (const k of ["skill1", "skill2", "skill3", "skill4"]) {
    await page.evaluate("__sent.length=0"); await page.locator("[data-touch=" + k + "]").first().tap(); await sleep(1500);
    const sent = (await page.evaluate("__sent") as any[]).map((m) => m[1]).filter((s) => s.startsWith("soul."));
    check("phone button " + k + " casts a skill of the bar", sent.length > 0 && barSkills.includes(sent[0]), sent);
  } else for (const k of ["1", "3", "4"]) {
    await page.evaluate("__sent.length=0"); await press(k); await sleep(1500);
    const sent = (await page.evaluate("__sent") as any[]).map((m) => m[1]).filter((s) => s.startsWith("soul."));
    check(`slot ${k} casts what it shows`, sent[0] === (layout as any)[k].id, { shows: (layout as any)[k].id, sent });
  }
  // AUTO: ทุกท่าที่เรียนต้องออก
  const heal = setInterval(() => { const x = live(); if (x) { x.rt.state.hp = x.rt.state.maxHp; } }, 100);
  await page.evaluate("__sent.length=0"); for (const k of Object.keys(casts)) delete casts[k];
  if (touch) await page.locator("[data-touch=auto]").first().tap(); else await page.keyboard.press("z");
  await sleep(1000);
  check("AUTO is on", await page.evaluate("__upclass.scene.auto.active") === true);
  for (let t = 0; t < SECS; t += 5) { await sleep(5000); if (t === 15) await shot("2-auto"); }
  await shot("3-auto");
  const sent = await page.evaluate("__sent") as [string, string, boolean][], count: Record<string, number> = {};
  for (const [kind, id] of sent) count[id || kind] = (count[id || kind] ?? 0) + 1;
  // (G5-c119) นับจากคูลดาวน์ที่ห้องตั้งจริง ไม่ใช่จำนวนคำขอที่หน้าเกมส่ง
  check("AUTO casts every learned skill (cooldowns set by the room)", skills.every((id) => casts[id]), { room: casts, asked: count, never: skills.filter((id) => !casts[id]) });
  check("AUTO stayed on", await page.evaluate("__upclass.scene.auto.active") === true);
  const warn = await page.evaluate(`[...document.querySelectorAll(".ahud-notices *")].map(e=>e.textContent).slice(0,6)`);
  check("the page had no errors", errors.length === 0, errors.slice(0, 4));
  console.log("notices", JSON.stringify(warn));
  clearInterval(heal);
  if (!touch) { // เปิดหน้าต่างสกิลแล้ว AUTO ยังทำงาน
    await page.keyboard.press("k"); await sleep(800); await shot("4-skills");
    await page.evaluate("__sent.length=0"); await sleep(8000);
    check("AUTO keeps casting with the skill page open", (await page.evaluate("__sent") as any[]).some((m) => String(m[1]).startsWith("soul.")));
  }
} catch (e) { if (e !== "drag end" && e !== "done") { failed++; console.log("FAIL", String(e).slice(0, 500)); } }
clearInterval(watch);
await browser.close();
console.log("pictures", out, failed ? `SOUL_FAILED ${failed}` : "SOUL_OK");
process.exit(failed ? 1 : 0);
