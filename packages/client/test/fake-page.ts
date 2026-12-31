// หน้าเว็บจำลองเล็ก ๆ สำหรับทดสอบหน้าต่างของเกมตัวจริงด้วย node (ไม่มีเบราว์เซอร์): กล่อง คลาส เหตุการณ์ที่ไหลขึ้น ช่องพิมพ์
// ใช้: import "./fake-page.ts" ก่อน แล้ว await import() หน้าต่างที่จะทดสอบ · ไม่มีการจัดวางจริง (ขนาดทุกกล่อง = 0)
import { registerHooks } from "node:module";

const ASSET = "data:text/javascript,export default 'asset'";
const PHASER = "data:text/javascript," + encodeURIComponent("const p=new Proxy(function(){}, {get:(t,k)=>k==='prototype'?t.prototype:k===Symbol.toPrimitive?()=>'':p, apply:()=>p, construct:()=>({})}); export default p;");
registerHooks({
  resolve(spec, context, next) {
    if (spec === "phaser") return { url: PHASER, shortCircuit: true, format: "module" };
    if (/\.(css|webp|png|jpg|svg|mp3|ogg)(\?.*)?$/.test(spec)) return { url: ASSET, shortCircuit: true, format: "module" };
    return next(spec, context);
  },
  load(url, context, next) {
    const out = next(url, context);
    if (url.includes("/packages/client/src/") && out.source && String(out.source).includes("import.meta.env")) {
      out.source = 'import.meta.env ??= { BASE_URL: "/", DEV: false, PROD: true, MODE: "test" };\n' + String(out.source);
    }
    return out;
  },
});

type Listener = { type: string; fn: (e: any) => void; capture: boolean; once: boolean };

class Target {
  listeners: Listener[] = [];
  addEventListener(type: string, fn: (e: any) => void, opts?: boolean | { capture?: boolean; once?: boolean }) {
    const o = typeof opts === "object" ? opts : { capture: opts === true };
    this.listeners.push({ type, fn, capture: o.capture === true, once: o.once === true });
  }
  removeEventListener(type: string, fn: (e: any) => void) {
    this.listeners = this.listeners.filter((l) => l.type !== type || l.fn !== fn);
  }
  run(e: any, capture: boolean) {
    e.currentTarget = this;
    for (const l of [...this.listeners]) {
      if (l.type !== e.type || l.capture !== capture) continue;
      if (l.once) this.listeners = this.listeners.filter((x) => x !== l);
      l.fn(e);
    }
    if (!capture) (this as any)["on" + e.type]?.(e);
  }
}

