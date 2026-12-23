// (G9.86 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพแผนที่ทั้งแมพดาวน์โหลดครั้งเดียว ใช้ร่วมระหว่างภาพรองของพื้นแมพ (MapArt) กับมินิแมป
// ที่มา: วัดที่ 1.6 Mbps (ff6a282b) town-01.webp 1.16 MB ขอ 2 ครั้ง (มินิแมปจากหน้าเกม แล้ว MapArt จากเธรดถอดรหัส)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KEEP_DONE, forgetSharedBytes, sharedBytes, sharedBytesStarted } from "../src/art/world/shared-bytes.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const TOWN = "/art/v71/map/town-01.webp";
const tick = () => new Promise((r) => setImmediate(r));

type Call = { url: string; signal: AbortSignal; answer(res?: unknown): void };
function fakeFetch() {
  const g = globalThis as { fetch?: unknown };
  const prev = g.fetch;
  const calls: Call[] = [];
  g.fetch = (url: string, init: { signal: AbortSignal }) =>
    new Promise((resolve, reject) => {
      calls.push({
        url: String(url),
        signal: init.signal,
        answer: (res = { ok: true, blob: () => Promise.resolve({ file: String(url) }) }) => resolve(res),
      });
      init.signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    });
  forgetSharedBytes();
  return {
    calls,
    restore: () => {
      forgetSharedBytes();
      g.fetch = prev;
    },
  };
}

test("G9.86 whoever asks first starts the download; the other asker gets the same bytes from it, while it loads or after it finished", async () => {
  const f = fakeFetch();
  try {
    assert.equal(sharedBytesStarted(TOWN), false);
    const minimap = sharedBytes(TOWN, new AbortController().signal);
    assert.equal(sharedBytesStarted(TOWN), true);
    const ground = sharedBytes(TOWN, new AbortController().signal, undefined, "high");
    assert.equal(f.calls.length, 1, "ไฟล์เดียวกันขอครั้งเดียว");
    f.calls[0]!.answer();
    const [a, b] = await Promise.all([minimap, ground]);
    assert.equal(a, b, "ไบต์ชุดเดียวกัน");
    const late = await sharedBytes(TOWN, new AbortController().signal); // MapArt ขอทีหลัง 10 วินาที
    assert.equal(late, a);
    assert.equal(f.calls.length, 1, "มาครบแล้ว = ไม่ดาวน์โหลดใหม่");
  } finally {
    f.restore();
  }
});

test("G9.86 one side cancelling gets its own AbortError and does not stop the download the other still waits for; the last one cancelling stops it", async () => {
  const f = fakeFetch();
  try {
    const minimap = new AbortController();
    const ground = new AbortController();
    const pm = sharedBytes(TOWN, minimap.signal);
    const pg = sharedBytes(TOWN, ground.signal);
    ground.abort(); // MapArt ตัดไฟล์ / ย้ายแมพ
    await assert.rejects(pg, { name: "AbortError" });
    assert.equal(f.calls[0]!.signal.aborted, false, "มินิแมปยังรอ: ดาวน์โหลดต่อ");
    f.calls[0]!.answer();
    assert.deepEqual(await pm, { file: TOWN });
    // ทั้งสองทางยกเลิก (จอเปลี่ยนแมพขึ้น)
    const m2 = new AbortController();
    const g2 = new AbortController();
    const url = "/art/v71/map/meadow-01.webp";
    const a = sharedBytes(url, m2.signal);
    const b = sharedBytes(url, g2.signal);
    m2.abort();
    assert.equal(f.calls[1]!.signal.aborted, false);
    g2.abort();
    assert.equal(f.calls[1]!.signal.aborted, true, "ไม่มีใครรอแล้ว = หยุดดาวน์โหลด");
    await assert.rejects(a, { name: "AbortError" });
    await assert.rejects(b, { name: "AbortError" });
    assert.equal(sharedBytesStarted(url), false);
    const again = sharedBytes(url, new AbortController().signal);
    assert.equal(f.calls.length, 3, "ขอใหม่หลังยกเลิก = ดาวน์โหลดใหม่");
    f.calls[2]!.answer();
    await again;
    // ยกเลิกหลังได้ไฟล์แล้ว = ไม่มีผล
    const done = new AbortController();
    await sharedBytes(url, done.signal);
    done.abort();
    assert.equal(sharedBytesStarted(url), true);
    // ยกเลิกไว้ก่อนขอ = ไม่เริ่ม
    const before = new AbortController();
    before.abort();
    await assert.rejects(sharedBytes("/art/v71/map/forest-01.webp", before.signal), { name: "AbortError" });
    assert.equal(f.calls.length, 3);
  } finally {
    f.restore();
  }
});

