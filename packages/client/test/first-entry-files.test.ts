// (แชมป์ G9.80) เข้าเกมครั้งแรก: ตัวโหลดก่อนเข้าฉากไม่ขอไฟล์ที่จอแรกไม่ได้ใช้
// วัด 23 ธ.ค. ที่ 1.6 Mbps: เข้าเกมครั้งแรก 122 วินาที ตัวโหลดก่อนเข้าฉากโหลด 13–14 MB ที่จอแรกไม่ได้ใช้ราว 9.8 MB
import { test } from "node:test";
import assert from "node:assert/strict";
import type Phaser from "phaser";
import { OLD_WARRIOR_ART, WORLD_ART, bootWorldArt, preloadWorldArt, worldImages } from "../src/art/world/assets.ts";

/** ฉากปลอมที่จดว่าตัวโหลดขอไฟล์อะไร */
function fakeScene(have: string[] = []) {
  const urls: string[] = [];
  const keys = new Set(have);
  const scene = {
    textures: {
      exists: (key: string) => keys.has(key),
      get: (key: string) => ({ getSourceImage: () => ({ key }) }),
    },
    load: { image: (_key: string, url: string) => urls.push(url) },
  };
  return { scene: scene as unknown as Phaser.Scene, urls };
}

test("G9.80 start loader: no old warrior sheet (run, combo, between) unless ?warrior=old", () => {
  const { scene, urls } = fakeScene();
  preloadWorldArt(scene);
  const oldFiles = OLD_WARRIOR_ART.map((n) => WORLD_ART[n].file);
  assert.deepEqual(oldFiles, ["warrior/run.png", "warrior/combo.png", "warrior/between.png"]);
  for (const f of oldFiles) assert.ok(!urls.some((u) => u.endsWith(f)), `ไม่ขอ ${f}`);
  assert.ok(urls.some((u) => u.endsWith("warrior/idle.png")), "หน้า Warrior (idle) ยังโหลด");
  assert.ok(urls.some((u) => u.endsWith("v99g/rig.png")), "โครง V99g ยังโหลด");
  // ?warrior=old = โหลดครบเหมือนเดิม
  assert.deepEqual(bootWorldArt(true), Object.keys(WORLD_ART).filter((n) => n !== "meadow"));
  for (const n of OLD_WARRIOR_ART) assert.ok(!bootWorldArt(false).includes(n), n);
});

test("G9.80 an image the start loader skipped is a quiet blank, not Phaser's missing-texture box", () => {
  const prev = (globalThis as { document?: unknown }).document;
  const made: { width: number; height: number }[] = [];
  (globalThis as { document?: unknown }).document = { createElement: () => { const c = { width: 0, height: 0 }; made.push(c); return c; } };
  try {
    const loaded = bootWorldArt(false).map((n) => WORLD_ART[n].key);
    const { scene } = fakeScene(loaded);
    const img = worldImages(scene) as unknown as Record<string, { key?: string; width?: number; height?: number }>;
    for (const n of bootWorldArt(false)) assert.equal(img[n]!.key, WORLD_ART[n].key, `${n} = ภาพที่โหลดแล้ว`);
    for (const n of OLD_WARRIOR_ART) {
      assert.equal(img[n]!.key, undefined, `${n} ไม่ใช่ภาพหายของ Phaser`);
      assert.deepEqual([img[n]!.width, img[n]!.height], [1, 1], `${n} = ภาพว่าง 1 × 1`);
    }
    assert.equal(made.length, 1, "ภาพว่างสร้างครั้งเดียวใช้ร่วมกัน");
  } finally {
    (globalThis as { document?: unknown }).document = prev;
  }
});

/** แทน Image ของเบราว์เซอร์: จดไฟล์ที่ขอ ให้เทสต์สั่งโหลดเสร็จหรือพลาดเอง */
class FakeImage {
  static made: FakeImage[] = [];
  src = "";
  decoding = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() {
    FakeImage.made.push(this);
  }
}

