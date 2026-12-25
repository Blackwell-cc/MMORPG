// (G18.85 แชมป์ ทีม H) ตัวฟังเสียงหน้าต่างฟังเฉพาะหน้าต่างกับกล่องที่ห่อ ไม่สแกนทั้งหน้าทุกการเปลี่ยน
// DOM จำลองเล็ก ๆ (คลังไม่มี jsdom): โหนด คุณสมบัติ ลูก และ MutationObserver ตามที่ ui-sounds ใช้
import test from "node:test";
import assert from "node:assert/strict";
import { hushWindowSounds, UiSounds, type UiSoundKind } from "../src/ui/ui-sounds.ts";

type Rec = { type: "attributes" | "childList"; target: El; attributeName?: string; addedNodes: Node[]; removedNodes: Node[] };
type Opts = { subtree?: boolean; childList?: boolean; attributes?: boolean; attributeFilter?: string[] };
type Node = El | Txt;

class Txt {
  parentElement: El | null = null;
}

class El {
  readonly attrs = new Map<string, string>();
  readonly children: Node[] = [];
  parentElement: El | null = null;
  constructor(readonly doc: Doc, readonly tagName: string) {}
  get className(): string {
    return this.attrs.get("class") ?? "";
  }
  getAttribute(n: string): string | null {
    return this.attrs.get(n) ?? null;
  }
  setAttribute(n: string, v: string): void {
    this.attrs.set(n, v);
    this.doc.mutated({ type: "attributes", target: this, attributeName: n, addedNodes: [], removedNodes: [] });
  }
  removeAttribute(n: string): void {
    if (!this.attrs.delete(n)) return;
    this.doc.mutated({ type: "attributes", target: this, attributeName: n, addedNodes: [], removedNodes: [] });
  }
  set hidden(v: boolean) {
    if (v) this.setAttribute("hidden", "");
    else this.removeAttribute("hidden");
  }
  get isConnected(): boolean {
    let n: El | null = this;
    while (n && n !== this.doc.body) n = n.parentElement;
    return n === this.doc.body;
  }
  /** ซ่อนด้วย hidden หรือคลาส closed (ตามที่หน้าต่างจริงทำ) · style ไม่ซ่อนหน้าต่าง */
  checkVisibility(): boolean {
    for (let n: El | null = this; n; n = n.parentElement) if (n.attrs.has("hidden") || n.className.split(" ").includes("closed")) return false;
    return true;
  }
  append(...nodes: Node[]): void {
    for (const n of nodes) {
      n.parentElement = this;
      this.children.push(n);
    }
    this.doc.mutated({ type: "childList", target: this, addedNodes: nodes, removedNodes: [] });
  }
  remove(): void {
    const p = this.parentElement;
    if (!p) return;
    p.children.splice(p.children.indexOf(this), 1);
    this.parentElement = null;
    this.doc.mutated({ type: "childList", target: p, addedNodes: [], removedNodes: [this] });
  }
  setText(): void {
    const old = this.children.splice(0);
    const t = new Txt();
    t.parentElement = this;
    this.children.push(t);
    this.doc.mutated({ type: "childList", target: this, addedNodes: [t], removedNodes: old });
  }
  querySelectorAll(sel: string): El[] {
    assert.equal(sel, '[role="dialog"]');
    this.doc.searches++;
    const out: El[] = [];
    const walk = (e: El) => {
      for (const c of e.children)
        if (c instanceof El) {
          this.doc.visited++;
          if (c.getAttribute("role") === "dialog") out.push(c);
          walk(c);
        }
    };
    walk(this);
    return out;
  }
  querySelector(sel: string): El | null {
    return this.querySelectorAll(sel)[0] ?? null;
  }
}

class Doc {
  readonly body: El;
  readonly observers = new Set<FakeObserver>();
  click?: (e: { target: El }) => void;
  /** งานค้นหน้าต่างที่ตัวฟังทำ: ครั้งที่ค้น และโหนดที่เดินผ่าน */
  searches = 0;
  visited = 0;
  constructor() {
    this.body = new El(this, "BODY");
  }
  el(tag: string, cls = "", parent?: El, role?: string): El {
    const e = new El(this, tag.toUpperCase());
    if (cls) e.attrs.set("class", cls);
    if (role) e.attrs.set("role", role);
    parent?.append(e);
    return e;
  }
  querySelectorAll(sel: string): El[] {
    return this.body.querySelectorAll(sel);
  }
  addEventListener(_t: string, f: (e: { target: El }) => void): void {
    this.click = f;
  }
  removeEventListener(): void {
    this.click = undefined;
  }
  mutated(r: Rec): void {
    for (const o of this.observers) o.offer(r);
  }
}

