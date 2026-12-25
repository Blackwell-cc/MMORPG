// (G18.67 · แชมป์ ทีม G 24 ธ.ค. 2026) ไฟล์แรกเล็กลง: รายชื่อไฟล์ของหน้าเกม ตัวโหลดล่วงหน้าลำดับต่ำ และเวลาที่หน้าเกมเริ่มโหลดสคริปต์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gameFileList, prefetchGame, PREFETCH_POLL_MS, PREFETCH_QUIET_MS, type ChunkInfo, type PrefetchHost } from "../src/logic/game-prefetch.ts";
import { readStay, rememberStay, startGameEarly, STAY_KEY } from "../src/logic/boot-start.ts";

const src = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const C = "D:/x/packages/client/";

// the same shape as the real build (24 Dec): game-start also imports the page's own chunk
const BUILD: ChunkInfo[] = [
  { fileName: "assets/main-1.js", isEntry: true, facadeModuleId: C + "index.html", imports: ["assets/account-1.js", "assets/preload-helper-1.js"], dynamicImports: ["assets/game-start-1.js"], css: ["assets/main-1.css"] },
  { fileName: "assets/characters-1.js", isEntry: true, facadeModuleId: C + "characters.html", imports: ["assets/account-1.js", "assets/preload-helper-1.js"], dynamicImports: ["assets/character-stages-1.js"] },
  { fileName: "assets/account-2.js", isEntry: true, facadeModuleId: C + "account.html", imports: ["assets/account-1.js"], dynamicImports: [] },
  { fileName: "assets/game-start-1.js", facadeModuleId: C + "src/game-start.ts", imports: ["assets/main-1.js", "assets/board-picture-1.js", "assets/connection-1.js", "assets/archer-art-1.js", "assets/account-1.js", "assets/preload-helper-1.js"], dynamicImports: ["assets/atlas-1.js", "assets/bron-motion-1.js"], css: ["assets/game-start-1.css"] },
  { fileName: "assets/board-picture-1.js", imports: ["assets/connection-1.js"], dynamicImports: [] },
  { fileName: "assets/connection-1.js", imports: ["assets/account-1.js", "assets/preload-helper-1.js"], dynamicImports: [], css: ["assets/game-start-1.css"] },
  { fileName: "assets/archer-art-1.js", imports: ["assets/account-1.js", "assets/connection-1.js"], dynamicImports: ["assets/archer-1.js"] },
  { fileName: "assets/account-1.js", imports: [], dynamicImports: [] },
  { fileName: "assets/preload-helper-1.js", imports: [], dynamicImports: [] },
  { fileName: "assets/character-stages-1.js", facadeModuleId: C + "playtest/character-stages.ts", imports: ["assets/archer-art-1.js"], dynamicImports: [] },
  { fileName: "assets/atlas-1.js", imports: [], dynamicImports: [] },
  { fileName: "assets/bron-motion-1.js", imports: [], dynamicImports: [] },
  { fileName: "assets/archer-1.js", imports: [], dynamicImports: [] },
];

