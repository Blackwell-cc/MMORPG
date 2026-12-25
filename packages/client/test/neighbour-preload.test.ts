// (G9.88 ต่อ 3 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) โหลดแมพข้างเคียงล่วงหน้าแบบเงียบ ระหว่างยืนหรือเดิน
// หยุดเมื่อมีของที่ผู้เล่นต้องใช้กำลังโหลด · ไฟล์จอแรกของทุกแมพข้างเคียงก่อน แล้วไฟล์ที่เหลือของแมพที่ประตูใกล้สุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NeighbourPreload, NEIGHBOUR_QUIET_MS, type NeighbourFiles, type NeighbourGate } from "../src/art/world/neighbour-preload.ts";
import { MapArt } from "../src/art/world/map-art.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const flush = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

type Job = { url: string; signal: AbortSignal; bytes(l: number, t: number): void; ok(): void; fail(): void };

function rig(plans: Record<string, NeighbourFiles | Error>) {
  const state = { busy: false, walking: false, held: false, cut: false, now: 0, gates: [] as NeighbourGate[] };
  const jobs: Job[] = [];
  const asked: string[] = [];
  const pre = new NeighbourPreload({
    busy: () => state.busy,
    walking: () => state.walking,
    held: () => state.held,
    cut: () => state.cut,
    gates: () => state.gates,
    files: (g) => {
      asked.push(g.to);
      const p = plans[g.to];
      return p instanceof Error || !p ? Promise.reject(p ?? new Error("none")) : Promise.resolve(p);
    },
    download: (url, signal, onBytes) =>
      new Promise<void>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error("aborted")));
        jobs.push({ url, signal, bytes: onBytes, ok: resolve, fail: () => reject(new Error("404")) });
      }),
    now: () => state.now,
  });
  const live = () => jobs.filter((j) => !j.signal.aborted && !(j as { over?: boolean }).over);
  const end = async (j: Job, ok = true) => {
    (j as { over?: boolean }).over = true;
    if (ok) j.ok();
    else j.fail();
    await flush();
  };
  /** ผ่านเวลาว่างพอแล้ว เรียกทุกเฟรม n เฟรม */
  const frames = async (here: string, n = 1) => {
    for (let i = 0; i < n; i++) {
      pre.tick(here);
      state.now += NEIGHBOUR_QUIET_MS;
      await flush();
    }
  };
  return { pre, state, jobs, asked, live, end, frames };
}

const TOWN: NeighbourFiles = { arrival: ["t/a1", "t/a2", "t/a3"], rest: ["t/r1", "t/r2"] };
const BELL: NeighbourFiles = { arrival: ["b/a1"], rest: ["b/r1"] };
const GATES: NeighbourGate[] = [
  { to: "town-01", at: { x: 5500, y: 3808 } },
  { to: "bell-pines-01", at: { x: 6620, y: 904 } },
];

test("G9.88 neighbours: after 1 s quiet, 2 files at a time: the arrival files of every neighbour (nearest gate first), then the rest of the nearest neighbour only", async () => {
  const { state, jobs, asked, end, live, frames, pre } = rig({ "town-01": TOWN, "bell-pines-01": BELL });
  state.gates = GATES;
  pre.tick("meadow-01");
  assert.equal(jobs.length, 0, "ยังไม่ว่างครบ 1 วินาที");
  await frames("meadow-01", 3);
  assert.deepEqual(asked, ["town-01", "bell-pines-01"], "อ่านรายชื่อไฟล์ของทุกแมพข้างเคียง ครั้งเดียวต่อแมพ");
  assert.deepEqual(jobs.map((j) => j.url), ["t/a1", "t/a2"], "ทีละ 2 ไฟล์ ประตูใกล้ก่อน");
  for (let i = 0; i < 10; i++) {
    for (const j of live()) await end(j);
    await frames("meadow-01");
  }
  assert.deepEqual(jobs.map((j) => j.url), ["t/a1", "t/a2", "t/a3", "b/a1", "t/r1", "t/r2"], "จอแรกของทุกแมพ → ที่เหลือของแมพที่ใกล้สุด · ไม่โหลด b/r1");
  assert.equal(pre.stats().done, 6);
});

