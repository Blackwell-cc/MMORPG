// กล่องบทพูด แผงกระดานภารกิจ และจอเปลี่ยนแมพ · เจ้าของไฟล์: ลูกทีม ค (12 ธันวาคม 2026)
// หน้าตาชั่วคราว: สี กรอบ และฟอนต์ Prompt จาก HUD V34 ที่อนุมัติแล้ว (กรอบมินิแมป A, กล่องข้อความ) ไม่มีภาพใหม่
// ต้องขอกรอบจริงจาก Codex: กล่องบทพูด NPC, แผงกระดานภารกิจ, จอเปลี่ยนแมพ (ดูรายการในรายงานทีม ค)
// แผงเหล่านี้แสดงอย่างเดียว ข้อความบทพูดมาจากเซิร์ฟเวอร์ (S2C.interaction) ความคืบหน้าภารกิจมาจาก S2C.quest
import { ensureHudStyle } from "../art/hud/assets.ts";
import { TH } from "../logic/text-th.ts";
import type { TrackerLine } from "../logic/town.ts";

const STYLE_ID = "upclass-town-panels-style";
/** จอเปลี่ยนแมพแสดงอย่างน้อยเท่านี้ให้อ่านชื่อแมพทัน · ไม่ถ่วงการเข้าห้อง (เข้าห้องใหม่ไปพร้อมกันระหว่างนี้) */
export const TRANSFER_SCREEN_MIN_MS = 400;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  parent?.append(node);
  return node;
}

/** คลิกในแผงไม่ส่งต่อเป็นการคลิกในเกม (Phaser ฟังเมาส์ทั้งหน้า) */
function keepFromGame(node: HTMLElement): void {
  node.addEventListener("mousedown", (e) => e.stopPropagation());
  node.addEventListener("pointerdown", (e) => e.stopPropagation());
}

function button(parent: HTMLElement, cls: string, text: string, onClick: () => void, label?: string): HTMLButtonElement {
  const b = el("button", cls, parent);
  b.type = "button";
  b.textContent = text;
  if (label) b.setAttribute("aria-label", label);
  b.addEventListener("click", onClick);
  return b;
}

/** กล่องบทพูดล่างจอ: ชื่อ NPC + ทีละบรรทัด · E หรือ "ต่อไป" เลื่อนบรรทัด บรรทัดสุดท้ายแล้วปิด · Esc ปิด */
export class TalkDialog {
  private readonly root: HTMLDivElement;
  private readonly name: HTMLSpanElement;
  private readonly text: HTMLParagraphElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly page: HTMLSpanElement;
  private lines: string[] = [];
  private index = 0;
  npcId = "";

