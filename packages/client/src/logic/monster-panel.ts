// (G15.35 แชมป์ 25 ธ.ค.) กรอบข้อมูลมอนบนกลางจอ: มอนที่เราตีล่าสุดหรือเล็งอยู่ · ชื่อ เลเวล ธาตุ เลือด โล่ และผลธาตุบรรทัดเดียว
// ฟังก์ชันล้วน: อ่านสถานะห้อง ฮิตจากเซิร์ฟเวอร์ และตารางธาตุ shared เดียวกับเซิร์ฟเวอร์ ไม่คิดดาเมจเอง
import type { HitEvent } from "@upclass/shared";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { ELEMENT_EDGE_MULTIPLIER, ELEMENT_NAME, weakTo, type AttackElement, type Element } from "@upclass/shared/rules/elements.ts";
import { V34, blockRects, hudLayout, type Box } from "../art/hud/v34-layout.ts";

/** หายไปเมื่อไม่ได้สู้นานเท่านี้ */
export const MONSTER_PANEL_IDLE_MS = 5000;
/** หายไปเมื่อมอนอยู่ห่างตัวเราเกินนี้ (พิกเซลโลก) */
export const MONSTER_PANEL_RANGE = 900;
/** ผลธาตุของสกิลค้างไว้นานเท่านี้ ลูกธนู/ตีปกติที่ตามมาไม่ลบผลนั้นทันที */
const EDGE_HOLD_MS = 4000;
/** ขนาดกรอบในหน่วยแบบ (คูณ --t ของ HUD) */
export const MONSTER_PANEL_SIZE = { w: 420, h: 96 } as const;
const GAP = 8;

export interface PanelMonster {
  id: string;
  typeId: string;
  level?: number;
  hp: number;
  maxHp: number;
  shield?: number;
  shieldMax?: number;
  mode: string;
  x: number;
  y: number;
}

export interface MonsterPanelView {
  id: string;
  name: string;
  level: number;
  element: Element;
  hp: number;
  maxHp: number;
  /** 0–1 */
  hpPct: number;
  shield?: { now: number; max: number; pct: number };
  line: string;
  edge: "strong" | "weak" | "normal" | "none";
}

type JobKind = "plain" | "element";
/** Novice และ Warrior ตีธรรมดาทุกท่า · Archer และ Mage ตีตามธาตุสกิล */
export const jobKind = (jobId: string | undefined): JobKind => (jobId === "archer" || jobId === "mage" ? "element" : "plain");

const pct = (n: number, d: number) => (d > 0 ? Math.max(0, Math.min(1, n / d)) : 0);

/** บรรทัดผลธาตุ (คำไทยสั้น) */
export function edgeLine(job: JobKind, monster: Element, result?: { edge: "strong" | "weak" | "normal"; attack?: AttackElement }): string {
  const parts = [`ธาตุ${ELEMENT_NAME[monster]}`];
  if (job === "plain") parts.push("การตีของคุณไม่มีธาตุ ดาเมจปกติ");
  else if (result?.edge === "strong" || result?.edge === "weak")
    parts.push(`สกิล${ELEMENT_NAME[result.attack ?? "normal"]}ของคุณ${result.edge === "strong" ? "ได้เปรียบ" : "เสียเปรียบ"} ดาเมจ ×${ELEMENT_EDGE_MULTIPLIER[result.edge]}`);
  else if (result) parts.push("การตีของคุณได้ดาเมจปกติ");
  const weak = weakTo(monster);
  parts.push(weak.length ? `แพ้ธาตุ${weak.map((e) => ELEMENT_NAME[e]).join(" ")}` : "ไม่แพ้ธาตุใด");
  return parts.join(" · ");
}

/** จำว่ากำลังสู้กับตัวไหน: ฮิตจากการกระทำของเรา หรือเป้าที่เล็ง */
export class MonsterPanelTracker {
  private focus: string | undefined;
  private lastFight = -Infinity;
  private result: { id: string; edge: "strong" | "weak" | "normal"; attack?: AttackElement; at: number } | undefined;

