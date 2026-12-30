// (G2.21 เจ้าของสั่ง 28 ธ.ค. 2026) ปุ่มเล่นด้วยนิ้ว: แป้นเดิน ปุ่มตี พุ่ง AUTO สกิล ยา คุย และแตะบนฉาก · เจ้าของไฟล์: แชมป์
// - สร้างเฉพาะเครื่องสัมผัส (logic/touch-mode.ts) คอมพิวเตอร์ไม่มีชั้นนี้เลย
// - ปุ่มทุกปุ่มทำเหมือนกดคีย์บอร์ด (host.press / release) ที่นี่ไม่ตัดสินผลเกม · หน้าช่องและไอคอนมาจากแถบลัดเดิม (host.view)
// - กรอบปุ่มเป็น CSS เรียบรอภาพของ Codex (รายการอยู่ใน docs/design/mobile-controls.md)
import type { CooldownFace } from "../art/hud/hud-math.ts";
import type { ItemSlotFace, SkillSlotFace } from "../logic/hotbar-items.ts";
import { TH } from "../logic/text-th.ts";
import { fullSpot, touchInsets } from "../logic/touch-hud.ts";
import { STICK_BASE, STICK_ZONE, stickWidth, touchLayout, type TouchButtonId } from "../logic/touch-layout.ts";
import { touchPage } from "../logic/touch-slots.ts";
import { STICK, TouchStick } from "../logic/touch-stick.ts";
import { TAP, TouchTaps } from "../logic/touch-tap.ts";
import type { Vec2 } from "../logic/input.ts";
import { itemIconImage, type DragSource } from "./hotbar-drag.ts";

export interface TouchFaces {
  skills: ReadonlyMap<string, SkillSlotFace>;
  items: ReadonlyMap<string, ItemSlotFace>;
  dash: CooldownFace;
  basic: CooldownFace;
  /** ภาพของแถบเดิมวาดใหม่ทั้งแถบ (ไอคอนโหลดเสร็จ อาชีพเปลี่ยน): วาดไอคอนบนปุ่มใหม่ด้วย */
  version: number;
}
export interface TouchView extends TouchFaces {
  /** หน้าต่าง กล่องคุย จอโหลด หรือพิมพ์อยู่: ซ่อนปุ่มและปล่อยนิ้วทั้งหมด */
  blocked: boolean;
  /** ตีได้ที่นี่ (ในเมืองไม่ได้ ยกเว้นใกล้หุ่นซ้อม) */
  combat: boolean;
  auto: boolean;
  /** ป้ายปุ่มคุย/ตรวจ · undefined = ไม่มีใครให้คุย */
  talk: string | undefined;
  /** (G10.79) ป้ายปุ่มไปต่อ (นำทางไปขั้นถัดไปของเควส) · undefined = ไม่มีที่ต้องไป */
  go: string | undefined;
  /** มานาไม่พอใช้สกิลนี้ */
  noMana(skillId: string): boolean;
}
export type TouchIcon = "basic" | "dash";

/** แถบลัดเดิมของ HUD ให้ปุ่มบนจอใช้: หน้าช่อง ไอคอน กล่องรายละเอียด และการวางของลงช่อง */
export interface HudTouch {
  faces(): TouchFaces;
  icon(kind: TouchIcon, px: number): HTMLElement | undefined;
  skillIcon(skillId: string, px: number): HTMLElement | undefined;
  tip(key: string, anchor: HTMLElement | undefined): void;
  drop(source: DragSource, to: string | undefined): void;
  /** แตะสกิลในผังหรือยาในกระเป๋า (แทนการลาก) */
  onPick(handler: (source: DragSource) => void): void;
}

export interface TouchHost {
  view(): TouchView;
  /** กดและปล่อยเหมือนปุ่มคีย์บอร์ด: "1"–"8" "dash" "talk" */
  press(key: string): void;
  release(key: string): void;
  attack(): void;
  auto(settings: boolean): void;
  /** แป้นเดินเริ่มพาเดิน = กลับมาควบคุมเอง */
  steer(): void;
  tap(clientX: number, clientY: number): void;
  hold(clientX: number, clientY: number): void;
  zoom(steps: number): void;
  skillIcon(skillId: string, px: number): HTMLElement | undefined;
  icon(kind: TouchIcon, px: number): HTMLElement | undefined;
  /** กล่องรายละเอียดของช่อง (กดค้าง) */
  tip(key: string, anchor: HTMLElement | undefined): void;
}