test("G18.67 game files: the game page's script, game-start and what it imports, plus their CSS; nothing loaded later", () => {
  const files = gameFileList(BUILD);
  assert.equal(files[0], "/assets/game-start-1.js", "the biggest file the game needs starts first");
  assert.deepEqual([...files].sort(), [
    "/assets/account-1.js", "/assets/archer-art-1.js", "/assets/board-picture-1.js", "/assets/connection-1.js",
    "/assets/game-start-1.css", "/assets/game-start-1.js", "/assets/main-1.css", "/assets/main-1.js", "/assets/preload-helper-1.js",
  ]);
  for (const later of ["atlas", "bron-motion", "archer-1", "character-stages", "characters"]) assert.ok(!files.some((f) => f.includes(later)), later);
  // Windows paths from the build, and no game-start = no list (the page loads as before)
  assert.deepEqual(gameFileList(BUILD.map((c) => ({ ...c, facadeModuleId: c.facadeModuleId?.replace(/\//g, "\\") }))), files);
  assert.deepEqual(gameFileList(BUILD.filter((c) => !c.fileName.includes("game-start"))), []);
});

/** fake page: one wait() = one poll · a fetch takes `took` polls · busy(poll) says when the page loads its own pictures */
function page(files: string[], busy: (poll: number) => boolean, opts: { took?: number; status?: Record<string, number>; broken?: string[]; off?: boolean } = {}) {
  let poll = 0;
  const due: { at: number; go: () => void }[] = [];
  const asked: { url: string; poll: number }[] = [];
  const host: PrefetchHost = {
    files, off: opts.off ?? false, busy: () => busy(poll),
    wait: async () => {
      poll++;
      for (const d of due.splice(0)) (poll >= d.at ? d.go() : due.push(d));
      await new Promise((resolve) => setImmediate(resolve));
    },
    fetch: (url, signal) => {
      asked.push({ url, poll });
      if (opts.broken?.includes(url)) return Promise.reject(new TypeError("network"));
      return new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
        due.push({ at: poll + (opts.took ?? 2), go: () => resolve({ ok: (opts.status?.[url] ?? 200) < 400, body: new ReadableStream({ start(c) { c.enqueue(new Uint8Array(8)); c.close(); } }) }) });
      });
    },
  };
  return { host, asked };
}
const QUIET_POLLS = PREFETCH_QUIET_MS / PREFETCH_POLL_MS;

test("G18.67 prefetch waits until the page's own pictures are done and the page stays quiet", async () => {
  const { host, asked } = page(["/a.js", "/b.js"], (poll) => poll < 10);
  const r = await prefetchGame(host);
  assert.deepEqual(r, { done: ["/a.js", "/b.js"], skipped: [], paused: 0 });
  assert.ok(asked[0]!.poll >= 9 + QUIET_POLLS, `first file only after ${PREFETCH_QUIET_MS} ms of quiet (asked at poll ${asked[0]!.poll})`);
  // (G18.67 ต่อ) ทีละไฟล์ ต่อกันทันที: เดิมรอเงียบ 1.5 วินาทีใหม่ทุกไฟล์ (เน็ตว่าง) · ไฟล์ปลอมใช้ 2 รอบ
  assert.ok(asked[1]!.poll >= asked[0]!.poll + 2, "one file at a time");
  assert.ok(asked[1]!.poll < asked[0]!.poll + QUIET_POLLS, "the next file starts when the first is in, without a new quiet wait");
});

test("G18.67 prefetch stops the file in flight when the page loads pictures again, and resumes it later", async () => {
  // the creator opens while the first file is in flight (polls 8–20)
  const { host, asked } = page(["/game-start.js", "/connection.js"], (poll) => poll >= 8 && poll <= 20, { took: 4 });
  const r = await prefetchGame(host);
  assert.deepEqual(r.done, ["/game-start.js", "/connection.js"]);
  assert.equal(r.paused, 1);
  assert.deepEqual(asked.map((a) => a.url), ["/game-start.js", "/game-start.js", "/connection.js"]);
  assert.ok(asked[1]!.poll >= 20 + QUIET_POLLS, "restarted only after the page was quiet again");
});

test("G18.67 prefetch skips a file it can't get (old release gone, network) and the rest still loads; Save-Data = nothing", async () => {
  const { host } = page(["/gone.js", "/cut.js", "/ok.js"], () => false, { status: { "/gone.js": 404 }, broken: ["/cut.js"] });
  assert.deepEqual(await prefetchGame(host), { done: ["/ok.js"], skipped: ["/gone.js", "/cut.js"], paused: 0 });
  const off = page(["/a.js"], () => false, { off: true });
  assert.deepEqual(await prefetchGame(off.host), { done: [], skipped: [], paused: 0 });
  assert.deepEqual(off.asked, []);
});

test("G18.67 the game page starts its script at once only for players likely to stay", () => {
  // from the character page / a class already chosen / last time this browser stayed: as early as before
  assert.equal(startGameEarly("?entry=1&slot=main", null, false), true);
  assert.equal(startGameEarly("?entry=1&slot=third&port=2667", null, false), true);
  assert.equal(startGameEarly("?mage=1", null, false), true);
  assert.equal(startGameEarly("?play=warrior", null, false), true);
  assert.equal(startGameEarly("", "1", false), true);
  assert.equal(startGameEarly("?fake=1", null, true), true);
  // first link visit (sent to sign-in) and a signed-in player on the main link (sent to the character page): after the checks
  assert.equal(startGameEarly("", null, false), false);
  assert.equal(startGameEarly("", "0", false), false);
  assert.equal(startGameEarly("?entry=1&slot=nope", null, false), false);
  assert.equal(startGameEarly("?fake=1", null, false), false);
  // storage that throws (private mode) never breaks the page
  const bad = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
  assert.equal(readStay(bad), null);
  assert.doesNotThrow(() => rememberStay(true, bad));
  const kept = new Map<string, string>();
  rememberStay(true, { setItem: (k, v) => kept.set(k, v) });
  assert.equal(readStay({ getItem: (k) => kept.get(k) ?? null }), "1");
  assert.equal(kept.has(STAY_KEY), true);
});

test("G18.67 main.ts: scripts start early only by the rule, otherwise once the checks keep the player; a failed start shows retry", () => {
  const s = src("src/main.ts");
  assert.equal(s.match(/(?<!typeof )import\("\.\/game-start\.ts"\)/g)?.length, 1, "one import (types aside), inside loadGame");
  assert.match(s, /if \(startGameEarly\(location\.search, readStay\(\), import\.meta\.env\.DEV\)\) void loadGame\(\);/);
  assert.match(s, /if \(await goPickClass\(\)\) \{\n\s+remember\(false\);\n\s+return;\n\s+\}\n\s+remember\(true\);\n\s+void loadGame\(\);/);
  // only plain visits are remembered: a link that already says "stay" (entry=1, class chosen) answers nothing about the next plain visit
  assert.match(s, /const plainVisit = !startGameEarly\(location\.search, null, import\.meta\.env\.DEV\);\nconst remember = \(stays: boolean\) => \{ if \(plainVisit\) rememberStay\(stays\); \};/);
  assert.equal((s.match(/rememberStay\(/g) ?? []).length, 1, "rememberStay is only called through remember()");
  assert.match(s, /boot\(\)\.catch\([\s\S]*failArrival\(\);/, "boot failure (a script that won't load) = the retry button");
});

test("G18.67 character page: a script that fails to load (or is gone after an update) shows a reload line", () => {
  const s = src("playtest/picker.ts");
  assert.match(s, /window\.addEventListener\("vite:preloadError",reloadLine\);/);
  assert.match(s, /try\{stages=await import\("\.\/character-stages\.ts"\);\}catch\{reloadLine\(\);return;\}/);
  assert.match(s, /again\.onclick=\(\)=>location\.reload\(\);/);
  assert.match(s, /from "\.\.\/src\/net\/endpoint\.ts"/);
  assert.doesNotMatch(s, /net\/connection\.ts/, "the character page does not pull in the connection script");
});

test("G18.67 the character pages' scripts don't reach map data, the connection script or Colyseus", async () => {
  const { existsSync, statSync } = await import("node:fs");
  const { dirname, resolve } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const client = fileURLToPath(new URL("../", import.meta.url));
  const shared = resolve(client, "../shared/src");
  const file = (p: string) => ["", ".ts", ".mjs", ".js", "/index.ts"].map((e) => p + e).find((f) => existsSync(f) && statSync(f).isFile());
  const seen = new Map<string, string>();
  const bare: string[] = [];
  const walk = (f: string, from: string) => {
    if (seen.has(f)) return;
    seen.set(f, from);
    if (!/\.(ts|mjs|js)$/.test(f)) return;
    const s = readFileSync(f, "utf8");
    for (const m of s.matchAll(/^\s*(?:import|export)\s+(?!type\b)([^;]*?)\s+from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm)) {
      if (m[1] && /^\{\s*type\b[^,}]*\}$/.test(m[1].trim())) continue;
      const spec = (m[2] ?? m[3])!.split("?")[0]!;
      const target = spec.startsWith("@upclass/shared/") ? file(resolve(shared, spec.slice(16)))
        : spec === "@upclass/shared" ? file(resolve(shared, "index"))
        : spec.startsWith(".") ? file(resolve(dirname(f), spec)) : (bare.push(spec + " ← " + f), undefined);
      if (target) walk(target, f);
    }
  };
  for (const start of ["playtest/picker.ts", "playtest/character-stages.ts"]) walk(resolve(client, start), "(page)");
  const names = [...seen.keys()].map((f) => f.replace(/\\/g, "/"));
  assert.ok(names.some((f) => f.endsWith("/art/world/mage-art.ts")), "the walk reaches the portrait painters");
  assert.deepEqual(names.filter((f) => /\/data\/maps\.ts$|\/rules\/collision\.ts$|\/net\/connection\.ts$/.test(f)), []);
  assert.deepEqual(bare.filter((b) => /^@colyseus|^colyseus|^phaser/.test(b)), []);
});

test("G18.67 warrior-rig.ts still gives the same warriorKit (moved to the light warrior-kit.ts)", async () => {
  const rig = await import("../src/art/world/warrior-rig.ts");
  const kit = await import("../src/art/world/warrior-kit.ts");
  assert.equal(rig.warriorKit, kit.warriorKit);
  assert.deepEqual(kit.warriorKit(1 | 2 | 4 | 8), { head: "none", body: "wolf", legs: "wolf", "right-hand": "wolf", "left-hand": "wolf" });
});
