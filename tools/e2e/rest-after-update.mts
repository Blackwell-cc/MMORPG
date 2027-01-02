// (G17.77 แชมป์ 2 ม.ค. 2027) ในเบราว์เซอร์จริง: ยืนค้างกลางฝูงมอนโดยไม่เปิด AUTO → เซิร์ฟเวอร์ปิดแล้วเปิดเป็นรุ่นใหม่ → หน้าเก่าขอรีเฟรช
//   → หน้าใหม่: ตัวละครยืนพัก มอนตีไม่โดน จนกด "อ่านแล้ว เล่นต่อ" → หลังกดโดนตีตามปกติ (ตัวเทียบว่ามอนดุจริง)
//   ตั้งสวิตช์ UPCLASS_HOLLOWWOOD=1 UPCLASS_PLUM_RIDGE=1 ทั้งตอนเปิด vite และตอนรันไฟล์นี้
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/rest-after-update.mts [--client http://127.0.0.1:5290] [--size 1366x768] [--away 40] [--lang en] [--out <folder>]
// --farm <วินาทีที่เซิร์ฟเวอร์ปิด> (G12.49 เจ้าของสั่ง 3 ม.ค. 2027): เปิด AUTO ทิ้งไว้ ไม่มีใครกดอะไรเลย
//   → หน้าเก่ารีเฟรชเอง → ล่าต่อรอบจุดเดิมเอง ไม่มีแผง · --hidden = แท็บถูกซ่อนตลอด (ไม่มีเฟรมจอ)
// เซฟชั่วคราวในเครื่อง เงียบเสมอ ถือล็อกเบราว์เซอร์กลาง · เซิร์ฟเวอร์แต่ละรุ่นเป็นโปรเซสลูกของไฟล์นี้
import { fork, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/* eslint-disable @typescript-eslint/no-explicit-any */
const MAP = "plum-ridge-01", LEVEL = 45;
if (process.argv[2] === "serve") {
  const [build, port, file] = process.argv.slice(3) as [string, string, string];
  const [{ createServer }, { instrumentRoom }, { englishNews, latestNews, setUpdateNotice, UpdateNotice }, { setNoviceMode }, { createDurableServices }, { applyServerSwitches, serverSwitchesFromEnv }] = await Promise.all([
    import("../../packages/server/src/app.ts"), import("../../packages/server/src/beta/instrument.ts"), import("../../packages/server/src/beta/update-notice.ts"),
    import("../../packages/server/src/growth/novice-mode.ts"), import("../../packages/server/src/persistence/index.ts"), import("../../packages/server/src/server-switches.ts")]);
  applyServerSwitches(serverSwitchesFromEnv());
  setNoviceMode(true);
  const { UPDATE_NEWS } = await import("@upclass/shared/update-news.ts");
  // รุ่นเก่ารู้แค่ข่าวเก่า รุ่นใหม่มีข่าวใหม่ เหมือนการอัปเดตจริง
  setUpdateNotice(new UpdateNotice({ version: build, build, news: build === "build-old" ? englishNews(UPDATE_NEWS[1]!) : latestNews() }));
  const services = createDurableServices(file);
  const server = createServer(services, { wrapRoom: (klass: any, name: string) => instrumentRoom(klass, name, { maxPlayers: 30 }) });
  await server.listen(Number(port), "127.0.0.1");
  // รุ่นเก่า: เลือดเต็มตลอด ให้ตัวทดลองรอดจนถึงตอนอัปเดต · รุ่นใหม่ไม่มีตัวช่วยนี้
  const { matchMaker } = await import("colyseus");
  if (build === "build-old" || process.argv[6] === "help") setInterval(() => void matchMaker.query({}).then((rooms) => {
    for (const r of rooms) for (const rt of (matchMaker.getLocalRoomById(r.roomId) as any)?.runtimes?.values?.() ?? []) rt.state.hp = rt.state.maxHp;
  }), 60);
  process.on("message", () => void server.gracefullyShutdown(false).then(() => services.save.close()).finally(() => process.exit(0)));
  process.send!("ready");
} else await main();

async function main(): Promise<void> {
  const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
  const { PAGE_BUILD_META } = await import("@upclass/shared/update-news.ts");
  const { EXP_TO_NEXT } = await import("@upclass/shared/data/progression.ts");
  const { wildCrowdPlans } = await import("@upclass/shared/data/wild-crowd.ts");
  const { createDurableServices } = await import("../../packages/server/src/persistence/index.ts");
  const { freePort } = await import("../../packages/server/test/rooms/boot-free-port.ts");
  const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
  const CLIENT = opt("client", "http://127.0.0.1:5290"), AWAY = Number(opt("away", "40")), LANG = opt("lang", "th"), LOCK = "D:/upclass-tmp/browser.lock";
  if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
  const FARM = process.argv.includes("--farm"), DOWN = Number(opt("farm", "0")) || 0, HIDDEN = process.argv.includes("--hidden");
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
  while (!grab()) await sleep(1000);
  writeFileSync(join(LOCK, "who"), `lead rest-after-update ${new Date().toISOString()}`);
  process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
  const temp = mkdtempSync(join(tmpdir(), "rest-after-update-")), file = join(temp, "save.sqlite"), out = opt("out", join(temp, "shots"));
  mkdirSync(out, { recursive: true });
  let failed = 0;
  const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, JSON.stringify(more)); };

  // ตัวละคร Lv 45 ไม่ใส่อะไร ยืนกลางฝูง
  const key = randomUUID(), name = "Rester", services = createDurableServices(file);
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  await services.save.applyKillReward({ playerId, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, LEVEL - 1).reduce((a, b) => a + b, 0), newLevel: LEVEL, newExp: 0 });
  await services.save.changeFirstClass({ playerId, jobId: "warrior", level: LEVEL });
  const homes = (wildCrowdPlans(MAP) as { home: { x: number; y: number } }[]).map((p) => p.home);
  const beside = (h: { x: number; y: number }) => homes.filter((o) => Math.hypot(o.x - h.x, o.y - h.y) < 250).length;
  const at = homes.reduce((a, b) => (beside(b) > beside(a) ? b : a)); // กลางฝูงที่แน่นสุด
  await services.save.setLastMap(playerId, MAP, { x: Math.round(at.x), y: Math.round(at.y) } as never);
  await services.save.close();

  const port = await freePort();
  const serve = (build: string) => new Promise<ChildProcess>((ok, no) => {
    const child = fork(fileURLToPath(import.meta.url), ["serve", build, String(port), file, ...(FARM ? ["help"] : [])], { execArgv: ["--import", "tsx"], stdio: ["ignore", "ignore", "inherit", "ipc"] });
    child.once("message", () => ok(child));
    child.once("exit", (code) => no(new Error(`server ${build} ended ${code}`)));
  });
  const stop = (child: ChildProcess) => new Promise<void>((ok) => { child.once("exit", () => ok()); child.send("stop"); });
  let server = await serve("build-old");

  const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  run: try {
    const [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number], touch = W < 900;
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, ...(touch ? { isMobile: true, hasTouch: true } : {}) })).newPage();
    page.setDefaultTimeout(40_000);
    let errors = 0, loads = 0;
    page.on("pageerror", (e: Error) => { errors++; console.log("page error", e.message); });
    page.on("load", () => loads++);
    const said: string[] = [];
    page.on("console", (m: any) => { if (m.type() !== "debug") said.push(m.text().slice(0, 200)); });
    // ทั้งสองรุ่นใช้ไฟล์เดียวกัน ต่างแค่ตราประทับในหน้า
    // (Chrome กันหน้าที่ Playwright สร้างแทนไม่ให้ต่อเครื่องตัวเอง จึงใส่ตราในหน้าแทนการแก้คำตอบ)
    await page.addInitScript({ content: `{const add=()=>{if(!document.head)return false;const m=document.createElement("meta");m.name=${JSON.stringify(PAGE_BUILD_META)};m.content=localStorage.getItem("test.build")??"build-old";document.head.append(m);return true};if(!add())new MutationObserver((_,o)=>{if(add())o.disconnect()}).observe(document,{childList:true,subtree:true})}` });
    await page.addInitScript({ content: `globalThis.__name=(f)=>f;localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(key)});${LANG === "en" ? 'localStorage.setItem("upclass.language","en");' : ""}setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow?.phase==="editing")n.submit()},150)` });
    // แท็บถูกซ่อน: ไม่มีเฟรมจอเลย เกมเดินด้วยตัวจับเวลาของตัวเองเท่านั้น
    if (HIDDEN) await page.addInitScript({ content: 'Object.defineProperty(document,"hidden",{get:()=>true});Object.defineProperty(document,"visibilityState",{get:()=>"hidden"});window.requestAnimationFrame=()=>0;' });
    const me = () => page.evaluate(`(()=>{const s=globalThis.__upclass?.scene,p=s?.link.state?.players?.get(s.link.sessionId);return{status:s?.link.status,resting:s?.link.resting,map:s?.mapId,hp:p?.hp,maxHp:p?.maxHp,x:Math.round(p?.x),y:Math.round(p?.y),auto:s?.auto.active,near:[...(s?.link.state?.monsters?.values()??[])].filter(m=>p&&m.hp>0&&Math.hypot(m.x-p.x,m.y-p.y)<260).length}})()`) as Promise<any>;
    const ready = () => page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 60_000, polling: 300 }).catch(async (e: Error) => {
      console.log("not ready", JSON.stringify(await page.evaluate("(()=>{const u=globalThis.__upclass;return{view:u?.view?.().status,map:u?.scene?.mapId,self:!!u?.scene?.selfPos?.(),arrival:!!u?.scene?.arrival,body:document.body.innerText.slice(0,200)}})()").catch(String)), said.slice(-6));
      await shot("not-ready");
      throw e;
    });
    const shot = (what: string) => page.screenshot({ path: join(out, `${W}x${H}-${LANG}-${what}.png`) });

    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(FARM ? { refreshIn: "10" } : {}), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    console.log("page open");
    await ready();
    check("an ordinary visit has no panel and does not rest", (await page.locator(".un-root").count()) === 0 && (await me()).resting !== true);
    if (FARM) {
      const farm = () => page.evaluate("(()=>{const a=globalThis.__upclass?.scene?.auto,l=globalThis.__upclass?.scene?.link,p=l?.state?.players?.get(l.sessionId);return{on:!!a?.active,farm:a?.farm,exp:p?.exp,level:p?.level,resting:l?.resting===true,panel:document.querySelectorAll('.un-root').length}})()") as Promise<any>;
      await page.evaluate("globalThis.__upclass.scene.auto.press()");
      await sleep(6000);
      const was = await farm();
      check("AUTO hunts before the update", was.on && was.farm?.map === MAP, was);
      await shot("farm-1-before");
      await stop(server);
      if (DOWN) await sleep(DOWN * 1000);
      server = await serve("build-new");
      const before = loads;
      await page.locator(".un-root .un-left").waitFor();
      await page.evaluate('localStorage.setItem("test.build","build-new")');
      console.log("box says", await page.locator(".un-root .un-left").textContent());
      await shot("farm-2-box");
      for (let i = 0; i < 40 && loads === before; i++) await sleep(1000);
      check("nobody pressed: the page refreshed by itself once", loads === before + 1, loads - before);
      let now = await farm().catch(() => ({}) as any), box = 0;
      for (let i = 0; i < 90 && !now.on; i++) { await sleep(500); now = await farm().catch(() => ({}) as any); box = Math.max(box, now.panel ?? 0); }
      check("AUTO is on again with no box and no rest", now.on && !now.resting && !now.panel && !box, { ...now, box });
      check("it hunts around the same spot as before", now.farm?.map === MAP && Math.hypot(now.farm.x - was.farm.x, now.farm.y - was.farm.y) < 2, [was.farm, now.farm]);
      await shot("farm-3-back");
      let later = now;
      for (let i = 0; i < 60 && later.exp === now.exp && later.level === now.level; i++) { await sleep(1000); later = await farm(); }
      check("monsters are killed again", later.on && (later.exp !== now.exp || later.level !== now.level), [now.exp, later.exp]);
      await page.evaluate("globalThis.__upclass.scene.auto.press()");
      await page.reload();
      await sleep(12_000);
      const own = await farm();
      check("an ordinary refresh does not start AUTO", !own.on && !own.panel && !own.resting, own);
      check("no page errors", errors === 0);
      break run;
    }

    await stop(server);
    server = await serve("build-new");
    const before = loads;
    await page.locator(".un-root .un-go").waitFor();
    await sleep(8000);
    await shot("1-refresh");
    check("the old page waits for the player and does not reload by itself", loads === before && (await page.locator(".un-root").count()) === 1, { loads: loads - before });
    check("the old page is out of the world", (await me()).status !== "connected" || !(await me()).hp, await me());

    await page.evaluate('localStorage.setItem("test.build","build-new")');
    await page.locator(".un-root .un-go").click();
    await page.waitForLoadState("load");
    await ready();
    await page.locator('.un-root[data-rest="field"]').waitFor();
    const start = await me();
    await shot("2-resting");
    check("the box lists what changed", (await page.locator(".un-root .un-go").count()) === 1 && (await page.locator(".un-root li").count()) > 0, await page.locator(".un-root li").count());
    check("the new page rests in the same map with AUTO off", start.resting === true && start.map === MAP && !start.auto, start);
    let most = 0, low = start.hp;
    for (let i = 0; i < AWAY; i++) { await sleep(1000); const m = await me(); most = Math.max(most, m.near ?? 0); low = Math.min(low, m.hp ?? 0); }
    const end = await me();
    check(`nobody home for ${AWAY} s: never hit, never moved`, low >= start.hp && end.x === start.x && end.y === start.y && end.map === MAP, { start, end, most });
    check("monsters really were beside the character", most > 0, most);

    await page.locator(".un-root .un-go").click();
    check("the panel is gone", (await page.locator(".un-root").count()) === 0);
    let hit = false;
    for (let i = 0; i < 60 && !hit; i++) { await sleep(500); const m = await me(); hit = m.hp < end.hp || m.map !== MAP; }
    check("after the press the monsters fight as usual", hit, await me());
    await shot("3-playing");
    await page.reload();
    await ready();
    await sleep(1500);
    check("refreshing again in the same version shows nothing", (await page.locator(".un-root").count()) === 0 && (await me()).resting !== true);
    check("no page errors", errors === 0);
  } catch (e) {
    failed++;
    console.log("FAIL", String(e).slice(0, 500));
  }
  await browser.close();
  await stop(server).catch(() => undefined);
  console.log("pictures", out, failed ? `REST_FAILED ${failed}` : "REST_OK");
  process.exit(failed ? 1 : 0);
}
