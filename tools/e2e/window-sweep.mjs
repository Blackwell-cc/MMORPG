// (G15.34 รอบ 2 · แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) เปิดหน้าต่างทุกบานที่ 3 ขนาดจอ × HUD 3 ขนาด แล้วรายงานเป็นข้อความ
//   ปัญหา (ต้องดู):
//     outside-frame      ปุ่ม กล่อง หรือข้อความที่ส่วนที่มองเห็นออกนอกกรอบหน้าต่างของมัน (เกิน 1.5 px)
//     off-screen         กรอบหน้าต่างออกนอกจอ (ชิ้นที่ล้นกรอบและล้นจอด้วยบอกไว้ใน outside-frame)
//     clickables-overlap ของที่กดได้สองชิ้นซ้อนกันเกิน 2×2 px (ไม่นับชิ้นที่ซ้อนอยู่ในอีกชิ้น) · ข้ามกรอบในหน้าต่างเดียวกันด้วย
//     clickable-blocked  กลางปุ่มมีของอื่นบัง (กดไม่ได้) เช่น HUD ทับปุ่มของหน้าต่าง
//     text-cut           scrollWidth > clientWidth + 1 ในกล่องที่ซ่อนส่วนเกินโดยไม่มี "…"
//     text-cut-height    ข้อความสูงเกินกล่องที่ซ่อนส่วนเกิน (ไม่ใช่กล่องเลื่อน)
//     text-over-text     (--english) ตัวอักษรของสองชิ้นทับกัน · text-clipped (--english) ตัวอักษรถูกขอบของกล่องรอบนอกตัด
//     text-spills        ข้อความยาวเกินกล่องของมันแล้วไหลออกไปทับของข้าง ๆ
//   ข้อมูล (ไม่ถือเป็นปัญหา): popover-covers (กล่องลอย .d2-popover ที่เปิดอยู่บังของข้างใต้ ตั้งใจ) · text-ellipsis (ตัดด้วย … ตั้งใจ) · text-hscroll (กล่องเลื่อนแนวนอน) · decor-outside (ลวดลายไม่มีข้อความ กดไม่ได้ ยื่นนอกกรอบ)
// ภาพ: เฉพาะหน้าต่างที่มีปัญหา (กรอบชมพูรอบชิ้นที่ติด) + หน้าต่างละ 1 ภาพที่ 1920×1080 HUD 100% (ไม่มีกรอบ)
// ผล: <out>/report.txt (อ่านง่าย รวมปัญหาเดียวกันทุกขนาด) · <out>/report.json (ทุกค่า) · <out>/shots/*.png
//
// ตัวละคร 2 ชุด (เซิร์ฟเวอร์คนละโหมด รันทีละชุด · ตัวละครใหม่ชื่อขึ้นต้น ws เริ่มที่ทุ่งใบอ่อน แล้วสคริปต์เดินเข้าเมืองเอง):
//   Warrior: node --import tsx tools/e2e/test-server.mts --port 2902 --save <ไฟล์ทิ้งได้.sqlite> --playtest
//   Novice Lv 10 (หน้าเส้นทางอาชีพ ครูนาเดีย กรอบเควส 2 เควส + NEW):
//            node --import tsx tools/e2e/test-server.mts --port 2902 --save <ไฟล์ทิ้งได้.sqlite> --novice-lab --level-for ws=10 --job-level-for ws=5
//   node tools/e2e/window-sweep.mjs --client http://localhost:5301 --port 2902 --out D:/upclass-tmp/E/sweep-warrior
//     [--sizes 1366x768,1626x865,1920x1080] [--huds 50,100,110] [--only bag,skills] [--list]
//
// ไม่แตะพอร์ตของเจ้าของ เกมออนไลน์ หรือทีมอื่น (2567 5173 8080 8096 8097) · เสียงปิด (?mute=1 + --mute-audio)
// โปรไฟล์ Chrome ใหม่ทุกขนาดจอ (ลบเมื่อจบ) · ขนาด HUD เปลี่ยนแบบเดียวกับแถบเลื่อนในหน้าตั้งค่า (hud.setPercent) ระหว่างเล่น
// ที่ยังไม่ได้ตรวจในสคริปต์นี้: เมนูสมาชิกปาร์ตี้ (ต้องมีผู้เล่นสองคน: tools/e2e/party.mjs) · กระดานเควสที่ NPC (หน้าต่างเดียวกับ J)
// หน้าตายใช้ข้อความจริงของ ReviveChoice แต่สถานะ "ล้ม" ปลอมในเครื่อง (เซิร์ฟเวอร์จริงไม่มีคำสั่งฆ่าตัวเอง) · กรอบมอนสเตอร์ใช้มอนตัวจริงที่ใกล้สุด
// บรอนไม่มีหน้าคุย (คุยแล้วเปิดร้านเสมอ) · เควสเลือกอาชีพอยู่ที่ครูนาเดีย
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2902"));
const SIZES = opt("sizes", "1366x768,1626x865,1920x1080").split(",").map((s) => s.split("x").map(Number));
// (G15.51 แชมป์ 28 ธ.ค.) --mobile: จอสัมผัสจำลอง (DPR 2) หน้าเดียวหมุน/เปลี่ยนขนาดระหว่างเล่นจริง ตาม --sizes · HUD 85 (ค่าเริ่ม) · ภาพทุกบานทุกขนาด
//   เพิ่มปัญหา small-text (ตัวหนังสือที่เห็นเล็กกว่า 12 px) และ small-target (ปุ่มแตะเล็กกว่า 44 px ด้านใดด้านหนึ่ง)
const MOBILE = args.includes("--mobile");
// (G15.79) --english: หน้าเกมภาษาอังกฤษ (เปิด Vite ด้วย UPCLASS_LANG=en) ปุ่มที่หาด้วยข้อความใช้คำอังกฤษ
const ENGLISH = args.includes("--english");
const CHOOSE = ENGLISH ? "Choose this class" : "เลือกอาชีพนี้", CANCEL = ENGLISH ? "Cancel" : "ยกเลิก", CAREER = ENGLISH ? "Career path" : "เส้นทางอาชีพ";
const HUDS = MOBILE ? [85] : opt("huds", "50,100,110").split(",").map(Number);
const ONLY = opt("only", "").split(",").map((s) => s.trim()).filter(Boolean);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-window-sweep-${Date.now()}`)));
const SHOTS = path.join(OUT, "shots");
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
/** ภาพทุกบานที่ขนาดนี้และ HUD นี้ (หัวหน้าสั่ง: หน้าต่างละ 1 ภาพที่ 1920×1080) · --shot-huds 50,100,110 = ทุก HUD (G15.47 ดูรอยต่อกรอบ) · --shot-sizes 1366x768,1920x1080 = ภาพหลายขนาด */
const SHOT_ALL = { sizes: opt("shot-sizes", "1920x1080").split(","), huds: opt("shot-huds", "100").split(",").map(Number) };
/** ระยะที่ยอมให้ล้น (px CSS): ขอบมนและการปัดเศษ */
const TOL = 1.5;
const PROBLEMS = new Set([...(MOBILE ? ["small-text", "small-target"] : []), "outside-frame", "off-screen", "clickables-overlap", "clickable-blocked", "text-cut", "text-cut-height", "text-spills", ...(ENGLISH ? ["text-over-text", "text-clipped"] : [])]);

const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097]);
if (FORBIDDEN.has(GAME_PORT) || FORBIDDEN.has(Number(new URL(CLIENT).port || 80))) {
  console.error(`ห้ามใช้พอร์ต ${[...FORBIDDEN].join(" ")} (เจ้าของเล่นหรือเกมออนไลน์)`);
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);

// ---------------------------------------------------------------------------------------------
// วัดในหน้า: frameSel = กรอบของหน้าต่างนี้ (หลายกรอบได้ เช่น กระเป๋า + ตัวละคร) · คืนรายการและกรอบของแต่ละชิ้น
const MEASURE = String.raw`((frameSel, TOL, MOBILE) => {
  const W = innerWidth, H = innerHeight;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    return el.checkVisibility ? el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : true;
  };
  const label = (el) => {
    const cls = [...el.classList].slice(0, 3).map((c) => "." + c).join("");
    const data = [...el.attributes].filter((a) => a.name.startsWith("data-")).slice(0, 1).map((a) => "[" + a.name + "=" + a.value.slice(0, 16) + "]").join("");
    const t = (el.innerText || el.value || el.getAttribute("aria-label") || el.title || "").replace(/\s+/g, " ").trim().slice(0, 28);
    return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + cls + data + (t ? ' "' + t + '"' : "");
  };
  const box = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.right - r.left), h: Math.round(r.bottom - r.top) });
  const clipsX = (cs) => cs.overflowX !== "visible";
  const clipsY = (cs) => cs.overflowY !== "visible";
  /** ส่วนที่มองเห็นจริง: ตัดด้วยบรรพบุรุษที่ซ่อนส่วนเกินทุกชั้น */
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    let L = r.left, T = r.top, R = r.right, B = r.bottom;
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (!clipsX(cs) && !clipsY(cs)) continue;
      const q = p.getBoundingClientRect();
      if (clipsX(cs)) { L = Math.max(L, q.left); R = Math.min(R, q.right); }
      if (clipsY(cs)) { T = Math.max(T, q.top); B = Math.min(B, q.bottom); }
      if (R - L < 1 || B - T < 1) return null;
    }
    return { left: L, top: T, right: R, bottom: B };
  };
  const CLICK = "button,a[href],input,select,textarea,summary,[role=button],[role=tab],[onclick]";
  const clickable = (el) => {
    if (getComputedStyle(el).pointerEvents === "none") return false;
    if (el.matches(CLICK)) return !el.disabled;
    if (getComputedStyle(el).cursor !== "pointer") return false;
    const p = el.parentElement;
    return !p || getComputedStyle(p).cursor !== "pointer";
  };
  const hasText = (el) => {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
    return false;
  };
  const textBox = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "inline" || cs.display === "contents") return false;
    if (hasText(el)) return true;
    return el.children.length > 0 && [...el.children].every((c) => getComputedStyle(c).display.startsWith("inline") && c.tagName !== "IMG") && !!el.innerText?.trim();
  };
  /** กรอบรวมของตัวอักษรในชิ้นนี้ (ไม่นับข้อความในลูกที่วางแบบ absolute/fixed ซึ่งมีกล่องของตัวเอง) */
  const textRect = (el) => {
    let L = Infinity, T = Infinity, R = -Infinity, B = -Infinity;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      let skip = false;
      for (let p = n.parentElement; p && p !== el; p = p.parentElement) if (/absolute|fixed/.test(getComputedStyle(p).position)) { skip = true; break; }
      if (skip) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) {
        if (q.width < 0.5) continue;
        L = Math.min(L, q.left); T = Math.min(T, q.top); R = Math.max(R, q.right); B = Math.max(B, q.bottom);
      }
    }
    return L === Infinity ? null : { left: L, top: T, right: R, bottom: B };
  };
  const sides = (o) => Object.entries(o).filter(([, v]) => v > TOL).map(([k, v]) => k + " " + Math.round(v)).join(", ");
  const frames = [...document.querySelectorAll(frameSel)].filter(vis);
  const issues = [];
  const clicks = [];
  const out = [];
  for (const frame of frames) {
    const f = frame.getBoundingClientRect();
    const fname = label(frame).slice(0, 70);
    const items = [...frame.querySelectorAll("*")].filter(vis);
    const fOff = { left: -f.left, top: -f.top, right: f.right - W, bottom: f.bottom - H };
    if (Math.max(...Object.values(fOff)) > TOL) issues.push({ kind: "off-screen", frame: fname, el: "(กรอบหน้าต่าง)", box: box(f), detail: sides(fOff) });
    let nClick = 0;
    for (const el of items) {
      const s = shown(el);
      if (!s) continue;
      const isClick = clickable(el);
      if (isClick) { if (!clicks.some((c) => c.el === el)) clicks.push({ el, s, frame: fname }); nClick++; }
      const over = { left: f.left - s.left, top: f.top - s.top, right: s.right - f.right, bottom: s.bottom - f.bottom };
      if (Math.max(...Object.values(over)) > TOL) {
        const off = { left: -s.left, top: -s.top, right: s.right - W, bottom: s.bottom - H };
        const alsoOff = Math.max(...Object.values(off)) > TOL ? " · ออกนอกจอด้วย (" + sides(off) + ")" : "";
        const decor = !isClick && !el.innerText?.trim() && !el.matches("input,select,textarea");
        issues.push({ kind: decor ? "decor-outside" : "outside-frame", what: isClick ? "clickable" : decor ? "decor" : "text/box", frame: fname, el: label(el), box: box(s), detail: "เกินกรอบ " + sides(over) + alsoOff });
      }
      if (MOBILE) {
        const r = el.getBoundingClientRect();
        const k = el.offsetWidth > 0 ? r.width / el.offsetWidth : 1;
        if (hasText(el) && !el.closest("[aria-hidden=true]")) {
          const px = parseFloat(getComputedStyle(el).fontSize) * k;
          if (px < 11.9) issues.push({ kind: "small-text", what: "text", frame: fname, el: label(el), box: box(s), detail: "ตัวหนังสือ " + px.toFixed(1) + " px" });
        }
        if (isClick && Math.min(r.width, r.height) < 43.5) issues.push({ kind: "small-target", what: "clickable", frame: fname, el: label(el), box: box(s), detail: Math.round(r.width) + "×" + Math.round(r.height) + " px" });
      }
      if (textBox(el) && el.clientWidth > 0) {
        const cs = getComputedStyle(el);
        // scrollWidth นับลูกที่วางแบบ absolute ด้วย: ยืนยันกับตำแหน่งตัวอักษรจริงก่อนนับว่าข้อความล้น (ยกเว้น … ที่ตั้งใจตัด)
        const r = el.getBoundingClientRect(), tr = textRect(el);
        const beyondX = tr ? Math.max(r.left - tr.left, tr.right - r.right) : 0;
        const beyondY = tr ? Math.max(r.top - tr.top, tr.bottom - r.bottom) : 0;
        if (el.scrollWidth > el.clientWidth + 1) {
          const kind = !clipsX(cs) ? "text-spills" : cs.textOverflow === "ellipsis" ? "text-ellipsis" : cs.overflowX === "auto" || cs.overflowX === "scroll" ? "text-hscroll" : "text-cut";
          if (beyondX > 1 || kind === "text-ellipsis" || kind === "text-hscroll") {
            issues.push({ kind, what: "text", frame: fname, el: label(el), box: box(s), detail: "scrollWidth " + el.scrollWidth + " > clientWidth " + el.clientWidth + " · ตัวอักษรเกินกล่อง " + Math.round(beyondX) + " px" });
          }
        }
        if (clipsY(cs) && cs.overflowY !== "auto" && cs.overflowY !== "scroll" && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 1 && beyondY > 1) {
          issues.push({ kind: "text-cut-height", what: "text", frame: fname, el: label(el), box: box(s), detail: "scrollHeight " + el.scrollHeight + " > clientHeight " + el.clientHeight + " · ตัวอักษรเกินกล่อง " + Math.round(beyondY) + " px" });
        }
      }
    }
    out.push({ frame: fname, box: box(f), items: items.length, clickables: nClick });
    // (G15.79) ข้อความอังกฤษยาวกว่าไทย: หาตัวอักษรที่ทับกันจริง (ชิ้นที่ถูกบังมิดไม่นับ) และที่ถูกกล่องรอบนอกตัด
    const lines = [];
    const tw = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const el = n.parentElement;
      if (!n.textContent.trim() || !el || !vis(el) || /^(STYLE|SCRIPT|OPTION)$/.test(el.tagName)) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) {
        if (q.width < 3 || q.height < 3) continue;
        let c = { left: q.left, right: q.right, top: q.top + q.height * 0.2, bottom: q.bottom - q.height * 0.2 }, cut = 0, scrolls = false, dots = false;
        for (let p = el; p && p !== frame.parentElement; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
          const r = p.getBoundingClientRect();
          if (/auto|scroll/.test(cs.overflowX + cs.overflowY)) scrolls = true;
          if (cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none") dots = true;
          if (!scrolls && !dots) cut = Math.max(cut, c.right - r.right, r.left - c.left);
          c = { left: Math.max(c.left, r.left), right: Math.min(c.right, r.right), top: Math.max(c.top, r.top), bottom: Math.min(c.bottom, r.bottom) };
        }
        if (cut > 3) issues.push({ kind: "text-clipped", what: "text", frame: fname, el: label(el), box: box(q), detail: "ถูกตัด " + Math.round(cut) + " px" });
        if (c.right - c.left > 2 && c.bottom - c.top > 2) lines.push({ el, ...c });
      }
    }
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i], b = lines[j], w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (a.el === b.el || w < 4 || h < 3) continue;
      const top = document.elementsFromPoint(Math.max(a.left, b.left) + w / 2, Math.max(a.top, b.top) + h / 2);
      const ia = top.findIndex((e) => e === a.el || a.el.contains(e)), ib = top.findIndex((e) => e === b.el || b.el.contains(e));
      // ชิ้นบนมีพื้นทึบของตัวเอง = บังกันตั้งใจ (กล่องลอย)
      const solid = top.slice(0, Math.max(ia, ib) < 0 ? 0 : Math.max(ia, ib)).some((e) => !e.contains(a.el) !== !e.contains(b.el) && /rgb\(|, 1\)/.test(getComputedStyle(e).backgroundColor));
      if (!solid) issues.push({ kind: "text-over-text", what: "text", frame: fname, el: label(a.el) + "  ×  " + label(b.el), box: box({ left: a.left, top: a.top, right: b.right, bottom: b.bottom }), detail: "ทับกัน " + Math.round(w) + "×" + Math.round(h) + " px" });
    }
  }
  // ปุ่มทับกัน (ทุกกรอบของหน้าต่างนี้รวมกัน · ไม่นับชิ้นที่ซ้อนอยู่ในอีกชิ้น) และปุ่มที่กลางปุ่มมีของอื่นบัง
  for (let i = 0; i < clicks.length; i++) {
    const a = clicks[i];
    for (let j = i + 1; j < clicks.length; j++) {
      const b = clicks[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const L = Math.max(a.s.left, b.s.left), R = Math.min(a.s.right, b.s.right), T = Math.max(a.s.top, b.s.top), B = Math.min(a.s.bottom, b.s.bottom);
      if (R - L <= 2 || B - T <= 2) continue;
      const hit = document.elementFromPoint((L + R) / 2, (T + B) / 2);
      const top = !hit ? "ไม่มีชิ้นไหน" : a.el.contains(hit) ? "ชิ้นแรกอยู่บน" : b.el.contains(hit) ? "ชิ้นที่สองอยู่บน" : "มีของอื่นบังทั้งคู่";
      // กล่องลอยที่เปิดอยู่ (.d2-popover) บังของนอกกล่อง = ตั้งใจ: เป็นข้อมูล ไม่ใช่ปัญหา
      const pa = a.el.closest(".d2-popover"), pb = b.el.closest(".d2-popover");
      const popTop = pa !== pb && hit && ((pa && pa.contains(hit)) || (pb && pb.contains(hit)));
      issues.push({ kind: popTop ? "popover-covers" : "clickables-overlap", what: "clickable", frame: a.frame === b.frame ? a.frame : a.frame + " | " + b.frame, el: label(a.el) + "  ×  " + label(b.el), box: box({ left: L, top: T, right: R, bottom: B }), detail: "ทับกัน " + Math.round(R - L) + "×" + Math.round(B - T) + " px · " + top });
    }
    const cx = (a.s.left + a.s.right) / 2, cy = (a.s.top + a.s.bottom) / 2;
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
    const hit = document.elementFromPoint(cx, cy);
    if (hit && !a.el.contains(hit) && !hit.contains(a.el) && getComputedStyle(hit).pointerEvents !== "none") {
      const pop = hit.closest(".d2-popover");
      issues.push({ kind: pop && !pop.contains(a.el) ? "popover-covers" : "clickable-blocked", what: "clickable", frame: a.frame, el: label(a.el), box: box(a.s), detail: "กลางปุ่มโดนบังโดย " + label(hit) });
    }
  }
  return { viewport: { w: W, h: H }, frames: out, issues };
})`;

/** กรอบชมพูรอบชิ้นที่ติด (ไว้ถ่ายภาพ แล้วลบ) · ใส่ในหน้าต่าง modal ถ้ามี (top layer บังของใน body) */
const MARK = String.raw`((boxes) => {
  const layer = document.createElement("div");
  layer.id = "__sweep_marks";
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
  for (const b of boxes) {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;border:2px solid #ff2a6d;box-shadow:0 0 0 1px #fff;left:" + (b.x - 2) + "px;top:" + (b.y - 2) + "px;width:" + (b.w + 4) + "px;height:" + (b.h + 4) + "px";
    layer.appendChild(d);
  }
  (document.querySelector("dialog[open]:modal") ?? document.body).appendChild(layer);
  return boxes.length;
})`;
const UNMARK = `document.getElementById("__sweep_marks")?.remove()`;

/** รอให้หน้าต่างนิ่ง: ฟอนต์ ภาพ และแอนิเมชันเปิด (ไม่เกิน 1.5 วินาทีต่ออย่าง) แล้ว 2 เฟรม */
const SETTLE = String.raw`(async (sel) => {
  const cap = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 1500))]);
  await cap(document.fonts.ready);
  const els = [...document.querySelectorAll(sel)];
  const anims = els.flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
  await cap(Promise.all(anims.map((a) => a.finished.catch(() => {}))));
  const imgs = els.flatMap((e) => [...e.querySelectorAll("img")]).filter((i) => !i.complete);
  await cap(Promise.all(imgs.map((i) => i.decode().catch(() => {}))));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { anims: anims.length, imgs: imgs.length };
})`;

const visibleJs = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); })`;

