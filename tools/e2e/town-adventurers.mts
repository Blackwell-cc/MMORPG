// (G15.88 แชมป์ 2 ม.ค. 2027) NPC นักผจญภัยในเมืองในเบราว์เซอร์จริง: ขึ้นหลังจอโหลดปิด ป้ายมีคำว่า NPC คลิกและปุ่ม E ผ่าน ไม่นับเป็นผู้เล่น
//   หายเมื่อเปลี่ยนแมพหรือหลุด · วัดไบต์ที่โหลดเพิ่มและเฟรมเรตตอนมีกับไม่มี
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/town-adventurers.mts [--client http://127.0.0.1:5312] [--out <โฟลเดอร์>] [--size 844] [--quick = ไม่วัด] [--perf = วัดอย่างเดียว]
// เงียบเสมอ · เซฟชั่วคราวในเครื่อง · ถือล็อกเบราว์เซอร์กลางเฉพาะตอนเปิดหน้าเกม
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { ADVENTURERS, adventurerCount } from "../../packages/client/src/logic/town-adventurers.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), ONLY = opt("size", ""), QUICK = process.argv.includes("--quick"), PERF = process.argv.includes("--perf"), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-adventurers-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };
const SIZES = ([[1366, 768, false], [844, 390, true], [393, 676, true]] as const).filter((s) => !ONLY || String(s[0]) === ONLY);

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
async function person(name: string, spot: { x: number; y: number }) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=5 WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, { ...spot, hp: 200, mp: 50 } as never);
  return { key, name, playerId };
}
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `champ G15.88 town-adventurers ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const WEST = { x: 3340, y: 2500 }, GATE = { x: 6060, y: 760 };

async function open([width, height, touch]: (typeof SIZES)[number], name: string, spot: { x: number; y: number }, off = false) {
  const me = await person(name, spot);
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(me.key)});
    setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();
      const s=globalThis.__upclass?.scene;if(!s?.world)return;
      if(${off})s.world.setAdventurers=null;
      if(${PERF})s.warmClassArt=()=>{}; // เกมโหลดภาพทุกอาชีพเองตอนยืนนิ่ง: ปิดไว้ให้เห็นไบต์ที่นักผจญภัยต้องใช้จริง
      const cover=!!s.arrival||!!s.transferScreen?.isShown;
      if(cover&&s.world.adventurers)globalThis.__early=true;
      if(!cover&&globalThis.__coverAt===undefined&&s.selfPos?.())globalThis.__coverAt=performance.now();
      if(s.world.adventurers?.figures.length&&s.world.adventurers.figures.every(f=>f.shownAt!==undefined)&&globalThis.__allAt===undefined)globalThis.__allAt=performance.now();
    },40)}` });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e: Error) => check(`${width} no page error`, false, e.message));
  const files = new Map<string, number>(), ids = new Map<string, string>();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  cdp.on("Network.responseReceived", (e: any) => ids.set(e.requestId, e.response.url));
  cdp.on("Network.loadingFinished", (e: any) => { const u = ids.get(e.requestId); if (u) files.set(u.replace(/\?.*/, ""), e.encodedDataLength); });
  const js = (code: string) => page.evaluate(code) as Promise<any>;
  const enter = async () => {
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
  };
  const closeNews = async () => { for (let i = 0; i < 6; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); } };
  const shot = (n: string) => page.screenshot({ path: join(out, `${width}x${height}-${n}.png`) });
  await enter();
  return { me, ctx, page, files, js, enter, closeNews, shot };
}
/** ตำแหน่งบนจอของนักผจญภัยทุกคน (CSS px) */
const ON_SCREEN = `(()=>{const s=__upclass.scene,c=s.cameras.main,v=c.worldView;return (s.world.adventurers?.figures??[]).map(f=>({id:f.id,label:f.label,wx:f.view.wx,wy:f.view.wy,walking:f.view.moving,x:(f.view.wx-v.x)*c.zoom,y:(f.view.wy-v.y)*c.zoom}))})()`;
/** เฟรมเรต และเวลาที่โลกใช้วาดต่อเฟรม (ms ของ CPU) */
const FPS = (ms: number) => `new Promise(done=>{const w=__upclass.scene.world,at=[],cost=[];const real=w.render;w.render=function(){const t=performance.now();real.call(w);cost.push(performance.now()-t)};
  const own=w.adventurers;let mine=0;for(const m of own?['update','repaint','paint','paintTags']:[]){const f=own[m];own[m]=function(...a){const t=performance.now();try{return f.apply(own,a)}finally{mine+=performance.now()-t}}}
  let last=performance.now();const end=last+${ms};const mean=(a)=>+(a.reduce((p,q)=>p+q,0)/a.length).toFixed(2);
  const tick=()=>{const now=performance.now();at.push(now-last);last=now;if(now<end)requestAnimationFrame(tick);else{delete w.render;for(const m of own?['update','repaint','paint','paintTags']:[])delete own[m];const a=at.slice(1).sort((p,q)=>p-q);done({fps:+(1000/mean(a)).toFixed(0),p95:+a[Math.floor(a.length*.95)].toFixed(1),draw:mean(cost),mine:+(mine/Math.max(1,cost.length)).toFixed(2),seen:(${ON_SCREEN}).filter(f=>f.x>-60&&f.x<innerWidth+60&&f.y>0&&f.y<innerHeight+120).length})}};requestAnimationFrame(tick)})`;

