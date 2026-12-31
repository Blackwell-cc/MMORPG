// (G15.32 · แชมป์ 23 ธ.ค.) เจ้าของไม่เอาแถบเขียว Novice ซ้ายจอ (ui/novice-panel.ts เดิม) บนจอเลย
// - Novice ที่ Lv.10 ขึ้นไป: ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร (bag-v88) เปิดหน้าต่างเล็กนี้
//   เนื้อหาเดิมของแถบ: Warrior Mage Archer · โบนัสถาวร · ยืนยัน · ผลจากเซิร์ฟเวอร์ (sendChangeJob เดิม ไม่เปลี่ยนกติกา)
// - ถึง Lv.10 ระหว่างเล่น: ประกาศครั้งเดียวให้ไปคุยกับครูนาเดีย
// - ปุ่มทดลอง (EXP เพิ่ม 1 ระดับ · ถึง Lv.10 · ตัวใหม่) มีเฉพาะหน้าทดสอบในเครื่องที่ใส่ ?novicelab=1 (logic noviceLabAllowed)
// หน้าตาแบบกล่องยืนยันของหน้าต่างคลัง (กรอบ board · ปุ่มทอง) ไม่มีภาพใหม่ · data-novice-job / data-novice=choose ชื่อเดิม
import type { ChangeJobResult, NoviceLabMessage } from "@upclass/shared";
import { CLASS_PROFILES, FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { boardPaperBacking } from "../art/ui/board-picture.ts";
import {
  CLASS_CHOICE_LEVEL,
  CLASS_READY_NOTICE,
  SKILL_RESET_NOTICE,
  canChooseClass,
  changeJobText,
  choicePreview,
  noviceLabAllowed,
  reachedClassLevel,
} from "../logic/novice-choice.ts";
import type { GrowthView, NoticeTone } from "../view/renderer.ts";
import { CLASS_ANSWER_MS, CLASS_NO_ANSWER, warmClassPath } from "./class-path-page.ts";
import { keepInside } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-class-choice-style";
const CANVAS = { width: 1600, height: 900 } as const;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const board = questArt(QUEST_UI.board);
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
.ccw{position:fixed;inset:0;z-index:65;background:#0719114d;overflow:hidden;user-select:none;-webkit-user-select:none}
.ccw[hidden]{display:none}
.ccw *{box-sizing:border-box}
.ccw-stage{position:absolute;left:0;top:0;width:${CANVAS.width}px;height:${CANVAS.height}px;transform-origin:0 0;display:flex;align-items:center;justify-content:center;font:500 18px/1.4 Prompt,"Noto Sans Thai",system-ui,sans-serif;color:#382b23}
.ccw-panel{position:relative;isolation:isolate;width:620px;border:solid transparent;border-width:74px 59px 72px}
.ccw-panel::before{content:"";position:absolute;inset:-74px -59px -72px;z-index:-1;pointer-events:none;border:solid transparent;border-width:74px 59px 72px;border-image:url("${board}") 120 96 116 fill;background:${boardPaperBacking({ top: 74, side: 59, bottom: 72 })};filter:drop-shadow(0 6px 0 #20120ba6) drop-shadow(0 9px 18px #10080580)}
.ccw-panel>header{position:absolute;left:-15px;right:-15px;top:-66px;height:60px;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:600;color:#fff3d5;text-shadow:0 2px #0a241f}
.ccw-close{position:absolute;right:0;width:37px;height:37px;padding:0;border:0;background:none;cursor:pointer}
.ccw-close img{width:100%;height:100%;display:block}
.ccw-panel>section{margin:0 -20px;padding:18px 0 20px;display:grid;gap:14px;text-align:center}
.ccw-lead{margin:0;font-size:17px;color:#805839}
.ccw-jobs{display:flex;justify-content:center;gap:14px}
.ccw-gold,.ccw-pale{display:flex;align-items:center;justify-content:center;font:600 20px/1 Prompt,"Noto Sans Thai",system-ui,sans-serif;border-radius:8px;cursor:pointer;color:#472d1d}
.ccw-gold{min-width:220px;height:48px;padding:0 25px;margin:0 auto;background:linear-gradient(#ffe79c,#eab251);border:2px solid #945725;box-shadow:inset 0 0 0 2px #fff1bc,0 3px 0 #84451d}
.ccw-pale{min-width:140px;height:48px;padding:0 21px;background:linear-gradient(#fff9e4,#f2d79f);border:2px solid #865a31;box-shadow:inset 0 2px 1px #fff8df,0 3px 0 #654628}
.ccw-pale[aria-pressed=true]{background:linear-gradient(#e9f7e7,#a9d9a0);border-color:#1f6a4d;box-shadow:inset 0 0 0 2px #f3fff0,0 3px 0 #1f553f;color:#163f35}
.ccw-gold:hover:not(:disabled),.ccw-pale:hover{filter:brightness(1.05)}
.ccw-gold:disabled{filter:grayscale(.75) opacity(.6);cursor:default}
.ccw-gold:focus-visible,.ccw-pale:focus-visible,.ccw-close:focus-visible{outline:3px solid #ffda80;outline-offset:2px}
.ccw-info{margin:0;min-height:84px;white-space:pre-line;font-size:18px;color:#163f35;font-weight:600}
.ccw-reset{margin:0;padding:9px 14px;font-size:18px;font-weight:600;color:#7a3413;background:#ffedb8;border:2px solid #c98a35;border-radius:8px}
.ccw-status{margin:0;min-height:25px;font-size:17px;color:#b24a1c}
.ccw-status.ok{color:#15584b}
.novice-lab{position:fixed;left:12px;bottom:12px;z-index:40;display:flex;gap:6px;padding:6px;border-radius:8px;background:#113e36e6;border:1px solid #c5a15a;font:500 12px/1.4 Prompt,Tahoma,sans-serif}
.novice-lab b{color:#f2d48a;align-self:center;padding:0 4px}
.novice-lab button{font:inherit;cursor:pointer;background:#f1ddb0;color:#173b32;border:1px solid #bb9451;border-radius:5px;padding:5px 8px}
.novice-lab button:disabled{opacity:.5;cursor:default}
`;
  document.head.append(s);
}

/** หน้าต่างเลือกอาชีพ (เปิดจากปุ่มในหน้าตัวละคร) */
export class ClassChoiceWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly info: HTMLParagraphElement;
  private readonly confirm: HTMLButtonElement;
  private readonly status: HTMLParagraphElement;
  private readonly jobs: HTMLButtonElement[] = [];
  private selected: FirstClass | undefined;
  private growth: Pick<GrowthView, "jobId" | "statsAdded"> | undefined;
  private level = 1;
  private pending = false;
  private waitTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly choose: (job: FirstClass) => boolean) {
    ensureStyle();
    this.root = el("div", "ccw", document.body);
    this.root.hidden = true;
    this.stage = el("div", "ccw-stage", this.root);
    const panel = el("div", "ccw-panel", this.stage);
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "เลือกอาชีพ");
    keepInside(this.root);
    const head = el("header", "", panel);
    head.textContent = "เลือกอาชีพ";
    const close = el("button", "ccw-close", head);
    close.type = "button";
    close.setAttribute("aria-label", "ปิด");
    img(questArt(QUEST_UI.close), "", close);
    close.addEventListener("click", () => this.close());
    const body = el("section", "", panel);
    el("p", "ccw-lead", body).textContent = `ถึง Lv.${CLASS_CHOICE_LEVEL} แล้ว · เลือกได้ครั้งเดียว รับโบนัสถาวร`;
    const row = el("div", "ccw-jobs", body);
    for (const job of FIRST_CLASSES) {
      const b = el("button", "ccw-pale", row);
      b.type = "button";
      b.textContent = CLASS_PROFILES[job].name;
      b.dataset.noviceJob = job;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        this.selected = job;
        this.status.textContent = "";
        this.render();
      });
      this.jobs.push(b);
    }
    this.info = el("p", "ccw-info", body);
    // (G5.108) เห็นก่อนปุ่มยืนยันเสมอ
    el("p", "ccw-reset", body).textContent = SKILL_RESET_NOTICE;
    this.confirm = el("button", "ccw-gold", body);
    this.confirm.type = "button";
    this.confirm.textContent = "ยืนยันเปลี่ยนอาชีพ";
    this.confirm.dataset.novice = "choose";
    this.confirm.addEventListener("click", () => {
      if (!this.selected || !canChooseClass(this.growth?.jobId, this.level) || this.pending) return;
      this.pending = this.choose(this.selected);
      clearTimeout(this.waitTimer);
      if (this.pending) this.waitTimer = setTimeout(() => this.noAnswer(), CLASS_ANSWER_MS);
      this.render();
    });
    this.status = el("p", "ccw-status", body);
    this.status.setAttribute("role", "status");
    // กดพื้นมืดรอบหน้าต่าง = ปิด
    this.root.addEventListener("click", (e) => {
      if (e.target === this.root || e.target === this.stage) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** (G5.91) อาชีพที่กดดูอยู่ */
  get looking(): FirstClass | undefined {
    return this.isOpen ? this.selected : undefined;
  }

  update(g: Pick<GrowthView, "jobId" | "statsAdded">, level: number): void {
    this.growth = g;
    this.level = level;
    if (this.isOpen && !canChooseClass(g.jobId, level) && !this.pending) this.close();
    else if (this.isOpen) this.render();
  }

  open(): void {
    if (this.isOpen || !canChooseClass(this.growth?.jobId, this.level)) return;
    this.root.hidden = false;
    document.addEventListener("keydown", this.onKey, true);
    window.addEventListener("resize", this.onResize);
    this.layout();
    this.render();
    (this.jobs.find((b) => b.dataset.noviceJob === this.selected) ?? this.jobs[0])?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    document.removeEventListener("keydown", this.onKey, true);
    window.removeEventListener("resize", this.onResize);
  }

  /** (G5.117) ไม่มีคำตอบ (ครบเวลา หรือเพิ่งต่อเน็ตใหม่): ปล่อยปุ่ม */
  noAnswer(): void {
    if (!this.pending) return;
    clearTimeout(this.waitTimer);
    this.pending = false;
    this.status.textContent = CLASS_NO_ANSWER;
    this.status.classList.remove("ok");
    // เปลี่ยนอาชีพไปแล้วแต่คำตอบหาย: ปิด (เหมือน update ที่รอคำตอบอยู่)
    if (!canChooseClass(this.growth?.jobId, this.level)) this.close();
    this.render();
  }

  result(e: ChangeJobResult): void {
    this.pending = false;
    clearTimeout(this.waitTimer);
    // (G5.91) สำเร็จ = ปิดทันที ไม่บังแสงเปลี่ยนอาชีพ (เดิมการโหลดหน้าใหม่ปิดให้)
    if (e.ok) this.close();
    this.status.textContent = changeJobText(e);
    this.status.classList.toggle("ok", e.ok);
    this.render();
  }

  destroy(): void {
    clearTimeout(this.waitTimer);
    this.close();
    this.root.remove();
  }

  /** ทดสอบ */
  read() {
    return {
      open: this.isOpen,
      selected: this.selected ?? null,
      jobs: this.jobs.map((b) => b.textContent),
      info: this.info.textContent,
      confirmDisabled: this.confirm.disabled,
      status: this.status.textContent,
    };
  }

  private render(): void {
    const ready = canChooseClass(this.growth?.jobId, this.level);
    for (const b of this.jobs) b.setAttribute("aria-pressed", String(b.dataset.noviceJob === this.selected));
    this.info.textContent = this.selected ? choicePreview(this.selected, this.level) : "กดชื่ออาชีพเพื่อดูโบนัสก่อนเลือก";
    this.confirm.disabled = !this.selected || !ready || this.pending;
  }

  private layout(): void {
    const w = window.innerWidth, h = window.innerHeight;
    const scale = Math.max(0.1, Math.min(w / CANVAS.width, h / CANVAS.height));
    const x = Math.round((w - CANVAS.width * scale) / 2);
    const y = Math.round((h - CANVAS.height * scale) / 2);
    this.stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  private readonly onResize = () => this.layout();

  /** Esc ปิดหน้าต่างนี้ก่อน (หน้าตัวละครข้างหลังยังเปิด) */
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    e.preventDefault();
    this.close();
  };
}

/** ปุ่มทดลองของหน้าทดสอบในเครื่อง (?novicelab=1) · ผู้เล่นจริงไม่มี */
class NoviceLabStrip {
  private readonly root: HTMLDivElement;
  private readonly level: HTMLButtonElement;
  private readonly cap: HTMLButtonElement;

  constructor(send: (action: NoviceLabMessage["action"]) => void) {
    ensureStyle();
    this.root = el("div", "novice-lab", document.body);
    this.root.setAttribute("aria-label", "ปุ่มทดลอง Novice (หน้าทดสอบ)");
    keepInside(this.root);
    el("b", "", this.root).textContent = "ทดลอง";
    const button = (text: string, id: string, click: () => void) => {
      const b = el("button", "", this.root);
      b.type = "button";
      b.textContent = text;
      b.dataset.novice = id;
      b.addEventListener("click", click);
      return b;
    };
    this.level = button("EXP เพิ่ม 1 ระดับ", "level", () => send("level"));
    this.cap = button("EXP ถึง Lv.10", "to10", () => send("to10"));
    button("สร้างตัวทดลองอีกตัว", "new", () => {
      const url = new URL(location.href);
      url.searchParams.set("slot", "novice-" + crypto.randomUUID());
      location.assign(url.href);
    });
  }

  update(level: number): void {
    this.level.disabled = this.cap.disabled = level >= CLASS_CHOICE_LEVEL;
  }

  destroy(): void {
    this.root.remove();
  }
}

export interface NoviceChoiceHud {
  notice(text: string, tone: NoticeTone): void;
  /** ปุ่ม "เลือกอาชีพ" ในหน้าตัวละคร · undefined = ซ่อนปุ่ม */
  setClassChoice?(open: (() => void) | undefined): void;
}

/**
 * ตัวต่อของฉาก (FieldScene.onGrowth): ข้อมูลเติบโตของ Novice → ปุ่มในหน้าตัวละคร หน้าต่างเลือกอาชีพ ประกาศ Lv.10 และปุ่มทดลอง
 * เมธอดชื่อเดิมของแถบเดิม (update result destroy) ฉากจึงแก้แค่บรรทัดที่สร้าง
 */
export class NoviceChoice {
  private readonly window: ClassChoiceWindow;
  private readonly lab: NoviceLabStrip | undefined;
  private key = "";
  private lastLevel: number | undefined;
  private offered = false;

  constructor(
    send: (action: NoviceLabMessage["action"]) => void,
    choose: (job: FirstClass) => boolean,
    private readonly hud: NoviceChoiceHud,
  ) {
    this.window = new ClassChoiceWindow(choose);
    this.lab = noviceLabAllowed(location) ? new NoviceLabStrip(send) : undefined;
  }

  update(g: Pick<GrowthView, "jobId" | "statsAdded">, level: number): void {
    const key = [g.jobId, level, ...Object.values(g.statsAdded ?? {})].join("/");
    if (key === this.key) return;
    this.key = key;
    this.window.update(g, level);
    this.lab?.update(level);
    const ready = canChooseClass(g.jobId, level);
    if (ready !== this.offered) {
      this.offered = ready;
      // (G5.90) เควสเลือกอาชีพเปิด (Novice Lv.10): ภาพแผนผังอาชีพโหลดเงียบ ๆ หลังจอโหลดปิด
      if (ready) warmClassPath();
      this.hud.setClassChoice?.(ready ? () => this.window.open() : undefined);
    }
    if (reachedClassLevel(this.lastLevel, level, g.jobId)) this.hud.notice(CLASS_READY_NOTICE, "good");
    this.lastLevel = level;
  }

  /** (G5.91) อาชีพที่กดดูอยู่ในหน้าต่างเล็ก */
  get looking(): FirstClass | undefined {
    return this.window.looking;
  }

  result(e: ChangeJobResult): void {
    this.window.result(e);
  }

  /** (G5.117) เพิ่งต่อเน็ตใหม่ คำขอก่อนหลุดอาจไม่มีคำตอบแล้ว */
  noAnswer(): void {
    this.window.noAnswer();
  }

  destroy(): void {
    this.hud.setClassChoice?.(undefined);
    this.window.destroy();
    this.lab?.destroy();
  }
}