// ---------------------------------------------------------------------------------------------
// Chrome (แบบเดียวกับ tools/e2e/first-use.mjs)
class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}, timeoutMs = 20_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }
  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }
  visible(sel) {
    return this.eval(visibleJs(sel)).catch(() => false);
  }
  /** ปุ่มบนแป้นพิมพ์จริง (code + key + windowsVirtualKeyCode: ปุ่มเมนูอ่าน e.code ปุ่ม Phaser อ่าน keyCode) */
  async press(code, vk) {
    const key = code === "Escape" ? "Escape" : code.replace(/^Key|^Digit/, "").toLowerCase();
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(50);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }
  /** คลิกกลางชิ้นแรกที่เห็นและตรง selector (และมีข้อความนี้ถ้าใส่) · คืน false ถ้าไม่เจอ */
  async clickEl(selector, text = "") {
    const at = await this.eval(`(() => { const els = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!e.checkVisibility || e.checkVisibility({ checkVisibilityCSS: true })) && (e.innerText || "").includes(${JSON.stringify(text)}); });
      const e = els[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    if (!at) return false;
    await this.click(at.x, at.y);
    return true;
  }
  async shot(file) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(file, Buffer.from(data, "base64"));
  }
}

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean).find((p) => fs.existsSync(p));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน (แบบ first-use.mjs): ยืนยันชื่อจาก ?name= ทันที */
const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch(label, w, h) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch { /* ยังไม่พร้อม */ }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  return { page, proc, debugPort, profile, exited: new Promise((r) => proc.once("exit", r)) };
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch { /* ปิดแล้ว */ }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
  await sleep(500);
  fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 120) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

// ---------------------------------------------------------------------------------------------
// เกม
const SLOT = String(Date.now()).slice(-6);
const gameUrl = (si) => `${CLIENT}/?${new URLSearchParams({ mute: "1", map: "meadow-01", slot: `ws${si}${SLOT}`, name: `ws${si}${SLOT.slice(-4)}`, port: String(GAME_PORT) })}`;
const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");
const mapId = async (page) => (await page.read("__upclass.view()"))?.mapId;

/** ปุ่มเมนู (e.code) และปุ่มของ Phaser (keyCode) */
const KEYS = { I: ["KeyI", 73], C: ["KeyC", 67], K: ["KeyK", 75], J: ["KeyJ", 74], M: ["KeyM", 77], P: ["KeyP", 80], O: ["KeyO", 79], E: ["KeyE", 69], Esc: ["Escape", 27] };
const key = (page, k) => page.press(KEYS[k][0], KEYS[k][1]);

/** กรอบของแต่ละหน้าต่าง (ที่ใช้วัด "ล้นกรอบ") */
const F = {
  v88: ".v88 .d2-panel",
  skills: ".skw .skw-frame",
  reset: ".skr-box",
  career: "dialog.wc-dialog[open] .wc-sheet",
  classChoice: ".ccw .ccw-panel",
  board: ".tboard:not(.hwin) .tboard-frame",
  offer: "dialog.quest-offer[open]",
  map: ".wmap-frame",
  party: ".pty-win .pty-stage",
  friends: ".frd-panel",
  settings: ".hwin-settings .tboard-frame",
  auto: "dialog.auto-window[open] .au-sheet",
  rail: ".ahud-rail",
  mpanel: "section.mpanel",
  death: ".frevive",
  storage: ".sta-win .sta-panel",
  shop: ".d2:not(.v88):not(.skw) .d2-panel, .d2-popover",
  talk: "section.tdlg",
};
/** ทุกอย่างที่ต้องปิดก่อนวัดบานถัดไป */
const ANY_OPEN = [F.v88, F.skills, F.reset, "dialog[open]", F.classChoice, ".tboard-frame", F.map, F.party, F.friends, F.storage, ".d2 .d2-panel", F.talk].join(", ");

async function closeAll(page) {
  for (let i = 0; i < 6 && (await page.visible(ANY_OPEN)); i++) {
    await key(page, "Esc");
    await sleep(250);
  }
  if (await page.visible(ANY_OPEN)) {
    // Esc ไม่ปิด (เช่นหน้าต่างที่ไม่ฟังปุ่ม): ปิดตรงด้วยเมธอดของหน้าต่าง
    await page.eval(`(() => { const sc = __upclass.scene, h = sc.hud;
      for (const f of [() => h.v88?.close(), () => h.skillWindow?.close(), () => sc.talk?.close(), () => sc.board?.close(), () => sc.closeShop?.(), () => sc.closeStorage?.(),
        () => __upclass.worldMap?.close(), () => sc.classPathPage?.close?.(), () => h.settingsWindow?.close?.(), () => document.querySelectorAll("dialog[open]").forEach((d) => d.close())]) { try { f(); } catch {} } })()`).catch(() => {});
    await sleep(300);
  }
  return !(await page.visible(ANY_OPEN));
}

/** ขนาด HUD แบบเดียวกับแถบเลื่อนในหน้าตั้งค่า แล้วรอให้ HUD จัดวางใหม่ */
async function setHud(page, percent) {
  await page.eval(`__upclass.scene.hud.setPercent(${percent})`);
  await waitFor(`HUD ${percent}%`, () => page.eval(`(() => { const h = __upclass.scene.hud; return h.percent === ${percent} && h.lastW > 0; })()`), 5_000, 50);
  await page.eval("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))");
}

async function learnOnce(page) {
  // เซิร์ฟเวอร์รับ "ขั้นเป้าหมาย" ไม่ใช่ +1: อ่านขั้นที่มีแล้วขอขั้นถัดไป · ตัวที่ลงไม่ได้ (เต็ม/ยังไม่ปลด) ลองตัวถัดไป
  const ranks = (await page.read("__upclass.hotbar.ranks()")) ?? {};
  // (G5.92) ทุกท่าเริ่ม 0: แทงเปิดทางเรียนได้เลย ดาบกวาดต้องมีแทงเปิดทางก่อน
  const ids = [...new Set(["warrior.thrust", "warrior.skill1", ...Object.keys(ranks)])];
  let last;
  for (const id of ids) {
    const before = await page.read("__upclass.growth().log.length");
    const sent = await page.read(`__upclass.growth().requestLearn({ ${JSON.stringify(id)}: ${(ranks[id] ?? 0) + 1} })`);
    if (!sent) return "ส่งคำขอลงแต้มไม่ได้";
    last = await waitFor("ผลลงแต้มสกิล", async () => (await page.read(`__upclass.growth().log.slice(${before})`))?.find((l) => l.kind === "skills"), 5_000).catch(() => undefined);
    if (last?.ok) return "ok";
  }
  return `ลงแต้มไม่ผ่าน ${JSON.stringify(last ?? "ไม่มีคำตอบ").slice(0, 120)}`;
}

/** เดินเข้าเมืองด้วยการนำทางของเกม (ประตูทุ่ง → เมือง) */
async function goTown(page) {
  for (let a = 0; a < 3 && (await mapId(page)) !== "town-01"; a++) {
    await page.read(`__upclass.autoWalk.startAutoWalk({ kind: "gate", mapId: "meadow-01", toMapId: "town-01" })`);
    await waitFor("ถึงเมือง", async () => (await mapId(page)) === "town-01" || !(await page.read("__upclass.autoWalk.autoWalking")), 120_000, 500).catch(() => {});
    await sleep(1500);
  }
  if ((await mapId(page)) !== "town-01") return false;
  await waitFor("จอย้ายแมพหาย", async () => (await coverUp(page)) === false, 40_000, 100);
  await sleep(1500);
  return true;
}

/** เดินไปยืนข้าง NPC (การนำทางของเกมคุยให้เองเมื่อถึง) แล้วปิดหน้าที่เปิดขึ้น */
async function walkToNpc(page, npcId) {
  const ok = await page.read(`__upclass.autoWalk.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: ${JSON.stringify(npcId)} })`);
  if (!ok) throw new Error(`นำทางไป ${npcId} ไม่ได้`);
  await sleep(500);
  await waitFor(`ถึง ${npcId}`, async () => !(await page.read("__upclass.autoWalk.autoWalking")), 90_000, 300);
  await sleep(1200);
  await closeAll(page);
}

/** คุยกับ NPC ตรง ๆ (เซิร์ฟเวอร์ตอบเป็นร้าน คลัง หรือหน้าคุย · ไกลเกิน 140 px เซิร์ฟเวอร์ไม่ตอบ) */
const interact = (page, npcId) => page.eval(`__upclass.scene.requestInteract(${JSON.stringify(npcId)}, performance.now(), true)`);

async function waitOpen(page, sel, what, ms = 4_000) {
  await waitFor(`เปิด ${what}`, () => page.visible(sel), ms, 100);
}

/** หน้าคุย: หน้าแรก → หน้าสุดท้าย (มีปุ่มทำต่อ) → การ์ดรับเควส (ถ้ามี · ไม่กดรับ) */
async function talkPages(page, measure, base, { offer = false } = {}) {
  await waitOpen(page, F.talk, `หน้าคุย ${base}`);
  await measure(base, F.talk);
  for (let i = 0; i < 10; i++) {
    if (await page.visible(F.offer)) return measure(`${base}-offer`, F.offer);
    if (!(await page.visible(F.talk))) return;
    if (await page.visible("section.tdlg .tdlg-act")) {
      // หน้าเดียวจบ = หน้าแรกคือหน้าสุดท้าย วัดไปแล้ว
      if (i > 0) await measure(`${base}-last`, F.talk);
      if (offer && (await page.clickEl("section.tdlg .tdlg-next"))) {
        await sleep(700);
        if (await page.visible(F.offer)) await measure(`${base}-offer`, F.offer);
      }
      return;
    }
    if (!(await page.clickEl("section.tdlg .tdlg-next"))) await key(page, "E");
    await sleep(350);
  }
}

/** (G5.90) หน้าเลือกอาชีพ: กดที่ภาพการ์ด → แผนผังภาพ (Mage = หน้าข้อความ) · ready = ปุ่มเลือก → ยืนยัน / ยกเลิก (ไม่กดยืนยัน) */
async function careerPages(page, measure, base, ready = false) {
  for (const job of ["warrior", "archer", "mage"]) {
    if (!(await page.clickEl(`.cp-class[data-career=${job}] .cp-face`))) throw new Error(`ไม่พบการ์ด ${job}`);
    await waitOpen(page, job === "mage" ? ".cp-detail" : ".wc-choosing .wc-map", `แผนผัง ${job}`);
    await sleep(400);
    await measure(`${base}-${job}`, F.career);
    if (!ready && job !== "mage") {
      // หน้าในของแผนผัง: สมุดสกิล (Warrior) หน้าตัวละคร (Archer) · Esc ถอยหนึ่งหน้า
      if (!(await page.clickEl(F.career + ` [data-career=${job}] button`))) throw new Error(`${job} ไม่มีปุ่มดูข้างใน`);
      await waitOpen(page, F.career + " :is(.wc-book, .ac-page)", `หน้าในของ ${job}`);
      await measure(`${base}-${job}-inside`, F.career);
      await key(page, "Esc");
      await waitOpen(page, ".wc-choosing .wc-map", `Esc กลับแผนผัง ${job}`);
    }
    if (ready) {
      if (!(await page.clickEl(F.career + " .cp-go", CHOOSE))) throw new Error(`${job} ไม่มีปุ่มเลือกอาชีพนี้`);
      await measure(`${base}-${job}-confirm`, F.career);
      if (!(await page.clickEl(F.career + " button", CANCEL))) throw new Error(`${job} ไม่มีปุ่มยกเลิก`);
    }
    if (!(await page.clickEl(F.career + " footer > button"))) throw new Error("ไม่พบปุ่มกลับ");
    await waitOpen(page, ".cp-map", "หน้าเลือก 3 อาชีพ");
  }
}

/** ร้าน: แท็บที่เปิดอยู่ → ขาย → ปุ่มเฟืองเลือกอัตโนมัติ (ถ้ามี) */
async function shopTabs(page, measure, npcId, base) {
  await interact(page, npcId);
  await waitOpen(page, ".d2 .d2-shop", `ร้าน ${npcId}`);
  await measure(base, F.shop);
  if (await page.clickEl('.d2 button.d2-tab[data-tab="sell"]')) {
    await sleep(400);
    await measure(`${base}-sell`, F.shop);
    if (await page.clickEl(".d2 .d2-gear")) {
      await sleep(400);
      if (await page.visible(".d2-popover")) await measure(`${base}-auto`, F.shop);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// หน้าต่างทั้งหมด · where: field = ทุ่ง town = เมือง · job: เฉพาะอาชีพนี้ · prep ครั้งเดียว · run(page, measure) ทุกขนาด HUD
const STEPS = [
  { id: "hud", where: "field", note: "HUD ทั้งจอ (ภาพดูด้วยตา)", run: (page, measure) => measure("hud", ".ahud") },
  { id: "rail", where: "field", note: "กรอบเควสขวา (Novice Lv 10: เควสเลือกอาชีพ + NEW + เควสหลัก + ปุ่มใต้กรอบ)",
    run: (page, measure) => measure("rail", F.rail) },
  { id: "bag", where: "field", run: async (page, measure) => { await key(page, "I"); await waitOpen(page, F.v88, "กระเป๋า"); await measure("bag", F.v88); } },
  { id: "character", where: "field", run: async (page, measure) => { await key(page, "C"); await waitOpen(page, F.v88, "หน้าตัวละคร"); await measure("character", F.v88); } },
  { id: "skills", where: "field", run: async (page, measure) => { await key(page, "K"); await waitOpen(page, F.skills, "หน้าต่างสกิล"); await measure("skills", F.skills); } },
  { id: "skill-reset", where: "field", note: "ลงแต้ม warrior.thrust ก่อน 1 ครั้ง (ปุ่มรีเซ็ตเปิดเมื่อมีแต้มคืนได้)",
    prep: (page) => learnOnce(page),
    run: async (page, measure) => {
      await key(page, "K");
      await waitOpen(page, F.skills, "หน้าต่างสกิล");
      if (!(await page.clickEl(".skw .skr-btn"))) throw new Error("ไม่พบปุ่มรีเซ็ตแต้ม (.skr-btn)");
      await waitOpen(page, F.reset, "กล่องรีเซ็ตแต้ม");
      // วัดเฉพาะกล่อง: ม่านหลังกล่องบังปุ่มของหน้าต่างสกิลโดยตั้งใจ
      await measure("skill-reset", F.reset);
    } },
  { id: "class-path", where: "field", job: "novice", note: "จากปุ่ม เส้นทางอาชีพ ในหน้าต่างสกิล (ก่อนคุยกับครูนาเดีย) + หน้ารายละเอียดอาชีพ",
    run: async (page, measure) => {
      await key(page, "K");
      await waitOpen(page, F.skills, "หน้าต่างสกิล");
      if (!(await page.clickEl(".skw .skw-nav", CAREER))) throw new Error("ไม่พบปุ่ม เส้นทางอาชีพ");
      await waitOpen(page, F.career, "หน้าเส้นทางอาชีพ");
      await measure("class-path", F.career);
      await careerPages(page, measure, "class-path");
    } },
  { id: "career", where: "field", job: "warrior", note: "ปุ่ม เส้นทางอาชีพ ในหน้าต่างสกิล Warrior",
    run: async (page, measure) => {
      await key(page, "K");
      await waitOpen(page, F.skills, "หน้าต่างสกิล");
      if (!(await page.clickEl(".skw .skw-nav", CAREER))) throw new Error("ไม่พบปุ่ม เส้นทางอาชีพ");
      await waitOpen(page, F.career, "หน้าเส้นทางอาชีพ");
      await measure("career", F.career);
    } },
  { id: "class-choice", where: "field", job: "novice", note: "หน้าเลือกอาชีพ (ClassChoiceWindow) เปิดตรงจาก novicePanel",
    run: async (page, measure) => {
      await page.eval("__upclass.scene.novicePanel?.window?.open()");
      await waitOpen(page, F.classChoice, "หน้าเลือกอาชีพ");
      await measure("class-choice", F.classChoice);
    } },
  { id: "quest", where: "field", note: "หน้าต่างเควส J + หน้ารายละเอียดเควสแรก",
    run: async (page, measure) => {
      await key(page, "J");
      await waitOpen(page, F.board, "หน้าต่างเควส");
      await measure("quest", F.board);
      if (await page.clickEl(".tboard:not(.hwin) .tboard-quest")) {
        await sleep(500);
        if (await page.visible(F.offer)) await measure("quest-detail", F.offer);
      }
    } },
  { id: "map", where: "field", run: async (page, measure) => { await key(page, "M"); await waitOpen(page, F.map, "แผนที่"); await measure("map", F.map); } },
  { id: "party", where: "field", note: "หน้าต่างปาร์ตี้ (คนเดียว) · เมนูสมาชิกต้องมีผู้เล่นสองคน: party.mjs",
    run: async (page, measure) => { await key(page, "P"); await waitOpen(page, F.party, "หน้าต่างปาร์ตี้"); await measure("party", F.party); } },
  { id: "friends", where: "field", run: async (page, measure) => { await key(page, "O"); await waitOpen(page, F.friends, "รายชื่อเพื่อน"); await measure("friends", F.friends); } },
  { id: "settings", where: "field", note: "หน้าตั้งค่าทั้ง 4 แท็บ",
    run: async (page, measure) => {
      if (!(await page.clickEl('.ahud-hit[data-menu="settings"]'))) await page.eval("__upclass.scene.hud.settingsWindow.open()");
      await waitOpen(page, F.settings, "หน้าตั้งค่า");
      for (const tab of ["screen", "sound", "controls", "gameplay"]) {
        if (!(await page.clickEl(`.set-tab[data-tab="${tab}"]`))) continue;
        await sleep(250);
        await measure(`settings-${tab}`, F.settings);
      }
    } },
  { id: "auto", where: "field", run: async (page, measure) => {
    if (!(await page.clickEl('.ahud-hit[data-hunt="settings"]'))) throw new Error('ไม่พบปุ่มเฟือง AUTO ([data-hunt="settings"])');
    await waitOpen(page, F.auto, "หน้าต่าง AUTO");
    await measure("auto", F.auto);
  } },
  { id: "monster-panel", where: "field", note: "กรอบมอนด้านบน: ตีโดน (monsterTrack.hit) มอนตัวจริงที่ใกล้สุด",
    run: async (page, measure) => {
      const id = await page.eval(`(() => { const sc = __upclass.scene; const me = sc.selfPos(); let best, d = 800;
        for (const m of __upclass.monsters()) { const k = Math.hypot(m.x - me.x, m.y - me.y); if (k < d) { d = k; best = m.id; } }
        if (best) sc.monsterTrack.hit({ targetId: best, targetKind: "monster" }, performance.now(), true); return best ?? null; })()`);
      if (!id) throw new Error("ไม่มีมอนในระยะ 800 px");
      await waitOpen(page, F.mpanel, "กรอบมอน");
      await measure("monster-panel", F.mpanel);
    } },
  { id: "death", where: "field", note: "หน้าตายแบบเลือกได้ (ข้อความจริงของ ReviveChoice · สถานะล้มปลอมในเครื่อง ไม่ส่งอะไรไปเซิร์ฟเวอร์)",
    run: async (page, measure) => {
      await page.eval(`(() => { const rc = __upclass.scene.reviveChoice; if (rc.__sweep) return; const orig = rc.frame; let fall;
        rc.__sweep = orig;
        rc.frame = function (input) { fall ??= input.serverNow - 2000; return orig.call(this, { ...input, self: { level: input.self?.level ?? 1, downAt: fall, upAt: 0, townAt: fall + 30000 } }); }; })()`);
      try {
        await waitOpen(page, `${F.death} .frevive-buttons`, "หน้าตาย");
        await measure("death", F.death);
      } finally {
        await page.eval(`(() => { const rc = __upclass.scene.reviveChoice; if (rc.__sweep) { rc.frame = rc.__sweep; delete rc.__sweep; } })()`);
      }
    } },
  // ---- ในเมือง ----
  { id: "storage", where: "town", prep: (page) => walkToNpc(page, "storage-clerk"),
    run: async (page, measure) => { await interact(page, "storage-clerk"); await waitOpen(page, F.storage, "คลัง"); await measure("storage", F.storage); } },
  { id: "shop-prim", where: "town", note: "ร้านยาพริม: แท็บแรก ขาย ปุ่มเลือกอัตโนมัติ", prep: (page) => walkToNpc(page, "potion-seller"),
    run: (page, measure) => shopTabs(page, measure, "potion-seller", "shop-prim") },
  { id: "shop-bron", where: "town", note: "ร้านบรอน: แท็บแรก ขาย ปุ่มเลือกอัตโนมัติ และแท็บตีบวก", prep: (page) => walkToNpc(page, "smith"),
    run: async (page, measure) => {
      await shopTabs(page, measure, "smith", "shop-bron");
      await closeAll(page);
      await interact(page, "smith");
      await waitOpen(page, ".d2 .d2-shop", "ร้านบรอน");
      if (!(await page.clickEl('.bron-nav [data-tab="upgrade"]'))) throw new Error("ไม่พบแท็บตีบวก");
      await sleep(500);
      await measure("refine", `${F.shop}, .forge-bag, .forge-shop`);
    } },
  { id: "shop-merchant", where: "town", note: "ร้านรับซื้อของโทบี้", prep: (page) => walkToNpc(page, "town-buyer"),
    run: (page, measure) => shopTabs(page, measure, "town-buyer", "shop-merchant") },
  { id: "talk-kai", where: "town", note: "หน้าคุยไค (เควสหลักถ้าจุดหมายอยู่ที่ไค) + การ์ดรับเควส (ไม่กดรับ)", prep: (page) => walkToNpc(page, "kai"),
    run: async (page, measure) => {
      const quest = await page.eval("(() => { const q = __upclass.scene.mainQuest; if (q?.near) { q.press(); return true; } return false; })()");
      if (!quest) await interact(page, "kai");
      await talkPages(page, measure, "talk-kai", { offer: true });
    } },
  { id: "talk-nadia", where: "town", job: "novice", note: "คุยกับครูนาเดีย → ปุ่ม ดูเส้นทางอาชีพ → หน้าเส้นทางอาชีพ (พร้อมเลือก)", prep: (page) => walkToNpc(page, "trainer"),
    run: async (page, measure) => {
      await interact(page, "trainer");
      await talkPages(page, measure, "talk-nadia");
      if (await page.clickEl("section.tdlg .tdlg-act", "เส้นทางอาชีพ")) {
        await waitOpen(page, F.career, "หน้าเส้นทางอาชีพ");
        await measure("class-path-nadia", F.career);
        await careerPages(page, measure, "class-path-nadia", true);
      }
    } },
  { id: "rail-after", where: "town", job: "novice", note: "กรอบเควสหลังคุยกับครูนาเดีย", run: (page, measure) => measure("rail-after", F.rail) },
];

// ---------------------------------------------------------------------------------------------
const results = [];
const tag = (size, hud) => `${size}@${hud}`;

/** (G15.51) เปลี่ยนขนาดจอระหว่างเล่นเหมือนหมุนมือถือ */
async function setSize(page, w, h) {
  await page.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true, screenOrientation: w > h ? { type: "landscapePrimary", angle: 90 } : { type: "portraitPrimary", angle: 0 } });
  await sleep(500);
}

async function sizeRun(si, w, h) {
  const br = await launch(`s${si}`, w, h);
  const page = br.page;
  let size = `${w}x${h}`;
  const meta = { size };
  try {
    if (MOBILE) {
      await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await setSize(page, w, h);
    }
    await page.send("Page.navigate", { url: gameUrl(si) });
    await waitFor("เข้าทุ่ง", async () => {
      const v = await page.read("__upclass.view()");
      return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 90_000, 300);
    await waitFor("จอโหลดหาย", async () => (await coverUp(page)) === false, 40_000, 100);
    await sleep(2000);
    meta.job = await page.read("__upclass.scene.growthJob ?? 'unknown'");
    meta.level = await page.read("__upclass.scene.link.state?.players?.get(__upclass.scene.link.sessionId)?.level ?? null");
    log(`${w}×${h}: ${meta.job} Lv ${meta.level}`);
    for (const step of STEPS) {
      // ฮันเตอร์ฝึกหัด (TRAINEE_JOB_ID) = Warrior ขั้นแรก ใช้หน้าต่างสกิลสาย Warrior
      if (step.job && step.job !== (meta.job === "hunter-trainee" ? "warrior" : meta.job)) continue;
      if (ONLY.length && !ONLY.includes(step.id)) continue;
      if (step.where === "town" && (await mapId(page)) !== "town-01" && !(await goTown(page))) {
        results.push({ win: step.id, size, hud: "-", job: meta.job, error: "เดินเข้าเมืองไม่สำเร็จ" });
        continue;
      }
      try {
        const note = await step.prep?.(page);
        if (note && note !== "ok") log(`  ${step.id}: ${note}`);
      } catch (e) {
        results.push({ win: step.id, size, hud: "-", job: meta.job, error: `เตรียมไม่สำเร็จ: ${e.message.slice(0, 200)}` });
        continue;
      }
      for (const [hud, sw, sh] of MOBILE ? SIZES.map(([sw, sh]) => [HUDS[0], sw, sh]) : HUDS.map((p) => [p])) {
        await closeAll(page);
        if (MOBILE) {
          size = `${sw}x${sh}`;
          await setSize(page, sw, sh);
        } else await setHud(page, hud);
        const measure = async (name, frames) => {
          await waitOpen(page, frames, name, 3_000);
          await page.eval(`${SETTLE}(${JSON.stringify(frames)})`);
          await sleep(200);
          const m = await page.eval(`${MEASURE}(${JSON.stringify(frames)}, ${TOL}, ${MOBILE})`);
          const problems = m.issues.filter((i) => PROBLEMS.has(i.kind));
          const row = { win: name, size, hud, job: meta.job, frames: m.frames, issues: m.issues, shots: [] };
          const stem = `${name}-${size}-hud${hud}`;
          if (MOBILE || (SHOT_ALL.sizes.includes(size) && SHOT_ALL.huds.includes(hud))) {
            await page.shot(path.join(SHOTS, `${stem}.png`));
            row.shots.push(`${stem}.png`);
          }
          if (problems.length > 0 && !MOBILE) {
            await page.eval(`${MARK}(${JSON.stringify(problems.map((p) => p.box))})`);
            await page.shot(path.join(SHOTS, `${stem}-flag.png`));
            await page.eval(UNMARK);
            row.shots.push(`${stem}-flag.png`);
          }
          results.push(row);
          log(`  ${name} ${tag(size, hud)}: กรอบ ${m.frames.length} · ปัญหา ${problems.length} · ข้อมูล ${m.issues.length - problems.length}`);
        };
        try {
          await step.run(page, measure);
        } catch (e) {
          results.push({ win: step.id, size, hud, job: meta.job, error: e.message.slice(0, 200) });
          log(`  ${step.id} ${tag(size, hud)}: ${e.message.slice(0, 160)}`);
        }
      }
      await closeAll(page);
      // กรอบมอนหายเองเมื่อเลิกสู้ 5 วินาที: รอก่อนบานถัดไป
      if (step.id === "monster-panel") await waitFor("กรอบมอนหาย", async () => !(await page.visible(F.mpanel)), 8_000, 250).catch(() => {});
    }
  } catch (e) {
    results.push({ win: "(ทั้งขนาด)", size, hud: "-", job: meta.job, error: e.message.slice(0, 300) });
    log(`${w}×${h}: หยุด ${e.message.slice(0, 200)} · ที่ ${await page.eval("location.href + ' · ' + document.body.innerText.slice(0, 200)").catch(() => "?")}`);
    await page.shot(path.join(SHOTS, "stopped.png")).catch(() => {});
  } finally {
    meta.pageErrors = page.errors.slice(0, 10);
    await closeChrome(br);
  }
  return meta;
}

function report(metas) {
  const lines = [];
  const ok = results.filter((r) => !r.error);
  const fails = results.filter((r) => r.error);
  lines.push(`window-sweep (G15.34 รอบ 2) · ${new Date().toISOString()} · ${CLIENT} พอร์ตเกม ${GAME_PORT}`);
  lines.push(`ขนาดจอ ${SIZES.map(([w, h]) => `${w}×${h}`).join(" ")} · HUD ${HUDS.join("/")}% · ตัวละคร ${[...new Set(metas.map((m) => `${m.job} Lv ${m.level}`))].join(", ")}`);
  lines.push(`วัด ${ok.length} ครั้ง · เปิดไม่ได้ ${fails.length} ครั้ง · ภาพใน shots/`);
  lines.push("");
  // รวมปัญหาเดียวกัน (หน้าต่าง + ชนิด + ชิ้น) ข้ามขนาดจอและ HUD
  const groups = new Map();
  for (const r of ok) for (const i of r.issues) {
    const k = `${r.win}|${i.kind}|${i.el}`;
    if (!groups.has(k)) groups.set(k, { win: r.win, kind: i.kind, el: i.el, frame: i.frame, where: [], detail: i.detail, shots: new Set() });
    const g = groups.get(k);
    g.where.push(tag(r.size, r.hud));
    for (const s of r.shots.filter((s) => s.endsWith("-flag.png"))) g.shots.add(s);
  }
  lines.push("== สรุปต่อหน้าต่าง (ขนาดจอ@HUD: ok หรือจำนวนปัญหา) ==");
  for (const win of [...new Set(ok.map((r) => r.win))]) {
    const cells = ok.filter((r) => r.win === win).map((r) => {
      const p = r.issues.filter((i) => PROBLEMS.has(i.kind)).length;
      return `${tag(r.size, r.hud)} ${p === 0 ? "ok" : `${p} ปัญหา`}`;
    });
    lines.push(`${win.padEnd(22)} ${cells.join(" · ")}`);
  }
  for (const [title, test] of [["ปัญหา (ต้องดู)", (g) => PROBLEMS.has(g.kind)], ["ข้อมูล (ไม่ถือเป็นปัญหา)", (g) => !PROBLEMS.has(g.kind)]]) {
    lines.push("");
    lines.push(`== ${title} ==`);
    const list = [...groups.values()].filter(test).sort((a, b) => a.win.localeCompare(b.win) || a.kind.localeCompare(b.kind));
    if (list.length === 0) lines.push("ไม่มี");
    for (const g of list) {
      lines.push(`- [${g.win}] ${g.kind}: ${g.el}`);
      lines.push(`    ${g.detail} · กรอบ ${g.frame}`);
      lines.push(`    เจอที่ ${g.where.length}/${ok.filter((r) => r.win === g.win).length}: ${g.where.join(" ")}${g.shots.size ? ` · ภาพ ${[...g.shots].slice(0, 3).join(" ")}` : ""}`);
    }
  }
  lines.push("");
  lines.push("== เปิดไม่ได้ / ข้าม ==");
  if (fails.length === 0) lines.push("ไม่มี");
  for (const f of fails) lines.push(`- ${f.win} ${tag(f.size, f.hud)}: ${f.error}`);
  const errs = metas.flatMap((m) => (m.pageErrors ?? []).map((e) => `${m.size}: ${e}`));
  if (errs.length) {
    lines.push("");
    lines.push("== ข้อผิดพลาดในหน้าเกม ==");
    for (const e of errs) lines.push(`- ${e}`);
  }
  lines.push("");
  lines.push("== หมายเหตุของแต่ละหน้าต่าง ==");
  for (const s of STEPS.filter((s) => s.note)) lines.push(`- ${s.id}${s.job ? ` (${s.job})` : ""}: ${s.note}`);
  return lines.join("\n");
}

async function main() {
  if (args.includes("--list")) {
    for (const s of STEPS) console.log(`${s.id.padEnd(16)} ${s.where.padEnd(6)} ${(s.job ?? "ทุกอาชีพ").padEnd(8)} ${s.note ?? ""}`);
    return;
  }
  fs.mkdirSync(SHOTS, { recursive: true });
  log(`ผลอยู่ที่ ${OUT}`);
  const metas = [];
  for (const [si, [w, h]] of (MOBILE ? SIZES.slice(0, 1) : SIZES).entries()) metas.push(await sizeRun(si, w, h));
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ client: CLIENT, sizes: SIZES, huds: HUDS, metas, results }, null, 1));
  const text = report(metas);
  fs.writeFileSync(path.join(OUT, "report.txt"), text);
  console.log(`\n${text}`);
  const problems = results.filter((r) => !r.error).reduce((n, r) => n + r.issues.filter((i) => PROBLEMS.has(i.kind)).length, 0);
  process.exitCode = problems > 0 || results.some((r) => r.error) ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
