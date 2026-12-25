#!/usr/bin/env node
// (G18.80 รอบ 4 แชมป์) เฟรมที่ค้างบนเธรดหลักทำอะไร: อ่าน first-use.json + profile-r<run>.cpuprofile (first-use.mjs --profile)
// node tools/e2e/profile-at.mjs <โฟลเดอร์ผล> [ms ขั้นต่ำ=50]
// ทุกช่วงที่ ≥ ms ขั้นต่ำ (ตีค้าง สกิล เหตุการณ์ หน้าต่าง) และมีเฟรมยาว (loaf) → ฟังก์ชันที่กินเวลาเอง (self) และรวมลูก (total) มากสุด
// เวลาโปรไฟล์เทียบกับ performance.now ของหน้าโดยถือว่าเริ่มพร้อมกัน (ห่างกันไม่ถึง 1 ms)
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const min = Number(process.argv[3] ?? 50);
if (!dir) {
  console.error("ใช้: node tools/e2e/profile-at.mjs <โฟลเดอร์ผล> [ms]");
  process.exit(2);
}
const res = JSON.parse(fs.readFileSync(path.join(dir, "first-use.json"), "utf8"));

/** ช่วงที่ช้า: [ชื่อ, ช่วงหน้า from–to] */
function slowSpans(r) {
  const out = [];
  const add = (name, s) => {
    if (!s || !(s.worst >= min) || typeof s.fromMs !== "number") return;
    if (s.loaf) out.push([name, s.fromMs + s.loaf.at, s.fromMs + s.loaf.at + s.loaf.ms, s.loaf]);
    else if (s.worstAt !== null) out.push([name, s.fromMs + s.worstAt - s.worst, s.fromMs + s.worstAt, undefined]);
  };
  if (r.hold && !r.hold.none) add("hold", r.hold);
  for (const k of r.skills ?? []) add(`skill ${k.key} p${k.pass}`, k);
  for (const [k, e] of Object.entries(r.events ?? {})) {
    add(`${k} first`, e.first);
    add(`${k} second`, e.second);
  }
  for (const w of r.windows ?? []) add(`window ${w.key} p${w.pass}`, w);
  return out;
}

const name = (n) => `${n.callFrame.functionName || "(anon)"} ${path.basename(n.callFrame.url || "")}:${n.callFrame.lineNumber + 1}`;

for (const [i, r] of res.runs.entries()) {
  if (!r.profile) {
    console.log(`รอบ ${i + 1}: ไม่มีโปรไฟล์ (ไม่ได้ใส่ --profile)`);
    continue;
  }
  const p = JSON.parse(fs.readFileSync(path.join(dir, r.profile.file), "utf8"));
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  // เวลาของตัวอย่างแต่ละตัวเป็นเวลาหน้า
  const at = [];
  let t = p.startTime;
  for (const d of p.timeDeltas) {
    t += d;
    at.push(r.profile.fromPageMs + (t - p.startTime) / 1000);
  }
  const step = p.samples.length > 1 ? (p.endTime - p.startTime) / 1000 / p.samples.length : 0.5;
  for (const [label, from, to, loaf] of slowSpans(r)) {
    const self = new Map();
    const total = new Map();
    let n = 0;
    for (let k = 0; k < p.samples.length; k++) {
      if (at[k] < from || at[k] > to) continue;
      n++;
      const leaf = byId.get(p.samples[k]);
      self.set(name(leaf), (self.get(name(leaf)) ?? 0) + step);
      const seen = new Set();
      for (let id = p.samples[k]; id !== undefined; id = parent.get(id)) {
        const nm = name(byId.get(id));
        if (seen.has(nm)) continue;
        seen.add(nm);
        total.set(nm, (total.get(nm) ?? 0) + step);
      }
    }
    const top = (m, k) => [...m].filter(([nm]) => !/^\((root|program|idle)\)/.test(nm)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([nm, ms]) => `${ms.toFixed(0).padStart(4)} ms  ${nm}`);
    console.log(`\nรอบ ${i + 1} · ${label} · ช่วง ${Math.round(to - from)} ms${loaf ? ` (เฟรมยาว ${loaf.ms} ms วาด ${loaf.render})` : ""} · ตัวอย่าง ${n}`);
    console.log("  self:");
    for (const l of top(self, 8)) console.log("   " + l);
    console.log("  total:");
    for (const l of top(total, 12)) console.log("   " + l);
  }
}