test("G9.88 neighbours: something the player needs is loading = no new file; standing still lets running files finish, walking cancels those under half in and loads them again later", async () => {
  const { state, jobs, live, frames, pre } = rig({ "town-01": TOWN });
  state.gates = [GATES[0]!];
  await frames("meadow-01", 3);
  const [a, b] = live() as [Job, Job];
  b.bytes(60, 100);
  state.busy = true;
  await frames("meadow-01", 3);
  assert.equal(live().length, 2, "ยืนอยู่: โหลดต่อ");
  assert.equal(jobs.length, 2, "ไม่เริ่มไฟล์ใหม่");
  state.walking = true;
  await frames("meadow-01");
  assert.equal(a.signal.aborted, true, "เดิน ไม่ถึงครึ่ง = ยกเลิก");
  assert.equal(b.signal.aborted, false, "เกินครึ่ง = โหลดต่อ");
  assert.equal(pre.stats().cut, 1);
  state.busy = false;
  state.walking = false;
  pre.tick("meadow-01");
  assert.equal(jobs.length, 2, "ว่างแล้วต้องว่างต่อเนื่อง 1 วินาทีก่อน");
  await frames("meadow-01", 2);
  assert.ok(jobs.slice(2).some((j) => j.url === a.url), "ไฟล์ที่ยกเลิกกลับมาโหลดใหม่");
});

test("G9.95 neighbours: a fight (cut) stops files under half even when standing; a high ping only stops new files (the preload's own bytes fill the line's queue: cutting them threw the bytes away, 1.6 MB stream-2 cut 5 times at 10 Mbit)", async () => {
  const { state, jobs, live, frames, pre } = rig({ "town-01": TOWN });
  state.gates = [GATES[0]!];
  await frames("meadow-01", 3);
  const [a, b] = live() as [Job, Job];
  a.bytes(10, 100);
  state.held = true;
  await frames("meadow-01", 3);
  assert.equal(a.signal.aborted, false, "ปิงสูง ยืนอยู่: ไฟล์ที่กำลังโหลดโหลดต่อจนจบ");
  assert.equal(b.signal.aborted, false);
  assert.equal(jobs.length, 2, "ปิงสูง: ไม่เริ่มไฟล์ใหม่");
  state.cut = true;
  await frames("meadow-01");
  assert.equal(a.signal.aborted, true, "กำลังสู้: ไม่ถึงครึ่ง = ยกเลิก");
  assert.equal(pre.stats().cut, 2);
});

test("G9.95 neighbours: the game needs the line (no calm ping yet, ping high, fighting) = no new file, and files under half in stop even when standing; resume after 1 s calm", async () => {
  const { state, jobs, live, frames, pre } = rig({ "town-01": TOWN });
  state.gates = [GATES[0]!];
  state.held = true;
  await frames("meadow-01", 3);
  assert.equal(jobs.length, 0, "ปิงยังไม่นิ่ง = ยังไม่เริ่ม");
  assert.equal(pre.stats().held, true);
  state.held = false;
  await frames("meadow-01", 3);
  const [a, b] = live() as [Job, Job];
  assert.ok(a && b, "ปิงนิ่ง 1 วินาที = เริ่ม");
  b.bytes(70, 100);
  state.held = true;
  state.cut = true;
  await frames("meadow-01");
  assert.equal(state.walking, false, "ยืนอยู่");
  assert.equal(a.signal.aborted, true, "ไม่ถึงครึ่ง = ยกเลิก ข้อความของเกมได้เน็ต");
  assert.equal(b.signal.aborted, false, "เกินครึ่ง = โหลดต่อ");
  await frames("meadow-01", 3);
  assert.equal(jobs.length, 2, "ระหว่างพัก ไม่เริ่มไฟล์ใหม่");
  state.held = false;
  state.cut = false;
  pre.tick("meadow-01");
  assert.equal(jobs.length, 2, "ต้องนิ่งต่อเนื่อง 1 วินาทีก่อน");
  await frames("meadow-01", 2);
  assert.ok(jobs.slice(2).some((j) => j.url === a.url), "ไฟล์ที่ยกเลิกกลับมาโหลดใหม่");
  assert.equal(pre.stats().held, false);
});