  /** own = ฮิตนี้มาจากการกระทำของเรา (ActionEvent ที่ actorId = เรา) */
  hit(e: Pick<HitEvent, "targetId" | "targetKind" | "element">, now: number, own: boolean): void {
    if (e.targetKind !== "monster" || !own) return;
    this.focus = e.targetId;
    this.lastFight = now;
    if (e.element) this.result = { id: e.targetId, edge: e.element.edge, attack: e.element.attack, at: now };
    else if (!this.result || this.result.id !== e.targetId || now - this.result.at > EDGE_HOLD_MS) this.result = { id: e.targetId, edge: "normal", at: now };
  }

  /** เป้าที่เล็งอยู่ (ล็อกยิง/ตี) นับเป็นกำลังสู้ */
  aim(id: string | undefined, now: number): void {
    if (!id) return;
    this.focus = id;
    this.lastFight = now;
  }

  clear(): void {
    this.focus = undefined;
    this.result = undefined;
  }

  view(now: number, get: (id: string) => PanelMonster | undefined, me: { x: number; y: number } | undefined, jobId: string | undefined): MonsterPanelView | undefined {
    const id = this.focus;
    if (!id) return undefined;
    const m = get(id);
    const far = !!m && !!me && Math.hypot(m.x - me.x, m.y - me.y) > MONSTER_PANEL_RANGE;
    if (!m || m.mode === "dead" || m.hp <= 0 || far || now - this.lastFight > MONSTER_PANEL_IDLE_MS) {
      this.clear();
      return undefined;
    }
    const def = MONSTER_TYPES[m.typeId];
    const element = (def?.element ?? "normal") as Element;
    const job = jobKind(jobId);
    const r = this.result?.id === id ? this.result : undefined;
    const sm = m.shieldMax ?? 0;
    return {
      id,
      name: def?.name ?? m.typeId,
      level: m.level ?? def?.level ?? 1,
      element,
      hp: Math.max(0, Math.round(m.hp)),
      maxHp: Math.round(m.maxHp),
      hpPct: pct(m.hp, m.maxHp),
      ...(sm > 0 ? { shield: { now: Math.max(0, Math.round(m.shield ?? 0)), max: sm, pct: pct(m.shield ?? 0, sm) } } : {}),
      line: edgeLine(job, element, r),
      edge: job === "plain" ? "normal" : r?.edge ?? "none",
    };
  }
}

/**
 * ที่วางบนจอ: กลางจอ ใต้แถวปุ่มลัดบน · ไม่ทับกรอบตัวละคร แผนที่ย่อ แถวปุ่มลัด และแถบล่าง
 * scale = --t ของ HUD (ย่อลงเองถ้าช่องระหว่างกรอบตัวละครกับแผนที่ย่อแคบ)
 */
export function monsterPanelPlace(width: number, height: number, percent: number): { x: number; y: number; scale: number; box: Box; noticePush: number } {
  const L = hudLayout(width, height, percent);
  const b = blockRects(width, height, percent);
  const top = b.shortcuts.y + b.shortcuts.h + GAP;
  // ช่องว่างแนวนอนที่ใช้ได้: ระหว่างกรอบตัวละครกับแผนที่ย่อ ถ้ากรอบอยู่ต่ำกว่าสองกล่องนั้นก็ใช้ทั้งจอ
  const left = b.status.y + b.status.h > top ? b.status.x + b.status.w + GAP : L.margin;
  const right = b.minimap.y + b.minimap.h > top ? b.minimap.x - GAP : width - L.margin;
  const room = Math.max(1, right - left);
  const scale = Math.min(L.css, room / MONSTER_PANEL_SIZE.w);
  const w = MONSTER_PANEL_SIZE.w * scale;
  const h = MONSTER_PANEL_SIZE.h * scale;
  const x = Math.round(Math.min(Math.max(width / 2 - w / 2, left), right - w));
  const y = Math.round(top);
  return { x, y, scale, box: { x, y, w, h }, noticePush: Math.max(0, Math.ceil(y + h + GAP - noticeTop(width, height, percent))) };
}

/** ขอบบนของแถวข้อความแจ้งกลางจอ · สูตรเดียวกับ ArtHud.layout (เทสต์ตรวจว่าตรงกัน) */
export function noticeTop(width: number, height: number, percent: number): number {
  const L = hudLayout(width, height, percent);
  return Math.round(L.stacked ? L.topY + 340 * L.css : L.margin + (V34.shortcuts.labelY + 14 - V34.shortcuts.anchor.y) * L.canvas);
}

