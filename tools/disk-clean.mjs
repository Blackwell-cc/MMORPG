// (G17.57 แชมป์ 30 ธ.ค. 2026) ล้างไฟล์เก่าของเกมนี้เองเมื่อไดรฟ์ใกล้เต็ม (เจ้าของสั่ง: ไดรฟ์ไหนเหลือต่ำกว่า 15 GB ให้ลบไฟล์เก่าของเกมนี้)
//
//   node tools/disk-clean.mjs            ดูอย่างเดียว บอกว่าจะลบอะไร
//   node tools/disk-clean.mjs --go       ลบจริง เฉพาะไดรฟ์ที่เหลือต่ำกว่า --min (15) จนว่างถึง --target (25)
//
// ลบได้แค่ 3 กลุ่ม ตามลำดับนี้ และต้องเก่าเกิน 12 ชั่วโมงทุกกลุ่ม
//   1) โฟลเดอร์ upclass-* ในที่เก็บไฟล์ชั่วคราวของ Windows (ผลเทสต์)
//   2) โฟลเดอร์ผลเทสต์ในที่ที่ระบุใน ~/.upclass/disk-keep.json ช่อง outputs
//   3) สำเนารุ่นเก่าใน C:\upclass-* และ D:\upclass-wt: git worktree แบบ detached ที่อยู่บน origin/main แล้ว ไม่มีไฟล์แก้ค้าง
// ไม่ลบเด็ดขาด: โฟลเดอร์เกมที่เปิดอยู่ (~/.upclass/online-state.json) รายการ keep ในไฟล์เดียวกัน
//   โฟลเดอร์ที่มีโปรแกรมใช้อยู่ และโฟลเดอร์ที่มีเซฟหรือค่าตั้งลับ (กลุ่ม 2 และ 3)
import { execFileSync } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, statfsSync, unlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, parse, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const OLD_MS = 12 * 3_600_000;
const SECRET = /\.sqlite(-wal|-shm)?$|^account\.env$|^\.env$|^invites?\.txt$/i;
const norm = (p) => resolve(p).replaceAll("/", "\\").replace(/\\+$/, "").toLowerCase();
/** a อยู่ใน b หรือเป็นอันเดียวกัน */
export const inside = (a, b) => norm(a) === norm(b) || norm(a).startsWith(norm(b) + "\\");
/** แตะรายการห้ามไหม: เป็นอันเดียวกัน อยู่ข้างใน หรือครอบมันอยู่ */
export const touches = (p, keep) => keep.some((k) => inside(p, k) || inside(k, p));

const entries = (dir) => { try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; } };
/** เวลาแก้ล่าสุดที่เห็นในสองชั้นแรก (ไม่ตามลิงก์) */
export function newestIn(dir) {
  let newest = lstatSync(dir).mtimeMs;
  const look = (d, depth) => {
    for (const e of entries(d)) {
      if (e.name === "node_modules") continue;
      try { newest = Math.max(newest, lstatSync(join(d, e.name)).mtimeMs); } catch { continue; }
      if (depth > 1 && e.isDirectory()) look(join(d, e.name), depth - 1);
    }
  };
  look(dir, 2);
  return newest;
}
/** มีเซฟหรือค่าตั้งลับในสี่ชั้นแรกไหม */
export function secretIn(dir, depth = 4) {
  for (const e of entries(dir)) {
    if (e.name === "node_modules" || e.isSymbolicLink()) continue;
    if (e.isDirectory() ? depth > 1 && secretIn(join(dir, e.name), depth - 1) : SECRET.test(e.name)) return true;
  }
  return false;
}
/** ลบทั้งโฟลเดอร์ · junction และลิงก์ถูกลบแค่ตัวลิงก์ ไม่ตามเข้าไป */
export function removeTree(dir) {
  const st = lstatSync(dir);
  if (st.isSymbolicLink()) { try { rmdirSync(dir); } catch { unlinkSync(dir); } return; }
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory() || e.isSymbolicLink()) removeTree(p);
    else try { unlinkSync(p); } catch { chmodSync(p, 0o666); unlinkSync(p); }
  }
  rmdirSync(dir);
}
/** เปลี่ยนชื่อก่อนลบ: ถ้ามีโปรแกรมใช้อยู่ Windows ไม่ยอมให้เปลี่ยนชื่อ จึงไม่มีทางลบไปครึ่งเดียว */
export function removeIdle(dir) {
  const aside = `${dir}.ลบ`;
  try { renameSync(dir, aside); } catch { return false; }
  removeTree(aside);
  return true;
}
export const freeGb = (drive) => { const s = statfsSync(drive); return (s.bavail * s.bsize) / 1e9; };

