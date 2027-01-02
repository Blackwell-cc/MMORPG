// (G11.129 แชมป์ ทีม C 2 ม.ค. 2027) โปรไฟล์คนอื่นเห็นอุปกรณ์ที่สวมทุกช่อง: สองตัวละครใน Chrome จริงบนเซฟทิ้ง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   (อังกฤษ: ตั้ง UPCLASS_LANG=en ให้ vite อีกตัว แล้วส่ง --client ของตัวนั้นกับ --lang en)
//   node --import tsx tools/e2e/profile-gear.mts [--client http://127.0.0.1:5312] [--out <โฟลเดอร์>] [--size 393] [--lang en] [--all]
// เก็บภาพหน้าต่างโปรไฟล์ขนาดละ 1 ใบ (--all = ภาพกล่องรายละเอียดและคนออฟไลน์ด้วย) · เงียบเสมอ · ถือล็อก D:/upclass-tmp/browser.lock เฉพาะตอนหน้าเกมรัน
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { EQUIP_SLOTS } from "@upclass/shared";
import { MEADOW_GRADES, type Grade } from "@upclass/shared/data/meadow-quality.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1]! : or; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), ONLY = opt("size", ""), LANG = opt("lang", "th"), ALL = process.argv.includes("--all");
const LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-profile-gear-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [393, 676, true], [844, 390, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
type Person = { key: string; name: string; playerId: string };
const smith = NPC_BY_ID.get("smith")!;
async function person(name: string): Promise<Person> {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=45, job_id='warrior', coins=777123 WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, { x: smith.x, y: smith.y + 66 });
  return { key, name, playerId };
}
let made = 0;
/** (G7.205) เซิร์ฟเวอร์มีช่องประดับ 2 แล้ว: ใส่ของลงช่องนั้นด้วย */
const TWO = (EQUIP_SLOTS as readonly string[]).includes("accessory-2");
const OPTIONS = [{ id: "crit", value: 38 }, { id: "damage", value: 53 }, { id: "hp", value: 9 }];
function wear(who: Person, slot: string, type: string, grade?: Grade, forge = 0): void {
  const id = `secret-stack-${++made}`, quality = grade ? JSON.stringify({ version: 1, instanceId: `secret-piece-${made}`, grade, options: OPTIONS.slice(0, MEADOW_GRADES[grade].count) }) : null;
  db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, created_at, equipped_at, quality_json) VALUES (?,?,?,?,1,1,?)").run(who.playerId, slot, id, type, quality);
  if (forge) db.prepare("INSERT INTO forge_levels (stack_id, level) VALUES (?,?)").run(id, forge);
}
/** ชุด Warrior: เซตเดียวกัน 3 ชิ้น หมวกไม่มีเกรด มือรองว่าง */
function dress(who: Person): void {
  wear(who, "head", "hat.leather-cap"); wear(who, "right-hand", "ag-saber", "epic", 7); wear(who, "body", "ag-coat", "rare", 3); wear(who, "legs", "ag-legs", "uncommon"); wear(who, "accessory-1", "acc-frost-salt", "legendary");
  if (TWO) wear(who, "accessory-2", "acc-amber-root", "uncommon");
}

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team C profile-gear ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play([width, height, touch]: (typeof SIZES)[number]) {
  const tag = `${width}x${height}${LANG === "en" ? "-en" : ""}`, me = await person(`Look${width}`), mate = await person(`Mate${width}`), away = await person(`Away${width}`);
  dress(mate); wear(away, "head", "hat.leather-cap");
  const open = async (who: Person, small: boolean) => {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: small, isMobile: small });
    await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + who.name)},${JSON.stringify(who.key)})}setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
    const page = await ctx.newPage();
    page.setDefaultTimeout(30_000);
    page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(small ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
    await page.waitForTimeout(1200);
    for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); }
    return { ctx, page };
  };
  const two = await open(mate, false), one = await open(me, touch), page = one.page;
  const js = (code: string) => page.evaluate(code);
  const shot = async (name: string) => { await page.waitForTimeout(700); await page.screenshot({ path: join(out, `${tag}${name}.png`) }); };
  const profile = async (who: Person) => {
    await js(`__upclass.social.profile({playerId:${JSON.stringify(who.playerId)},name:${JSON.stringify(who.name)}})`);
    await page.waitForFunction(`document.querySelector('.frd-profile')?.dataset.playerId===${JSON.stringify(who.playerId)}`);
  };
  const slots = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".frd-gear .v88-equip")].map((e) => { const f = e.querySelector<HTMLElement>(".gear-frame"); return [e.dataset.slot, e.dataset.item ?? "", e.dataset.grade ?? "", f?.dataset.rank ?? "", f?.dataset.level ?? "", e.querySelector(".v88-qty")?.textContent ?? ""].join("|"); })) as Promise<string[]>;

  await profile(mate);
  const seen = await slots();
  check(`${tag} 7 ช่อง`, seen.length === 7, seen);
  check(`${tag} กรอบ ขีด ตีบวก`, ["head|hat.leather-cap|common|I|", "right-hand|ag-saber|epic|IV|", "body|ag-coat|rare|III|", "legs|ag-legs|uncommon|II|", "accessory-1|acc-frost-salt|legendary|V|"].every((w) => seen.some((s) => s.startsWith(w))) && seen.some((s) => s.startsWith("right-hand") && s.endsWith("+7")) && seen.includes("left-hand|||||") && (TWO ? seen.some((s) => s.startsWith("accessory-2|acc-amber-root|uncommon|II|")) : seen.includes("accessory-2|||||")), seen);
  const set = await page.locator(".frd-gear-set").innerText();
  check(`${tag} บรรทัดเซต`, (TWO ? /4\/5/ : /3\/5/).test(set), set);
  // ทุกชิ้นอยู่ในหน้าต่าง หน้าต่างอยู่ในจอ ตัวหนังสือไม่ถูกตัด ไม่ต้องเลื่อน
  const fit = await page.evaluate(() => {
    const r = (e: Element) => e.getBoundingClientRect(), box = document.querySelector(".frd-profile")!, body = document.querySelector<HTMLElement>(".frd-profile-body")!, b = r(box);
    const cut = [...box.querySelectorAll<HTMLElement>(".frd-gear-cell>span,.frd-gear-set,.frd-gear-set span,.frd-btn span:last-child,.frd-info b,.frd-job")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent);
    const out = [...box.querySelectorAll(".v88-equip,.frd-btn,.frd-gear-cell>span,.frd-gear-set")].filter((e) => r(e).left < b.left || r(e).right > b.right || r(e).bottom > b.bottom).length;
    const hit = [...box.querySelectorAll(".frd-btn")].filter((e) => { const q = r(e), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return !e.contains(t); }).length;
    const wide = [...box.querySelectorAll<HTMLElement>(".frd-btn")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    const words = [...box.querySelectorAll(".frd-gear-cell>span")].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
    for (const [i, a] of words.entries()) if (words.some((c, k) => k > i && Math.abs(c.top - a.top) < 4 && c.left < a.right + 2)) cut.push(`ป้ายช่อง ${i + 1} ชนกัน`);
    return { inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, scroll: body.scrollHeight - body.clientHeight, cut, out, hit, wide };
  });
  check(`${tag} หน้าต่างพอดีจอ ปุ่มล่างกดได้ครบ`, fit.inside && fit.scroll <= 1 && !fit.cut.length && !fit.out && !fit.hit && !fit.wide.length, fit);
  await page.locator('.frd-figure[data-face="ready"]').waitFor();
  await shot("");

  const tip = () => page.locator(".itip:not([hidden])");
  const body = page.locator('.frd-gear [data-slot="body"]');
  if (touch) await body.tap(); else await body.hover();
  await page.waitForTimeout(500);
  const text = (await tip().innerText().catch(() => "")) as string;
  check(`${tag} กล่องรายละเอียดนับเซตของเขา ไม่เทียบกับของเรา`, (TWO ? /4\/5/ : /3\/5/).test(text) && !(await page.locator(".itip.cmp:not([hidden])").count()), text);
  if (ALL) await shot("-tip");
  // จอสัมผัส: แตะปุ่มเชิญขณะกล่องเปิด = ปิดกล่องอย่างเดียว
  if (touch) await page.locator(".frd-profile-foot .yes").tap(); else await page.mouse.move(3, 3);
  await page.waitForTimeout(300);
  check(`${tag} กล่องปิด หน้าต่างโปรไฟล์ยังเปิด`, !(await tip().count()) && (await page.locator(".frd-profile").isVisible()) && !(await page.locator(".frd-dialog:visible").count()));
  if (touch) {
    await body.tap(); await page.waitForTimeout(200); await page.locator('.frd-gear [data-slot="legs"]').tap(); await page.waitForTimeout(300);
    check(`${tag} แตะอีกช่อง = เปลี่ยนกล่อง แตะซ้ำ = ปิด`, (await page.locator(".itip:not([hidden])").count()) === 1);
    await page.locator('.frd-gear [data-slot="legs"]').tap(); await page.waitForTimeout(300);
    check(`${tag} แตะซ้ำปิดแล้ว`, (await tip().count()) === 0);
  }

  // ถอดหมวกแล้วดูใหม่: ตรงกับที่สวมอยู่ตอนนั้น
  await two.page.evaluate("__upclass.scene.link.sendUnequip({ requestId: crypto.randomUUID(), slot: 'head' })").catch((e: Error) => console.log("ถอดไม่ได้", e.message));
  await page.waitForTimeout(1200);
  await profile(mate); await page.waitForTimeout(600);
  check(`${tag} ถอดหมวกแล้วช่องว่าง`, (await slots()).includes("head|||||"), await slots());
  await profile(away); await page.waitForTimeout(600);
  check(`${tag} คนออฟไลน์เห็นของที่สวม`, (await slots())[0]!.startsWith("head|hat.leather-cap|common|I"), await slots());
  if (ALL) await shot("-away");
  await one.ctx.close(); await two.ctx.close();
}
try {
  for (const size of SIZES) try { await play(size); } catch (err) { failed++; console.log("FAIL", size[0], (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
} finally { await browser.close(); rmSync(LOCK, { recursive: true, force: true }); }
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
