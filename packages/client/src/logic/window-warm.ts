// (G18.82 แชมป์ · 25 ธ.ค. 2026) เปิดกระเป๋า (I) และหน้าต่างสกิล (K) ครั้งแรกค้าง 90–190 ms:
// การ์ดจอสร้าง pipeline ให้ CSS ของหน้าต่างตอนวาดครั้งแรก (แบบเดียวกับ G18.80 · trace ของ E: D:/upclass-tmp/E/g1879/)
// ที่นี่: ใต้จอโหลดแรกที่ทึบอยู่ เปิดหน้าต่างจริงไว้ไม่กี่เฟรมแล้วปิด (กดปุ่มเมนูเดียวกับผู้เล่น) · ลำดับขั้นอย่างเดียว ไม่แตะ DOM
//   - ทำครั้งเดียวต่อหน้า เฉพาะจอโหลดแรก (บทสอนนับว่ากระเป๋าเปิดอยู่ตลอดช่วงนั้น: เปิดปิดไม่ทำให้บทสอนเดิน)
//   - รอภาพของหน้าต่างมาครบก่อน (หน้าต่างที่ไม่มีภาพได้ pipeline ไม่ครบ) · รอนานเกินไม่รอ
//   - ปิดด้วยปุ่มเดิมเฉพาะเมื่อหน้าต่างเปิดอยู่จริง (กดซ้ำตอนไม่ได้เปิด = เปิดค้าง) · จอโหลดหายกลางทาง = ปิดคืนทันที
//   - Mage: หน้าต่างสกิลของ Mage อยู่นอก HUD (ตรวจว่าเปิดอยู่ไม่ได้) จึงเตรียมเฉพาะกระเป๋า
//   - (G18.82 รอบ 2) แผนที่ (M) และปาร์ตี้ (P) เปิดครั้งแรกค้าง 102–121 ms: ฉากส่งตัวเปิด/ปิด/ตรวจมาให้ (extra) เพราะไม่ได้อยู่ใน HUD
//     เปิดแล้วไม่ส่งอะไรไปเซิร์ฟเวอร์ ไม่เดินบทสอน ไม่จดว่าเห็น ไม่จับโฟกัส · ไม่มีตัวเปิด (เช่นเซิร์ฟเวอร์ไม่มีปาร์ตี้) = ข้าม
import type { RestItems } from "./entry-rest.ts";

export type WindowWarmAction = "bag" | "skills" | SceneWindowAction;
/** panel = (G18.80 รอบ 4) กรอบมอนที่ขึ้นเมื่อตีโดนครั้งแรก: Chrome วาดซ้ำทับของเดิม (แบบ msaa load) ทุกเฟรมที่เลือด/เกราะเปลี่ยน */
/** hotbar = (G18.80 รอบ 5) แถบลัดวาดเฉพาะช่อง (G18.85): วงคูลดาวน์แรกตัดกรอบ คัดลอกชั้นฐาน แล้ววาดช่องทับของเดิม */
/** pieces = (G18.119 G18.120) ชิ้นตัวอย่างของการวาดที่ไม่มีหน้าต่างไหนใช้ตอนจอโหลด (ui/first-paint-pieces.ts) ไม่ใช่หน้าต่างจริง */
export type SceneWindowAction = "map" | "party" | "pieces" | "panel" | "hotbar";
const SCENE_ACTIONS: readonly SceneWindowAction[] = ["map", "party", "pieces", "panel", "hotbar"];
/** หน้าต่างของฉาก (ไม่ได้อยู่ใน HUD): เปิด ปิด และเปิดอยู่ไหม */
import { MonsterPanelTracker, type MonsterPanelView, type PanelMonster } from "./monster-panel.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { ELEMENTS } from "@upclass/shared/rules/elements.ts";

export interface SceneWindow {
  open(): void;
  close(): void;
  isOpen(): boolean;
}
/** ?winwarm=0 ปิด (วัดเทียบ) · ค่าเริ่ม under = เปิดใต้จอโหลด · thin = จอโหลดโปร่ง 0.1% ระหว่างนั้น (Chrome ไม่ข้ามของที่จอทึบบัง) */
export type WindowWarmMode = "off" | "under" | "thin";
export function windowWarmMode(search: string): WindowWarmMode {
  const v = new URLSearchParams(search).get("winwarm");
  return v === "0" ? "off" : v === "thin" ? "thin" : "under";
}