function plan({ repo, keep, outputs, running, now = Date.now(), temp = tmpdir() }) {
  const found = [];
  const old = (p) => { try { return now - newestIn(p) > OLD_MS; } catch { return false; } };
  const add = (kind, p, extra = () => true) => {
    if (touches(p, keep) || running.includes(norm(p)) || !old(p) || !extra()) return;
    found.push({ kind, path: resolve(p) });
  };
  for (const e of entries(temp)) if (e.isDirectory() && /^upclass-/i.test(e.name)) add("เทสต์ชั่วคราว", join(temp, e.name));
  for (const o of outputs) for (const e of entries(o)) if (e.isDirectory()) add("ผลเทสต์", join(o, e.name), () => !secretIn(join(o, e.name)));
  if (repo) for (const w of oldReleases(repo)) add("รุ่นเก่า", w.path, () => !secretIn(w.path) && cleanAndMerged(w));
  return found;
}
const git = (cwd, ...a) => execFileSync("git", ["-C", cwd, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
function oldReleases(repo) {
  const blocks = git(repo, "worktree", "list", "--porcelain").split(/\r?\n\r?\n/).slice(1); // อันแรกคือคลังหลัก
  return blocks.filter((b) => /^detached$/m.test(b) && !/^(locked|prunable)/m.test(b)).map((b) => ({ path: b.match(/^worktree (.+)$/m)?.[1], head: b.match(/^HEAD (\w+)$/m)?.[1] }))
    .filter((w) => w.path && w.head && /^(c:\\upclass-|d:\\upclass-wt\\)/.test(norm(w.path)) && existsSync(w.path)); // ที่วางสำเนาของเกมนี้เท่านั้น
}
function cleanAndMerged({ path, head }) {
  try {
    git(path, "merge-base", "--is-ancestor", head, "origin/main");
    // ไฟล์ที่ git มองข้ามก็นับ: ยอมเฉพาะของที่สร้างใหม่ได้ (โมดูล ผล build บันทึก) เจออย่างอื่น เช่น ภาพต้นฉบับ = ไม่ลบ
    return git(path, "status", "--porcelain", "--ignored").split(/\r?\n/).every((l) => !l || /^\?\? .*\.log$/.test(l) || /^!! (.*\/)?(node_modules|dist|\.vite|[^/]+\.log|[^/]+\.tsbuildinfo)\/?$/.test(l));
  } catch { return false; }
}
/** โฟลเดอร์ที่ปรากฏในคำสั่งของโปรแกรมที่เปิดอยู่ */
function runningText() {
  return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process | ForEach-Object { $_.CommandLine }"], { encoding: "utf8", windowsHide: true, maxBuffer: 1 << 26 })
    .replaceAll("/", "\\").toLowerCase();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : Number(process.argv[i + 1]); };
  const go = process.argv.includes("--go"), min = arg("--min", 15), target = Math.max(arg("--target", 25), min);
  const drives = ["C:\\", "D:\\"].filter((d) => existsSync(d));
  const low = drives.filter((d) => freeGb(d) < min);
  console.log(drives.map((d) => `${d[0]} ว่าง ${freeGb(d).toFixed(1)} GB`).join(" · ") + (low.length ? ` · ต่ำกว่า ${min} GB: ${low.map((d) => d[0]).join(" ")}` : ` · เกิน ${min} GB ทุกไดรฟ์ ไม่ต้องลบ`));
  if (!low.length && go) process.exit(0);
  const home = join(homedir(), ".upclass");
  // อ่านโฟลเดอร์เกมที่เปิดอยู่ไม่ได้ = ไม่ลบอะไรเลย
  const conf = JSON.parse(readFileSync(join(home, "disk-keep.json"), "utf8"));
  // (G17.59) liveElsewhere = เกมจริงอยู่เครื่องเช่าแล้ว เครื่องนี้ไม่มีโฟลเดอร์ที่เปิดอยู่ · ไม่บอกไว้ = ต้องอ่านได้เหมือนเดิม
  const live = conf.liveElsewhere === true ? undefined : JSON.parse(readFileSync(join(home, "online-state.json"), "utf8")).folder;
  if ((!live && conf.liveElsewhere !== true) || !Array.isArray(conf.keep)) throw new Error("ไม่รู้โฟลเดอร์เกมที่เปิดอยู่หรือรายการห้ามลบ จึงไม่ลบอะไร");
  const repo = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const text = runningText();
  const all = plan({ repo, keep: [...(live ? [live] : []), repo, ...conf.keep], outputs: conf.outputs ?? [], running: [] })
    .filter((c) => !text.includes(norm(c.path)));
  const log = (s) => { console.log(s); if (go && conf.log) { mkdirSync(parse(conf.log).dir, { recursive: true }); appendFileSync(conf.log, `${new Date().toISOString()} ${s}\n`); } };
  for (const d of go ? low : drives) {
    for (const c of all.filter((c) => inside(c.path, d) || norm(c.path).startsWith(d.toLowerCase()))) {
      if (!go) { console.log(`จะลบ (${c.kind}) ${c.path}`); continue; }
      if (freeGb(d) >= target) break;
      const before = freeGb(d);
      const ok = removeIdle(c.path);
      if (ok && c.kind === "รุ่นเก่า") try { git(repo, "worktree", "remove", "--force", c.path); } catch { /* ชื่อค้างในรายการ git ไม่กินที่ */ }
      log(ok ? `ลบ (${c.kind}) ${c.path} ได้ที่คืน ${(freeGb(d) - before).toFixed(1)} GB` : `ข้าม มีโปรแกรมใช้อยู่ ${c.path}`);
    }
    if (go && freeGb(d) < min) log(`ไดรฟ์ ${d[0]} ยังเหลือ ${freeGb(d).toFixed(1)} GB ไม่มีไฟล์เก่าที่ลบเองได้แล้ว ต้องดูเอง`);
  }
}
export { plan };
