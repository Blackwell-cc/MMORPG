// (G18.119 G18.120 แชมป์ 31 ธ.ค. 2026) ชิ้นตัวอย่างใต้จอโหลดแรก: การวาดที่เคยค้างตอนเห็นครั้งแรกถูกวาดไว้ก่อน และไม่เหลือบนจอ
import "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { THIN_ACTIONS, WindowWarm, type SceneWindow } from "../src/logic/window-warm.ts";

const { FirstPaintPieces } = await import("../src/ui/first-paint-pieces.ts");
const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const read = (p: string): string => readFileSync(join(SRC, p), "utf8").replace(/\r\n/g, "\n");

test("ชิ้นตัวอย่าง: วาดสามแบบที่เคยค้าง ปิดแล้วไม่เหลือ ไม่ใช่หน้าต่าง", () => {
  const host = document.createElement("div");
  const p = new FirstPaintPieces(host);
  assert.equal(p.isOpen, false);
  p.open();
  p.open();
  assert.equal(p.isOpen, true);
  assert.equal(host.children.length, 1, "เปิดซ้ำ = ชิ้นเดียว");
  const root = host.children[0]!;
  assert.equal(root.getAttribute("aria-hidden"), "true");
  assert.equal(root.getAttribute("role"), null);
  assert.ok(root.querySelector(".quest-offer"), "อยู่ในกรอบหน้าเควส กฎ CSS จริงจึงใช้กับมัน");
  assert.ok(root.querySelector(".qo-icon") && root.querySelector(".qo-exp"));
  assert.equal(root.querySelector("button"), null);
  p.close();
  p.close();
  assert.equal(p.isOpen, false);
  assert.equal(host.children.length, 0);
  // วงไล่สีรอบวงแบบเดียวกับคูลดาวน์ของปุ่มสัมผัสและเงาไอคอนบัฟ
  const code = read("ui/first-paint-pieces.ts");
  assert.match(code, /border-radius:50%;background:conic-gradient\(#030812b8 \.4turn,transparent 0\)/);
  assert.match(read("ui/touch-controls.ts"), /\.tctl-cd\{[^}]*background:conic-gradient\(#030812b8 var\(--cd,0turn\),transparent 0\)\}/);
  assert.match(read("ui/quest-offer.css"), /\.qo-icon/);
});

test("ทุกอาชีพเตรียมชิ้นตัวอย่างพร้อมแถบลัด ไม่เพิ่มขั้น · จอโหลดโปร่ง .999", () => {
  assert.ok(THIN_ACTIONS.has("hotbar"));
  for (const cls of ["novice", "warrior", "archer", "mage", "assassin", "cleric"]) {
    let hud: string | undefined;
    const win = (): SceneWindow => { let on = false; return { open: () => { on = true; }, close: () => { on = false; }, isOpen: () => on }; };
    const pieces = new FirstPaintPieces(document.createElement("div"));
    let shown = 0;
    const bar = win();
    const hotbar = pieces.alongside({ ...bar, isOpen: () => { if (pieces.isOpen && bar.isOpen()) shown++; return bar.isOpen(); } });
    const windows = { hotbar, panel: win(), party: win(), map: win() };
    const w = new WindowWarm({
      press: (a) => { hud = hud === a ? undefined : a; },
      anyOpen: () => hud !== undefined,
      picturesReady: () => true,
      extra: () => windows,
    });
    w.plan(cls);
    for (let i = 0; i < 200; i++) w.frame(true);
    assert.deepEqual(w.log.filter((l) => l.action !== "bag" && l.action !== "skills").map((l) => l.action), ["map", "party", "panel", "hotbar"], cls);
    assert.ok(shown > 0, "ขึ้นพร้อมแถบลัด");
    assert.ok(w.log.every((l) => l.opened), cls);
    assert.equal(pieces.isOpen, false, "จบแล้วไม่เหลือบนจอ");
  }
  assert.match(read("scenes/FieldScene.ts"), /hotbar: pieces\.alongside\(\{/);
});

/** จำนวนจุดสีของไล่สีหนึ่งอัน (ข้อความในวงเล็บ) · จุดสีที่มีสองตำแหน่งนับสอง */
function stopsOf(inside: string): number {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i <= inside.length; i++) {
    const ch = inside[i];
    if (ch === "(" || ch === "{") depth++;
    else if (ch === ")" || ch === "}") depth--;
    else if (i === inside.length || (ch === "," && depth === 0)) { parts.push(inside.slice(from, i).trim()); from = i + 1; }
  }
  if (parts[0] && !/#|rgb|hsl|var\(|transparent|\$\{|^[a-z]+$/i.test(parts[0])) parts.shift();
  return parts.reduce((n, p) => n + ((p.replace(/\([^)]*\)|#[0-9a-f]+/gi, "").match(/(?<=^|\s)-?[\d.]+(px|%|deg|turn|em)?(?=\s|$)/g)?.length ?? 0) > 1 ? 2 : 1), 0);
}

test("G18.120 ไม่มีไล่สีใน CSS เกิน 8 จุดสี (Chrome ใช้ตัววาดแยก สร้างครั้งแรก 0.2–0.6 วินาที)", () => {
  assert.equal(stopsOf("to right,#fff 0 3px,transparent 4px"), 3);
  assert.equal(stopsOf("#000,#111 7%,rgba(1,2,3,.4) 20%"), 3);
  let seen = 0;
  for (const f of readdirSync(SRC, { recursive: true }) as string[]) {
    if (!/\.(css|ts|html)$/.test(f)) continue;
    const text = read(f);
    for (const m of text.matchAll(/(?:linear|radial|conic)-gradient\(/g)) {
      const start = m.index + m[0].length;
      let depth = 1;
      let end = start;
      while (depth > 0 && end < text.length) { const ch = text[end++]; if (ch === "(") depth++; else if (ch === ")") depth--; }
      const inside = text.slice(start, end - 1);
      if (inside.length > 1500) continue;
      seen++;
      assert.ok(stopsOf(inside) <= 8, `${f}: ${inside.slice(0, 120)}`);
    }
  }
  assert.ok(seen > 200, `ตรวจ ${seen} อัน`);
});
