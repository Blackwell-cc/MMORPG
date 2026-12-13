// ชุดคนในหมู่บ้านแบบเบา V81 (art/world/npc-lite.ts) · ลูกทีม ข รอบ 9 (13 ธ.ค. 2026)
// ตรวจ: อ่าน/ตรวจ manifest · สถานะ (ชุดในเกมต้อง approved หรือเจ้าของอนุมัติผ่านบันทึกการคัด) · คณิตช่องและจุดยึด
//       เลือกชุด/ถอยไป v71 · ทางลัดตอนพัฒนา · วาดภาพคุย · ชุดที่คัดเข้าเกมจริงตรวจใน npc-lite-assets.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  fetchJson,
  hasProposal,
  LITE_PORTRAIT_CELL,
  LITE_RECORD,
  liteWorldWidth,
  loadNpcLite,
  markLitePortraitForTest,
  overrideOf,
  ownerApprovalOf,
  pairLite,
  paintLitePortrait,
  parseLiteIdle,
  parseLitePortraits,
  type PortraitCtx,
} from "../src/art/world/npc-lite.ts";
import { idleFrameAt, idleFrameRect, npcPhase, type IdleSheet } from "../src/logic/npc-idle.ts";

// ---------- ข้อมูลตัวอย่างตามรูปของ manifest V81 จริง (ช่องและจุดยึดคัดจาก art/final/npc-lite-v81/idle/manifest.json @ e502134) ----------
const V81_CELLS: Record<string, { cell: [number, number]; ww: number; wh: number; faces: "left" | "right" }> = {
  "guild-clerk": { cell: [156, 261], ww: 77.795, wh: 130.274, faces: "right" },
  smith: { cell: [165, 261], ww: 82.542, wh: 130.274, faces: "right" },
  "potion-seller": { cell: [162, 260], ww: 80.898, wh: 130.219, faces: "left" },
  "gate-guard": { cell: [171, 261], ww: 85.54, wh: 130.297, faces: "right" },
  healer: { cell: [173, 261], ww: 86.681, wh: 130.285, faces: "right" },
  merchant: { cell: [160, 260], ww: 79.759, wh: 130.23, faces: "right" },
  traveler: { cell: [154, 260], ww: 77.183, wh: 130.198, faces: "right" },
  hunter: { cell: [173, 260], ww: 86.519, wh: 130.165, faces: "right" },
};
const FRAME_MS = [400, 120, 90, 150, 180, 200, 160, 140, 130, 120, 110, 220, 260, 180, 150, 140, 130, 120, 110, 100, 240, 220, 200, 288];
const DURATION_S = FRAME_MS.reduce((a, b) => a + b, 0) / 1000;

type Json = Record<string, unknown>;
function idleManifest(status = "approved", each: (id: string, e: Json) => void = () => {}): Json {
  const cast: Record<string, Json> = {};
  for (const [id, c] of Object.entries(V81_CELLS)) {
    const e: Json = {
      id,
      status,
      file: `${id}-idle.webp`,
      cell: [...c.cell],
      anchor: [c.cell[0] / 2, c.cell[1]],
      worldWidth: c.ww,
      worldHeight: c.wh,
      columns: 6,
      frames: 24,
      frameMs: [...FRAME_MS],
      durationS: DURATION_S,
      faces: c.faces,
    };
    each(id, e);
    cast[id] = e;
  }
  return { status, cast };
}
function portraitManifest(status = "approved", each: (id: string, e: Json) => void = () => {}): Json {
  const cast: Record<string, Json> = {};
  for (const [id, c] of Object.entries(V81_CELLS)) {
    const e: Json = { id, status, file: `${id}.webp`, cell: [254, 292], anchor: [127, 292], frames: 1, columns: 1, faces: c.faces };
    each(id, e);
    cast[id] = e;
  }
  return { id: "npc-lite-v81-portraits", status, cast };
}
const okIdle = (json: unknown, allow = false) => {
  const r = parseLiteIdle(json, allow);
  assert.ok(r.ok, r.ok ? "" : r.reason);
  return r.value;
};