export class FakeEl extends Target {
  tagName: string;
  nodeType = 1;
  childNodes: any[] = [];
  parentElement: FakeEl | null = null;
  attrs = new Map<string, string>();
  dataset: Record<string, string> = {};
  names = new Set<string>();
  hidden = false;
  disabled = false;
  value = "";
  src = "";
  scrollTop = 0;
  scrollHeight = 0;
  clientHeight = 0;
  clientWidth = 0;
  offsetWidth = 0;
  offsetHeight = 0;
  complete = false;
  style: any;
  classList = {
    add: (...c: string[]) => c.forEach((x) => this.names.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.names.delete(x)),
    toggle: (c: string, on = !this.names.has(c)) => (on ? this.names.add(c) : this.names.delete(c), on),
    contains: (c: string) => this.names.has(c),
  };
  constructor(tag: string) {
    super();
    this.tagName = tag.toUpperCase();
    const props: Record<string, string> = {};
    this.style = new Proxy(props, {
      get: (t, k) => (k === "setProperty" ? (n: string, v: string) => void (t[n] = v) : k === "removeProperty" ? (n: string) => void delete t[n] : k === "getPropertyValue" ? (n: string) => t[n] ?? "" : t[k as string] ?? ""),
    });
  }
  get className() { return [...this.names].join(" "); }
  set className(v: string) { this.names = new Set(v.split(/\s+/).filter(Boolean)); }
  get id() { return this.attrs.get("id") ?? ""; }
  set id(v: string) { this.attrs.set("id", v); }
  get children(): FakeEl[] { return this.childNodes.filter((n) => n instanceof FakeEl); }
  get childElementCount() { return this.children.length; }
  get firstElementChild(): any { return this.children[0] ?? null; }
  get lastElementChild(): any { return this.children.at(-1) ?? null; }
  get parentNode() { return this.parentElement; }
  get previousElementSibling(): any { const all = this.parentElement?.children ?? []; return all[all.indexOf(this) - 1] ?? null; }
  get nextElementSibling(): any { const all = this.parentElement?.children ?? []; return all.includes(this) ? all[all.indexOf(this) + 1] ?? null : null; }
  get isConnected(): boolean { return this === doc.documentElement || (this.parentElement?.isConnected ?? false); }
  get textContent(): string { return this.childNodes.map((n) => (n instanceof FakeEl ? n.textContent : String(n))).join(""); }
  set textContent(v: string) { this.replaceChildren(...(v === "" || v == null ? [] : [String(v)])); }
  get innerHTML() { return this.textContent; }
  set innerHTML(html: string) {
    this.replaceChildren();
    let at: FakeEl = this;
    for (const [, close, tag, attrs, self, text] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*"|='[^']*'|=[^\s>]*)?)*)\s*(\/?)>|([^<]+)/g)) {
      if (text !== undefined) { if (text.trim()) at.append(text); continue; }
      if (close) { at = at.parentElement ?? this; continue; }
      const node = new FakeEl(tag!);
      for (const [, k, a, b, c] of attrs!.matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/g)) node.setAttribute(k!, a ?? b ?? c ?? "");
      at.append(node);
      if (!self && !/^(img|input|br|hr)$/i.test(tag!)) at = node;
    }
  }
  append(...nodes: any[]) {
    for (const n of nodes) {
      if (n instanceof FakeEl) { n.remove(); n.parentElement = this; }
      this.childNodes.push(n);
    }
  }
  appendChild(n: any) { this.append(n); return n; }
  /** <select>.add(new Option()) */
  add(n: any) { this.append(n); }
  prepend(...nodes: any[]) { const old = this.childNodes; this.childNodes = []; this.append(...nodes); this.childNodes.push(...old); }
  insertBefore(n: any, ref: any) {
    this.append(n);
    const at = ref ? this.childNodes.indexOf(ref) : -1;
    if (at >= 0) { this.childNodes.pop(); this.childNodes.splice(at, 0, n); }
    return n;
  }
  before(n: any) { this.parentElement?.insertBefore(n, this); }
  after(n: any) { this.parentElement?.append(n); }
  replaceChildren(...nodes: any[]) {
    for (const n of this.childNodes) if (n instanceof FakeEl) n.parentElement = null;
    this.childNodes = [];
    this.append(...nodes);
  }
  replaceWith(n: any) { this.before(n); this.remove(); }
  remove() {
    if (!this.parentElement) return;
    this.parentElement.childNodes = this.parentElement.childNodes.filter((n) => n !== this);
    this.parentElement = null;
  }
  contains(n: any): boolean { for (let e = n; e instanceof FakeEl; e = e.parentElement) if (e === this) return true; return false; }
  setAttribute(k: string, v: unknown) {
    if (k === "class") this.className = String(v);
    else if (k.startsWith("data-")) this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(v);
    else if (k === "hidden") this.hidden = true;
    else this.attrs.set(k, String(v));
  }
  getAttribute(k: string): string | null {
    if (k === "class") return this.className;
    if (k.startsWith("data-")) return this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] ?? null;
    return this.attrs.get(k) ?? null;
  }
  hasAttribute(k: string) { return this.getAttribute(k) !== null; }
  removeAttribute(k: string) { if (k === "hidden") this.hidden = false; else this.attrs.delete(k); }
  matches(sel: string): boolean { return sel.split(",").some((s) => fits(this, s.trim())); }
  closest(sel: string): FakeEl | null { for (let e: FakeEl | null = this; e; e = e.parentElement) if (e.matches(sel)) return e; return null; }
  querySelectorAll(sel: string): FakeEl[] { return this.children.flatMap((c) => [...(c.matches(sel) ? [c] : []), ...c.querySelectorAll(sel)]); }
  querySelector(sel: string): FakeEl | null { return this.querySelectorAll(sel)[0] ?? null; }
  getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  getClientRects() { return []; }
  focus() { if (doc.activeElement === this || this.disabled) return; (doc.activeElement as FakeEl).blur?.(); doc.activeElement = this; this.fire("focus", {}, false); }
  select() {}
  blur() { if (doc.activeElement !== this || this === doc.body) return; doc.activeElement = doc.body; this.fire("blur", {}, false); }
  scrollIntoView() {}
  scrollTo() {}
  setPointerCapture() {}
  releasePointerCapture() {}
  animate() { return { cancel() {}, finished: Promise.resolve() }; }
  showModal() { this.attrs.set("open", ""); }
  close() { this.attrs.delete("open"); }
  get open() { return this.attrs.has("open"); }
  /** เหตุการณ์จริง: ลงจาก window ถึงตัวนี้ แล้วไหลขึ้น · ปุ่มที่ปิดอยู่ไม่รับคลิก */
  fire(type: string, over: Record<string, unknown> = {}, bubbles = true) {
    if (type === "click" && this.disabled) return undefined;
    let stopped = false;
    const e: any = { type, target: this, button: 0, detail: 1, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; }, ...over };
    const path: Target[] = [];
    for (let n: FakeEl | null = this; n; n = n.parentElement) path.push(n);
    path.push(doc, win);
    for (const t of [...path].reverse()) if (!stopped) t.run(e, true);
    for (const t of bubbles ? path : [this]) if (!stopped) t.run(e, false);
    return e;
  }
  click() { this.fire("click"); }
  dispatchEvent(e: any) { this.fire(e.type, e); return true; }
}