async function play(size: (typeof SIZES)[number]) {
  const [width, height, touch] = size, tag = `${width}x${height}`, want = adventurerCount(touch);
  // ---- ไบต์: เข้าครั้งแรกแบบไม่มีและมี (โปรไฟล์ใหม่ทั้งคู่ ยืนที่เดียวกัน)
  const settle = QUICK ? 3_000 : 25_000;
  let without: Map<string, number> | undefined;
  if (!QUICK) { const a = await open(size, `Walk${width}A`, WEST, true); await a.page.waitForTimeout(settle); without = new Map(a.files); await a.ctx.close(); }
  const g = await open(size, `Walk${width}B`, WEST);
  await g.page.waitForFunction("globalThis.__allAt!==undefined", undefined, { timeout: 60_000 });
  const times = await g.js("({cover:__coverAt,all:__allAt,early:!!globalThis.__early})");
  check(`${tag} สร้างหลังจอโหลดปิดเท่านั้น`, !times.early, times);
  console.log(`      ภาพครบหลังจอโหลดปิด ${Math.round(times.all - times.cover)} ms`);
  await g.page.waitForTimeout(settle);
  if (without) {
    // เทียบทีละที่อยู่: ไฟล์เดียวกันมีทั้งตัวชี้ (เล็ก) และภาพจริง จึงนับส่วนที่เกินจากหน้าที่ไม่มีนักผจญภัย
    const more = [...g.files].map(([u, b]) => [u, b - (without!.get(u) ?? 0)] as [string, number]).filter(([, b]) => b > 1024);
    const sum = (pick: (u: string) => boolean) => Math.round(more.filter(([u]) => pick(u)).reduce((n, [, b]) => n + b, 0) / 1024);
    const picture = (u: string) => /\.(png|webp|jpe?g)$/.test(u);
    console.log(`      โหลดเพิ่ม ภาพ ${sum(picture)} KB · โค้ดแบบยังไม่ย่อของ vite ${sum((u) => !picture(u))} KB`);
    for (const [u, b] of more.sort((p, q) => q[1] - p[1]).slice(0, 14)) console.log("        ", Math.round(b / 1024), "KB", u.replace(CLIENT, ""));
  }
  await g.closeNews();
  const figures = await g.js(ON_SCREEN);
  check(`${tag} มี ${want} คน ป้ายมี NPC ทุกคน`, figures.length === want && figures.every((f: any) => /NPC$/.test(f.label)), figures);
  // ตัวของรอบก่อนอาจยังค้างในห้องชั่วครู่ จึงเทียบรายการในจอกับรายการของเซิร์ฟเวอร์
  await g.page.waitForFunction("__upclass.scene.link.onlineCount()<=__upclass.scene.link.state.players.size", undefined, { timeout: 120_000, polling: 500 }).catch(() => {});
  const count = await g.js("({players:[...__upclass.scene.world.players.keys()].sort(),state:[...__upclass.scene.link.state.players.keys()].sort(),dots:__upclass.scene.link.onlineCount()})");
  check(`${tag} ไม่นับเป็นผู้เล่น`, JSON.stringify(count.players) === JSON.stringify(count.state) && !count.players.some((k: string) => k.startsWith("adventurer")) && count.dots <= count.state.length, count);
  await g.shot("plaza");

  if (!PERF) {
  // ---- คลิกผ่าน: คลิกที่ตัวนักผจญภัยที่ยืนอยู่ในจอ = เดินไปตรงนั้น ไม่มีเมนูหรือเป้าหมาย
  const pick = `(${ON_SCREEN}).find(f=>!f.walking&&f.x>${width * 0.25}&&f.x<${width * 0.72}&&f.y>${height * 0.3}&&f.y<${height * 0.7})`;
  await g.page.waitForFunction(`!!${pick}`, undefined, { timeout: 70_000, polling: 200 }).catch(() => {});
  const at = await g.js(pick), from = await g.js("__upclass.scene.selfPos()");
  check(`${tag} มีคนยืนพักในจอให้ลองคลิก`, !!at, await g.js(ON_SCREEN));
  if (at) {
    await g.shot("rest");
    if (touch) await g.page.touchscreen.tap(at.x, at.y - 25); else await g.page.mouse.click(at.x, at.y - 25, { button: "right" });
    await g.page.waitForTimeout(1800);
    const to = await g.js("__upclass.scene.selfPos()");
    const d = (p: any, q: any) => Math.hypot(p.x - q.x, p.y - q.y), goal = { x: at.wx, y: at.wy };
    check(`${tag} คลิกที่ตัวแล้วเราเดินไปจุดนั้น`, d(to, goal) < d(from, goal) - 40 || d(to, goal) < 60, { from, to, goal });
    const open = await g.js("[...document.querySelectorAll('.player-menu,.pi-menu,.talk,dialog[open]')].filter(e=>e.offsetParent).map(e=>e.className)");
    check(`${tag} ไม่มีเมนูหรือหน้าต่างเปิด`, open.length === 0, open);
  }

  // ---- กล่องคำแนะนำ
  const talk = `(()=>{const b=__upclassSpeech();const f=(${ON_SCREEN}).find(f=>b.some(s=>s.id===f.id));return f&&f.x>${width * 0.24}&&f.x<${width * 0.74}&&f.y>${height * 0.3}&&f.y<${height * 0.95}?b.find(s=>s.id===f.id).lines.join(''):undefined})()`;
  await g.page.waitForFunction(talk, undefined, { timeout: 400_000, polling: 200 }).catch(() => {});
  await g.page.waitForTimeout(500);
  const line = await g.js(talk), boxes = await g.js("__upclassSpeech().length");
  check(`${tag} คำแนะนำขึ้นในกล่องพูดทีละกล่อง`, !!line && boxes === 1, { line, boxes });
  console.log("     ", line);
  await g.shot("tip");
  const chat = await g.js("document.querySelector('.chat-log,.chat-lines,.chat')?.textContent??''");
  check(`${tag} คำแนะนำไม่ลงแชต`, !line || !String(chat).includes(String(line).slice(0, 12)), chat);

  // ---- ปุ่ม E ข้างนักผจญภัย = งานเดิมของปุ่ม (เปิดตลาดที่ยืนใกล้ หรือไปทำเควส) ไม่ใช่คุยกับนักผจญภัย
  if (!touch) {
    await g.page.keyboard.press("e");
    const real = "!!document.querySelector('dialog.world-market[open]')||/ฉันมีนา|Mina/.test(document.body.innerText)";
    await g.page.waitForFunction(real, undefined, { timeout: 25_000 }).catch(() => {});
    check(`${tag} กด E ข้างนักผจญภัยได้งานเดิมของปุ่ม (ตลาดหรือเควส)`, await g.js(real));
    await g.page.keyboard.press("Escape"); await g.page.waitForTimeout(600);
  }
  }

  // ---- เฟรมเรตในหน้าเดียวกัน สลับ มี ไม่มี มี ไม่มี ไม่มี มี
  if (!QUICK) {
    const sum = { on: [] as any[], off: [] as any[] };
    const cdp = await g.ctx.newCDPSession(g.page);
    if (touch) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); // จอมือถือ: จำลองเครื่องช้ากว่าคอมนี้ 4 เท่า
    // สลับถี่ ๆ แล้วใช้ค่ากลาง: เครื่องที่มีงานอื่นทำให้ตัวเลขเดี่ยวแกว่ง
    for (let i = 0; i < 16; i++) {
      const mode = i % 4 === 0 || i % 4 === 3 ? "on" : "off";
      await g.js(mode === "on" ? "delete __upclass.scene.world.setAdventurers" : "delete __upclass.scene.world.setAdventurers,__upclass.scene.world.setAdventurers(undefined),__upclass.scene.world.setAdventurers=null");
      await g.page.waitForTimeout(1200);
      sum[mode].push(await g.js(FPS(2000)));
    }
    const mid = (list: any[], key: string) => list.map((v) => v[key]).sort((a, b) => a - b)[Math.floor(list.length / 2)];
    for (const [name, list] of [["มี", sum.on], ["ไม่มี", sum.off]] as const) console.log(`      ค่ากลาง ${name}: ${mid(list, "fps")} fps · วาดโลก ${mid(list, "draw")} ms ต่อเฟรม · ส่วนของนักผจญภัย ${mid(list, "mine")} ms · ในจอ ${mid(list, "seen")} คน`);
    console.log("      fps มี", sum.on.map((v) => v.fps).join(" "), "· ไม่มี", sum.off.map((v) => v.fps).join(" "));
    await g.js("delete __upclass.scene.world.setAdventurers");
    if (touch) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }

  if (PERF) return void (await g.ctx.close());

  // ---- หลุดการเชื่อมต่อแล้วกลับมา
  await g.js("globalThis.__gone=false,globalThis.__w=setInterval(()=>{if(__upclass.scene.link.status!=='connected'&&!__upclass.scene.world.adventurers)globalThis.__gone=true},10),__upclass.scene.link.debugDrop?.()");
  await g.page.waitForFunction("globalThis.__gone", undefined, { timeout: 15_000 }).catch(() => {});
  check(`${tag} หลุดแล้วหายไป`, await g.js("globalThis.__gone"));
  await g.page.waitForFunction(`__upclass.view()?.status==='connected'&&__upclass.scene.world.adventurers?.figures.length===${want}`, undefined, { timeout: 60_000 }).catch(() => {});
  check(`${tag} กลับมาแล้วมีครบเหมือนเดิม`, (await g.js(ON_SCREEN)).length === want);
  await g.ctx.close();

  // ---- เดินออกประตูไปทุ่ง
  const m = await open(size, `Walk${width}C`, GATE);
  await m.page.waitForFunction("!!__upclass.scene.world.adventurers", undefined, { timeout: 30_000 });
  await m.page.waitForTimeout(1500); await m.closeNews();
  await m.js("globalThis.__bodies=()=>[...__upclass.scene.world.mage.bodies.keys()].filter(k=>k.startsWith('adventurer'))");
  await m.page.keyboard.down("w");
  await m.page.waitForFunction("__upclass.scene.mapId==='meadow-01'", undefined, { timeout: 25_000 }).catch(() => {});
  await m.page.keyboard.up("w");
  const map = await m.js("__upclass.scene.mapId");
  await m.page.waitForTimeout(1500);
  const left = await m.js("({a:!!__upclass.scene.world.adventurers,b:__bodies(),s:__upclassSpeech().length})");
  check(`${tag} ออกไปทุ่งแล้วหายหมด`, map === "meadow-01" && !left.a && !left.b.length && !left.s, { map, left });
  await m.ctx.close();
}
try {
  // (G15.96) --spots = ภาพของ NPC แต่ละคนตรงที่ยืน พร้อมดูว่าไม่ขยับ
  if (process.argv.includes("--spots")) for (const size of SIZES) for (const [i, a] of ADVENTURERS.slice(0, adventurerCount(size[2])).entries()) {
    const g = await open(size, `Spot${size[0]}N${i}`, { x: a.x + 130, y: a.y + 40 });
    await g.page.waitForFunction("globalThis.__allAt!==undefined", undefined, { timeout: 60_000 }); await g.closeNews();
    const was = await g.js(ON_SCREEN); await g.page.waitForTimeout(4000); const now = await g.js(ON_SCREEN);
    check(`${size[0]} ${a.label} ยืนนิ่ง`, now.every((f: any, n: number) => f.wx === was[n].wx && f.wy === was[n].wy && !f.walking), now);
    await g.shot(`spot-${i}`); await g.ctx.close();
  }
  for (const size of SIZES) if (!process.argv.includes("--spots")) try { await play(size); } catch (err) { failed++; console.log("FAIL", size[0], (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
} finally { await browser.close(); rmSync(LOCK, { recursive: true, force: true }); }
console.log(failed ? `ไม่ผ่าน ${failed} ข้อ` : "ผ่านทุกข้อ", out);
process.exit(failed ? 1 : 0);