// ---------- อ่านและตรวจ manifest ----------

test("V81 idle manifest parses into the same IdleSheet shape the v71 drawer uses", () => {
  const idle = okIdle(idleManifest());
  assert.deepEqual(Object.keys(idle).sort(), Object.keys(V81_CELLS).sort());
  const s = idle["guild-clerk"]!;
  assert.equal(s.id, "guild-clerk");
  assert.equal(s.file, "guild-clerk-idle.webp");
  assert.deepEqual(s.cell, [156, 261]);
  assert.deepEqual(s.anchor, [78, 261]);
  assert.equal(s.columns, 6);
  assert.equal(s.frames, 24);
  assert.deepEqual(s.frameMs, FRAME_MS);
  assert.equal(s.durationS, DURATION_S);
  assert.equal(s.worldHeight, 130.274, "worldHeight เดิมก่อนคูณกล้อง");
});

test("status: the game set must be approved; proposals only through the dev override", () => {
  const proposal = idleManifest("proposal");
  const refused = parseLiteIdle(proposal);
  assert.equal(refused.ok, false);
  assert.match(refused.ok ? "" : refused.reason, /proposal/);
  const allowed = parseLiteIdle(proposal, true);
  assert.ok(allowed.ok);
  assert.equal(allowed.ok && allowed.status, "proposal");
  assert.equal(parseLiteIdle(idleManifest("approved")).ok && "approved", "approved");
  // หัว approved แต่มีคนเดียวเป็น proposal = ไม่ผ่าน
  const mixed = idleManifest("approved", (id, e) => {
    if (id === "smith") e.status = "proposal";
  });
  assert.equal(parseLiteIdle(mixed).ok, false);
  // สถานะอื่น (เช่น rejected / ไม่มี) ไม่ผ่านแม้เปิดทางลัด
  assert.equal(parseLiteIdle(idleManifest("rejected"), true).ok, false);
  assert.equal(parseLiteIdle({ cast: idleManifest().cast }, true).ok, false);
  assert.equal(parseLitePortraits(portraitManifest("proposal")).ok, false);
  assert.ok(parseLitePortraits(portraitManifest("proposal"), true).ok);
});

test("bad idle entries are refused (cell, anchor, frames, timing, file name, id)", () => {
  const broken: Array<[string, (e: Json) => void]> = [
    ["cell not integer", (e) => (e.cell = [156.5, 261])],
    ["cell zero", (e) => (e.cell = [0, 261])],
    ["anchor outside cell", (e) => (e.anchor = [200, 261])],
    ["anchor below cell", (e) => (e.anchor = [78, 262])],
    ["frameMs short", (e) => (e.frameMs = FRAME_MS.slice(1))],
    ["frameMs sum != durationS", (e) => (e.durationS = DURATION_S + 0.5)],
    ["negative frame", (e) => (e.frameMs = [-1, ...FRAME_MS.slice(1)])],
    ["no columns", (e) => delete e.columns],
    ["no worldHeight", (e) => delete e.worldHeight],
    ["path in file name", (e) => (e.file = "../v71/npc/smith-idle.png")],
    ["absolute file", (e) => (e.file = "/etc/x.webp")],
    ["not an image", (e) => (e.file = "smith.json")],
    ["id mismatch", (e) => (e.id = "healer")],
  ];
  for (const [what, mutate] of broken) {
    const m = idleManifest("approved", (id, e) => {
      if (id === "smith") mutate(e);
    });
    const r = parseLiteIdle(m);
    assert.equal(r.ok, false, what);
    assert.match(r.ok ? "" : r.reason, /smith/, what);
  }
  assert.equal(parseLiteIdle(null).ok, false);
  assert.equal(parseLiteIdle({ status: "approved", cast: {} }).ok, false);
  assert.equal(parseLiteIdle("<!doctype html>").ok, false);
});

