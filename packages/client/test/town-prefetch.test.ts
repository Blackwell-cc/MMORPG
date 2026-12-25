// (G18.67 ต่อ · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) หน้าสร้างตัวละครโหลดไฟล์ของการเข้าเมืองครั้งแรกล่วงหน้า (ไบต์เข้าแคช)
// ลำดับ: ภาพของหน้าเอง → ไฟล์ของหน้าเกม → ของในจอ → กล่องคุย → แถบรอบจอ → ที่เหลือ → ภาพของหน้าต่าง → รูปมอนในใบเควส
// หยุดระหว่างหน้าโหลดภาพ · หยุดเมื่อออกจากหน้า · ปิดด้วย Save-Data และ ?prefetch=0 · ที่อยู่ต้องตรงกับที่เกมขอ (ทาง ?v= ต่าง = โหลดซ้ำ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { GAME_FIRST_SLOTS, GAME_SLOTS, PrefetchQueue, PREFETCH_META, PREFETCH_POLL_MS, PREFETCH_QUIET_MS, TOWN_META, TOWN_SLOTS, type PrefetchHost } from "../src/logic/game-prefetch.ts";
import { versionedArt } from "../src/art/world/art-version.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const QUIET_POLLS = PREFETCH_QUIET_MS / PREFETCH_POLL_MS;

/** หน้าปลอม: wait() หนึ่งครั้ง = หนึ่งรอบ · ไฟล์ใช้ took รอบ · busy(poll) = หน้ากำลังโหลดภาพ */
function page(busy: (poll: number) => boolean, took = 3) {
  let poll = 0;
  const due: { at: number; go: () => void }[] = [];
  const asked: { url: string; poll: number; signal: AbortSignal }[] = [];
  const host: Omit<PrefetchHost, "files"> = {
    off: false,
    busy: () => busy(poll),
    wait: async () => {
      poll++;
      for (const d of due.splice(0)) (poll >= d.at ? d.go() : due.push(d));
      await new Promise((resolve) => setImmediate(resolve));
    },
    fetch: (url, signal) => {
      asked.push({ url, poll, signal });
      return new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        due.push({ at: poll + took, go: () => resolve({ ok: true, body: new ReadableStream({ start(c) { c.enqueue(new Uint8Array(4)); c.close(); } }) }) });
      });
    },
  };
  return { host, asked, poll: () => poll };
}

const TOWN = ["/art/v69/prop-shadow.png?v=a", "/art/v69/ground/3-1.webp?v=a", "/art/v71/quest/dialog.png", "/art/v69/ground/5-1.webp?v=a", "/art/v69/gates/west.png?v=a", "/art/youngleaf/concepts.png"];

test("G18.67 ต่อ order: the game files first, one at a time, then the town files in list order, a few at a time, each starting as soon as a slot frees", async () => {
  const { host, asked } = page(() => false);
  const q = new PrefetchQueue(host);
  const run = q.add(["/assets/game-start.js", "/assets/index.js"], 1);
  q.add(TOWN, TOWN_SLOTS);
  const r = await run;
  assert.deepEqual(r.done, ["/assets/game-start.js", "/assets/index.js", ...TOWN]);
  assert.deepEqual(asked.map((a) => a.url), ["/assets/game-start.js", "/assets/index.js", ...TOWN], "ขอตามลำดับ ไม่ซ้ำ");
  const at = (u: string) => asked.find((a) => a.url === u)!.poll;
  assert.ok(at("/assets/index.js") >= at("/assets/game-start.js") + 3, "ไฟล์ของหน้าเกมทีละไฟล์");
  assert.ok(at(TOWN[0]!) >= QUIET_POLLS, "เริ่มหลังหน้าเงียบ");
  // ไฟล์ของเมือง 3 ไฟล์แรกเริ่มพร้อมกัน (ไฟล์ที่ 4 รอช่อง) · ไม่มีรอเงียบใหม่ระหว่างไฟล์
  assert.equal(at(TOWN[1]!), at(TOWN[0]!));
  assert.equal(at(TOWN[2]!), at(TOWN[0]!));
  assert.ok(at(TOWN[3]!) > at(TOWN[0]!) && at(TOWN[3]!) <= at(TOWN[0]!) + 4, "ไฟล์ที่ 4 เริ่มเมื่อไฟล์แรกเสร็จ ไม่รอเงียบ 1.5 วินาที");
  assert.equal(TOWN_SLOTS, 3);
});