/** เฟรมที่เปิดค้างต่อหน้าต่าง (ให้ Chrome วาดและส่งขึ้นจอจริงก่อนปิด) */
export const WINDOW_HOLD_FRAMES = 6;
/** เฟรมที่รอภาพหน้าต่าง/หน้าต่างอื่นปิด ก่อนเลิกรอ (ราว 4 วินาทีที่ 60 fps) */
export const WINDOW_WAIT_FRAMES = 240;

export interface WindowWarmDeps {
  /** กดปุ่มเมนูเดียวกับผู้เล่น (สลับเปิด/ปิด) */
  press(action: "bag" | "skills"): void;
  /** มีหน้าต่างของ HUD เปิดอยู่ไหม */
  anyOpen(): boolean;
  /** ภาพของหน้าต่างมาครบแล้ว */
  picturesReady(): boolean;
  /** จอโหลดโปร่งนิดหนึ่ง (โหมด thin) · on = ระหว่างเปิดหน้าต่าง */
  thin?(on: boolean): void;
  /** เงียบเสียงเปิด/ปิดหน้าต่าง (เรียกก่อนกดทุกครั้ง: ผู้เล่นไม่ได้กด) */
  hush?(): void;
  /** (รอบ 2) หน้าต่างของฉาก อ่านตอนเริ่ม (ฉากส่งมาทีหลังได้) */
  extra?(): Partial<Record<SceneWindowAction, SceneWindow>>;
}

export interface WindowWarmLog {
  action: WindowWarmAction;
  /** เฟรมที่รอก่อนเปิด */
  waited: number;
  /** เปิดจริงไหม (กดแล้วหน้าต่างไม่ขึ้น = false) */
  opened: boolean;
}

type State = { kind: "wait"; frames: number } | { kind: "open"; frames: number; opened: boolean; waited: number } | { kind: "done" };

/** หน้าต่างที่ต้องให้จอโหลดโปร่งนิดหนึ่งแม้โหมด under (มีชั้นเบลอที่ถูกบังแล้วไม่วาด) */
//   panel: ชั้น DOM ที่ถูกบังทั้งหมด Chrome อาจไม่วาด (เหมือนแผนที่) จึงโปร่ง .999 ไว้ก่อน
//   hotbar: canvas ของแถบลัดอยู่ใต้จอโหลดเหมือนกัน โปร่ง .999 ไว้ก่อน (ไม่มีผลเสีย)
//   pieces: ชิ้น DOM ที่ถูกบังทั้งหมด เหมือน panel
export const THIN_ACTIONS: ReadonlySet<WindowWarmAction> = new Set(["map", "pieces", "panel", "hotbar"]);

/**
 * (G18.80 รอบ 5) คูลดาวน์ปลอมของแถบลัดใต้จอโหลด: เฟรมคู่/คี่ต่างกันเสมอ (ตัวเลข 4 กับ 2 ของ 5 วินาที)
 * HUD เห็นวงเปลี่ยนอย่างเดียวทุกเฟรม = วาดเฉพาะช่องแบบเดียวกับตอนใช้สกิล/ยา/พุ่งครั้งแรก · ฉากส่งค่าจริงคืนในเฟรมถัดไปเอง
 */
export function hotbarWarmCooldown(frame: number): { remainingMs: number; totalMs: number } {
  return { remainingMs: frame % 2 === 1 ? 3400 : 1600, totalMs: 5000 };
}

/**
 * (G18.80 รอบ 6) กรอบมอนค้างไว้นานกว่าหน้าต่างอื่น: ทุกเฟรมเปลี่ยนชนิดมอน (แถวธาตุสร้างใหม่) · 12 เฟรม ≈ 0.2 วินาทีที่ 60 fps
 * Novice ฆ่าตัวแรก 703 ms (g8n-6): trace มี DOM แบบ msaa load 8 แบบ ตอน Chrome วาด section.mpanel ใหม่ (ไอคอนธาตุ 4 รูป ตัวเลข เงาตัวอักษร)
 *   ตัวเตรียมรอบ 4 ใช้มอนชนิดเดียวตลอด แถวธาตุจึงไม่เคยถูกสร้างใหม่ทับของเดิม
 */
