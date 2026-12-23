#!/usr/bin/env node
// (G9.84 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ลองทำสำเนา WebP แบบไม่เสียข้อมูลของ PNG ใหญ่ที่โหลดก่อนจอแรกเปิด
//
// ผล (วัด 23 ธ.ค. 2026 ในเครื่อง Chrome ในเครื่อง) · ไม่ได้ใช้ในเกม: หัวหน้าสั่งข้าม เก็บเครื่องมือนี้ไว้ไม่ให้ต้องวัดซ้ำ
//   ภาพ                                              PNG เดิม (B)   WebP ไม่เสียข้อมูล (B)   ลดลง
//   packages/client/public/art/v62/hud/icons.png       2,065,834      1,842,764               −10.8%
//   packages/client/public/art/v99g/rig.png            1,354,978      1,035,730               −23.6%
//   coord/g1-13-hair/round-05/parts/M-face.png           487,731        317,504               −34.9%
//   coord/g1-13-hair/round-05/parts/F-face.png           485,295        316,144               −34.9%
//   รวมลดราว 0.71 MB บนจอแรก (ที่ 1.6 Mbps ราว 3.5 วินาที)
//
// ทำไมไม่ใช้
//   1. ไม่เท่าต้นฉบับทุกพิกเซล: พิกเซลทึบเท่ากันหมด แต่พิกเซลโปร่งแสงต่างได้ 1 ขั้นสีเมื่อวาดลงแคนวาส 2D
//      (ตัวถอดรหัส WebP ของ Chrome คูณอัลฟาต่างจากตัวถอด PNG) · เกณฑ์ที่หัวหน้าตั้งคือต่าง 0 พิกเซล
//   2. สำเนาจะไม่มีข้อมูลที่มา C2PA ที่ฝังในภาพของ Codex และเราไม่มีสิทธิ์ลบ
//   3. ห้ามแบบเสียข้อมูล · ใช้ได้เฉพาะตัวเข้ารหัสที่มีในเครื่อง (ที่นี่ = Chrome)
//
// ต้นฉบับไม่แตะ · สำเนาไปที่ packages/client/public/art/lossless/ · ตัวเข้ารหัส = Chrome ในเครื่อง (ไม่ดาวน์โหลดอะไร)
//
//   node tools/webp-lossless.mjs encode   ทำสำเนาจากต้นฉบับ (canvas.toBlob("image/webp", 1) = แบบไม่เสียข้อมูล VP8L)
//   node tools/webp-lossless.mjs          ตรวจ (ค่าเริ่มต้น): ถอดรหัสต้นฉบับกับสำเนาใน Chrome วาดลงแคนวาส 2D ขนาดเดิม
//                                         เทียบทุกพิกเซลที่วาดได้ ต่างแม้ 1 ค่า = ไม่ผ่าน (exit 1) · สำเนาต้องเป็น VP8L ขนาดเท่าเดิม
//   รายงานเพิ่ม (ไม่ใช่เกณฑ์): ค่าดิบ RGBA ที่ต่าง (อ่านผ่าน WebGL ไม่คูณอัลฟา) และอัลฟาสูงสุดของพิกเซลที่ต่าง
//   ต้องมี Chrome (ตั้ง CHROME=<ทาง> ถ้าไม่อยู่ที่เดิม) · ห้ามพอร์ต 2567/5173/8080/8096/8097/18799
//   รากโปรเจกต์ = โฟลเดอร์แม่ของ tools/ (ตั้ง REPO=<ทาง> เพื่อชี้ที่อื่น)
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = (process.env.REPO ?? fileURLToPath(new URL("..", import.meta.url))).replace(/\\/g, "/").replace(/\/?$/, "/");
const out = "packages/client/public/art/lossless/";
/** ต้นฉบับ → สำเนา (ทางจากรากโปรเจกต์) */
export const PAIRS = [
  ["packages/client/public/art/v62/hud/icons.png", out + "v62-hud-icons.webp"],
  ["packages/client/public/art/v99g/rig.png", out + "v99g-rig.webp"],
  ["coord/g1-13-hair/round-05/parts/M-face.png", out + "g1-13-M-face.webp"],
  ["coord/g1-13-hair/round-05/parts/F-face.png", out + "g1-13-F-face.webp"],
];
const NEVER = [2567, 5173, 8080, 8096, 8097, 18799];