/** ตัวโหลด HUD ในเทสต์: จดภาพที่ฉากขอและไฟล์ที่ fetch ขอ */
async function hudLoaderUrls(): Promise<{ images: string[]; fetched: string[] }> {
  const g = globalThis as { document?: unknown; fetch?: unknown };
  const prev = { document: g.document, fetch: g.fetch };
  const fetched: string[] = [];
  g.document = { getElementById: () => ({}), fonts: { load: () => Promise.resolve([]) } };
  g.fetch = (url: string) => {
    fetched.push(String(url));
    return Promise.resolve({ ok: false });
  };
  try {
    const { queueHudAssets } = await import("../src/art/hud/assets.ts");
    const { scene, urls } = fakeScene();
    queueHudAssets(scene);
    return { images: urls, fetched };
  } finally {
    g.document = prev.document;
    g.fetch = prev.fetch;
  }
}

test("G9.80 start loaders: hud/meadow.png (2.4 MB) is not fetched before the game opens", async () => {
  const world = fakeScene();
  preloadWorldArt(world.scene);
  assert.ok(!world.urls.some((u) => u.endsWith("hud/meadow.png")), "ตัววาดโลก");
  const hud = await hudLoaderUrls();
  assert.ok(!hud.images.some((u) => u.endsWith("hud/meadow.png")), "HUD");
  assert.ok(hud.images.some((u) => u.endsWith("hud/icons.png")), "ไอคอน HUD ยังโหลด");
  assert.deepEqual(hud.fetched, [], "(G9.80 3) ไม่โหลดภาพแผนที่ทั้งแมพตอนเปิดเกม");
});

test("G9.80 a map without map art: the meadow ground loads on first use and arrives; a failed load retries after 5 s", async () => {
  const g = globalThis as { Image?: unknown };
  const prev = g.Image;
  g.Image = FakeImage;
  FakeImage.made = [];
  try {
    const { worldPicture } = await import("../src/art/world/assets.ts");
    const { scene } = fakeScene();
    assert.equal(worldPicture(scene, "meadow", 0), undefined, "ยังไม่มา");
    assert.equal(FakeImage.made.length, 1);
    assert.ok(FakeImage.made[0]!.src.endsWith("art/v62/hud/meadow.png"), FakeImage.made[0]!.src);
    assert.equal(worldPicture(scene, "meadow", 100), undefined, "กำลังโหลด");
    assert.equal(FakeImage.made.length, 1, "ไม่ขอซ้ำทุกเฟรม");
    // โหลดพลาด: ไม่ขอใหม่ก่อน 5 วินาที แล้วขอใหม่
    FakeImage.made[0]!.onerror!();
    const failedAt = performance.now();
    assert.equal(worldPicture(scene, "meadow", failedAt + 4000), undefined);
    assert.equal(FakeImage.made.length, 1, "ยังไม่ขอใหม่");
    assert.equal(worldPicture(scene, "meadow", failedAt + 5001), undefined, "ขอใหม่");
    assert.equal(FakeImage.made.length, 2);
    FakeImage.made[1]!.onload!();
    assert.equal(worldPicture(scene, "meadow", failedAt + 5100), FakeImage.made[1], "ภาพพื้นสำรองมาแล้ว");
    // ฉากโหลดภาพไว้แล้ว (หน้าทดลอง HUD) ใช้ของฉาก
    const loaded = fakeScene([WORLD_ART.meadow.key]);
    assert.deepEqual(worldPicture(loaded.scene, "meadow"), { key: WORLD_ART.meadow.key });
  } finally {
    g.Image = prev;
  }
});

test("G9.80 the minimap of a map without a map picture still gets the meadow picture, loaded when drawn", async () => {
  const g = globalThis as { Image?: unknown };
  const prev = g.Image;
  g.Image = FakeImage;
  FakeImage.made = [];
  try {
    const { HUD_ASSETS, hudImage, mapArt } = await import("../src/art/hud/assets.ts");
    assert.equal(mapArt("no-picture-01"), HUD_ASSETS.meadow);
    const { scene } = fakeScene();
    let arrived: unknown;
    assert.equal(hudImage(scene, mapArt("no-picture-01"), (img) => (arrived = img)), undefined);
    assert.ok(FakeImage.made[0]!.src.endsWith("art/v62/hud/meadow.png"));
    FakeImage.made[0]!.onload!();
    assert.equal(arrived, FakeImage.made[0]);
  } finally {
    g.Image = prev;
  }
});