test("G9.95 scene: the preload hold follows the room's ping and fights (own moves and monster moves at us, not the breath heal) every frame", () => {
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.lineCalm\.ping\(this\.link\.rttMs\(\), this\.link\.rttSampleAt\?\.\(\) \?\? 0\);\s*this\.world\.setLineHeld\?\.\(this\.lineCalm\.held\(now\), this\.lineCalm\.fighting\(now\)\);/);
  assert.match(scene, /if \(e\.moveId !== NOVICE_BREATH && \(own \|\| \(e\.actorKind === "monster" && e\.targetId === this\.link\.sessionId\)\)\) this\.lineCalm\.fight\(performance\.now\(\)\);/);
  assert.match(src("art/world/world.ts"), /held: \(\) => this\.lineHeld,\s*cut: \(\) => this\.lineCut,/);
  assert.match(src("net/connection.ts"), /this\.rtt = ms;\s*this\.rttAt = performance\.now\(\);/);
});

test("G9.88 neighbours: moving to another map cancels files of other maps but lets the arrived map's files finish; a failed file or map list is not tried again; stop() cancels all", async () => {
  const { state, jobs, live, end, frames, pre } = rig({ "town-01": TOWN, "bell-pines-01": new Error("manifest 404") });
  state.gates = GATES;
  await frames("meadow-01", 3);
  const [a1, a2] = live() as [Job, Job];
  await end(a1, false);
  await frames("meadow-01");
  assert.equal(pre.stats().failed, 1);
  assert.ok(!jobs.slice(2).some((j) => j.url === "t/a1"), "ไฟล์พลาดไม่ลองซ้ำ");
  assert.deepEqual(pre.stats().maps, ["town-01@5500,3808"], "แมพที่อ่านรายชื่อไม่ได้ข้ามไป");
  pre.tick("town-01");
  assert.equal(a2.signal.aborted, false, "ไปถึงเมือง: ไฟล์ของเมืองโหลดต่อ (จอโหลดของเมืองใช้)");
  state.gates = [{ to: "meadow-01", at: { x: 5500, y: 4100 } }];
  pre.tick("bell-pines-01");
  assert.equal(a2.signal.aborted, true, "ไปแมพอื่น: ไฟล์ของเมืองยกเลิก");
  await frames("bell-pines-01", 2);
  pre.stop();
  assert.ok(jobs.every((j) => j.signal.aborted || (j as { over?: boolean }).over), "ฉากปิด: หยุดหมด");
  const n = jobs.length;
  await frames("bell-pines-01", 3);
  assert.equal(jobs.length, n);
});

/** MapArt ตั้งค่าภายในตรง ๆ: ทุ่ง 8 × 6 ชิ้น ชิ้นละ 960 × 720 */
function fakeArt(paintedInGround = false) {
  const art = Object.create(MapArt.prototype) as MapArt & Record<string, unknown>;
  const tiles = Array.from({ length: 48 }, (_, i) => ({ file: `ground/${i % 8}-${Math.floor(i / 8)}.webp`, x: (i % 8) * 960, y: Math.floor(i / 8) * 720, worldWidth: 960, worldHeight: 720 }));
  const o = (file: string, x: number, y: number) => ({ spec: { file }, left: x, top: y, right: x + 100, bottom: y + 100 });
  Object.assign(art, {
    layout: { id: "meadow-01", paintedInGround },
    base: "/art/v64/",
    planOnly: true,
    manifest: { tiles, shadow: { file: "prop-shadow.png" }, minimap: { file: "minimap.png" } },
    groundPicture: "/art/v71/map/meadow-01.webp",
    water: [], deck: [o("stump.png", 6400, 3600), o("stump.png", 100, 100)], depth: [o("tower.png", 100, 100)], actors: [],
    queue: new Map(), pending: new Map(), cache: new Map(), frameNeed: new Map(), batching: false, disposed: false,
  });
  return art as unknown as {
    filesAround(v: { x: number; y: number; width: number; height: number }): { arrival: string[]; rest: string[] };
    request(file: string): void;
    queue: Map<string, unknown>;
  };
}