  constructor(host: HTMLElement) {
    ensureHudStyle();
    ensureStyle();
    this.root = el("div", "tdlg", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    keepFromGame(this.root);
    const head = el("div", "tdlg-head", this.root);
    el("i", "tdlg-bubble", head);
    this.name = el("span", "tdlg-name", head);
    button(head, "tpanel-close", "×", () => this.close(), TH.town.close);
    this.text = el("p", "tdlg-text", this.root);
    this.text.setAttribute("aria-live", "polite");
    const foot = el("div", "tdlg-foot", this.root);
    this.page = el("span", "tdlg-page", foot);
    const hint = el("span", "tdlg-hint", foot);
    hint.textContent = TH.town.closeHint;
    this.nextBtn = button(foot, "tdlg-next", TH.town.next, () => this.next());
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(npcId: string, name: string, lines: readonly string[]): void {
    this.npcId = npcId;
    this.lines = lines.length > 0 ? [...lines] : ["…"];
    this.index = 0;
    this.name.textContent = name;
    this.root.hidden = false;
    this.show();
  }

  /** ไปบรรทัดถัดไป คืน false เมื่อปิดไปแล้ว (บรรทัดสุดท้าย) */
  next(): boolean {
    if (!this.isOpen) return false;
    if (this.index + 1 >= this.lines.length) {
      this.close();
      return false;
    }
    this.index += 1;
    this.show();
    return true;
  }

  close(): void {
    this.root.hidden = true;
    this.npcId = "";
  }

  read(): { open: boolean; npcId: string; name: string; line: string; index: number; count: number } {
    return {
      open: this.isOpen,
      npcId: this.npcId,
      name: this.name.textContent ?? "",
      line: this.lines[this.index] ?? "",
      index: this.index,
      count: this.lines.length,
    };
  }

  destroy(): void {
    this.root.remove();
  }

  private show(): void {
    this.text.textContent = this.lines[this.index] ?? "";
    const last = this.index + 1 >= this.lines.length;
    this.nextBtn.textContent = last ? TH.town.close : `${TH.town.next} ▸`;
    this.page.textContent = this.lines.length > 1 ? `${this.index + 1}/${this.lines.length}` : "";
  }
}

/** แผงกระดานภารกิจกลางจอ: รายการภารกิจกับความคืบหน้าจากเซิร์ฟเวอร์ · Esc หรือ × ปิด · คลิกนอกแผงปิด */
export class QuestBoard {
  private readonly root: HTMLDivElement;
  private readonly list: HTMLDivElement;
  private key = "";

  constructor(host: HTMLElement) {
    ensureHudStyle();
    ensureStyle();
    this.root = el("div", "tboard", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.addEventListener("pointerdown", (e) => {
      if (e.target === this.root) this.close();
    });
    keepFromGame(this.root);
    const frame = el("div", "tboard-frame", this.root);
    const head = el("div", "tboard-head", frame);
    el("i", "tboard-diamond", head);
    el("span", "tboard-title", head).textContent = TH.town.boardTitle;
    el("span", "tboard-hint", head).textContent = TH.town.boardCloseHint;
    button(head, "tpanel-close", "×", () => this.close(), TH.town.close);
    this.list = el("div", "tboard-list", frame);
    el("p", "tboard-note", frame).textContent = TH.town.boardNote;
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(lines: readonly TrackerLine[]): void {
    this.root.hidden = false;
    this.key = "";
    this.update(lines);
  }

  update(lines: readonly TrackerLine[]): void {
    const key = JSON.stringify(lines);
    if (key === this.key) return;
    this.key = key;
    if (lines.length === 0) {
      const empty = el("p", "tboard-empty");
      empty.textContent = TH.town.boardEmpty;
      this.list.replaceChildren(empty);
      return;
    }
    this.list.replaceChildren(
      ...lines.map((q) => {
        const row = el("div", q.completed ? "tboard-quest done" : "tboard-quest");
        row.dataset.quest = q.questId;
        el("b", "", row).textContent = q.title;
        el("span", "", row).textContent = q.objective;
        el("strong", "", row).textContent = q.completed ? `✓ ${TH.town.questDone}` : TH.town.questProgress(q.progress, q.goal);
        return row;
      }),
    );
  }

  close(): void {
    this.root.hidden = true;
  }

  read(): { open: boolean; rows: string[] } {
    return { open: this.isOpen, rows: [...this.list.children].map((c) => (c.textContent ?? "").trim()) };
  }

  destroy(): void {
    this.root.remove();
  }
}

/** จอเปลี่ยนแมพสั้น ๆ: มืดลงพร้อมชื่อแมพปลายทาง จนห้องใหม่ส่งตำแหน่งเราแล้วจางออก */
export class TransferScreen {
  private readonly root: HTMLDivElement;
  private readonly title: HTMLDivElement;
  private readonly hint: HTMLElement;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private fadeTimer: ReturnType<typeof setTimeout> | undefined;
  shownAt = 0;
  /** ครั้งล่าสุดแสดงนานเท่าไรก่อนเริ่มจาง (ms) */
  lastShownMs = 0;

  constructor(host: HTMLElement) {
    ensureHudStyle();
    ensureStyle();
    this.root = el("div", "tswitch", host);
    this.root.hidden = true;
    keepFromGame(this.root);
    const box = el("div", "tswitch-box", this.root);
    this.title = el("div", "tswitch-title", box);
    this.hint = el("small", "", box);
  }

  get isShown(): boolean {
    return !this.root.hidden && !this.root.classList.contains("out");
  }

  show(mapName: string): void {
    this.clearTimers();
    this.title.textContent = TH.transfer.going(mapName);
    this.hint.textContent = TH.transfer.wait;
    this.root.classList.remove("out");
    this.root.hidden = false;
    this.shownAt = performance.now();
  }

  /** มาถึงแล้ว: รอให้แสดงครบ TRANSFER_SCREEN_MIN_MS แล้วบอกชื่อแมพที่ถึงพร้อมจางออก */
  arrive(mapName: string): void {
    if (this.root.hidden || this.fadeTimer) return;
    const left = () => TRANSFER_SCREEN_MIN_MS - (performance.now() - this.shownAt);
    const fade = () => {
      // ตัวจับเวลาอาจมาก่อนกำหนดเล็กน้อย: ยังไม่ครบก็รอส่วนที่เหลือ
      if (left() > 0) {
        this.fadeTimer = setTimeout(fade, Math.ceil(left()));
        return;
      }
      this.fadeTimer = undefined;
      this.lastShownMs = performance.now() - this.shownAt;
      this.title.textContent = TH.transfer.arrived(mapName);
      this.hint.textContent = "";
      this.root.classList.add("out");
      this.hideTimer = setTimeout(() => {
        this.hideTimer = undefined;
        this.root.hidden = true;
        this.root.classList.remove("out");
      }, 450);
    };
    this.fadeTimer = setTimeout(fade, Math.max(0, Math.ceil(left())));
  }

  private clearTimers(): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    if (this.fadeTimer) clearTimeout(this.fadeTimer);
    this.hideTimer = this.fadeTimer = undefined;
  }

  read(): { shown: boolean; text: string; lastShownMs: number } {
    return { shown: this.isShown, text: this.title.textContent ?? "", lastShownMs: Math.round(this.lastShownMs) };
  }

  destroy(): void {
    this.clearTimers();
    this.root.remove();
  }
}

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
.tdlg,.tboard,.tswitch{font:500 17px Prompt,Tahoma,sans-serif;color:#fff1ce;user-select:none;-webkit-user-select:none}
.tdlg *,.tboard *,.tswitch *{box-sizing:border-box}
.tdlg[hidden],.tboard[hidden],.tswitch[hidden]{display:none!important}
.tpanel-close{cursor:pointer;padding:0;display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;border:2px solid #302719;background:#fff1cd;color:#2b352b;font:bold 22px Arial,sans-serif;line-height:1;box-shadow:0 2px #604a2b}
.tpanel-close:focus-visible,.tdlg-next:focus-visible{outline:3px solid #fff2ad}
.tdlg{position:absolute;left:50%;bottom:150px;z-index:45;transform:translateX(-50%);width:min(640px,calc(100% - 32px));border:2px solid #dfb463;outline:2px solid #152923;border-radius:16px 7px;box-shadow:0 8px 20px #000a;background:linear-gradient(#255649,#12332e);padding:6px 14px 12px}
.tdlg-head{display:flex;align-items:center;gap:10px;padding:2px 0 6px}
.tdlg-bubble{flex:none;width:24px;height:17px;border-radius:6px;background:#96ecc0;position:relative}
.tdlg-bubble::after{content:"";position:absolute;left:5px;bottom:-7px;border-left:0 solid transparent;border-right:7px solid transparent;border-top:8px solid #96ecc0}
.tdlg-name{flex:1;font-weight:600;font-size:20px;color:#9bf5c9}
.tdlg-text{margin:0;min-height:56px;padding:10px 14px;border-radius:9px;background:#fff1cf;color:#173b31;font-size:19px;line-height:1.55}
.tdlg-foot{display:flex;align-items:center;gap:14px;padding-top:9px}
.tdlg-page{min-width:34px;color:#cde0d6;font-size:14px}
.tdlg-hint{flex:1;font-size:14px;color:#9bf5c9}
.tdlg-next{cursor:pointer;padding:4px 18px;border-radius:9px;border:2px solid #302719;background:#ffe3a1;color:#243d32;font:600 16px Prompt,Tahoma,sans-serif;box-shadow:0 2px #604a2b}
.tboard{position:absolute;inset:0;z-index:46;display:grid;place-items:center;background:#06151f80}
.tboard-frame{width:min(560px,calc(100% - 32px));border:2px solid #dfb463;outline:2px solid #152923;border-radius:16px 7px;box-shadow:0 8px 24px #000a;background:linear-gradient(#255649,#12332e);padding:6px 10px 12px}
.tboard-head{display:flex;align-items:center;gap:10px;padding:4px 2px 8px 6px}
.tboard-diamond{flex:none;width:14px;height:14px;transform:rotate(45deg);border-radius:2px;background:#ffdb82}
.tboard-title{flex:1;font-weight:600;font-size:21px;color:#fff1c9}
.tboard-hint{font-size:14px;color:#9bf5c9}
.tboard-list{display:grid;gap:8px;padding:10px;border-radius:9px;background:#fff1cf;color:#173b31}
.tboard-quest{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:8px 12px;border-radius:8px;border:1.5px solid #dfb463;background:#fff8e4}
.tboard-quest b{font-weight:600;font-size:18px}
.tboard-quest span{grid-column:1;font-size:16px;color:#374338}
.tboard-quest strong{grid-column:2;grid-row:1 / span 2;align-self:center;font-weight:600;font-size:17px;color:#21614c}
.tboard-quest.done strong{color:#2f8a4f}
.tboard-empty{margin:0;color:#374338}
.tboard-note{margin:8px 4px 0;font-size:14px;color:#cde0d6}
.tswitch{position:absolute;inset:0;z-index:60;display:grid;place-items:center;background:#06151ff2;opacity:1;transition:opacity .4s ease}
.tswitch.out{opacity:0;pointer-events:none}
.tswitch-box{padding:16px 30px;border:2px solid #efc777;border-radius:13px;background:#102b2dfc;box-shadow:0 5px 16px #0006;text-align:center}
.tswitch-title{font-weight:600;font-size:24px;line-height:1.5;color:#fff1ce}
.tswitch small{display:block;margin-top:4px;font-size:16px;color:#9bf5c9}
`;
  document.head.append(style);
}