/** ชิ้นในไฟล์ RIFF ของ WebP: [ชื่อ, ข้อมูล] */
const chunksOf = (b) => {
  const list = [];
  for (let o = 12; o + 8 <= b.length; ) {
    const n = b.readUInt32LE(o + 4);
    list.push([b.subarray(o, o + 4).toString("latin1"), b.subarray(o + 8, o + 8 + n)]);
    o += 8 + n + (n & 1);
  }
  return list;
};
/**
 * Chrome ห่อภาพ VP8L ด้วย VP8X + ICCP (โปรไฟล์ sRGB ของแคนวาส) · ต้นฉบับ PNG ไม่มีโปรไฟล์สี เบราว์เซอร์จึงแปลงสีสำเนาแต่ไม่แปลงต้นฉบับ
 * (ปัดเศษต่างกัน 1 ค่าเป็นล้านจุด) · เก็บเฉพาะชิ้น VP8L เดิมทุกไบต์ (ไม่เข้ารหัสใหม่) เป็นไฟล์ WebP แบบง่าย
 */
const bareVp8l = (b) => {
  const list = chunksOf(b);
  const names = list.map(([id]) => id);
  if (names.some((id) => !["VP8X", "ICCP", "VP8L"].includes(id)) || names.filter((id) => id === "VP8L").length !== 1)
    throw new Error("Chrome ไม่ได้เข้ารหัสแบบไม่เสียข้อมูล: " + names.join(" "));
  const data = list.find(([id]) => id === "VP8L")[1];
  const pad = data.length & 1;
  const outBuf = Buffer.alloc(20 + data.length + pad);
  outBuf.write("RIFF", 0, "latin1");
  outBuf.writeUInt32LE(12 + data.length + pad, 4);
  outBuf.write("WEBPVP8L", 8, "latin1");
  outBuf.writeUInt32LE(data.length, 16);
  data.copy(outBuf, 20);
  return outBuf;
};
const mode = process.argv[2] === "encode" ? "encode" : "check";

const listen = (server) =>
  new Promise((res, rej) => {
    const go = () => server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      if (NEVER.includes(port)) server.close(go);
      else res(port);
    });
    server.once("error", rej);
    go();
  });

const server = http.createServer((req, res) => {
  const m = /^\/(orig|copy|put)\/(\d+)$/.exec(req.url ?? "");
  const pair = m && PAIRS[Number(m[2])];
  if (req.url === "/") {
    res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>webp-lossless</title>");
  } else if (pair && m[1] === "put" && req.method === "POST" && mode === "encode") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      fs.mkdirSync(path.dirname(path.join(root, pair[1])), { recursive: true });
      fs.writeFileSync(path.join(root, pair[1]), bareVp8l(Buffer.concat(chunks)));
      res.writeHead(204).end();
    });
  } else if (pair && m[1] !== "put") {
    const file = path.join(root, m[1] === "orig" ? pair[0] : pair[1]);
    if (!fs.existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": m[1] === "orig" ? "image/png" : "image/webp", "cache-control": "no-store" }).end(fs.readFileSync(file));
  } else res.writeHead(404).end();
});
const port = await listen(server);