test("G9.88 MapArt.filesAround: arrival = the shadow, then what is in view and within 200 px, nearest first; rest = the HUD map picture, then the rest of the map nearest first; one entry per file", () => {
  const art = fakeArt();
  const view = { x: 4652, y: 3331, width: 1697, height: 954 };
  const { arrival, rest } = art.filesAround(view);
  const path = (u: string) => u.replace(/^\/art\/v64\//, "");
  assert.equal(path(arrival[0]!), "prop-shadow.png");
  assert.deepEqual(arrival.slice(1).map(path).slice(0, 6).sort(), ["4-4", "5-4", "6-4", "4-5", "5-5", "6-5"].map((t) => `ground/${t}.webp`).sort(), "ชิ้นพื้นในจอ");
  assert.equal(path(arrival.at(-1)!), "stump.png", "ตอไม้ห่าง 51 = แถบรอบจอ (ไฟล์เดียววางสองที่ ใช้ที่ใกล้)");
  assert.equal(arrival.length, 8);
  assert.equal(rest[0], "/art/v71/map/meadow-01.webp", "ภาพแผนที่ของ HUD (ใช้หลังจอเปิด) ก่อนที่เหลือ");
  assert.deepEqual(rest.slice(1, 3).map(path).sort(), ["ground/7-4.webp", "ground/7-5.webp"], "ห่าง 371 ก่อน");
  assert.ok(rest.map(path).includes("tower.png"));
  assert.equal(new Set([...arrival, ...rest]).size, arrival.length + rest.length, "ไม่ซ้ำ");
  assert.equal(arrival.length + rest.length, 1 + 48 + 2 + 1);
  const painted = fakeArt(true).filesAround(view);
  assert.deepEqual(painted.arrival.slice(0, 2), ["/art/v64/prop-shadow.png", "/art/v71/map/meadow-01.webp"], "แมพพื้นภาพเดียว: ภาพพื้นคือของในจอ");
  const plan = fakeArt();
  plan.request("ground/0-0.webp");
  assert.equal(plan.queue.size, 0, "โหมดอ่าน manifest อย่างเดียว: ไม่ขอไฟล์ภาพ");
});

test("G9.88 world: the neighbours come from this map's open gates (nearest first, the server's arrival rule), tick after this map's own art each frame, and wait while anything the player needs is loading", () => {
  const world = src("art/world/world.ts");
  assert.match(world, /if \(!l\.to \|\| l\.to === here\.id \|\| !hasMapArt\(l\.to\)\) continue;\s*const dest = layoutFor\(l\.to\);/);
  assert.match(world, /const back = dest\.links\?\.find\(\(b\) => b\.to === here\.id\);\s*const at = back \? back\.arrive : dest\.spawn;/, "เหมือน server/src/world/links.ts arrivalPoint");
  assert.match(src("../../server/src/world/links.ts"), /const back = destination\.links\?\.find\(\(l\) => l\.to === fromMapId\);\s*const p = back \? back\.arrive : destination\.spawn;/);
  assert.match(world, /art\.update\(view\);\s*\/\/[^\n]*\n\s*if \(!NEIGHBOURS_OFF\) this\.neighbours\.tick\(this\.layout\?\.id\);/);
  assert.match(world, /private neighbourBusy\(\): boolean \{\s*if \(this\.arrivalFocus \|\| saveData\(\)\) return true;\s*if \(this\.props\?\.art\?\.lineWanted\) return true;\s*if \(sharedBitmapDecoder\(\)\.inFlight > 0\) return true;\s*if \(!windowPicturesFree\(\) \|\| linePictures\(\) > 0 \|\| windowPicturesLoading\(\)\) return true;\s*return performance\.now\(\) - lastSheetBytesAt\(\) < 1000;/);
  assert.match(world, /destroy\(\): void \{\s*this\.neighbours\.stop\(\);/);
  const art = src("art/world/map-art.ts");
  assert.match(art, /get lineWanted\(\): boolean \{\s*if \(this\.focus \|\| !this\.ready \|\| this\.picturesWanted\(\)\) return true;\s*if \(this\.layout\.paintedInGround\) return false;\s*const r = this\.rest;\s*return !r \|\| r\.left\.size > 0 \|\| r\.inflight\.size > 0;/, "ไฟล์ที่เหลือของแมพนี้มาก่อนแมพข้างเคียง");
});