const STYLE_ID = "upclass-touch-style";
/** ปุ่มกลางของแป้นเดิน (px) และระยะที่เลื่อนให้เห็น (ระยะลากจริงอยู่ที่ STICK) */
const KNOB = 48;
const KNOB_TRAVEL = 38;
const CSS = `
html[data-touch],html[data-touch] body{overscroll-behavior:none;-webkit-text-size-adjust:100%}
html[data-touch] body{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
:where(html[data-touch] body, html[data-touch] body *){touch-action:pan-x pan-y}
html[data-touch] #game>canvas{touch-action:none;-webkit-user-select:none;user-select:none}
html[data-touch] :is(.ahud-hotbar>:is(canvas,.ahud-hit,.ahud-tip),.ahud-help,.touch>:is(.set-menu-keys,.set-keyhint)){display:none}
.ahud-tip.touch{position:fixed;transform:none;font-size:14px;padding:8px 12px;box-sizing:border-box;z-index:5}
.tctl{position:absolute;inset:0;z-index:2;pointer-events:none;font:600 13px Prompt,"Leelawadee UI",Tahoma,sans-serif;color:#fff1ce;user-select:none;-webkit-user-select:none;--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px)}
.tctl[hidden],.tctl [hidden]{display:none!important}
.tctl-zone{position:absolute;left:var(--sl);bottom:var(--sb);pointer-events:auto;touch-action:none}
.tctl-base,.tctl-knob{position:absolute;border-radius:50%;pointer-events:none;box-sizing:border-box;transform:translate(-50%,-50%)}
.tctl-base{width:${STICK_BASE.size}px;height:${STICK_BASE.size}px;background:#102b2d66;border:2px solid #dfb46399;box-shadow:inset 0 0 0 2px #0b1d1f80}
.tctl-knob{width:${KNOB}px;height:${KNOB}px;background:linear-gradient(#f4d99c,#b98540);border:3px solid #3a2917;box-shadow:0 2px 6px #0008;opacity:.85}
.tctl-btn{position:absolute;box-sizing:border-box;padding:0;margin:0;border:2px solid #dfb463;border-radius:50%;background:linear-gradient(#24504ae6,#102b2de6);box-shadow:0 0 0 2px #152923,0 3px 7px #0007;color:inherit;font:inherit;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;transform:translate(50%,50%);display:grid;place-items:center}
.tctl-btn:focus-visible{outline:3px solid #fff2ad;outline-offset:3px}
.tctl-btn.down{filter:brightness(1.3);transform:translate(50%,50%) scale(.93)}
.tctl-btn.off{opacity:.45}
.tctl-btn.empty{background:#102b2d38;border:1px solid #dfb46340;box-shadow:none}
.tctl-btn.on{border-color:#b8ff9c;box-shadow:0 0 0 2px #152923,0 0 12px 3px #8fe36c}
.tctl-face{position:absolute;inset:3px;border-radius:50%;overflow:hidden;display:grid;place-items:center;pointer-events:none}
.tctl-face>*{width:100%;height:100%;object-fit:contain}
.tctl-face>img{width:78%;height:78%}
.tctl-btn.nomana .tctl-face{filter:grayscale(.7) brightness(.6)}
.tctl-btn.nomana{border-color:#5f9ae8}
.tctl-cd{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(#030812b8 var(--cd,0turn),transparent 0)}
.tctl-num{position:absolute;inset:0;display:grid;place-items:center;font-size:17px;font-weight:700;text-shadow:0 0 3px #000,0 1px 2px #000;pointer-events:none}
.tctl-count{position:absolute;right:-4px;bottom:-4px;min-width:20px;padding:0 3px;box-sizing:border-box;border-radius:8px;background:#102b2d;border:1px solid #dfb463;font-size:12px;line-height:15px;text-align:center;pointer-events:none}
.tctl-text{position:relative;font-size:12px;line-height:1.1;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none}
.tctl-btn:is([data-touch=talk],[data-touch=go]){border-color:#fff2c4;background:linear-gradient(#ffe7a6,#d99a3c)}
.tctl-btn:is([data-touch=talk],[data-touch=go]) .tctl-text{font-size:16px;font-weight:700;color:#3a2413;text-shadow:none}
.tctl-btn[data-touch=go] .tctl-text{font-size:13px}
.tctl-full{width:44px;height:44px;transform:translate(-50%,50%)}
.tctl-full.down{transform:translate(-50%,50%) scale(.93)}
.tctl-full svg{width:22px;height:22px;fill:none;stroke:#fff1ce;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
@media (prefers-reduced-motion:no-preference){.tctl-btn{transition:transform .06s}}
`;