test("G9.80 world renderer: the stand-in ground is built from worldPicture only when the map has no map art", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(src, /if \(!art && !this\.ground\) \{\s*const meadow = worldPicture\(this\.scene, "meadow"\);\s*if \(meadow\) this\.ground = this\.buildGround\(meadow\);/);
  assert.doesNotMatch(src, /img\.meadow/, "ไม่อ่านพื้นทุ่งจากชุดภาพที่โหลดตอนเปิดเกม");
});

test("G9.80 map pictures wait for the loading screen; then only the current map picture loads (town-01.webp after the town opens)", async () => {
  const g = globalThis as { fetch?: unknown; ImageBitmap?: unknown; createImageBitmap?: unknown };
  const prev = { fetch: g.fetch, ImageBitmap: g.ImageBitmap, createImageBitmap: g.createImageBitmap };
  class FakeBitmap {
    close(): void {}
  }
  const fetched: string[] = [];
  g.fetch = (url: string) => {
    fetched.push(String(url));
    return Promise.resolve({ ok: true, blob: () => Promise.resolve({}) });
  };
  g.ImageBitmap = FakeBitmap;
  g.createImageBitmap = () => Promise.resolve(new FakeBitmap());
  try {
    (await import("../src/art/world/shared-bytes.ts")).forgetSharedBytes(); // (G9.86) ไฟล์ที่ดาวน์โหลดร่วมจากเทสต์อื่น
    const { holdMapPictures, mapPictureBitmap, mapPicturesHeld } = await import("../src/art/ui/map-picture.ts");
    assert.equal(mapPicturesHeld(), true, "เปิดเกม = รอจอโหลด");
    assert.equal(mapPictureBitmap("town-01"), undefined);
    assert.deepEqual(fetched, [], "จอแรกยังขึ้นอยู่ ไม่โหลด");
    holdMapPictures(false);
    assert.equal(mapPictureBitmap("town-01"), undefined, "เริ่มโหลด");
    assert.deepEqual(fetched, ["/art/v71/map/town-01.webp"], "เมืองเปิดแล้ว: โหลดแค่ภาพของเมือง");
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(mapPictureBitmap("town-01") instanceof FakeBitmap, "ภาพมาแล้ว");
    // จอเปลี่ยนแมพขึ้น: ภาพของแมพใหม่รอ
    holdMapPictures(true);
    assert.equal(mapPictureBitmap("meadow-01"), undefined);
    assert.equal(fetched.length, 1, "ไม่โหลดภาพทุ่งระหว่างจอเปลี่ยนแมพ");
    assert.ok(mapPictureBitmap("town-01") instanceof FakeBitmap, "ภาพที่ถอดรหัสแล้วยังใช้ได้");
    holdMapPictures(false);
    mapPictureBitmap("meadow-01");
    assert.deepEqual(fetched, ["/art/v71/map/town-01.webp", "/art/v71/map/meadow-01.webp"]);
  } finally {
    Object.assign(g, prev);
  }
});