test("G9.97 game scripts go 3 at a time (one at a time left most of a 60–80 ms line idle) and the town files start next to the last scripts", async () => {
  const { host, asked } = page(() => false);
  const q = new PrefetchQueue(host);
  const games = ["/assets/game-start.js", "/assets/tutorial.js", "/assets/main.js", "/assets/main.css"];
  const run = q.add(games, GAME_SLOTS);
  q.add(TOWN, TOWN_SLOTS);
  const r = await run;
  assert.equal(GAME_SLOTS, 3);
  assert.deepEqual(asked.map((a) => a.url), [...games, ...TOWN], "ขอตามลำดับ ไม่ซ้ำ");
  assert.deepEqual(r.done.slice(0, 4), games);
  const at = (u: string) => asked.find((a) => a.url === u)!.poll;
  assert.equal(at(games[1]!), at(games[0]!), "สคริปต์ 3 ไฟล์แรกพร้อมกัน");
  assert.equal(at(games[2]!), at(games[0]!));
  assert.ok(at(games[3]!) > at(games[0]!), "ไฟล์ที่ 4 รอช่อง");
  assert.equal(at(TOWN[0]!), at(games[3]!), "ไฟล์ของเมืองเริ่มข้างสคริปต์ไฟล์สุดท้าย ไม่รอให้เสร็จ");
});

test("G9.97 a 1-slot file goes alone (game-start, 2.8 MB: shared 3 ways it did not finish on the sign-in page); then 3 together; the town beside the last script", async () => {
  const { host, asked } = page(() => false);
  const q = new PrefetchQueue(host);
  const games = ["/assets/game-start.js", "/assets/tutorial.js", "/assets/main.js", "/assets/main.css"];
  const run = q.add(games.slice(0, 1), GAME_FIRST_SLOTS);
  q.add(games.slice(1), GAME_SLOTS);
  q.add(TOWN, TOWN_SLOTS);
  const r = await run;
  assert.equal(GAME_FIRST_SLOTS, 1);
  assert.deepEqual(asked.map((a) => a.url), [...games, ...TOWN], "ขอตามลำดับ ไม่ซ้ำ");
  assert.deepEqual(r.done.slice(0, 4), games);
  const at = (u: string) => asked.find((a) => a.url === u)!.poll;
  assert.ok(at(games[1]!) > at(games[0]!), "ไฟล์แรกโหลดคนเดียว");
  assert.equal(at(games[2]!), at(games[1]!), "ที่เหลือ 3 ไฟล์พร้อมกัน");
  assert.equal(at(games[3]!), at(games[1]!));
  assert.equal(at(TOWN[0]!), at(games[1]!) + 3, "ไฟล์ของเมืองเริ่มเมื่อช่องว่าง (ข้างสคริปต์ไฟล์สุดท้าย)");
});

test("G18.67 ต่อ the page needs the line: every file in flight stops and goes back to the front in order; the queue waits for quiet, then goes on", async () => {
  // หน้าตั้งชื่อเปิดภาพใหม่ (เลือกทรงผม) รอบ 10–14 ระหว่างไฟล์ของเมือง 3 ไฟล์กำลังโหลด
  const { host, asked } = page((poll) => poll >= 10 && poll <= 14, 20);
  const q = new PrefetchQueue(host);
  const r = await q.add(TOWN.slice(0, 4), TOWN_SLOTS);
  assert.equal(r.paused, 1);
  assert.deepEqual(r.done, TOWN.slice(0, 4));
  const first = asked.slice(0, 3);
  assert.ok(first.every((a) => a.signal.aborted), "ทั้ง 3 ไฟล์ที่กำลังโหลดหยุด");
  assert.deepEqual(asked.slice(3, 6).map((a) => a.url), TOWN.slice(0, 3), "เริ่มใหม่ตามลำดับเดิม");
  assert.ok(asked[3]!.poll >= 14 + QUIET_POLLS, "รอหน้าเงียบก่อนต่อ");
});

