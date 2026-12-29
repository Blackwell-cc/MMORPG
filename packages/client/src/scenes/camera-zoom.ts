// ผูกการซูมกล้อง V80 กับฉาก Phaser: ล้อเมาส์ ปุ่ม 0 ป้ายระดับซูม และตั้ง cam.zoom ทุกเฟรม · ลูกทีม ก รอบ 9 (13 ธ.ค. 2026)
// ค่าและสูตรอยู่ใน logic/camera-zoom.ts
// (G2.25) มือถือ: ตัวละครอยู่ต่ำกว่ากลางจอ (HERO_DROP) ทุกระดับซูม · หมุนจอแล้วอยู่ที่ใหม่ตั้งแต่เฟรมแรก · ขอบแมพยังหยุดด้วย setBounds
//
// - รับล้อเฉพาะตอนเมาส์อยู่บนผืนเกมจริง (เป้าหมายของเหตุการณ์ = canvas ของ Phaser) และไม่อยู่บนแผง HUD
//   แผง HUD (art/hud) วาดเป็น canvas ที่ pointer-events: none วางทับเกม ล้อจึงตกถึงผืนเกม ต้องเช็กกรอบแผงเอง
//   หน้าต่างอื่น (บทสนทนา กระดาน แผนที่ใหญ่ ร้าน) เป็น DOM ที่รับเมาส์เอง ล้อไม่ถึงผืนเกมอยู่แล้ว
// - ไม่รับเลยเมื่อ blocked() (มีหน้าต่างเปิด ย้ายแมพ) · Ctrl/⌘/Alt/Shift+ล้อ ปล่อยให้เบราว์เซอร์ (ไม่ preventDefault)
// - ปุ่ม Home หรือ 0 บนแป้นตัวเลข คืน 100% (เลข 0 แถวบนเป็นช่องสกิล G2.27) · เปิดหน้าใหม่ = 100% (ค่าอยู่ในหน่วยความจำของหน้า) · ข้ามประตูคงระดับเดิม (ฉากเดิม)
import Phaser from "phaser";
import { CAMERA_ZOOM, DECODE_SCALE_KEY, DESK_ZOOM, heroLift, phoneZoom, WheelSteps, wheelIgnored, ZoomLevel } from "../logic/camera-zoom.ts";
import { STICK_ZONE } from "../logic/touch-layout.ts";
import { touchMode } from "../logic/touch-mode.ts";

const CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface CameraZoomDeps {
  /** true = ไม่รับล้อและปุ่ม 0 ตอนนี้ */
  blocked: () => boolean;
}

export interface CameraZoomDebug {
  percent: number;
  scale: number;
  targetScale: number;
  decodeScale: number;
  hint: { visible: boolean; text: string };
  wheels: number;
  ignored: number;
}