export const PANEL_HOLD_FRAMES = 12;
const PANEL_WARM_EDGES = ["strong", "weak", "normal"] as const;
export function holdFrames(action: WindowWarmAction): number {
  return action === "panel" ? PANEL_HOLD_FRAMES : WINDOW_HOLD_FRAMES;
}

/** (รอบ 6) ชนิดมอนที่กรอบมอนเตรียม: ของแมพนี้ก่อน แล้วเติมให้ครบทุกธาตุ (แถวธาตุต่างกันตามธาตุมอนเท่านั้น) · มีอยู่จริงใน MONSTER_TYPES */
export function panelWarmTypes(mapTypes: readonly string[]): string[] {
  const known = mapTypes.filter((t, i) => MONSTER_TYPES[t] && mapTypes.indexOf(t) === i);
  const elementOf = (t: string) => MONSTER_TYPES[t]?.element ?? "normal";
  const have = new Set(known.map(elementOf));
  for (const e of ELEMENTS) {
    if (have.has(e)) continue;
    const t = Object.keys(MONSTER_TYPES).find((k) => elementOf(k) === e);
    if (t) { known.push(t); have.add(e); }
  }
  return known.length ? known : ["slime.leaf"];
}

/**
 * (G18.80 รอบ 4) กรอบมอนสำหรับเตรียมใต้จอโหลด: เลือดและเกราะสลับทุกเฟรม (Chrome วาดซ้ำทับของเดิม = แบบที่ตีค้างครั้งแรกสร้าง)
 * frame คู่/คี่ต่างกันเสมอ · ใช้ตัวติดตามจริง (ชื่อ สีชื่อ แถวธาตุ เหมือนตีจริง) · ไม่อ่าน/ส่งอะไรถึงห้อง
 */
export function panelWarmView(frame: number, typeId: string, jobId: string | undefined, myLevel: number | undefined): MonsterPanelView | undefined {
  const t = new MonsterPanelTracker();
  t.hit({ targetId: "warm", targetKind: "monster" }, 0, true);
  const odd = frame % 2 === 1;
  // (รอบ 6) เกราะมีบ้างไม่มีบ้าง (แถบเกราะโผล่/หาย = จัดวางใหม่) · ขอบได้เปรียบ/เสียเปรียบ/ปกติสลับ (เงาเรืองของแถวธาตุ)
  const shield = frame % 4 < 2;
  const m: PanelMonster = { id: "warm", typeId, hp: odd ? 61 : 87, maxHp: 100, shield: shield ? (odd ? 3 : 7) : 0, shieldMax: shield ? 10 : 0, mode: "idle", x: 0, y: 0 };
  const v = t.view(0, () => m, { x: 0, y: 0 }, jobId, myLevel);
  return v && { ...v, edge: PANEL_WARM_EDGES[frame % PANEL_WARM_EDGES.length]! };
}

export class WindowWarm {
  private steps: WindowWarmAction[] | undefined;
  private cls: string | undefined;
  private state: State = { kind: "wait", frames: 0 };
  private planned = false;
  /** เคยเห็นจอโหลดพร้อมแล้ว: จอนั้นหายเมื่อไร = จบ (ไม่ทำตอนเปลี่ยนแมพที่บทสอนนับกระเป๋าจริง) */
  private wasActive = false;
  readonly log: WindowWarmLog[] = [];
  /** จบเพราะจอโหลดหาย/รอนานเกิน (ไว้ดูตอนพัฒนา) */
  stopped: "" | "cover" | "timeout" = "";

  constructor(private readonly deps: WindowWarmDeps, private readonly mode: WindowWarmMode = "under") {
    if (mode === "off") this.state = { kind: "done" };
  }

  /** อาชีพของเรา (เรียกซ้ำได้ ใช้ค่าล่าสุดก่อนเปิดหน้าต่างแรก) · อาชีพยังไม่รู้หรือ Mage = เฉพาะกระเป๋า */
  plan(cls: string | undefined): void {
    if (this.state.kind === "done") return;
    this.planned = true;
    if (cls) this.cls = cls;
  }