test("G18.67 ต่อ the player leaves: stop() aborts the files in flight and nothing starts again, also not on a later add", async () => {
  const { host, asked, poll } = page(() => false, 50);
  const q = new PrefetchQueue(host);
  const run = q.add(TOWN, TOWN_SLOTS);
  while (asked.length < 3) await host.wait(PREFETCH_POLL_MS);
  q.stop();
  const r = await run;
  assert.ok(asked.every((a) => a.signal.aborted), "ไฟล์ที่กำลังโหลดหยุดทั้งหมด");
  assert.deepEqual(r.done, []);
  assert.deepEqual(r.skipped, [], "หยุดเอง ไม่ใช่โหลดพลาด");
  assert.deepEqual(q.waiting, [], "คิวว่าง");
  q.add(["/art/v69/ground/0-0.webp?v=a"], TOWN_SLOTS);
  const before = poll();
  for (let i = 0; i < 10; i++) await host.wait(PREFETCH_POLL_MS);
  assert.ok(poll() > before);
  assert.equal(asked.length, 3, "หยุดแล้วไม่เริ่มอะไรอีก");
});

test("G18.67 ต่อ the queue started again after it ran empty (town asked for later) first waits for the page to be quiet", async () => {
  const { host, asked, poll } = page((p) => p >= 20 && p <= 30);
  const q = new PrefetchQueue(host);
  await q.add(["/assets/game-start.js"], 1);
  // หน้าตั้งชื่อเปิด (ภาพของหน้าโหลดรอบ 20–30) แล้วผู้เล่นใหม่ได้ไฟล์ของเมืองหลังภาพเหล่านั้น
  while (poll() < 20) await host.wait(PREFETCH_POLL_MS);
  await q.add(TOWN.slice(0, 2), TOWN_SLOTS);
  assert.ok(asked[1]!.poll >= 30 + QUIET_POLLS, `เริ่มหลังหน้าเงียบ (ขอที่รอบ ${asked[1]!.poll})`);
});

/** หน้าเลือกตัวละครปลอมใน node: meta ของ build, Save-Data, ?prefetch, pagehide */
async function characterPage(opts: { saveData?: boolean; search?: string; answer?: boolean; games?: string[] }) {
  const g = globalThis as Record<string, unknown>;
  const saved = Object.fromEntries(["document", "navigator", "location", "addEventListener", "fetch"].map((k) => [k, g[k]]));
  const asked: { url: string; init: RequestInit }[] = [];
  const listeners: Record<string, () => void> = {};
  const meta: Record<string, string> = { [PREFETCH_META]: (opts.games ?? ["/assets/game-start.js"]).join(" "), [TOWN_META]: TOWN.join(" ") };
  Object.defineProperty(globalThis, "navigator", { value: { connection: { saveData: !!opts.saveData } }, configurable: true, writable: true });
  g.document = { querySelector: (sel: string) => {
    const name = /meta\[name="([^"]+)"\]/.exec(sel)?.[1];
    return name && meta[name] ? { content: meta[name] } : null;
  } };
  g.location = { search: opts.search ?? "" };
  g.addEventListener = (type: string, fn: () => void) => (listeners[type] = fn);
  g.fetch = (url: string, init: RequestInit) => {
    asked.push({ url, init });
    return opts.answer ? Promise.resolve({ ok: true, body: null }) : new Promise(() => undefined);
  };
  const restore = () => {
    for (const [k, v] of Object.entries(saved)) {
      if (k === "navigator") Object.defineProperty(globalThis, "navigator", { value: v, configurable: true, writable: true });
      else if (v === undefined) delete g[k];
      else g[k] = v;
    }
  };
  const mod = await import("../src/logic/game-prefetch.ts");
  return { mod, asked, listeners, restore };
}

test("G9.88 measuring on/off: ?prefetch=game downloads the game files but no town file; without it the town files follow", async () => {
  for (const [search, town] of [["?prefetch=game", false], ["", true]] as const) {
    const p = await characterPage({ search, answer: true });
    try {
      void p.mod.startGamePrefetch(() => false);
      p.mod.prefetchTown();
      await new Promise((resolve) => setTimeout(resolve, PREFETCH_QUIET_MS + 600));
      assert.equal(p.asked[0]?.url, "/assets/game-start.js", search);
      assert.equal(p.asked.some((a) => TOWN.includes(a.url)), town, search);
      p.mod.stopGamePrefetch();
    } finally {
      p.restore();
    }
  }
});