export class CameraZoom {
  private readonly level: ZoomLevel;
  private readonly wheel = new WheelSteps();
  private readonly hint: HTMLDivElement;
  private readonly label: HTMLOutputElement;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  /** นับไว้ให้ e2e: ล้อที่เกมรับ / ไม่รับ */
  private taken = 0;
  private skipped = 0;
  /** สเกลถอดภาพแมพที่ส่งให้ MapArt แล้ว (registry) */
  private published = 0;
  /** (G2.25) มือถือ: กลางกล้องอยู่เหนือตัวเราเท่านี้ (หน่วยโลก) และขนาดจอที่ใช้คิด · คอมพิวเตอร์ = 0 เสมอ */
  private readonly touch = touchMode();
  private lift = 0;
  private screen = "";
  private target: Phaser.GameObjects.Zone | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly deps: CameraZoomDeps,
  ) {
    const cam = scene.cameras.main;
    this.level = new ZoomLevel(this.touch ? phoneZoom(cam.width, cam.height) : DESK_ZOOM);
    const game = scene.game.canvas;
    const host = game.parentElement ?? document.body;
    this.hint = document.createElement("div");
    this.hint.className = "camera-zoom-hint";
    this.hint.hidden = true;
    // แบบป้าย .plate ของ Codex (village-v69/ui.css) + #zoomHint (guide-v77/guide.css) · ไม่รับเมาส์
    Object.assign(this.hint.style, {
      position: "absolute",
      left: "50%",
      top: "18px",
      transform: "translateX(-50%)",
      zIndex: "3",
      pointerEvents: "none",
      // ซ่อน/แสดงด้วย display (display ในสไตล์ทับแอตทริบิวต์ hidden ได้ จึงตั้งทั้งสองอย่างคู่กัน)
      display: "none",
      alignItems: "center",
      gap: "8px",
      padding: "6px 13px",
      borderRadius: "14px 5px",
      background: "linear-gradient(170deg, #285245fa, #102e2bf7)",
      border: "2px solid #d6ad6a",
      boxShadow: "0 0 0 2px #39291f, 0 5px 12px #20160a58, inset 0 0 0 2px #102d2a",
      color: "#fff1ce",
      font: '500 15px Prompt, "Leelawadee UI", Tahoma, sans-serif',
      fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap",
      userSelect: "none",
    } satisfies Partial<CSSStyleDeclaration>);
    this.hint.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#f2cd86" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>' +
      '<output aria-label="ระดับซูม">100%</output>' +
      '<span style="margin-left:2px;border-left:1px solid #e2c99866;padding-left:10px;font-size:13px"><kbd style="font:inherit;font-size:12px;margin-right:4px">Home</kbd>คืนค่า</span>';
    this.label = this.hint.querySelector("output")!;
    if (this.touch) this.hint.lastElementChild!.remove(); // ไม่มีปุ่ม 0
    host.append(this.hint);

    scene.cameras.main.setZoom(this.level.current);
    this.publishDecodeScale();
    window.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("keydown", this.onKey);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  /** กล้องตามจุดนี้แบบนุ่ม */
  follow(target: Phaser.GameObjects.Zone): void {
    this.target = target;
    this.aim();
    this.scene.cameras.main.startFollow(target, false, 0.25, 0.25, 0, this.lift);
  }

  /** (G2.25) ย้ายกล้องไปหาจุดนี้ทันที (ตัวเรามาถึงแมพ) · มือถือ = จุดอยู่ต่ำกว่ากลางจอ */
  centerOn(x: number, y: number): void {
    this.aim();
    this.scene.cameras.main.centerOn(x, y - this.lift);
  }

  /** ระดับที่เลือก (%) */
  get percent(): number {
    return this.level.percent;
  }

  /** สเกลที่ใช้ถอดรหัสภาพแมพ: ระดับปลายทางปัดขึ้น 100/125/150% (ดู decodePercent) */
  decodeScale(): number {
    return this.level.decodeScale;
  }

  /** (G2.21) สองนิ้วบีบหรือกาง: ทีละขั้นเหมือนล้อเมาส์ */
  step(notches: number): void {
    this.level.stepBy(notches);
    this.announce();
  }

  /** ตั้งระดับ (ใช้ในสคริปต์ทดสอบและปุ่ม) · announce = แสดงป้าย */
  setPercent(percent: number, announce = true): number {
    const p = this.level.set(percent);
    if (announce) this.announce();
    return p;
  }

  /** กลับ 100% · announce = แสดงป้ายและเลื่อนนุ่ม · ไม่ announce = เปลี่ยนทันทีเงียบ ๆ */
  reset(announce = true): void {
    this.wheel.reset();
    this.level.reset(!announce);
    if (announce) this.announce();
    else {
      this.hideHint();
      this.scene.cameras.main.setZoom(this.level.current);
    }
  }

  debug(): CameraZoomDebug {
    return {
      percent: this.level.percent,
      scale: this.scene.cameras.main.zoom,
      targetScale: this.level.targetScale,
      decodeScale: this.published,
      // มองเห็นจริงบนจอ (ไม่ใช่แค่แอตทริบิวต์): ใช้ display ที่คำนวณแล้วและขนาดกล่อง
      hint: { visible: getComputedStyle(this.hint).display !== "none" && this.hint.getBoundingClientRect().width > 0, text: this.label.value },
      wheels: this.taken,
      ignored: this.skipped,
    };
  }

  destroy(): void {
    window.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("keydown", this.onKey);
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.onUpdate);
    clearTimeout(this.hideTimer);
    this.hint.remove();
  }

  private readonly onUpdate = (_time: number, delta: number): void => {
    if (this.level.advance(delta, CALM)) this.scene.cameras.main.setZoom(this.level.current);
    // ถอดภาพแมพตามระดับใหม่เมื่อกล้องถึงระดับที่เลือกแล้วเท่านั้น: หมุนรวดเดียว 100 → 150% ถอดครั้งเดียวที่ 150 (ไม่ถอดที่ 125 ก่อน)
    else if (this.decodeScale() !== this.published) this.publishDecodeScale();
    this.aim();
  };

  /**
   * (G2.25) มือถือ: ระยะที่กล้องอยู่เหนือตัวเราตามขนาดจอและซูมตอนนี้
   * ซูมเปลี่ยน = เลื่อนกล้องตามในเฟรมเดียวกัน ตัวเราไม่ไหลบนจอ · ขนาดจอเปลี่ยน (หมุนจอ) = ไปที่ใหม่ทันที ไม่ไหลข้ามจอ
   */
  private aim(): void {
    if (!this.touch) return;
    const cam = this.scene.cameras.main;
    const before = this.lift;
    const screen = `${cam.width}x${cam.height}`;
    // (G2.28) หมุนจอหรือจอเปลี่ยนขนาด: มุมกว้างของจอใหม่ในเฟรมเดียวกัน
    if (screen !== this.screen && this.level.fit(phoneZoom(cam.width, cam.height))) cam.setZoom(this.level.current);
    this.lift = heroLift(cam.width, cam.height, cam.zoom);
    if (this.lift === before && screen === this.screen) return;
    cam.setFollowOffset(0, this.lift);
    cam.scrollY += before - this.lift;
    if (screen !== this.screen && this.target) cam.centerOn(this.target.x, this.target.y - this.lift);
    this.screen = screen;
  }

  private readonly onWheel = (e: WheelEvent): void => {
    if (e.defaultPrevented || e.target !== this.scene.game.canvas || wheelIgnored(e) || this.deps.blocked() || this.overHud(e.clientX, e.clientY)) {
      this.skipped += 1;
      return;
    }
    e.preventDefault();
    this.taken += 1;
    const notches = this.wheel.notches(e);
    if (notches !== 0) {
      this.level.stepBy(notches);
      this.announce();
    }
  };

  private readonly onKey = (e: KeyboardEvent): void => {
    // (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) เลข 0 แถวบนเป็นช่องสกิลแล้ว
    if (e.code !== "Home" && e.code !== "Numpad0") return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.deps.blocked() || typing(e.target)) return;
    this.reset(true);
  };

  /** จุดบนจอนี้อยู่บนแผง HUD ที่วาดทับเกม (canvas อื่นใน host ที่ไม่ใช่ผืนเกมและชั้นโลก) */
  /**
   * จุดนี้มีแผง HUD หรือหน้าต่างวาดทับเกมไหม: แผงบางส่วนปล่อยเมาส์ผ่าน (pointer-events: none) ล้อจึงถึงแคนวาสเกม
   * นับทุกชิ้นในกล่องเกม (ยกเว้นแคนวาสเกม ผืนโลก และป้ายซูมเอง) ที่ครอบจุดนี้ มองเห็น และวาดพื้นจริง:
   * แคนวาส/รูป หรือมีสีพื้น/ภาพพื้น/ขอบ (HUD แบบแคนวาสตอนนี้ และแผง DOM ของ V34 ทีม ค เช่นแชทและมินิแมป)
   * ไม่นับกล่องโปร่งที่คลุมทั้งจอ (ราก HUD) และตัวหนังสือลอยที่ไม่มีพื้น
   */
  private overHud(x: number, y: number): boolean {
    const game = this.scene.game.canvas;
    const host = game.parentElement;
    if (!host) return false;
    for (const el of host.querySelectorAll<HTMLElement>("*")) {
      if (el === game || el.classList.contains("art-world") || this.hint.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0 && x >= r.left && x < r.right && y >= r.top && y < r.bottom)) continue;
      if (paintsBox(el) && visible(el)) return true;
    }
    return false;
  }

  private announce(): void {
    this.label.value = `${this.level.percent}%`;
    this.placeHint();
    this.hint.hidden = false;
    this.hint.style.display = "flex";
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hideHint(), CAMERA_ZOOM.hintMs);
  }

  /**
   * ตำแหน่งป้าย: ใต้แผงมุมซ้ายบนของ HUD (V79 ของ Codex วางใต้ป้ายสถานที่มุมซ้ายบน) ไม่ทับปุ่มลัดกลางบนของ HUD V34
   * หาแผงที่วาดพื้นในมุมซ้ายบน (ซ้าย < 30% กว้าง · บน < 30% สูง · สูงไม่เกิน 40%) แล้ววางใต้แผงล่างสุด 10 px ชิดซ้ายเท่าแผง
   * ไม่มีแผงแบบนั้น (HUD ตัววาดชั่วคราว ?art=0 วาดใน Phaser) = กลางบน 18 px
   */
  private placeHint(): void {
    const game = this.scene.game.canvas;
    const host = game.parentElement;
    if (!host) return;
    // (G2.25) มือถือ: เหนือแป้นเดิน ไม่บังพื้นที่เล่นกลางจอ
    if (this.touch) {
      Object.assign(this.hint.style, { left: "calc(env(safe-area-inset-left, 0px) + 62px)", top: "auto", bottom: `calc(env(safe-area-inset-bottom, 0px) + ${STICK_ZONE.height + 10}px)`, transform: "none" });
      return;
    }
    const box = host.getBoundingClientRect();
    let left = Infinity;
    let bottom = -Infinity;
    for (const el of host.querySelectorAll<HTMLElement>("*")) {
      if (el === game || el.classList.contains("art-world") || this.hint.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.left - box.left > box.width * 0.3 || r.top - box.top > box.height * 0.3 || r.height > box.height * 0.4) continue;
      if (!paintsBox(el) || !visible(el)) continue;
      left = Math.min(left, r.left - box.left);
      bottom = Math.max(bottom, r.bottom - box.top);
    }
    const s = this.hint.style;
    if (Number.isFinite(bottom)) {
      s.left = `${Math.round(left)}px`;
      s.top = `${Math.round(bottom + 10)}px`;
      s.transform = "none";
    } else {
      s.left = "50%";
      s.top = "18px";
      s.transform = "translateX(-50%)";
    }
  }

  private hideHint(): void {
    clearTimeout(this.hideTimer);
    this.hint.hidden = true;
    this.hint.style.display = "none";
  }

  private publishDecodeScale(): void {
    this.published = this.decodeScale();
    this.scene.registry.set(DECODE_SCALE_KEY, this.published);
  }
}

function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

/** ชิ้นนี้วาดพื้นของตัวเองไหม (ไม่ใช่กล่องโปร่งที่ใช้จัดตำแหน่ง) */
function paintsBox(el: HTMLElement): boolean {
  if (el instanceof HTMLCanvasElement || el instanceof HTMLImageElement || el instanceof SVGElement) return true;
  const s = getComputedStyle(el);
  if (s.backgroundImage !== "none") return true;
  if (alphaOf(s.backgroundColor) > 0) return true;
  return parseFloat(s.borderTopWidth) > 0 && alphaOf(s.borderTopColor) > 0;
}

/** ค่าโปร่งของสี CSS ที่คำนวณแล้ว (rgb() = 1 · rgba(..., a) = a · transparent = 0) */
function alphaOf(color: string): number {
  if (color === "transparent") return 0;
  const m = /rgba?\(([^)]+)\)/.exec(color);
  if (!m) return 1;
  const parts = m[1]!.split(/[,\s/]+/).filter(Boolean);
  return parts.length >= 4 ? Number(parts[3]) : 1;
}

function visible(el: Element): boolean {
  for (let n: Element | null = el; n; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
  }
  return true;
}