test("G9.86 a failed download fails every asker and the next ask downloads again; finished files kept are the last KEEP_DONE", async () => {
  const f = fakeFetch();
  try {
    const a = sharedBytes(TOWN, new AbortController().signal);
    const b = sharedBytes(TOWN, new AbortController().signal);
    f.calls[0]!.answer({ ok: false, status: 503 });
    await assert.rejects(a, /503/);
    await assert.rejects(b, /503/);
    assert.equal(sharedBytesStarted(TOWN), false);
    void sharedBytes(TOWN, new AbortController().signal);
    assert.equal(f.calls.length, 2);
    f.calls[1]!.answer();
    await tick();
    assert.equal(KEEP_DONE, 2);
    for (const id of ["meadow-01", "forest-01"]) {
      const p = sharedBytes(`/art/v71/map/${id}.webp`, new AbortController().signal);
      f.calls[f.calls.length - 1]!.answer();
      await p;
      await tick();
    }
    assert.equal(sharedBytesStarted(TOWN), false, "เก่าสุดออก");
    assert.equal(sharedBytesStarted("/art/v71/map/meadow-01.webp"), true);
    assert.equal(sharedBytesStarted("/art/v71/map/forest-01.webp"), true);
  } finally {
    f.restore();
  }
});

test("G9.86 bytes arriving reach every asker still waiting (MapArt's progress for the map-change screen)", async () => {
  const f = fakeFetch();
  try {
    const heard: string[] = [];
    const p = sharedBytes(TOWN, new AbortController().signal, (l, t) => heard.push(`a ${l}/${t}`));
    const q = sharedBytes(TOWN, new AbortController().signal, (l, t) => heard.push(`b ${l}/${t}`));
    f.calls[0]!.answer(new Response(new Uint8Array([1, 2, 3, 4, 5, 6]), { headers: { "content-length": "6", "content-type": "image/webp" } }));
    const [a, b] = await Promise.all([p, q]);
    assert.equal(a, b);
    assert.equal(a.size, 6);
    assert.deepEqual(heard, ["a 6/6", "b 6/6"]);
  } finally {
    f.restore();
  }
});

test("G9.86 the minimap joins a download MapArt already started without waiting in the picture line, and MapArt joins the minimap's; both cancel only their own", async () => {
  const g = globalThis as { ImageBitmap?: unknown; createImageBitmap?: unknown };
  const prev = { ImageBitmap: g.ImageBitmap, createImageBitmap: g.createImageBitmap };
  class FakeBitmap {
    close(): void {}
  }
  g.ImageBitmap = FakeBitmap;
  g.createImageBitmap = () => Promise.resolve(new FakeBitmap());
  const f = fakeFetch();
  try {
    const q = "shared";
    const m = await import(`../src/art/ui/map-picture.ts?case=${q}`);
    const ground = new AbortController();
    const pg = sharedBytes(TOWN, ground.signal, undefined, "high"); // MapArt ขอภาพรองของพื้นก่อน
    m.holdMapPictures(false); // เมืองเปิด
    assert.equal(m.mapPictureBitmap("town-01"), undefined);
    assert.equal(f.calls.length, 1, "มินิแมปใช้ดาวน์โหลดเดียวกัน");
    m.holdMapPictures(true); // จอเปลี่ยนแมพ: มินิแมปยกเลิกของตัวเอง
    assert.equal(f.calls[0]!.signal.aborted, false, "MapArt ยังรอ: ดาวน์โหลดต่อ");
    f.calls[0]!.answer();
    assert.ok(await pg);
    ground.abort();
    m.holdMapPictures(false);
    m.mapPictureBitmap("town-01");
    await tick();
    await tick();
    assert.equal(f.calls.length, 1, "มาครบแล้ว: มินิแมปขอใหม่ใช้ไบต์เดิม");
    assert.ok(m.mapPictureBitmap("town-01") instanceof FakeBitmap);
    // มินิแมปขอก่อน (ทุ่ง): MapArt ขอทีหลังใช้ไฟล์เดียวกัน
    m.mapPictureBitmap("meadow-01");
    await tick();
    assert.equal(f.calls.length, 2);
    const later = sharedBytes("/art/v71/map/meadow-01.webp", new AbortController().signal);
    assert.equal(f.calls.length, 2);
    f.calls[1]!.answer();
    assert.ok(await later);
  } finally {
    f.restore();
    Object.assign(g, prev);
  }
});

test("G9.86 MapArt downloads its ground picture through the shared download when it is the map picture the minimap uses, and decodes the bytes off the main thread", () => {
  const art = src("art/world/map-art.ts");
  assert.match(art, /file === this\.groundPicture && file === mapPicture\(this\.layout\.id\)\n\s*\? await decoder\.decodeBlob\(\n\s*await sharedBytes\(url, ac\.signal, \(loaded, total\) => \{\n\s*decoder\.heard\(\);\n\s*onBytes\(loaded, total\);/);
  assert.match(art, /: await decoder\.decode\(url, opts, pri <= PRI\.minimap \? "high" : "low", ac\.signal, onBytes\);/, "ไฟล์อื่นเหมือนเดิม");
  const pic = src("art/ui/map-picture.ts");
  assert.match(pic, /\(sharedBytesStarted\(url\) \? sharedBytes\(url, ac\.signal\) : inLine\(\(\) => sharedBytes\(url, ac\.signal\), true\)\)/);
  assert.doesNotMatch(pic, /fetch\(url/, "มินิแมปไม่ดาวน์โหลดเองแล้ว");
});
