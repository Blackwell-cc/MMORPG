// กล่องเทียบอุปกรณ์ (G7.129) ในเบราว์เซอร์จริง · แชมป์ ทีม G 27 ธ.ค. 2026
//
// เปิดเฉพาะหน้าต่างกระเป๋า ร้าน คลัง และ dialog ด้วยข้อมูลสมมติ: ไม่มีเซิร์ฟเวอร์เกม ไม่มีฉาก Phaser ไม่แตะไฟล์บันทึก · Chrome ไม่มีหน้าจอ เงียบ
//   node --import tsx tools/e2e/gear-compare.mjs --out <โฟลเดอร์> [--sizes 1366x768,1920x1080,1024x640]
//   --plan = พิมพ์ผลที่คาดของทุกชิ้นแล้วจบ ไม่เปิดเบราว์เซอร์
// ไม่เริ่มเมื่อมีคนเล่นเกมจริงบนเครื่องนี้ (อ่าน /health อย่างเดียว) หรือมีทีมอื่นใช้เบราว์เซอร์อยู่ (โฟลเดอร์ล็อก)
// ตรวจทุกช่อง: กล่องอยู่ในจอ ไม่ทับช่องที่ชี้ แถวซ้ายขวาตรงกัน ข้อความไม่ล้น ผลบนแถบตรงกับตรรกะ · คลิก = กล่องปักหมุดเดิม
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { EQUIPMENT_ITEM_IDS, allowsEquipment, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { FIELD_ATTRIBUTES } from "@upclass/shared/data/training.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { noviceCombat, noviceStats } from "@upclass/shared/rules/novice.ts";
import { GearComparer } from "../../packages/client/src/logic/gear-compare.ts";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const OUT = path.resolve(opt("out", "gear-compare-out"));
const SIZES = opt("sizes", "1366x768,1920x1080,1024x640").split(",").map((s) => s.split("x").map(Number));
const LOCK = opt("lock", "D:/upclass-tmp/browser.lock");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });
async function waitFor(what, fn, ms = 40_000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = await fn(); if (v) return v; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); if (!ok || detail === undefined) console.log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${name}${ok ? "" : " · " + JSON.stringify(detail ?? null)}`); };


// ---------- ตัวละครและของสมมติ (ค่าพลังจากสูตรจริง) ----------
let serial = 0;
const roll = (id, options = [{ id: "hp", value: 6 }]) => (FIELD_ATTRIBUTES[id] ? { quality: { version: 1, instanceId: `q${++serial}`, grade: options.length > 1 ? "rare" : "uncommon", options } } : {});
const name = (id) => ITEM_TYPES[id]?.name ?? id;
const LEVEL = 30, ROLE = "archer";
const usable = (slot, role = ROLE) => EQUIPMENT_ITEM_IDS.filter((id) => equipmentOf(id).slot === slot && allowsEquipment(equipmentOf(id), role)).sort((a, b) => equipmentOf(a).minLevel - equipmentOf(b).minLevel);
const near = (slot) => usable(slot).filter((id) => equipmentOf(id).minLevel <= 20 && FIELD_ATTRIBUTES[id]);
const maple = (slot) => usable(slot).find((id) => SET_BY_ID[id] === "maple") ?? near(slot).at(-1);
const wear = (id) => ({ slot: equipmentOf(id).slot, itemTypeId: id, stackId: `w-${id}`, name: name(id), ...roll(id) });
const equipped = [wear(maple("right-hand")), wear(maple("body")), wear(near("head").at(-1))];
const stats = noviceStats({ dex: 20, vit: 8 }, ROLE), gear = activeGearTotals(equipped, ROLE);
for (const id of STAT_IDS) stats[id] += gear.stats[id];
const combat = noviceCombat(LEVEL, ROLE, { dex: 20, vit: 8 }, { ...gear, stats: gear.stats });
const growth = { jobId: ROLE, mp: 50, maxMp: combat.maxMp, jobLevel: 5, jobExp: 0, jobExpToNext: 100, stats, statsAdded: { str: 0, agi: 0, vit: 8, int: 0, dex: 20, luk: 0 }, statPoints: 0, skillRanks: {}, sightDex: 0, combat };
const comparer = new GearComparer({ equipped, equipmentClass: ROLE, level: LEVEL, source: { level: LEVEL, jobId: ROLE, stats, skillRanks: {}, combat, sightDex: 0 } });
const pool = ["right-hand", "body", "head", "legs", "left-hand"].flatMap((s) => usable(s)).map((id) => ({ itemTypeId: id, name: name(id), ...roll(id, [{ id: "guard", value: 30 }, { id: "crit", value: 40 }]) }));
const byKind = new Map();
for (const line of pool) { const c = comparer.compare(line); const k = !c ? "none" : c.levelNote ? "low" : !c.worn ? "empty" : c.verdict?.kind; if (!byKind.has(k)) byKind.set(k, line); }
const sword = usable("right-hand", "warrior").at(-1);
const lines = [...byKind.values(), ...pool.slice(0, 26), { itemTypeId: sword, name: name(sword), ...roll(sword) }, { itemTypeId: ITEM.hpPotionS, name: name(ITEM.hpPotionS) }];
const bag = lines.map((l, i) => ({ qty: 1, ...l, stackId: `b${i}`, ...(l.quality ? { quality: { ...l.quality, instanceId: `b${i}` } } : {}) }));
const expected = Object.fromEntries(bag.map((l) => { const c = comparer.compare(l); return [l.stackId, c ? { title: c.verdict.title, up: comparer.upgrade(l), rows: c.rows.length, sets: c.sets.map((s) => s.text), kind: c.levelNote ? "low" : c.worn ? c.verdict.kind : "empty" } : null]; }));
console.log("ผลที่มีในชุดทดสอบ:", [...byKind.keys()].join(" "));

if (args.includes("--plan")) { for (const l of bag) console.log(l.stackId, l.name, JSON.stringify(expected[l.stackId])); process.exit(0); }

// ---------- เบราว์เซอร์ ----------
const health = await fetch("http://127.0.0.1:8097/health", { signal: AbortSignal.timeout(4000) }).then((r) => r.json()).catch(() => ({ players: 0 }));
if (health.players !== 0) { console.log(`มีคนเล่นอยู่ ${health.players} คน ไม่เริ่ม`); process.exit(7); }
fs.mkdirSync(OUT, { recursive: true });
try { fs.mkdirSync(LOCK); } catch { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่:", LOCK); process.exit(8); }
fs.writeFileSync(path.join(LOCK, "who"), `team G gear-compare ${new Date().toISOString()}`);
const children = [];
let failed;
try {
  const root = path.resolve(import.meta.dirname, "../.."), web = await freePort(), debug = await freePort(), profile = path.join(OUT, `profile-${process.pid}`);
  children.push(spawn(process.execPath, [path.join(root, "node_modules/vite/bin/vite.js"), "--port", String(web), "--strictPort", "--host", "127.0.0.1"], { cwd: path.join(root, "packages/client"), stdio: "ignore" }));
  const base = `http://127.0.0.1:${web}`;
  await waitFor("Vite", () => fetch(`${base}/@vite/client`).then((r) => r.ok, () => false));
  const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
  children.push(spawn(exe, ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", "--disable-gpu", "about:blank"], { stdio: "ignore" }));
  const target = await waitFor("Chrome", () => fetch(`http://127.0.0.1:${debug}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined));
  const ws = new WebSocket(target.webSocketDebuggerUrl), pending = new Map(), errors = [];
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(m.data); if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description?.slice(0, 300)); pending.get(msg.id)?.(msg); pending.delete(msg.id); });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; pending.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const mouse = (type, x, y, extra = {}) => send("Input.dispatchMouseEvent", { type, x, y, ...extra });
  const shot = async (file) => fs.writeFileSync(path.join(OUT, file), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  await send("Page.enable"); await send("Runtime.enable");

  const PROBE = `(sel, i) => { const n = document.querySelectorAll(sel)[i]; if (!n) return null; const r = (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, r: b.right, b: b.bottom }; };
    const t = document.querySelector(".itip"), open = !!t && !t.hidden, cmp = open && t.classList.contains("cmp"), boxes = cmp ? [...t.querySelectorAll(".cmp-box")] : [];
    const rows = boxes.map((b) => [...b.querySelectorAll(".cmp-row")].map((e) => Math.round(e.getBoundingClientRect().y)));
    return { slot: r(n), open, cmp, tip: open ? r(t) : null, scale: open ? t.getBoundingClientRect().width / t.offsetWidth : 0, title: t?.querySelector(".cmp-vd>b")?.textContent ?? "", rows, small: !!t?.querySelector(".cmp-two.small"),
      boxes: boxes.map(r), over: cmp ? [...t.querySelectorAll(".cmp-row,.cmp-vd,.cmp-vd>*,.cmp-top b")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent) : [],
      stack: n.dataset.stack ?? "", mark: !!n.querySelector(".up-mark"), pinned: [...document.querySelectorAll(".v88-pop")].some((p) => !p.hidden && !p.classList.contains("peek")) }; }`;
  const probe = (sel, i) => run(`(${PROBE})(${JSON.stringify(sel)}, ${i})`);
  const point = async (sel, i) => { const p = await probe(sel, i); if (!p) return null; await mouse("mouseMoved", 3, 3); await mouse("mouseMoved", (p.slot.x + p.slot.r) / 2, (p.slot.y + p.slot.b) / 2); await sleep(170); return probe(sel, i); };
  const fits = (p, W, H) => p.tip.x >= 0 && p.tip.y >= 0 && p.tip.r <= W && p.tip.b <= H && (p.tip.r <= p.slot.x || p.tip.x >= p.slot.r || p.tip.b <= p.slot.y || p.tip.y >= p.slot.b);

  for (const [W, H] of SIZES) {
    const at = `${W}x${H}`;
    await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: `${base}/@vite/client` });
    await sleep(300);
    await run(`(async () => { document.open(); document.write('<!doctype html><html lang="th"><body style="margin:0;background:#3c5a45;height:100vh;overflow:hidden"><div id="host" style="position:fixed;inset:0"></div></body></html>'); document.close();
      const [{ V88Windows }, { D2Shop }, { StorageWindow }, tip] = await Promise.all(["bag-v88", "shop-d2", "storage-window", "item-hover"].map((f) => import("/src/ui/" + f + ".ts")));
      const host = document.getElementById("host"), D = ${JSON.stringify({ bag, equipped, growth, level: LEVEL, role: ROLE })};
      const v88 = new V88Windows(host, { notice() {} });
      v88.setStats({ name: "ทดสอบ", level: D.level, equipmentClass: D.role, exp: 0, expToNext: 100, hp: 100, maxHp: D.growth.combat.maxHp });
      v88.setGrowth(D.growth); v88.setEquipped(D.equipped); v88.setBag(D.bag, 1000);
      const shop = new D2Shop(host, { nameOf: (i) => i, maxStack: () => 99, notice() {} }), store = new StorageWindow(host, { onDeposit() {}, onWithdraw() {}, onClose() {}, onDepositAll() {}, onWithdrawAll() {} });
      Object.assign(globalThis, { v88, shop, store, tip, D }); return true; })()`);

    // กระเป๋าคู่หน้าตัวละคร
    await run(`v88.open("character"); v88.open("bag"); true`);
    await sleep(700);
    const seen = new Set();
    for (let i = 0; i < bag.length; i++) {
      const p = await point(".v88-slot[data-stack]", i);
      if (!p) break;
      const want = expected[p.stack], where = `${at} กระเป๋า ${p.stack}`;
      if (p.slot.b > H || p.slot.y < 0) continue;
      check(`${where} กล่องเทียบขึ้นเมื่อควรขึ้น`, p.cmp === !!want, { cmp: p.cmp, want });
      check(`${where} ▲ ตรงกับตรรกะ`, p.mark === !!want?.up, { mark: p.mark, want });
      if (!p.cmp || !want) continue;
      check(`${where} ผลบนแถบ`, p.title === want.title, { got: p.title, want: want.title });
      check(`${where} อยู่ในจอ ไม่ทับช่อง`, fits(p, W, H), p);
      check(`${where} แถวตรงกัน`, p.rows[0].length === want.rows && JSON.stringify(p.rows[0]) === JSON.stringify(p.rows[1]), p.rows);
      check(`${where} ข้อความไม่ล้น`, p.over.length === 0, p.over);
      if (!seen.has(want.kind) || (want.sets.length && !seen.has("set"))) { seen.add(want.kind); if (want.sets.length) seen.add("set"); await shot(`${at}-bag-${want.kind}${want.sets.length ? "-set" : ""}.png`); console.log(`  ${at} ${want.kind} · ย่อ ${p.scale.toFixed(2)} · กล่องซ้ายย่อ ${p.small}`); }
    }
    // คลิก = ปักหมุด กล่องเทียบปิด
    const first = await point(".v88-slot[data-stack]", 0), cx = (first.slot.x + first.slot.r) / 2, cy = (first.slot.y + first.slot.b) / 2;
    await mouse("mousePressed", cx, cy, { button: "left", buttons: 1, clickCount: 1 }); await mouse("mouseReleased", cx, cy, { button: "left", clickCount: 1 });
    await sleep(80);
    const pinned = await probe(".v88-slot[data-stack]", 0);
    check(`${at} คลิก = กล่องปักหมุดเดิม`, pinned.pinned && !pinned.open, pinned);
    await run("v88.close(); true");

    // ร้าน (ซื้อและขาย) · คลัง · dialog แบบรางวัลเควส
    const stock = pool.slice(0, 12).map((l) => ({ itemTypeId: l.itemTypeId, price: 100 }));
    const scenes = [
      ["shop-buy", `shop.setBag(D.bag, 1000); shop.openShop(${JSON.stringify({ npcId: "smith", title: "ร้าน", offers: [], stock, pending: false, cart: true })}); true`, ".d2-card", "shop.close?.(); true"],
      ["shop-bag", `shop.setBag(D.bag, 1000); shop.openShop(${JSON.stringify({ npcId: "town-smith", title: "ร้าน", offers: bag.map((b) => ({ itemTypeId: b.itemTypeId, price: 10 })), pending: false, cart: true })}); true`, ".d2-slot[data-stack]", "shop.close?.(); true"],
      ["storage", `store.setBag(D.bag); store.open({ storage: { maxSlots: 60, stacks: D.bag.slice(0, 12).map((l, i) => ({ ...l, slot: i })) } }); true`, ".sta-slot:not(.empty)", "store.close?.(); true"],
      ["dialog", `(() => { const d = document.createElement("dialog"); d.style.cssText = "width:420px;height:300px;margin:auto"; const b = document.createElement("button"); b.className = "reward"; b.textContent = "รางวัล"; b.style.cssText = "width:90px;height:90px"; d.append(b); document.body.append(d); d.showModal(); tip.hoverItem(b, () => D.bag[0]); return true; })()`, ".reward", `document.querySelector("dialog").close(); true`],
    ];
    for (const [title, open, sel, close] of scenes) {
      await run(open);
      await sleep(500);
      const count = Math.min(14, await run(`document.querySelectorAll(${JSON.stringify(sel)}).length`));
      let boxes = 0;
      for (let i = 0; i < count; i++) {
        const p = await point(sel, i);
        if (!p?.cmp) continue;
        boxes++;
        check(`${at} ${title} ${i} อยู่ในจอ ไม่ทับช่อง แถวตรงกัน`, fits(p, W, H) && JSON.stringify(p.rows[0]) === JSON.stringify(p.rows[1]) && !p.over.length, p);
        if (boxes === 1) await shot(`${at}-${title}.png`);
      }
      check(`${at} ${title} มีกล่องเทียบ`, boxes > 0, { count });
      await run(close);
    }
  }
  check("ไม่มีข้อผิดพลาดในหน้าเว็บ", errors.length === 0, errors);
  await send("Browser.close").catch(() => undefined);
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
} catch (e) { failed = e; } finally {
  for (const c of children) if (c.exitCode === null) c.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
}
if (failed) console.log("หยุดกลางทาง:", failed.message);
console.log(`ผ่าน ${results.filter(Boolean).length}/${results.length} · ภาพอยู่ที่ ${OUT}`);
process.exit(failed || results.includes(false) ? 1 : 0);