test("G9.80 cont. 4 a map-change cover cancels the map picture still downloading (town-01.webp kept loading under the meadow cover to 43 s), loads it anew after the next release, and keeps one that finished", async () => {
  const g = globalThis as { fetch?: unknown; ImageBitmap?: unknown; createImageBitmap?: unknown };
  const prev = { fetch: g.fetch, ImageBitmap: g.ImageBitmap, createImageBitmap: g.createImageBitmap };
  class FakeBitmap {
    close(): void {}
  }
  const calls: { url: string; signal: AbortSignal | undefined; answer: () => void }[] = [];
  g.fetch = (url: string, init?: { signal?: AbortSignal }) =>
    new Promise((resolve, reject) => {
      calls.push({ url: String(url), signal: init?.signal, answer: () => resolve({ ok: true, blob: () => Promise.resolve({}) }) });
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    });
  g.ImageBitmap = FakeBitmap;
  g.createImageBitmap = () => Promise.resolve(new FakeBitmap());
  const tick = () => new Promise((r) => setTimeout(r, 0));
  try {
    const q = "pause";
    (await import("../src/art/world/shared-bytes.ts")).forgetSharedBytes(); // (G9.86) ภาพเมืองจากเทสต์ก่อนหน้ายังเก็บไว้
    const m = await import(`../src/art/ui/map-picture.ts?case=${q}`);
    m.holdMapPictures(false); // เมืองเปิด รอบจอครบ
    assert.equal(m.mapPictureBitmap("town-01"), undefined);
    assert.equal(calls.length, 1);
    m.holdMapPictures(true); // เดินเข้าประตูทุ่งตอนภาพเมืองยังโหลด
    assert.equal(calls[0]!.signal?.aborted, true, "ยกเลิกไฟล์ที่ยังดาวน์โหลด");
    await tick();
    m.holdMapPictures(true); // ทุกเฟรมใต้จอ
    assert.equal(m.mapPictureBitmap("town-01"), undefined, "ยังรอ (ไม่นับเป็นโหลดพลาด)");
    assert.equal(calls.length, 1);
    m.holdMapPictures(false); // ทุ่งเปิดแล้ว รอบจอครบ
    m.mapPictureBitmap("meadow-01");
    assert.equal(m.mapPictureBitmap("town-01"), undefined);
    assert.deepEqual(calls.map((c) => c.url), ["/art/v71/map/town-01.webp", "/art/v71/map/meadow-01.webp", "/art/v71/map/town-01.webp"], "ภาพเมืองโหลดใหม่ ไม่ค้างเป็นพลาด");
    calls[1]!.answer();
    await tick();
    await tick();
    assert.ok(m.mapPictureBitmap("meadow-01") instanceof FakeBitmap, "ภาพทุ่งมาแล้ว");
    m.holdMapPictures(true); // จอเปลี่ยนแมพครั้งถัดไป
    assert.ok(m.mapPictureBitmap("meadow-01") instanceof FakeBitmap, "ภาพที่ถอดรหัสแล้วยังใช้ได้");
    assert.equal(calls[1]!.signal?.aborted, false, "ไฟล์ที่มาครบแล้วไม่ถูกยกเลิก");
  } finally {
    Object.assign(g, prev);
  }
});

test("G9.80 field scene: map pictures are held while the first screen or a map-change screen is up, and (G9.80 ต่อ) after the open until the files around the view are in or 10 s pass", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(src, /const picturesFree = !this\.arrival && !this\.transferScreen\?\.isShown && \(this\.world\.mapPicturesFree\?\.\(\) \?\? true\);[\s\S]{0,500}if \(!coverUp\) this\.restOpen = false;[\s\S]{0,400}holdMapPictures\(!picturesFree && !this\.restOpen\);/);
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(world, /mapPicturesFree\(\): boolean \{\s*return this\.props\?\.art\?\.picturesFree \?\? true;/, "HUD ใช้กติกาเดียวกับภาพรองของพื้นใน MapArt");
});

test("G9.80 guard: the start loaders never request a file that only ?warrior=old or a map (opened or not) needs", async () => {
  const { readdirSync, existsSync, readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const pub = fileURLToPath(new URL("../public/", import.meta.url));
  // โฟลเดอร์ภาพแมพ = โฟลเดอร์ใต้ public/art ที่มี manifest.json ของแมพ (มีชิ้นพื้น tiles) ทุกแมพ ทั้งที่เปิดและยังปิด
  const isMap = (dir: string): boolean => {
    const file = `${pub}art/${dir}/manifest.json`;
    if (!existsSync(file)) return false;
    try {
      return Array.isArray((JSON.parse(readFileSync(file, "utf8")) as { tiles?: unknown }).tiles);
    } catch {
      return false;
    }
  };
  const mapDirs = readdirSync(pub + "art", { withFileTypes: true })
    .filter((d) => d.isDirectory() && isMap(d.name))
    .map((d) => `/art/${d.name}/`);
  assert.ok(!mapDirs.includes("/art/v62/"), "v62 = ภาพตัววาดโลก ไม่ใช่แมพ");
  assert.ok(mapDirs.includes("/art/v64/") && mapDirs.includes("/art/v69/"), "พบโฟลเดอร์ทุ่งและเมือง");
  const world = fakeScene();
  preloadWorldArt(world.scene);
  const hud = await hudLoaderUrls();
  const asked = [...world.urls, ...hud.images, ...hud.fetched];
  const oldOnly = OLD_WARRIOR_ART.map((n) => WORLD_ART[n].file);
  const bad = asked.filter(
    (u) => oldOnly.some((f) => u.endsWith(f)) || u.includes("/art/v71/map/") || mapDirs.some((d) => u.includes(d)) || u.endsWith("hud/meadow.png"),
  );
  assert.deepEqual(bad, [], "ไฟล์ที่จอแรกไม่ได้ใช้");
});