function one(e: FakeEl, s: string): boolean {
  for (const part of s.match(/:not\([^)]*\)|\[[^\]]*\]|[.#]?[\w-]+|\*|:[\w-]+/g) ?? []) {
    if (part.startsWith(":not(")) { if (one(e, part.slice(5, -1))) return false; }
    else if (part === ":disabled") { if (!e.disabled) return false; }
    else if (part.startsWith(":")) return false;
    else if (part.startsWith(".")) { if (!e.names.has(part.slice(1))) return false; }
    else if (part.startsWith("#")) { if (e.id !== part.slice(1)) return false; }
    else if (part.startsWith("[")) {
      const m = /^\[([\w-]+)(?:="?([^"\]]*)"?)?\]$/.exec(part)!;
      const v = e.getAttribute(m[1]!);
      if (v === null || (m[2] !== undefined && v !== m[2])) return false;
    } else if (part !== "*" && e.tagName !== part.toUpperCase()) return false;
  }
  return true;
}
function fits(e: FakeEl, sel: string): boolean {
  const steps = sel.replace(/\s*>\s*/g, " ").split(/\s+/);
  if (!one(e, steps.pop()!)) return false;
  let up = e.parentElement;
  for (const s of steps.reverse()) {
    while (up && !one(up, s)) up = up.parentElement;
    if (!up) return false;
    up = up.parentElement;
  }
  return true;
}

class Doc extends Target {
  documentElement = new FakeEl("html");
  head = new FakeEl("head");
  body = new FakeEl("body");
  activeElement: any = this.body;
  readyState = "complete";
  hidden = false;
  visibilityState = "visible";
  images = [];
  fonts = { ready: Promise.resolve(), load: async () => [], check: () => true, status: "loaded", addEventListener() {} };
  createElement(tag: string) { return new FakeEl(tag); }
  createElementNS(_: string, tag: string) { return new FakeEl(tag); }
  createTextNode(t: string) { return t; }
  getElementById(id: string) { return this.documentElement.querySelector("#" + id); }
  querySelector(s: string) { return this.documentElement.querySelector(s); }
  querySelectorAll(s: string) { return this.documentElement.querySelectorAll(s); }
  elementFromPoint() { return null; }
}
export const win = new Target();
export const doc: Doc = new Doc();
doc.documentElement.append(doc.head, doc.body);

const g = globalThis as any;
const set = (k: string, value: unknown) => Object.defineProperty(g, k, { value, configurable: true, writable: true });
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k) }; };
set("window", g);
set("document", doc);
set("addEventListener", win.addEventListener.bind(win));
set("removeEventListener", win.removeEventListener.bind(win));
for (const k of ["HTMLElement", "Element", "Node", "HTMLButtonElement", "HTMLInputElement", "HTMLImageElement", "SVGElement", "HTMLDialogElement"]) set(k, FakeEl);
set("Option", class extends FakeEl { constructor(text = "", value = text) { super("option"); this.textContent = text; this.value = value; } });
set("Image", class extends FakeEl { constructor() { super("img"); } });
set("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
set("MutationObserver", class { observe() {} disconnect() {} });
set("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
set("localStorage", box());
set("sessionStorage", box());
set("location", new URL("http://localhost:5173/"));
set("requestAnimationFrame", (fn: (t: number) => void) => setTimeout(() => fn(performance.now()), 0));
set("cancelAnimationFrame", (n: any) => clearTimeout(n));
set("getComputedStyle", () => ({ getPropertyValue: () => "" }));
set("innerWidth", 1920);
set("innerHeight", 1080);
set("devicePixelRatio", 1);