  /** ขั้นตอนตอนนี้ (ไว้ตรวจใน e2e) */
  get phase(): { kind: State["kind"]; action: WindowWarmAction | undefined } {
    return { kind: this.state.kind, action: this.state.kind === "done" ? undefined : this.steps?.[0] };
  }

  get done(): boolean {
    return this.state.kind === "done";
  }

  /** จอโหลดนับเป็นงานหนึ่งชิ้น (วางแผนแล้วเท่านั้น) */
  items(): RestItems {
    if (this.mode === "off" || !this.planned) return { done: 0, total: 0 };
    return { done: this.done ? 1 : 0, total: 1 };
  }

  /** เรียกทุกเฟรม · active = จอโหลดแรกยังบังอยู่และของในจอครบ */
  frame(active: boolean): void {
    const s = this.state;
    if (s.kind === "done") return;
    if (!active) {
      // จอโหลดแรกหายกลางทาง: คืนหน้าต่างที่เราเปิด แล้วเลิก (ทำแค่จอโหลดแรก)
      if (s.kind === "open") this.close(s);
      if (this.wasActive) this.finish("cover");
      return;
    }
    this.wasActive = true;
    if (!this.planned) return;
    if (!this.steps) {
      const extra = this.deps.extra?.() ?? {};
      this.steps = this.cls && this.cls !== "mage" && this.cls !== "cleric" ? ["bag", "skills"] : ["bag"];
      for (const a of SCENE_ACTIONS) if (extra[a]) this.steps.push(a);
    }
    const action = this.steps[0];
    if (!action) return this.finish("");
    if (s.kind === "wait") {
      if (!this.deps.picturesReady() || this.anyOpen()) {
        s.frames++;
        if (s.frames > WINDOW_WAIT_FRAMES) this.finish("timeout");
        return;
      }
      // แผนที่มี backdrop-filter: ใต้จอโหลดทึบ Chrome ไม่วาดชั้นเบลอ (ถูกบังทั้งหมด) จึงไม่สร้างงานวาดเบลอ
      //   วัด 25 ธ.ค.: under M ยังค้าง 102–108 ms · thin 11–40 ms → โหมด under โปร่ง 0.1% เฉพาะตอนเปิดแผนที่
      this.deps.thin?.(this.mode === "thin" || THIN_ACTIONS.has(action));
      this.deps.hush?.();
      this.openOne(action);
      this.state = { kind: "open", frames: 0, opened: this.isOpen(action), waited: s.frames };
      return;
    }
    s.frames++;
    if (s.frames < holdFrames(action)) return;
    this.close(s);
    this.log.push({ action, waited: s.waited, opened: s.opened });
    this.steps?.shift();
    this.state = { kind: "wait", frames: 0 };
    if (!this.steps?.length) this.finish("");
  }

  private close(s: { opened: boolean }): void {
    const action = this.steps?.[0];
    if (action && s.opened && this.isOpen(action)) {
      this.deps.hush?.();
      this.closeOne(action);
    }
    this.deps.thin?.(false);
  }

  private scene(action: WindowWarmAction): SceneWindow | undefined {
    return action === "bag" || action === "skills" ? undefined : this.deps.extra?.()[action];
  }

  private openOne(action: WindowWarmAction): void {
    const w = this.scene(action);
    if (w) w.open();
    else if (action === "bag" || action === "skills") this.deps.press(action);
  }

  private closeOne(action: WindowWarmAction): void {
    const w = this.scene(action);
    if (w) w.close();
    else if (action === "bag" || action === "skills") this.deps.press(action);
  }

  private isOpen(action: WindowWarmAction): boolean {
    const w = this.scene(action);
    if (w) return w.isOpen();
    return action === "bag" || action === "skills" ? this.deps.anyOpen() : false;
  }

  /** มีหน้าต่างใดเปิดอยู่ (ของ HUD หรือของฉาก): รอ ไม่แตะ */
  private anyOpen(): boolean {
    if (this.deps.anyOpen()) return true;
    const extra = this.deps.extra?.() ?? {};
    return Object.values(extra).some((w) => w?.isOpen());
  }

  private finish(why: "" | "cover" | "timeout"): void {
    this.stopped = why;
    this.state = { kind: "done" };
    this.deps.thin?.(false);
  }
}