const SKILL_BUTTONS = ["skill1", "skill2", "skill3", "skill4"] as const;
const POTION_BUTTONS = ["potion1", "potion2"] as const;
const VIEWPORT = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover";

/** ตั้งหน้าเว็บให้เล่นด้วยนิ้ว: กันเลื่อน กันซูมของเบราว์เซอร์ (เรียกตั้งแต่หน้าเข้าเกม ซ้ำได้) */
export function setTouchPage(): void {
  document.documentElement.dataset.touch = "1";
  document.querySelector('meta[name="viewport"]')?.setAttribute("content", VIEWPORT);
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = CSS;
  document.head.append(s);
  // iPhone ไม่ฟัง user-scalable: ยกเลิกท่าบีบของ Safari เอง
  document.addEventListener("gesturestart", (e) => e.preventDefault());
}

interface Button {
  el: HTMLButtonElement;
  face: HTMLElement;
  cd: HTMLElement;
  num: HTMLElement;
  count: HTMLElement;
  /** ช่องแถบลัดของปุ่มนี้ตอนนี้ */
  key?: string | undefined;
  faceKey: string;
  finger?: number | undefined;
  /** ปุ่มที่กดค้างอยู่ (ช่องเปลี่ยนกลางทางต้องปล่อยช่องเดิม) */
  pressed?: string | undefined;
  heldAt: number;
  tipped: boolean;
}

export class TouchControls {
  private readonly root: HTMLDivElement;
  private readonly zone: HTMLDivElement;
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly full: HTMLButtonElement;
  private readonly buttons = new Map<TouchButtonId, Button>();
  private readonly stick = new TouchStick();
  private readonly taps = new TouchTaps();
  private page = 0;
  private pages = 1;
  private walking = false;
  private size = "";
  private stop: (() => void)[] = [];
  /** นิ้วแตะล่าสุดเป็นของชั้นนี้: เล็งด้วยมอนใกล้ตัว ไม่ใช่ตำแหน่งเมาส์ */
  usingFinger = true;

  constructor(parent: HTMLElement, private readonly canvas: HTMLCanvasElement, private readonly host: TouchHost) {
    setTouchPage();
    this.root = this.div("tctl", parent);
    this.zone = this.div("tctl-zone", this.root);
    this.zone.setAttribute("aria-label", TH.touch.move);
    this.base = this.div("tctl-base", this.zone);
    this.knob = this.div("tctl-knob", this.zone);
    this.listenStick();
    for (const id of ["attack", ...SKILL_BUTTONS, "dash", "swap", ...POTION_BUTTONS, "auto", "talk", "go"] as const) this.makeButton(id);
    this.full = this.makeFullscreen();
    this.listenScene();
    const lost = () => this.cancel();
    this.on(window, "blur", lost);
    this.on(window, "orientationchange", lost);
    this.on(window, "pagehide", lost);
    this.on(document, "visibilitychange", lost);
    this.on(document, "pointerdown", (e) => { this.usingFinger = (e as PointerEvent).pointerType !== "mouse"; }, { capture: true });
  }

  /** ทิศเดินจากแป้น (0,0 = ไม่ได้ลาก) */
  get dir(): Vec2 {
    return this.stick.dir;
  }
  get attackHeld(): boolean {
    return this.buttons.get("attack")?.finger !== undefined;
  }

  /** ปล่อยทุกนิ้ว: สลับแอป หมุนจอ หน้าต่างเปิดทับ ย้ายแมพ */
  cancel(): void {
    this.stick.cancel();
    this.walking = false;
    this.taps.cancel();
    for (const b of this.buttons.values()) this.lift(b);
    this.paintStick();
  }