test("G18.67 ต่อ Save-Data and ?prefetch=0 download nothing, the town included; otherwise the files go out as low-priority same-origin fetches and pagehide stops them", async () => {
  for (const opts of [{ saveData: true }, { search: "?prefetch=0" }]) {
    const p = await characterPage(opts);
    try {
      void p.mod.startGamePrefetch(() => false);
      p.mod.prefetchTown();
      await new Promise((resolve) => setTimeout(resolve, PREFETCH_QUIET_MS + 600));
      assert.deepEqual(p.asked, [], JSON.stringify(opts));
      p.mod.stopGamePrefetch();
    } finally {
      p.restore();
    }
  }
  const p = await characterPage({});
  try {
    void p.mod.startGamePrefetch(() => false);
    p.mod.prefetchTown();
    await new Promise((resolve) => setTimeout(resolve, PREFETCH_QUIET_MS + 600));
    assert.deepEqual(p.asked.map((a) => a.url), ["/assets/game-start.js"], "ไฟล์ของหน้าเกมก่อน · (G9.97) game-start โหลดคนเดียวก่อน ไฟล์ของเมืองรอ");
    assert.equal((p.asked[0]!.init as { priority?: string }).priority, "low");
    assert.equal(p.asked[0]!.init.credentials, "same-origin");
    const signal = p.asked[0]!.init.signal!;
    p.listeners.pagehide!();
    assert.equal(signal.aborted, true, "ออกจากหน้า = หยุด");
  } finally {
    p.restore();
  }
});

test("G9.97 page queue: the first game file (the build puts game-start, the biggest, first) goes alone; the rest wait for it", async () => {
  const p = await characterPage({ games: ["/assets/a.js", "/assets/b.js", "/assets/c.js", "/assets/d.js"] });
  try {
    void p.mod.startGamePrefetch(() => false);
    await new Promise((resolve) => setTimeout(resolve, PREFETCH_QUIET_MS + 600));
    assert.deepEqual(p.asked.map((a) => a.url), ["/assets/a.js"]);
    p.mod.stopGamePrefetch();
  } finally {
    p.restore();
  }
});

