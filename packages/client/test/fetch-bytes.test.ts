// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026) อ่านเนื้อไฟล์ภาพแมพพร้อมนับไบต์ (art/world/fetch-bytes.ts)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readCounted } from "../src/art/world/fetch-bytes.ts";

const body = (sizes: number[]) => new ReadableStream<Uint8Array>({
  start(c) {
    for (const n of sizes) c.enqueue(new Uint8Array(n).fill(7));
    c.close();
  },
});

test("G9.77 known size and no compression: every chunk reports bytes so far, and the blob keeps every byte and the type", async () => {
  const seen: Array<[number, number]> = [];
  const res = new Response(body([300, 500, 200]), { headers: { "content-length": "1000", "content-type": "image/png" } });
  const blob = await readCounted(res, (l, t) => seen.push([l, t]));
  assert.deepEqual(seen, [[300, 1000], [800, 1000], [1000, 1000]]);
  assert.equal(blob.size, 1000);
  assert.equal(blob.type, "image/png");
});

test("G9.77 no Content-Length or a compressed body: read the plain way once, no byte reports", async () => {
  for (const headers of [{ "content-type": "image/webp" }, { "content-length": "40", "content-encoding": "br" }] as Record<string, string>[]) {
    let calls = 0;
    const blob = await readCounted(new Response(body([10, 30]), { headers }), () => calls++);
    assert.equal(calls, 0, JSON.stringify(headers));
    assert.equal(blob.size, 40);
  }
});

test("G9.77 the line drops mid-file: the read fails like res.blob() would (counted as a failed load, the cover asks again)", async () => {
  let ctl!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({ start(c) { ctl = c; } });
  const res = new Response(stream, { headers: { "content-length": "100" } });
  const seen: number[] = [];
  const p = readCounted(res, (l) => seen.push(l));
  ctl.enqueue(new Uint8Array(30));
  await new Promise((r) => setTimeout(r, 0));
  ctl.error(new Error("reset"));
  await assert.rejects(p);
  assert.deepEqual(seen, [30]);
});