test("portrait manifest: whole 254 × 292 pictures with a facing direction", () => {
  const r = parseLitePortraits(portraitManifest());
  assert.ok(r.ok);
  assert.deepEqual(r.ok && r.value["potion-seller"], { id: "potion-seller", file: "potion-seller.webp", faces: "left" });
  assert.equal(r.ok && r.value.smith?.faces, "right");
  for (const [what, mutate] of [
    ["small cell", (e: Json) => (e.cell = [127, 146])],
    ["sheet", (e: Json) => (e.frames = 24)],
    ["no faces", (e: Json) => delete e.faces],
    ["bad file", (e: Json) => (e.file = "a/b.webp")],
  ] as const) {
    const bad = parseLitePortraits(portraitManifest("approved", (id, e) => id === "hunter" && mutate(e)));
    assert.equal(bad.ok, false, what);
  }
});

test("idle and portrait sets must list the same people", () => {
  const idle = okIdle(idleManifest());
  const faces = parseLitePortraits(portraitManifest());
  assert.ok(faces.ok);
  assert.deepEqual(pairLite(idle, faces.value), { ok: true });
  const { hunter: _gone, ...fewer } = faces.value;
  const r = pairLite(idle, fewer);
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.reason, /hunter/);
});

// ---------- คณิตช่องและจุดยึด ----------

test("cell/anchor math: frame rects come from the new cell, the foot stays on the anchor", () => {
  const idle = okIdle(idleManifest());
  for (const [id, s] of Object.entries(idle)) {
    const [w, h] = s.cell;
    // เฟรม 0 มุมซ้ายบน · เฟรม 7 = แถว 2 คอลัมน์ 2 · เฟรม 23 = ช่องสุดท้าย (6 × 4)
    assert.deepEqual(idleFrameRect(s, 0), { sx: 0, sy: 0, sw: w, sh: h }, id);
    assert.deepEqual(idleFrameRect(s, 7), { sx: w, sy: h, sw: w, sh: h }, id);
    assert.deepEqual(idleFrameRect(s, 23), { sx: 5 * w, sy: 3 * h, sw: w, sh: h }, id);
    // map-art: k = worldHeight / ช่องสูง · ระยะเท้า ax = anchor × k · วาดกว้าง worldWidth
    const k = s.worldHeight / h;
    const ax = s.anchor[0] * k;
    const ay = s.anchor[1] * k;
    assert.ok(Math.abs(s.worldWidth - w * k) < 1e-9, `${id} วาดกว้าง = ช่อง × k (ไม่ยืดแนวนอน)`);
    assert.ok(Math.abs(ay - s.worldHeight) < 1e-9, `${id} จุดยึดที่ขอบล่าง = เท้า`);
    // พิกเซลจุดยึดในช่อง ตกที่ตำแหน่งเท้าพอดี (ทั้งไม่กลับและกลับภาพ)
    const footFromLeft = (s.anchor[0] / w) * s.worldWidth;
    assert.ok(Math.abs(footFromLeft - ax) < 1e-9, `${id} เท้าตรงจุดยึด`);
    const flippedLeft = -(s.worldWidth - ax);
    assert.ok(Math.abs(flippedLeft + (s.worldWidth - footFromLeft)) < 1e-9, `${id} กลับภาพแล้วเท้ายังตรง`);
  }
});

test("V81 keeps v71 world size: drawn height identical, width within 0.5% of the old worldWidth", () => {
  const v71 = JSON.parse(readFileSync(fileURLToPath(new URL("../public/art/v71/npc/manifest.json", import.meta.url)), "utf8")) as {
    cast: Record<string, IdleSheet>;
  };
  const idle = okIdle(idleManifest());
  for (const [id, s] of Object.entries(idle)) {
    const old = v71.cast[id]!;
    assert.ok(Math.abs(s.worldHeight - old.worldHeight) < 0.001, id);
    assert.ok(Math.abs(s.worldWidth / old.worldWidth - 1) < 0.005, `${id} ${s.worldWidth} vs ${old.worldWidth}`);
    assert.equal(liteWorldWidth(s.cell, s.worldHeight), s.worldWidth);
  }
});