  update(now: number, width: number, height: number): void {
    const v = this.host.view();
    if (this.root.hidden !== v.blocked) {
      this.root.hidden = v.blocked;
      this.cancel();
    }
    if (v.blocked) return;
    this.layout(width, height);
    const hold = this.taps.tick(now);
    if (hold?.kind === "hold") this.host.hold(hold.x, hold.y);
    const page = touchPage((k) => (v.skills.has(k) ? "skill" : v.items.has(k) ? "item" : undefined), this.page,
      (k) => v.skills.get(k)?.skillId ?? v.items.get(k)?.itemTypeId);
    this.pages = page.pages;
    SKILL_BUTTONS.forEach((id, i) => this.paintSlot(id, page.skills[i], v));
    POTION_BUTTONS.forEach((id, i) => this.paintSlot(id, page.potions[i], v));
    this.paintFixed("attack", "basic", v, v.basic);
    this.at("attack").el.classList.toggle("off", !v.combat);
    this.paintFixed("dash", "dash", v, v.dash);
    this.setFace(this.at("auto"), "auto", () => this.text("AUTO"));
    this.at("auto").el.classList.toggle("on", v.auto);
    this.at("auto").el.setAttribute("aria-pressed", String(v.auto));
    this.at("auto").el.classList.toggle("off", !v.combat);
    const swap = this.at("swap");
    swap.el.hidden = page.pages < 2 || !!v.talk;
    this.setFace(swap, `swap|${this.page % page.pages}|${page.pages}`, () => this.text(`${(this.page % page.pages) + 1}/${page.pages}`));
    for (const id of ["talk", "go"] as const) {
      const b = this.at(id), label = v[id];
      if (b.el.hidden !== !label) {
        b.el.hidden = !label;
        this.lift(b);
      }
      if (label) this.setFace(b, `${id}|${label}`, () => this.text(label));
    }
    for (const b of this.buttons.values()) this.holdTip(b, now);
  }

  destroy(): void {
    this.cancel();
    for (const f of this.stop.splice(0)) f();
    this.root.remove();
  }

  /** ไว้ให้สคริปต์ทดสอบอ่าน */
  debug() {
    return {
      visible: !this.root.hidden,
      dir: this.dir,
      page: this.page % this.pages,
      pages: this.pages,
      buttons: [...this.buttons].filter(([, b]) => !b.el.hidden).map(([id, b]) => {
        const r = b.el.getBoundingClientRect();
        return { id, key: b.key, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, cls: b.el.className };
      }),
    };
  }

  // ---------- แป้นเดิน ----------