class FakeObserver {
  static doc: Doc;
  private readonly regs = new Map<El, Opts>();
  private queue: Rec[] = [];
  constructor(private readonly cb: (records: Rec[]) => void) {}
  observe(t: El, o: Opts): void {
    this.regs.set(t, o);
    FakeObserver.doc.observers.add(this);
  }
  disconnect(): void {
    this.regs.clear();
    this.queue = [];
  }
  offer(r: Rec): void {
    for (const [t, o] of this.regs) {
      let inside = t === r.target;
      if (!inside && o.subtree) for (let n = r.target.parentElement; n && !inside; n = n.parentElement) inside = n === t;
      if (!inside) continue;
      if (r.type === "attributes" ? o.attributes && (!o.attributeFilter || o.attributeFilter.includes(r.attributeName!)) : o.childList) {
        if (!this.queue.length) queueMicrotask(() => this.deliver());
        this.queue.push(r);
        return;
      }
    }
  }
  private deliver(): void {
    const q = this.queue;
    this.queue = [];
    if (q.length) this.cb(q);
  }
}

/** ตัวฟังเดิมก่อน G18.85 (คัดจาก ui-sounds.ts) ไว้เทียบงาน: ฟังทั้งหน้า รวม style · ค้นหน้าต่างในทุกโหนดที่เปลี่ยน */
function oldWatcher(doc: Doc): { flushes: number } {
  const out = { flushes: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const has = (n: Node) => n instanceof El && (n.getAttribute("role") === "dialog" || n.querySelector('[role="dialog"]') !== null);
  const touches = (r: Rec) => (r.type === "attributes" ? has(r.target) : r.addedNodes.some(has) || r.removedNodes.some(has));
  const mo = new FakeObserver((records) => {
    if (!records.some(touches) || timer) return;
    timer = setTimeout(() => {
      timer = undefined;
      out.flushes++;
      doc.querySelectorAll('[role="dialog"]').forEach((d) => d.checkVisibility());
    }, 0);
  });
  mo.observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "style", "open"] });
  return out;
}

function world() {
  const doc = new Doc();
  FakeObserver.doc = doc;
  (globalThis as { MutationObserver?: unknown }).MutationObserver = FakeObserver;
  (globalThis as { document?: unknown }).document = doc;
  const app = doc.el("div", "app", doc.body);
  const hud = doc.el("div", "ahud", app);
  const bag = doc.el("section", "d2-panel v88-bag", hud, "dialog");
  bag.hidden = true;
  const bagTab = doc.el("button", "v88-cat", bag);
  const skillWrap = doc.el("div", "skill-host", hud);
  skillWrap.hidden = true;
  doc.el("section", "skill-frame", skillWrap, "dialog");
  const talk = doc.el("section", "tdlg v71-skin", hud, "dialog");
  talk.hidden = true;
  const party = doc.el("section", "party-frame", hud, "dialog");
  const monster = doc.el("div", "mp-root", hud);
  const hpText = doc.el("span", "hp", hud);
  const bagButton = doc.el("button", "menu-btn", hud);
  for (let i = 0; i < 40; i++) doc.el("div", "deco", doc.el("div", "deco-row", hud));
  const played: UiSoundKind[] = [];
  return { doc, hud, bag, bagTab, skillWrap, talk, party, monster, hpText, bagButton, played };
}

// รอสองรอบ: ตัวฟังตั้งเวลา 0 (Node ปัดเป็น 1 ms) หลังรอบ microtask · รอ 2 ms รอบเดียวบางครั้งถึงก่อน เทสต์จึงพังแบบสุ่ม (หัวหน้าเจอ 7 ใน 12 รอบ)
const tick = () => new Promise<void>((r) => setTimeout(() => setTimeout(r, 4), 4));