test("same timing as v71: frame at any time and per-spot start offset are unchanged", () => {
  const v71 = JSON.parse(readFileSync(fileURLToPath(new URL("../public/art/v71/npc/manifest.json", import.meta.url)), "utf8")) as {
    cast: Record<string, IdleSheet>;
  };
  // ใส่จังหวะจริงของ v71 ลงชุดตัวอย่าง แล้วเทียบเฟรมทุก 37 ms ตลอด 2 รอบ ที่ 3 จุดยืน
  const idle = okIdle(
    idleManifest("approved", (id, e) => {
      e.frameMs = v71.cast[id]!.frameMs;
      e.durationS = v71.cast[id]!.durationS;
    }),
  );
  for (const [id, s] of Object.entries(idle)) {
    const old = v71.cast[id]!;
    for (const [x, y] of [
      [3390, 1290],
      [5800, 1710],
      [1200, 2400],
    ] as const) {
      const phase = npcPhase(x, y);
      for (let t = 0; t < old.durationS * 2; t += 0.037) assert.equal(idleFrameAt(t, s, phase), idleFrameAt(t, old, phase), `${id} t=${t}`);
    }
  }
});

// ---------- เลือกชุด / ถอยไป v71 ----------

function fakeGet(files: Record<string, unknown>) {
  const asked: string[] = [];
  return {
    asked,
    get: async (url: string) => {
      asked.push(url);
      return files[url];
    },
  };
}

test("loadNpcLite: game folder with an approved set → V81 (idle + portrait folders)", async () => {
  const root = "/art/v81/npc/";
  const f = fakeGet({ [`${root}idle/manifest.json`]: idleManifest(), [`${root}portraits/manifest.json`]: portraitManifest() });
  const lite = await loadNpcLite({ root, allowProposal: false }, f.get);
  assert.ok(lite);
  assert.equal(lite.idleBase, "/art/v81/npc/idle/");
  assert.equal(lite.portraitBase, "/art/v81/npc/portraits/");
  assert.equal(lite.status, "approved");
  assert.equal(lite.idle.smith?.file, "smith-idle.webp");
  assert.equal(lite.portraits["potion-seller"]?.faces, "left");
  assert.deepEqual(f.asked, [`${root}idle/manifest.json`, `${root}portraits/manifest.json`]);
});

test("loadNpcLite falls back to v71 (null) when V81 is missing, unapproved, broken or unpaired", async () => {
  const root = "/art/v81/npc/";
  const I = `${root}idle/manifest.json`;
  const P = `${root}portraits/manifest.json`;
  // ไม่มีชุด V81 (สภาพตอนนี้): ถามแค่ manifest ท่าพัก ไม่ถามภาพคุย
  const none = fakeGet({});
  assert.equal(await loadNpcLite({ root, allowProposal: false }, none.get), null);
  assert.deepEqual(none.asked, [I]);
  // ชุดข้อเสนอวางในโฟลเดอร์เกม = ไม่ใช้
  assert.equal(await loadNpcLite({ root, allowProposal: false }, fakeGet({ [I]: idleManifest("proposal"), [P]: portraitManifest("proposal") }).get), null);
  // ท่าพักมี ภาพคุยหาย / เสีย / คนไม่ครบ = ไม่ใช้ทั้งชุด (ไม่ผสม v71 กับ V81)
  assert.equal(await loadNpcLite({ root, allowProposal: false }, fakeGet({ [I]: idleManifest() }).get), null);
  assert.equal(await loadNpcLite({ root, allowProposal: false }, fakeGet({ [I]: idleManifest(), [P]: { status: "approved" } }).get), null);
  const short = portraitManifest();
  delete (short.cast as Json).traveler;
  assert.equal(await loadNpcLite({ root, allowProposal: false }, fakeGet({ [I]: idleManifest(), [P]: short }).get), null);
  // ทางลัด off = ไม่ถามอะไรเลย
  const off = fakeGet({ [I]: idleManifest(), [P]: portraitManifest() });
  assert.equal(await loadNpcLite(null, off.get), null);
  assert.deepEqual(off.asked, []);
});