const chrome = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error("ไม่พบ Chrome ในเครื่อง");
// เลขว่างสำหรับ Chrome: เปิดแล้วปิดทันที ให้ Chrome ใช้ต่อ
const probe = http.createServer();
const dbg = await listen(probe);
await new Promise((r) => probe.close(r));
const profile = fs.mkdtempSync(path.join(process.env.TMP ?? os.tmpdir(), "webp-lossless-"));
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`, "--mute-audio", "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: "ignore" });
const done = (code) => {
  try { proc.kill(); } catch {}
  server.close();
  setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }, 800);
};

let target;
for (let i = 0; i < 80 && !target; i++) {
  await new Promise((r) => setTimeout(r, 250));
  target = await fetch(`http://127.0.0.1:${dbg}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined);
}
if (!target) { console.error("ต่อ Chrome ไม่ได้"); done(2); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const waiting = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m); waiting.delete(m.id); });
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; waiting.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
  return r.result?.result?.value;
};
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${port}/` });
await new Promise((r) => setTimeout(r, 800));

// ในหน้า: ถอดรหัสด้วย <img> (ทางเดียวกับเกม) แล้ววาดลงแคนวาส 2D ขนาดเดิม
const PAGE = `
const pic = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
const drawn = (img) => { const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0); return { c, d: x.getImageData(0, 0, c.width, c.height).data }; };
const raw = async (url) => { const b = await (await fetch(url)).blob();
  const bm = await createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const c = document.createElement("canvas"); c.width = bm.width; c.height = bm.height;
  const gl = c.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: true });
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const d = new Uint8Array(bm.width * bm.height * 4); gl.readPixels(0, 0, bm.width, bm.height, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
`;

const results = [];
for (let i = 0; i < PAIRS.length; i++) {
  const [orig, copy] = PAIRS[i];
  if (mode === "encode") {
    await evaluate(`(async () => { ${PAGE}
      const { c } = drawn(await pic("/orig/${i}"));
      const blob = await new Promise((r) => c.toBlob(r, "image/webp", 1));
      await fetch("/put/${i}", { method: "POST", body: blob }); return blob.size; })()`);
  }
  const copyPath = path.join(root, copy);
  if (!fs.existsSync(copyPath)) { results.push({ orig, copy, ok: false, why: "ไม่มีสำเนา" }); continue; }
  const head = fs.readFileSync(copyPath).subarray(0, 16);
  const chunk = head.subarray(12, 16).toString("latin1");
  const webp = head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP";
  const r = await evaluate(`(async () => { ${PAGE}
    const a = drawn(await pic("/orig/${i}")), b = drawn(await pic("/copy/${i}"));
    if (a.c.width !== b.c.width || a.c.height !== b.c.height) return { size: [a.c.width, a.c.height, b.c.width, b.c.height] };
    let diff = 0, solid = 0, clear = 0, soft = 0, maxDelta = 0;
    for (let k = 0; k < a.d.length; k += 4) {
      let px = 0;
      for (let j = 0; j < 4; j++) if (a.d[k + j] !== b.d[k + j]) { px++; maxDelta = Math.max(maxDelta, Math.abs(a.d[k + j] - b.d[k + j])); }
      if (!px) continue;
      diff += px;
      if (a.d[k + 3] === 255) solid++; else if (a.d[k + 3] === 0) clear++; else soft++;
    }
    window.__why = { solid, clear, soft, maxDelta };
    const ra = await raw("/orig/${i}"), rb = await raw("/copy/${i}");
    let rawDiff = 0, maxAlpha = 0;
    for (let k = 0; k < ra.length; k += 4) if (ra[k] !== rb[k] || ra[k + 1] !== rb[k + 1] || ra[k + 2] !== rb[k + 2] || ra[k + 3] !== rb[k + 3]) { rawDiff++; maxAlpha = Math.max(maxAlpha, ra[k + 3]); }
    return { w: a.c.width, h: a.c.height, diff, rawDiff, rawMaxAlpha: maxAlpha, why: window.__why }; })()`);
  const before = fs.statSync(path.join(root, orig)).size;
  const after = fs.statSync(copyPath).size;
  const ok = webp && chunk === "VP8L" && r.diff === 0 && !r.size;
  if (r.why && r.diff) console.log("      ต่างที่พิกเซลทึบ " + r.why.solid + " · โปร่งใส " + r.why.clear + " · โปร่งแสง " + r.why.soft + " · ต่างมากสุด " + r.why.maxDelta);
  results.push({ orig, copy, ok, chunk, w: r.w, h: r.h, drawnDiffs: r.diff, rawDiffs: r.rawDiff, rawDiffMaxAlpha: r.rawMaxAlpha, before, after, saved: before - after, ...(r.size ? { why: `ขนาดไม่เท่า ${r.size.join("×")}` } : {}) });
}
let failed = 0;
for (const x of results) {
  if (!x.ok) failed++;
  console.log(`${x.ok ? "ผ่าน" : "ไม่ผ่าน"}  ${x.orig} → ${x.copy}`);
  if (x.why) console.log(`      ${x.why}`);
  else console.log(`      ${x.w}×${x.h} ${x.chunk} · วาดแล้วต่าง ${x.drawnDiffs} ค่า · ${x.before} → ${x.after} ไบต์ (ลด ${x.saved}, ${((x.saved / x.before) * 100).toFixed(1)}%) · ค่าดิบต่าง ${x.rawDiffs} พิกเซล (อัลฟาสูงสุด ${x.rawDiffMaxAlpha})`);
}
const saved = results.reduce((s, x) => s + (x.saved ?? 0), 0);
console.log(`รวมลด ${saved} ไบต์ · ${failed ? failed + " ไฟล์ไม่ผ่าน" : "ทุกไฟล์ผ่าน"}`);
ws.close();
done(failed ? 1 : 0);