  private listenStick(): void {
    const z = this.zone;
    this.quiet(z);
    const at = (e: PointerEvent) => {
      const r = z.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    z.addEventListener("pointerdown", (e) => {
      const p = at(e);
      if (!this.stick.down(e.pointerId, p.x, p.y)) return;
      capture(z, e.pointerId);
      this.paintStick();
    });
    z.addEventListener("pointermove", (e) => {
      const p = at(e);
      this.stick.move(e.pointerId, p.x, p.y);
      const moving = this.stick.dir.x !== 0 || this.stick.dir.y !== 0;
      if (moving && !this.walking) this.host.steer();
      this.walking = moving;
      this.paintStick();
    });
    const up = (e: PointerEvent) => {
      this.stick.up(e.pointerId);
      if (!this.stick.held) this.walking = false;
      this.paintStick();
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) z.addEventListener(type, up);
  }

  private paintStick(): void {
    const held = this.stick.held;
    const c = held ? this.stick.center : { x: STICK_BASE.left, y: STICK_ZONE.height - STICK_BASE.bottom };
    const k = this.stick.knob;
    const travel = KNOB_TRAVEL / STICK.radius;
    this.base.style.left = `${c.x}px`;
    this.base.style.top = `${c.y}px`;
    this.knob.style.left = `${c.x + k.x * travel}px`;
    this.knob.style.top = `${c.y + k.y * travel}px`;
  }

  // ---------- แตะบนฉาก ----------

  private listenScene(): void {
    const c = this.canvas;
    const finger = (fn: (e: PointerEvent) => void) => (e: Event) => {
      if ((e as PointerEvent).pointerType !== "mouse") fn(e as PointerEvent);
    };
    this.on(c, "pointerdown", finger((e) => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      this.taps.down(e.pointerId, e.clientX, e.clientY, performance.now());
    }));
    this.on(c, "pointermove", finger((e) => {
      const r = this.taps.move(e.pointerId, e.clientX, e.clientY);
      if (r?.kind === "zoom") this.host.zoom(r.steps);
    }));
    this.on(c, "pointerup", finger((e) => {
      const r = this.taps.up(e.pointerId);
      if (r?.kind === "tap" && !this.root.hidden) this.host.tap(r.x, r.y);
    }));
    this.on(c, "pointercancel", finger(() => this.taps.cancel()));
    // กันเมาส์จำลอง (แตะ = คลิกซ้าย = ตีลม) การเลื่อนหน้า และเมนูกดค้างของเบราว์เซอร์บนฉาก
    const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); };
    for (const type of ["touchstart", "touchmove", "touchend", "contextmenu"]) this.on(c, type, stop, { passive: false });
  }

  // ---------- ปุ่ม ----------

  private makeButton(id: TouchButtonId): void {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "tctl-btn";
    el.dataset.touch = id;
    this.root.append(el);
    const b: Button = {
      el,
      face: this.div("tctl-face", el),
      cd: this.div("tctl-cd", el),
      num: this.div("tctl-num", el),
      count: this.div("tctl-count", el),
      faceKey: "",
      heldAt: 0,
      tipped: false,
    };
    b.cd.hidden = b.num.hidden = b.count.hidden = true;
    el.setAttribute("aria-label", TH.touch.buttons[id]);
    this.buttons.set(id, b);
    this.quiet(el);
    el.addEventListener("pointerdown", (e) => {
      if (b.finger !== undefined) return;
      b.finger = e.pointerId;
      b.heldAt = performance.now();
      b.tipped = false;
      capture(el, e.pointerId);
      el.classList.add("down");
      this.pressDown(id, b);
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== b.finger) return;
      const r = el.getBoundingClientRect();
      const inside = e.type === "pointerup" && e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12;
      const tapped = inside && !b.tipped;
      this.lift(b);
      if (tapped) this.pressUp(id);
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) el.addEventListener(type, up);
    // (G10.79) ปุ่มที่หายไปใต้นิ้ว (ไปต่อ คุย): เบราว์เซอร์ส่งเมาส์จำลองตามหลังการแตะลงฉากแทน = ตีลมแล้วการนำทางหยุดทันที
    el.addEventListener("touchend", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }

  /** ตี สกิล ยา พุ่ง คุย ทำทันทีที่แตะ (สกิลธนูกดค้างยิงซ้ำได้เหมือนกดเลขค้าง) */
  private pressDown(id: TouchButtonId, b: Button): void {
    if (id === "attack") return this.host.attack();
    // ไปต่อ = ปุ่มเดียวกับคุย (E): ฉากตัดสินลำดับเดียวกัน
    const key = id === "dash" || id === "talk" ? id : id === "go" ? "talk" : b.key;
    if (!key) return;
    b.pressed = key;
    this.host.press(key);
  }

  /** สลับชุดและ AUTO ทำตอนปล่อย (AUTO กดค้าง = หน้าตั้งค่า) */
  private pressUp(id: TouchButtonId): void {
    if (id === "swap") this.page = (this.page + 1) % this.pages;
    else if (id === "auto") this.host.auto(false);
  }

  private lift(b: Button): void {
    const { finger, pressed } = b;
    b.finger = b.pressed = undefined;
    b.el.classList.remove("down");
    if (finger !== undefined && b.el.hasPointerCapture?.(finger)) b.el.releasePointerCapture(finger);
    if (pressed) this.host.release(pressed);
    if (b.tipped && b.key) this.host.tip(b.key, undefined);
  }

  /** กดค้าง: ช่อง = กล่องรายละเอียด · AUTO = หน้าตั้งค่า */
  private holdTip(b: Button, now: number): void {
    if (b.finger === undefined || b.tipped || now - b.heldAt < TAP.holdMs) return;
    if (b === this.buttons.get("auto")) {
      b.tipped = true;
      this.host.auto(true);
    } else if (b.key) {
      b.tipped = true;
      this.host.tip(b.key, b.el);
    }
  }

  private paintSlot(id: TouchButtonId, key: string | undefined, v: TouchView): void {
    const b = this.at(id);
    if (b.key !== key) {
      this.lift(b);
      b.key = key;
    }
    const skill = key ? v.skills.get(key) : undefined;
    const item = key && !skill ? v.items.get(key) : undefined;
    const c = b.el.classList;
    c.toggle("empty", !skill && !item);
    c.toggle("off", !!skill && (!v.combat || skill.dim) || !!item?.dim);
    c.toggle("nomana", !!skill && v.combat && !skill.dim && v.noMana(skill.skillId));
    if (skill) {
      this.setFace(b, `s|${skill.skillId}|${v.version}`, () => this.host.skillIcon(skill.skillId, 44));
      b.el.setAttribute("aria-label", skill.name);
    } else if (item) {
      this.setFace(b, `i|${item.itemTypeId}`, () => {
        const img = itemIconImage(item.itemTypeId, () => { b.faceKey = ""; });
        return img ? (img.cloneNode() as HTMLElement) : undefined;
      });
      b.el.setAttribute("aria-label", TH.touch.buttons[id]);
    } else this.setFace(b, "", () => undefined);
    this.setCooldown(b, skill && !skill.dim && v.combat ? skill.cooldown : item && !item.dim ? item.cooldown : undefined);
    const count = item ? String(item.count) : "";
    if (b.count.textContent !== count) b.count.textContent = count;
    b.count.hidden = !item;
  }

  private paintFixed(id: TouchButtonId, icon: TouchIcon, v: TouchView, face?: CooldownFace): void {
    const b = this.at(id);
    this.setFace(b, `${icon}|${v.version}`, () => this.host.icon(icon, id === "attack" ? 68 : 48));
    this.setCooldown(b, face);
  }

  private setFace(b: Button, key: string, make: () => HTMLElement | undefined): void {
    if (b.faceKey === key) return;
    const el = make();
    // ไอคอนยังโหลดไม่เสร็จ: ถามใหม่เฟรมหน้า
    b.faceKey = el || key === "" ? key : "";
    b.face.replaceChildren(...(el ? [el] : []));
  }

  private setCooldown(b: Button, face: CooldownFace | undefined): void {
    const on = !!face?.active;
    b.cd.hidden = !on;
    if (on) b.cd.style.setProperty("--cd", `${(face.ring ?? face.fraction).toFixed(3)}turn`);
    const label = on ? face.label : "";
    if (b.num.textContent !== label) b.num.textContent = label;
    b.num.hidden = label === "";
  }

  private makeFullscreen(): HTMLButtonElement {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "tctl-btn tctl-full";
    el.setAttribute("aria-label", TH.touch.fullscreen);
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    // Safari บน iPhone ไม่มีเต็มจอ: ไม่ขึ้นปุ่มที่กดแล้วไม่เกิดอะไร
    el.hidden = !document.fullscreenEnabled;
    this.root.append(el);
    this.quiet(el);
    el.addEventListener("click", () => {
      if (document.fullscreenElement) return void document.exitFullscreen().catch(() => undefined);
      void document.documentElement.requestFullscreen({ navigationUI: "hide" })
        .then(() => (screen.orientation as ScreenOrientation & { lock?(o: string): Promise<void> })?.lock?.("landscape"))
        .catch(() => undefined);
    });
    return el;
  }

  private layout(width: number, height: number): void {
    const spot = fullSpot(width, height, touchInsets());
    const size = `${width}x${height}${spot.low ? " low" : ""}`;
    if (size === this.size) return;
    // หมุนจอหรือเปลี่ยนขนาดกลางทาง: ปล่อยนิ้วก่อน ตำแหน่งเดิมไม่ตรงแล้ว
    if (this.size) this.cancel();
    this.size = size;
    // (G15.59) จอนอนเตี้ยมาก: ปุ่มเต็มจอลงไปแถวล่างข้างแป้นเดิน
    this.full.style.left = `calc(var(--sl) + ${spot.left}px)`;
    this.full.style.bottom = `calc(var(--sb) + ${spot.bottom}px)`;
    const zone = stickWidth(width);
    this.zone.style.width = `${zone}px`;
    this.zone.style.height = `${STICK_ZONE.height}px`;
    for (const [id, s] of Object.entries(touchLayout(width, height))) {
      const st = this.at(id as TouchButtonId).el.style;
      st.right = `calc(var(--sr) + ${s.right}px)`;
      st.bottom = `calc(var(--sb) + ${s.bottom}px)`;
      st.width = st.height = `${s.size}px`;
    }
    this.paintStick();
  }

  private at(id: TouchButtonId): Button {
    return this.buttons.get(id)!;
  }

  private text(t: string): HTMLElement {
    const s = document.createElement("span");
    s.className = "tctl-text";
    s.style.height = "auto";
    s.textContent = t;
    return s;
  }

  private div(cls: string, parent: HTMLElement): HTMLDivElement {
    const d = document.createElement("div");
    d.className = cls;
    parent.append(d);
    return d;
  }

  /** ปุ่มของเราไม่ให้ Phaser นับเป็นเมาส์ และไม่เปิดเมนูกดค้าง */
  private quiet(el: HTMLElement): void {
    for (const type of ["pointerdown", "mousedown", "mouseup", "touchstart"]) el.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    el.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); });
  }

  private on(target: EventTarget, type: string, fn: (e: Event) => void, options?: AddEventListenerOptions): void {
    target.addEventListener(type, fn, options);
    this.stop.push(() => target.removeEventListener(type, fn, options));
  }
}

function capture(el: HTMLElement, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // นิ้วปล่อยไปก่อนแล้ว: pointerup มาตามปกติ
  }
}