test("dev override may use a proposal set from a scratch folder; status is reported as proposal", async () => {
  const root = "/@fs/D:/scratch/npc-lite-v81/";
  const f = fakeGet({ [`${root}idle/manifest.json`]: idleManifest("proposal"), [`${root}portraits/manifest.json`]: portraitManifest("proposal") });
  const info = console.info;
  console.info = () => {};
  try {
    const lite = await loadNpcLite({ root, allowProposal: true }, f.get);
    assert.ok(lite);
    assert.equal(lite.status, "proposal");
    assert.equal(lite.ownerApproval, null);
    assert.equal(lite.idleBase, `${root}idle/`);
    assert.ok(!f.asked.includes(`${root}${LITE_RECORD}`), "ทางลัดไม่อ่านบันทึกการคัด");
  } finally {
    console.info = info;
  }
});

// ---------- เจ้าของอนุมัติผ่านบันทึกการคัด (manifest ของ Codex ยังเป็น proposal) ----------

const NOTE = "2026-12-13 chat: อนุมัติ V81";
const shaOf = (set: string, id: string) => createHash("sha256").update(`${set}/${id}`).digest("hex");
const signed = (set: "idle" | "portraits", status = "proposal") =>
  (set === "idle" ? idleManifest : portraitManifest)(status, (id, e) => {
    e.sha256 = shaOf(set, id);
  });
function recordFor(idle: Json, portraits: Json, approval: unknown = { by: "owner", note: NOTE }): Json {
  const files: Json[] = [];
  for (const [set, m] of [["idle", idle], ["portraits", portraits]] as const) {
    for (const e of Object.values(m.cast as Record<string, Json>)) files.push({ path: `${set}/${String(e.file)}`, bytes: 1, sha256: e.sha256 });
  }
  return { set: "npc-lite-v81", approval, files };
}
async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const warn = console.warn;
  console.warn = () => {};
  try {
    return await run();
  } finally {
    console.warn = warn;
  }
}

test("game folder: proposal manifests + owner approval record → V81 is used and reported approved", async () => {
  const root = "/art/v81/npc/";
  const idle = signed("idle");
  const faces = signed("portraits");
  const f = fakeGet({ [`${root}idle/manifest.json`]: idle, [`${root}portraits/manifest.json`]: faces, [`${root}SOURCE.json`]: recordFor(idle, faces) });
  const lite = await loadNpcLite({ root, allowProposal: false }, f.get);
  assert.ok(lite);
  assert.equal(lite.status, "approved");
  assert.equal(lite.ownerApproval, NOTE);
  assert.equal(Object.keys(lite.idle).length, 8);
  assert.deepEqual(f.asked, [`${root}idle/manifest.json`, `${root}portraits/manifest.json`, `${root}SOURCE.json`]);
});

test("owner approval needs a matching record: missing, preview, unsigned or mismatched records fall back to v71", async () => {
  const root = "/art/v81/npc/";
  const I = `${root}idle/manifest.json`;
  const P = `${root}portraits/manifest.json`;
  const R = `${root}SOURCE.json`;
  const idle = signed("idle");
  const faces = signed("portraits");
  const load = (files: Record<string, unknown>) => quietly(() => loadNpcLite({ root, allowProposal: false }, fakeGet(files).get));
  assert.equal(await load({ [I]: idle, [P]: faces }), null, "ไม่มีบันทึก");
  assert.equal(await load({ [I]: idle, [P]: faces, [R]: recordFor(idle, faces, null) }), null, "บันทึกของชุดลอง (--preview)");
  assert.equal(await load({ [I]: idle, [P]: faces, [R]: recordFor(idle, faces, { by: "manifest", note: "x" }) }), null, "ไม่ใช่เจ้าของ");
  assert.equal(await load({ [I]: idle, [P]: faces, [R]: recordFor(idle, faces, { by: "owner", note: "  " }) }), null, "ไม่มีข้อความอนุมัติ");
  const wrong = recordFor(idle, faces);
  ((wrong.files as Json[]).find((x) => x.path === "portraits/smith.webp") as Json).sha256 = shaOf("portraits", "other");
  assert.equal(await load({ [I]: idle, [P]: faces, [R]: wrong }), null, "ภาพไม่ตรงบันทึก");
  const missing = recordFor(idle, faces);
  missing.files = (missing.files as Json[]).filter((x) => x.path !== "idle/hunter-idle.webp");
  assert.equal(await load({ [I]: idle, [P]: faces, [R]: missing }), null, "บันทึกไม่มีบางภาพ");
  const unsigned = idleManifest("proposal");
  assert.equal(await load({ [I]: unsigned, [P]: faces, [R]: recordFor(idle, faces) }), null, "manifest ไม่มี sha256");
  // เจ้าของอนุมัติยกเว้นได้แค่ proposal: สถานะอื่นยังปฏิเสธ
  const rejected = signed("idle");
  ((rejected.cast as Record<string, Json>).healer as Json).status = "rejected";
  assert.equal(await load({ [I]: rejected, [P]: faces, [R]: recordFor(rejected, faces) }), null, "สถานะ rejected");
});