test("every window sound plays exactly once on open and on close; the click that opens a window is not doubled", async () => {
  const w = world();
  const s = new UiSounds((k) => w.played.push(k), w.doc as unknown as Document);
  w.bag.hidden = false;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiOpen"], "เปิดกระเป๋า");
  w.bag.hidden = true;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiClose"], "ปิดกระเป๋า");
  w.skillWrap.hidden = false;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiOpen"], "เปิดหน้าต่างสกิลทางกล่องที่ห่อ");
  w.skillWrap.setAttribute("class", "skill-host closed");
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiClose"], "ปิดด้วยคลาส");
  w.doc.click!({ target: w.bagButton });
  w.bag.hidden = false;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiOpen"], "ปุ่มเปิดกระเป๋า: เสียงหน้าต่างอย่างเดียว");
  w.doc.click!({ target: w.bagTab });
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiTab"], "แท็บในกระเป๋า");
  w.talk.hidden = false;
  await tick();
  w.talk.hidden = true;
  await tick();
  assert.deepEqual(w.played.splice(0), [], "กล่องคุยเงียบ");
  // หน้าต่างใหม่ที่สร้างทีหลัง (ซ่อนไว้ก่อน) ก็ฟังด้วย · เอาหน้าต่างที่เปิดอยู่ออกจากหน้า = เสียงปิด
  const shop = w.doc.el("section", "shop-d2", undefined, "dialog");
  shop.hidden = true;
  w.hud.append(shop);
  await tick();
  assert.deepEqual(w.played.splice(0), [], "สร้างแบบซ่อน: ยังไม่มีเสียง");
  shop.hidden = false;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiOpen"], "ร้านที่สร้างทีหลังเปิด");
  shop.remove();
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiClose"], "เอาร้านออกจากหน้า");
  s.destroy();
});

test("hushWindowSounds(500) from the warm-up still hides window sounds, presses still click, and the first real open after it sounds", async () => {
  const w = world();
  const s = new UiSounds((k) => w.played.push(k), w.doc as unknown as Document);
  hushWindowSounds(500);
  w.bag.hidden = false;
  await tick();
  w.bag.hidden = true;
  await tick();
  assert.deepEqual(w.played.splice(0), [], "ตัวเตรียมเปิดปิดใต้จอโหลด: เงียบ");
  w.doc.click!({ target: w.bagButton });
  await tick();
  assert.deepEqual(w.played.splice(0), ["click"], "กดปุ่มระหว่างเงียบยังได้ยินคลิก");
  await new Promise((r) => setTimeout(r, 520));
  w.bag.hidden = false;
  await tick();
  assert.deepEqual(w.played.splice(0), ["uiOpen"], "เปิดจริงครั้งแรกหลังช่วงเงียบ");
  s.destroy();
});

test("a fight's worth of per-frame changes: before = page-wide searches every frame, after = nothing to search", async () => {
  /** 120 เฟรม: กรอบปาร์ตี้ (หน้าต่าง) และแผงมอนเขียน style ทุกเฟรม · ตัวเลข HP เปลี่ยนข้อความ · ปุ่มในกระเป๋าสลับคลาส */
  const frames = async (w: ReturnType<typeof world>) => {
    for (let f = 0; f < 120; f++) {
      w.party.setAttribute("style", `transform:translate(${f}px,0)`);
      w.monster.setAttribute("style", `transform:translate(${f}px,${f}px)`);
      w.hpText.setText();
      w.bagTab.setAttribute("class", f % 2 ? "v88-cat on" : "v88-cat");
      await tick();
    }
  };
  const before = world();
  const old = oldWatcher(before.doc);
  before.doc.searches = before.doc.visited = 0;
  await frames(before);
  const after = world();
  const s = new UiSounds((k) => after.played.push(k), after.doc as unknown as Document);
  after.doc.searches = after.doc.visited = 0;
  const flushes0 = s.stats.flushes;
  await frames(after);
  console.log(`# 120 เฟรม: เดิมค้นหน้าต่าง ${before.doc.searches} ครั้ง เดินผ่าน ${before.doc.visited} โหนด ตรวจหน้าต่าง ${old.flushes} รอบ · ใหม่ค้น ${after.doc.searches} ครั้ง เดินผ่าน ${after.doc.visited} โหนด ตรวจ ${s.stats.flushes - flushes0} รอบ`);
  assert.ok(old.flushes >= 100, `เดิมตรวจเกือบทุกเฟรม: ${old.flushes}`);
  assert.ok(before.doc.searches >= 100 && before.doc.visited >= 100 * 80, `เดิมค้นทั้งหน้าเกือบทุกเฟรม: ${before.doc.searches} ครั้ง ${before.doc.visited} โหนด`);
  assert.equal(s.stats.flushes - flushes0, 0, "ใหม่: ไม่มีอะไรปลุกการตรวจหน้าต่าง");
  assert.equal(after.doc.searches, 0, "ใหม่: ไม่ค้นเลย (ข้อความใหม่เป็นโหนดตัวอักษร)");
  assert.deepEqual(after.played, []);
  // หลังเสียงรบกวนทั้งหมด หน้าต่างยังมีเสียงตามปกติ
  after.bag.hidden = false;
  await tick();
  assert.deepEqual(after.played.splice(0), ["uiOpen"]);
  s.destroy();
});