test("G9.97 sign-in page: the queue starts once the page's own pictures and fonts are in (not account-bound: every player needs the game scripts); the register tab = a new account = the town joins; the build puts both lists in account.html too", () => {
  const s = read("src/ui/account-page.ts").replace(/\r\n/g, "\n");
  assert.match(s, /import \{prefetchTown,startGamePrefetch,stopGamePrefetch\} from "\.\.\/logic\/game-prefetch\.ts";/);
  assert.match(s, /const pageBusy=\(\)=>document\.readyState!=="complete"\|\|document\.fonts\?\.status==="loading"\|\|\[\.\.\.document\.images\]\.some\(img=>!img\.complete\);\n[^\n]*\nvoid startGamePrefetch\(pageBusy\);/);
  assert.match(s, /submit\.disabled=true;stopGamePrefetch\(\);/, "(G9.97) กดส่ง: หยุดก่อน เน็ตว่างให้คำขอบัญชีและหน้าถัดไป");
  assert.match(s, /catch\(error\)\{void startGamePrefetch\(pageBusy\);/, "ส่งไม่ผ่าน: โหลดต่อ");
  assert.match(s, /mode=name;if\(name==="register"\)prefetchTown\(\);/);
  assert.doesNotMatch(s.split("form.onsubmit")[0]!, /accountStatus\(\)[\s\S]*startGamePrefetch/, "ไม่รอผลบัญชี");
  const v = read("vite.config.ts").replace(/\r\n/g, "\n");
  assert.match(v, /if \(!ctx\.bundle \|\| !\/\\\/\(characters\|account\)\\\.html\$\/\.test\(ctx\.filename\.replace\(\/\\\\\/g, "\/"\)\)\) return;/);
});

test("G18.67 ต่อ character page: the town joins the queue on the empty page and the name page, and entering the game stops the queue first", () => {
  const s = read("playtest/character-stages.ts").replace(/\r\n/g, "\n");
  assert.match(s, /void startGamePrefetch\([\s\S]*?\n    \}\);\n    if\(!hadCharacter\)prefetchTown\(\);/, "ยังไม่มีตัวละคร");
  assert.match(s, /function create\(slot:Slot\) \{\n    if \(busy\) return;\n    busy=true;update\(\);root\.hidden=true;\n    prefetchTown\(\);/, "หน้าตั้งชื่อ");
  assert.match(s, /stopGamePrefetch\(\);[^\n]*\n    location\.assign\("\/\?"\+params\.toString\(\)\);/, "เข้าเกม: หยุดก่อนย้ายหน้า");
  assert.doesNotMatch(read("src/ui/name-screen.ts"), /prefetch/i, "หน้าตั้งชื่อในเกม (name-control) ไม่โหลดเมือง");
});

test("G18.67 ต่อ entryFileOrder: (G9.97 ต่อ) boot, outfit, then view, talk, band, rest, windows, quest; a file in two groups keeps its first place", async () => {
  const { entryFileOrder } = await import("../src/art/world/entry-files.ts");
  const order = entryFileOrder({ boot: ["s1", "s2"], outfit: ["o1", "s2"], view: ["v1", "v2", "o1"], talk: ["t1", "v2"], band: ["b1"], rest: ["r1", "w1"], windows: ["w1", "w2"], quest: ["q1"] });
  assert.deepEqual(order, ["s1", "s2", "o1", "v1", "v2", "t1", "b1", "r1", "w1", "w2", "q1"]);
});

test("G9.97 ต่อ the town list starts with what the game page asks for before the map: the loading picture, the start loader's world pictures in its order, the combat font, then the Novice outfit; nothing that depends on the face, hair or a hat", async () => {
  const { townEntry } = await import("../vite.config.ts");
  const { groups, list } = await townEntry({ v69: "aaaa11112222", v71: "bbbb11112222", v81: "cccc11112222" });
  const { COMBAT_FONT_URL, bootWorldArt, worldArtUrl } = await import("../src/art/world/assets.ts");
  const { LOADING_PICTURE } = await import("../src/ui/loading-picture.ts");
  const { noviceOutfitUrls } = await import("../src/art/world/entry-files.ts");
  const { NOVICE_PARTS } = await import("../src/art/world/novice-outfit.mjs");
  assert.equal(LOADING_PICTURE, "/art/loading/village-clean.webp");
  assert.deepEqual(groups.boot, [LOADING_PICTURE, ...bootWorldArt(false).map(worldArtUrl), COMBAT_FONT_URL], "จอโหลด → ภาพที่ตัวโหลดก่อนเข้าฉากขอ (ลำดับเดียวกัน) → ฟอนต์เลขดาเมจ");
  assert.ok(groups.boot.includes("/art/v99g/rig.png") && groups.boot.includes("/art/v62/hud/icons.png"));
  assert.equal(groups.outfit.length, 15);
  assert.deepEqual(groups.outfit, noviceOutfitUrls(), "ชุด Novice ที่ตัวละครใหม่ทุกคนใส่ (ไม่รวมดาบโล่: แผ่นแยก)");
  assert.deepEqual(groups.outfit, NOVICE_PARTS.filter((n) => !n.startsWith("starter")).map((n) => `/art/novice-b-items/${n}.png`));
  const head = [...groups.boot, ...groups.outfit];
  assert.deepEqual(list.slice(0, head.length), head, "ก่อนภาพแมพ (หน้าเกมขอก่อนเข้าฉาก)");
  assert.equal(list[head.length], groups.view[0], "แล้วจึงของในจอของเมือง");
  assert.ok(!list.some((u) => u.startsWith("/assets/")), "ไม่มีภาพหน้า ผม หมวก (/assets/ ตามเพศ ทรงผม และหมวกที่สวม)");
  const pub = fileURLToPath(new URL("../public", import.meta.url));
  for (const url of head) assert.ok(existsSync(pub + decodeURIComponent(url)), `ไม่มีไฟล์ ${url}`);
  // หน้าเกมขอด้วยที่อยู่เดียวกัน
  assert.match(read("src/ui/map-loading.ts"), /import \{ LOADING_PICTURE \} from "\.\/loading-picture\.ts";/);
  assert.match(read("src/ui/map-loading.ts"), /const SCENE = LOADING_PICTURE;/);
  assert.match(read("src/art/world/assets.ts"), /new FontFace\("Warrior Combat", `url\(\$\{COMBAT_FONT_URL\}\)`\)/);
});

test("G9.97 ต่อ guard: Codex's novice-outfit.mjs still loads the parts the town list names (filter and address); if either changes there, this fails and entry-files.ts must follow", () => {
  const codex = read("src/art/world/novice-outfit.mjs");
  assert.match(codex, /const names=NOVICE_PARTS\.filter\(name=>!name\.startsWith\('starter'\)\);/, "ตัวกรองชิ้นในไฟล์ของ Codex");
  assert.match(codex, /loading=Promise\.all\(names\.map\(name=>/, "หน้าเกมโหลดตามรายชื่อที่กรองแล้ว");
  assert.match(codex, /image\.src=\(import\.meta\.env\?\.BASE_URL\?\?'\/'\)\+'art\/novice-b-items\/'\+name\+'\.png';/, "ที่อยู่ไฟล์ในไฟล์ของ Codex");
  const ours = read("src/art/world/entry-files.ts").replace(/\r\n/g, "\n");
  assert.match(ours, /NOVICE_PARTS\.filter\(\(name\) => !name\.startsWith\("starter"\)\)\.map\(\(name\) => `\$\{import\.meta\.env\?\.BASE_URL \?\? "\/"\}art\/novice-b-items\/\$\{name\}\.png`\)/);
});

test("G18.67 ต่อ the build's town list (real game code through Vite's module runner) asks for exactly what the game asks for: same paths, same ?v=, in screen order", async () => {
  const { townEntry } = await import("../vite.config.ts");
  const versions = { v69: "aaaa11112222", v71: "bbbb11112222", v81: "cccc11112222" };
  const { groups, list } = await townEntry(versions);
  assert.ok(list.length > 100, `ทั้งเมือง (ได้ ${list.length})`);
  assert.equal(new Set(list).size, list.length, "ไม่ซ้ำ");
  // ที่อยู่: ไฟล์มีจริงใน public/ · ภาพแมพ (MapArt.urlOf) = versionedArt ของหน้าเกมด้วยรหัสชุดเดียวกัน (มี ?v= ครั้งเดียว)
  const pub = fileURLToPath(new URL("../public", import.meta.url));
  for (const url of list) assert.ok(existsSync(pub + decodeURIComponent(url.split("?")[0]!)), `ไม่มีไฟล์ ${url}`);
  for (const url of [...groups.view, ...groups.band, ...groups.rest]) {
    const path = url.split("?")[0]!;
    assert.equal(url, versionedArt(path, versions), `ที่อยู่ภาพแมพไม่ตรงกับที่หน้าเกมขอ: ${url}`);
    if (path.startsWith("/art/v69/")) assert.ok(url.endsWith(`?v=${versions.v69}`), url);
  }
  // ทุกชิ้นพื้นของเมือง (manifest ตัวจริง) อยู่ในรายการด้วย ?v= ของ v69
  const manifest = JSON.parse(read("public/art/v69/manifest.json")) as { tiles: { file: string }[]; shadow: { file: string } };
  for (const t of manifest.tiles) assert.ok(list.includes(`/art/v69/${t.file}?v=${versions.v69}`), t.file);
  // ลำดับ (G9.97 ต่อ: หลังกลุ่มก่อนเข้าฉากและชุด Novice)
  assert.equal(groups.view[0], `/art/v69/${manifest.shadow.file}?v=${versions.v69}`, "เงาก่อน (จอโหลดเปิดด้วยเงา)");
  assert.equal(list.indexOf(groups.view[0]!), groups.boot.length + groups.outfit.length);
  const { talkPictureUrls, questMonsterSheetUrl } = await import("../src/art/ui/entry-pictures.ts");
  const at = (u: string) => list.indexOf(u);
  assert.deepEqual(groups.talk, talkPictureUrls(), "กล่องคุย: ฟังก์ชันเดียวกับ FieldScene");
  assert.ok(groups.view.length > 10 && groups.band.length > 0 && groups.rest.length > 40);
  const lastView = Math.max(...groups.view.map(at));
  const talkAt = groups.talk.map(at).filter((i) => i > lastView);
  assert.ok(talkAt.length > 0 && Math.min(...talkAt) === lastView + 1, "กล่องคุยต่อจากของในจอ");
  assert.ok(Math.min(...groups.band.map(at)) > Math.max(...talkAt), "แถบรอบจอหลังกล่องคุย");
  assert.ok(Math.min(...groups.rest.map(at)) > Math.max(...groups.band.map(at)), "ที่เหลือหลังแถบรอบจอ");
  assert.ok(groups.windows.includes(`/art/v71/map/town-01.webp?v=${versions.v71}`), "ภาพแผนที่ของ HUD (= ภาพพื้นรวมของเมือง มีรุ่นเหมือนที่ HUD ขอ) อยู่กลุ่มภาพของหน้าต่าง");
  // ภาพของหน้าต่าง กล่องคุย ใบเควส: หน้าเกมขอแบบไม่มี ?v= (questArt d2Art v109Art ไม่ใส่รุ่น) รายการต้องไม่มีเช่นกัน
  for (const url of [...groups.talk, ...groups.windows, ...groups.quest]) if (!url.startsWith("/art/v71/map/")) assert.ok(!url.includes("?"), url);
  assert.ok(!groups.rest.includes(`/art/v71/map/town-01.webp?v=${versions.v71}`));
  assert.equal(list.at(-1), questMonsterSheetUrl(), "รูปมอนในใบเควสท้ายสุด");
  // เกมขอภาพเหล่านี้ด้วยฟังก์ชันเดียวกัน
  const scene = read("src/scenes/FieldScene.ts");
  assert.match(scene, /const TALK_PICTURES = talkPictureUrls\(\);/);
  assert.match(scene, /this\.entryPictures\.start\(\[questMonsterSheetUrl\(\)\]\);/);
  assert.match(read("src/ui/shop-d2.ts"), /\[\.\.\.d2ArtUrls\(\)\.filter\(\(u\) => !laterPicture\(u\)\), PORTRAIT\.smith, PORTRAIT\.prim\]\.map\(\(url\) => windowPicture\(url\)\)/);
  assert.match(read("src/ui/skill-window.ts"), /\[D2_CREST, D2_CLOSE, v109Art\("btn-primary"\), v109Art\("btn-secondary"\), skillLock, \.\.\.skillChrome\.map\(v109Art\)\]\.map\(\(url\) => windowPicture\(url\)\)/);
});

test("G18.67 ต่อ the build puts the town list in characters.html with the same folder codes as the game page, from the town only", () => {
  const cfg = read("vite.config.ts");
  assert.match(cfg, /const art = artVersions\(\);[\s\S]*plugins: \[characterPicker\(\), gameFiles\(art\), art\]/);
  assert.match(cfg, /town = townEntry\(art\.versions\(\), CLIENT_ROOT, art\.same\(\)\)\.then\(\(t\) => t\.list,/);
  assert.match(cfg, /define: \{ __UPCLASS_ART_V__: JSON\.stringify\(versions\), __UPCLASS_ART_SAME__: JSON\.stringify\(same\) \}/, "(G9.101) ที่อยู่เดียวต่อภาพที่ไบต์ซ้ำ ชุดเดียวกับหน้าเกม");
  assert.match(cfg, /tags\.push\(\{ tag: "meta", attrs: \{ name: TOWN_META, content: townFiles\.join\(" "\) \}, injectTo: "head" \}\)/);
  const files = read("src/art/world/entry-files.ts");
  assert.match(files, /MapArt\.entryFiles\(TOWN_01, noviceSpawn\(\), size\)/);
  assert.doesNotMatch(files, /MAP_LAYOUTS|generated\.ts/, "ไม่อ้างผังแมพที่ล็อก");
  // จุดเกิดเดียวกับเซิร์ฟเวอร์ (TownRoom.spawnPoint ตอนมาครั้งแรก)
  const room = readFileSync(new URL("../../server/src/town/TownRoom.ts", import.meta.url), "utf8");
  assert.match(room, /clerk\.x - 111 \+ randomBetween[\s\S]*?clerk\.y \+ 42 \+ randomBetween/);
  assert.match(files, /\{ x: clerk\.x - 111, y: clerk\.y \+ 42 \}/);
});