test("ownerApprovalOf / hasProposal on their own", () => {
  const idle = signed("idle");
  const faces = signed("portraits");
  assert.deepEqual(ownerApprovalOf(recordFor(idle, faces), { idle, portraits: faces }), { ok: true, note: NOTE });
  assert.equal(ownerApprovalOf(undefined, { idle, portraits: faces }).ok, false);
  assert.equal(ownerApprovalOf({ approval: { by: "owner", note: NOTE } }, { idle, portraits: faces }).ok, false, "ไม่มี files");
  assert.equal(hasProposal(idleManifest()), false);
  assert.equal(hasProposal(idleManifest("proposal")), true);
  assert.equal(hasProposal(idleManifest("approved", (id, e) => id === "smith" && (e.status = "proposal"))), true, "บางคนยังเป็นข้อเสนอ");
  assert.equal(hasProposal(undefined), false);
});

test("overrideOf: dev only, same-origin paths only, query beats env, off forces v71", () => {
  assert.equal(overrideOf(false, "/x/", "/y/"), null, "build จริงไม่อ่านทางลัด");
  assert.equal(overrideOf(true, undefined, null), null);
  assert.equal(overrideOf(true, "", ""), null);
  assert.equal(overrideOf(true, "/@fs/D:/s/v81", null), "/@fs/D:/s/v81/");
  assert.equal(overrideOf(true, "/env/", "/query/"), "/query/");
  assert.equal(overrideOf(true, "/env/", "off"), "off");
  assert.equal(overrideOf(true, "off", null), "off");
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.equal(overrideOf(true, undefined, "https://evil.example/npc/"), null);
    assert.equal(overrideOf(true, undefined, "//evil.example/npc/"), null);
    assert.equal(overrideOf(true, undefined, "art/v81/"), null);
  } finally {
    console.warn = warn;
  }
});

test("fetchJson: missing file, HTML fallback page and network errors all mean 'no V81'", async () => {
  const real = globalThis.fetch;
  const reply = (body: string, status: number, type: string) => async () => new Response(body, { status, headers: { "content-type": type } });
  try {
    globalThis.fetch = reply('{"status":"approved"}', 200, "application/json");
    assert.deepEqual(await fetchJson("/a.json"), { status: "approved" });
    globalThis.fetch = reply("not found", 404, "text/plain");
    assert.equal(await fetchJson("/a.json"), undefined);
    // vite dev ตอบหน้า index.html (200) แทนไฟล์ที่ไม่มีใน public/
    globalThis.fetch = reply("<!doctype html><html></html>", 200, "text/html");
    assert.equal(await fetchJson("/a.json"), undefined);
    globalThis.fetch = reply("{broken", 200, "application/json");
    assert.equal(await fetchJson("/a.json"), undefined);
    globalThis.fetch = async () => {
      throw new TypeError("offline");
    };
    assert.equal(await fetchJson("/a.json"), undefined);
  } finally {
    globalThis.fetch = real;
  }
});

// ---------- ภาพคุย ----------

function recorder(): PortraitCtx & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    imageSmoothingEnabled: false,
    imageSmoothingQuality: "low",
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    translate: (x, y) => calls.push(`translate ${x} ${y}`),
    scale: (x, y) => calls.push(`scale ${x} ${y}`),
    drawImage: (_img, dx, dy, dw, dh) => calls.push(`draw ${dx} ${dy} ${dw} ${dh}`),
  };
}

test("V81 portrait: drawn whole on 254 × 292, flipped exactly once by actor.flip", () => {
  const [W, H] = LITE_PORTRAIT_CELL;
  const img = { width: W, height: H };
  markLitePortraitForTest(img);
  const plain = recorder();
  assert.equal(paintLitePortrait(plain, { flip: false, image: img }, W, H), true);
  assert.deepEqual(plain.calls, ["save", `draw 0 0 ${W} ${H}`, "restore"]);
  assert.equal(plain.imageSmoothingQuality, "high");
  const flipped = recorder();
  assert.equal(paintLitePortrait(flipped, { flip: true, image: img }, W, H), true);
  assert.deepEqual(flipped.calls, ["save", `translate ${W} 0`, "scale -1 1", `draw 0 0 ${W} ${H}`, "restore"]);
  assert.equal(flipped.calls.filter((c) => c.startsWith("scale")).length, 1, "กลับครั้งเดียว");
});

test("a v71 still (not a V81 file) is left to the old cut-and-place path", () => {
  const still = { width: 275, height: 474 };
  const ctx = recorder();
  assert.equal(paintLitePortrait(ctx, { flip: true, image: still }, 254, 292), false);
  assert.deepEqual(ctx.calls, [], "ไม่วาดอะไร");
});

// ---------- manifest จริงของ Codex (ถ้าเครื่องนี้มี commit e502134) ----------

const CODEX = "e502134452cd1bcc39820ed7a6190d7728af880f";
function codexJson(path: string): unknown {
  try {
    return JSON.parse(execFileSync("git", ["show", `${CODEX}:${path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    return undefined;
  }
}
const realIdle = codexJson("art/final/npc-lite-v81/idle/manifest.json");
const realFaces = codexJson("art/final/npc-lite-v81/portraits/manifest.json");

test("Codex's real V81 manifests (proposal @ e502134) parse, pair and keep v71 timing", { skip: realIdle && realFaces ? false : "ไม่มี commit e502134 ในเครื่องนี้" }, () => {
  assert.equal(parseLiteIdle(realIdle).ok, false, "ยังเป็น proposal ใช้ในเกมไม่ได้");
  const idle = okIdle(realIdle, true);
  const faces = parseLitePortraits(realFaces, true);
  assert.ok(faces.ok, faces.ok ? "" : faces.reason);
  assert.deepEqual(pairLite(idle, faces.value), { ok: true });
  assert.equal(Object.keys(idle).length, 8);
  assert.equal(faces.value["potion-seller"]?.faces, "left");
  for (const id of Object.keys(idle)) if (id !== "potion-seller") assert.equal(faces.value[id]?.faces, "right", id);
  const v71 = JSON.parse(readFileSync(fileURLToPath(new URL("../public/art/v71/npc/manifest.json", import.meta.url)), "utf8")) as {
    cast: Record<string, IdleSheet & { faces: string }>;
  };
  for (const [id, s] of Object.entries(idle)) {
    const old = v71.cast[id]!;
    assert.deepEqual(s.frameMs, old.frameMs, `${id} frameMs`);
    assert.equal(s.durationS, old.durationS, `${id} durationS`);
    assert.equal(s.worldHeight, old.worldHeight, `${id} worldHeight`);
    assert.equal(s.columns, old.columns);
    assert.equal(s.frames, old.frames);
    assert.equal(faces.value[id]?.faces, old.faces, `${id} ทิศเดียวกับแผ่น v71`);
    assert.ok(s.cell[1] >= 260 && s.cell[1] <= 261, `${id} ช่องสูง ~260`);
    assert.equal(s.anchor[0], s.cell[0] / 2, `${id} จุดยึดกลางช่อง`);
    assert.equal(s.anchor[1], s.cell[1], `${id} จุดยึดขอบล่าง`);
  }
});
