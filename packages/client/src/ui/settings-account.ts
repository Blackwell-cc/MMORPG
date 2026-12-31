// (G15.50 · แชมป์ · เจ้าของสั่ง 27 ธ.ค. 2026) การ์ดบัญชีในหน้าตั้งค่า: เปลี่ยนตัวละคร และออกจากระบบ
// อยู่ใต้เมนูซ้าย เห็นทุกหมวด (เดิม G1.27 อยู่ท้ายหมวดการเล่น เจ้าของหาไม่เจอ) · พื้นหลังเป็นภาพทุ่งเดิมของช่องนั้น
// กดปุ่ม = หน้ายืนยันในหน้าต่างเดียวกัน บอกว่าจะเกิดอะไร แล้วค่อยออกจริง
//   การออกจริงอยู่ที่ main.ts (เหตุการณ์ upclass:select-character / upclass:logout) เหมือนเดิม ไม่สำเร็จ = กลับมาให้ลองใหม่
// ปุ่มขึ้นตาม gameExits ตัวเดียวกับที่ main.ts ใช้ตัดสินตอนกดจริง · ไม่มีทั้งสองปุ่ม = ช่องนี้เป็นภาพทุ่งล้วนเหมือนเดิม
import type { PlayerStats } from "../view/renderer.ts";
import { gameExits, type GameExits } from "../logic/account-exit.ts";
import type { AccountStatus } from "../logic/account.ts";
import { SECURITY_CSS, SECURITY_TEXT, SecurityPanel } from "./settings-security.ts";
import { CODES_CSS, CODES_TEXT, CodesPanel } from "./settings-codes.ts";

export type ExitKind = "select" | "logout";

export const ACCOUNT_TEXT = {
  card: "ตัวละครที่กำลังเล่น",
  select: "เปลี่ยนตัวละคร",
  logout: "ออกจากระบบ",
  stay: "เล่นต่อ",
  leaving: "กำลังบันทึกและออก…",
  failed: "ออกไม่สำเร็จ ลองอีกครั้ง",
  ask: { select: "กลับไปหน้าเลือกตัวละคร?", logout: "ออกจากระบบบัญชีนี้?" },
  /** สิ่งที่จะเกิด · keep ตรงกับเซิร์ฟเวอร์ (G1.30 จุดยืน G1.31 เลือดมานา) */
  keep: "เกมบันทึกให้ก่อนออก กลับมาแล้วยืนที่เดิม เลือดและมานาเท่าเดิม",
  keepDown: "ตอนนี้ตัวละครล้มอยู่ กลับมาแล้วจะอยู่ในเมือง",
  next: { select: "เลือกตัวอื่นมาเล่นได้ทันที", logout: "ครั้งหน้าต้องใส่ชื่อผู้ใช้และรหัสผ่านอีกครั้ง" },
} as const;

const EVENTS: Record<ExitKind, { go: string; failed: string }> = {
  select: { go: "upclass:select-character", failed: "upclass:select-character-failed" },
  logout: { go: "upclass:logout", failed: "upclass:logout-failed" },
};

/** ไอคอนเส้น วาดในโค้ดแบบเดียวกับไอคอนอื่นของหน้าตั้งค่า */
const ICONS: Record<ExitKind, string> = {
  select: '<circle cx="11" cy="10" r="5"/><path d="M3 26q0-9 8-9 4 0 6 2.5"/><path d="M19 20h10m-3.5-4 4 4-4 4"/><path d="M21 6q5 0 5 5"/>',
  logout: '<path d="M18 5H6v22h12"/><path d="M13 16h15m-5-6 6 6-6 6"/>',
};
const icon = (kind: ExitKind) =>
  `<svg class="snd-svg" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[kind]}</svg>`;

/** (G11.103) กล่องของขวัญ */
const GIFT =
  '<svg class="snd-svg" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="22" height="6" rx="1.5"/><path d="M7 17v10h18V17M16 11v16"/><path d="M16 11q-8 0-7-4.5q2-3.5 7 4.5q5-8 7-4.5q1 4.5-7 4.5"/></svg>';

const LOCK =
  '<svg class="snd-svg" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="14" width="20" height="13" rx="3"/><path d="M10 14v-4a6 6 0 0 1 12 0v4"/><path d="M16 19v3"/></svg>';

function add<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.appendChild(n);
  return n;
}

/** ข้อความบรรทัดสิ่งที่จะเกิดในหน้ายืนยัน */
export function leaveNotes(kind: ExitKind, hp: number | undefined): string[] {
  return [hp !== undefined && hp <= 0 ? ACCOUNT_TEXT.keepDown : ACCOUNT_TEXT.keep, ACCOUNT_TEXT.next[kind]];
}

export class AccountCard {
  private readonly who: HTMLElement;
  private readonly face: HTMLCanvasElement;
  private readonly nameEl: HTMLElement;
  private readonly jobEl: HTMLElement;
  private readonly buttons: Record<ExitKind, HTMLButtonElement>;
  /** (G1.42 G1.44) อีเมลและรหัสผ่าน */
  private readonly security: HTMLButtonElement;
  private readonly panel: SecurityPanel;
  /** (G11.103 G11.104) กรอกโค้ดและชวนเพื่อน */
  private readonly codes: HTMLButtonElement;
  private readonly codesPanel: CodesPanel;
  private status: AccountStatus | undefined;
  private readonly ask: HTMLElement;
  private readonly askIcon: HTMLElement;
  private readonly askTitle: HTMLElement;
  private readonly askNotes: HTMLElement;
  private readonly error: HTMLElement;
  private readonly stay: HTMLButtonElement;
  private readonly go: HTMLButtonElement;
  private asking: ExitKind | undefined;
  private leaving = false;

  /** card = ช่องภาพทุ่งใต้เมนูซ้าย · over = กรอบหน้าต่าง หน้ายืนยันทับแผ่นกระดาษทั้งแผ่น */
  constructor(private readonly card: HTMLElement, over: HTMLElement, private readonly player: () => PlayerStats | undefined, signal: AbortSignal) {
    card.classList.add("set-account");
    this.who = add("div", "set-who", card);
    this.who.setAttribute("aria-label", ACCOUNT_TEXT.card);
    this.face = add("canvas", "set-face", this.who);
    this.face.setAttribute("aria-hidden", "true");
    const text = add("div", "set-who-text", this.who);
    this.nameEl = add("b", "", text);
    this.jobEl = add("small", "", text);
    const button = (kind: ExitKind, cls: string): HTMLButtonElement => {
      const b = add("button", `set-btn ${cls}`, card);
      b.type = "button";
      b.hidden = true;
      b.innerHTML = icon(kind);
      b.append(ACCOUNT_TEXT[kind]);
      b.addEventListener("click", () => this.open(kind));
      return b;
    };
    this.codes = add("button", "set-btn set-codes-open", card);
    this.codes.type = "button";
    this.codes.hidden = true;
    this.codes.innerHTML = GIFT;
    add("span", "", this.codes, CODES_TEXT.open);
    this.codes.addEventListener("click", () => this.codesPanel.open(this.codes));
    this.security = add("button", "set-btn set-security", card);
    this.security.type = "button";
    this.security.hidden = true;
    this.security.innerHTML = LOCK;
    add("span", "", this.security, SECURITY_TEXT.open);
    this.security.addEventListener("click", () => { if (this.status) this.panel.open(this.status, this.security); });
    this.buttons = { select: button("select", "set-character"), logout: button("logout", "set-logout") };
    card.classList.add("set-account-empty");

    // ---- หน้ายืนยัน ----
    this.panel = new SecurityPanel(over, (status) => this.setSecurity(status));
    this.codesPanel = new CodesPanel(over);
    this.ask = add("div", "set-leave", over);
    this.ask.hidden = true;
    this.ask.setAttribute("role", "alertdialog");
    this.ask.setAttribute("aria-modal", "true");
    const box = add("div", "set-leave-box", this.ask);
    this.askIcon = add("span", "set-leave-ico", box);
    this.askTitle = add("h3", "", box);
    this.askTitle.id = "set-leave-title";
    this.ask.setAttribute("aria-labelledby", this.askTitle.id);
    this.askNotes = add("div", "set-leave-notes", box);
    this.error = add("p", "set-leave-error", box);
    this.error.setAttribute("role", "alert");
    this.error.hidden = true;
    const row = add("div", "set-leave-row", box);
    this.stay = add("button", "set-btn set-leave-stay", row, ACCOUNT_TEXT.stay);
    this.stay.type = "button";
    this.stay.addEventListener("click", () => this.close());
    this.go = add("button", "set-btn set-leave-go", row);
    this.go.type = "button";
    this.go.addEventListener("click", () => this.leave());
    this.ask.addEventListener("click", (e) => { if (e.target === this.ask) this.close(); });
    for (const kind of ["select", "logout"] as const) window.addEventListener(EVENTS[kind].failed, () => this.failed(kind), { signal });
  }

  /** ปุ่มที่ใช้ได้ (ถามเซิร์ฟเวอร์เสร็จแล้ว) */
  setExits(exits: GameExits): void {
    this.buttons.select.hidden = !exits.select;
    this.buttons.logout.hidden = !exits.logout;
    this.card.classList.toggle("set-account-empty", !exits.select && !exits.logout);
  }

  get isAsking(): boolean {
    return this.asking !== undefined || this.panel.isOpen || this.codesPanel.isOpen;
  }

  /** ปุ่มอีเมลและรหัสผ่าน: เฉพาะคนที่เข้าสู่ระบบด้วยบัญชี · จุดแดง = เมลส่งได้แล้วแต่ยังไม่ได้ผูก */
  setSecurity(status: AccountStatus | undefined): void {
    this.status = status?.authenticated && status.recovery ? status : undefined;
    this.security.hidden = !this.status;
    this.codes.hidden = !(status?.authenticated && status.codes);
    this.security.classList.toggle("todo", this.status?.recovery?.mail === true && !this.status.recovery.email);
  }

  /** Esc ในหน้าย่อย: ย้อนทีละขั้น */
  back(): void {
    if (this.panel.isOpen) this.panel.back();
    else this.close();
  }

  /** ชื่อ รูป และเลเวลของตัวที่กำลังเล่น · เรียกทุกครั้งที่เปิดหน้าตั้งค่า */
  refresh(): void {
    const s = this.player();
    this.who.hidden = !s;
    if (!s) return;
    this.nameEl.textContent = s.name;
    this.jobEl.textContent = `Lv. ${s.level} · ${s.jobLabel ?? s.rangedPortrait?.job ?? "Warrior"}`;
    const art = s.outfitPortrait?.canvas ?? s.rangedPortrait?.canvas;
    const c = this.face;
    c.hidden = !art;
    if (!art) return;
    const px = Math.round(58 * Math.min(3, globalThis.devicePixelRatio || 1));
    c.width = c.height = px;
    const g = c.getContext("2d");
    if (!g) return;
    // กรอบเดียวกับรูปวงกลมมุมซ้ายบนของ HUD (drawStatus)
    g.setTransform(px / 98, 0, 0, px / 98, (-27 * px) / 98, (-29 * px) / 98);
    g.imageSmoothingQuality = "high";
    g.drawImage(art, -6, 12, 148, 200);
  }

  open(kind: ExitKind): void {
    if (this.leaving) return;
    this.asking = kind;
    this.askIcon.innerHTML = icon(kind);
    this.askTitle.textContent = ACCOUNT_TEXT.ask[kind];
    this.askNotes.replaceChildren(...leaveNotes(kind, this.player()?.hp).map((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      return p;
    }));
    this.go.textContent = ACCOUNT_TEXT[kind];
    this.go.dataset.kind = kind;
    this.error.hidden = true;
    this.ask.hidden = false;
    this.stay.focus({ preventScroll: true });
  }

  /** ปิดหน้ายืนยัน (เล่นต่อ · Esc · ปิดหน้าตั้งค่า) · กำลังออกอยู่ = ปิดไม่ได้ */
  close(): void {
    this.panel.close();
    this.codesPanel.close();
    if (this.asking === undefined || this.leaving) return;
    const from = this.buttons[this.asking];
    this.asking = undefined;
    this.ask.hidden = true;
    from.focus({ preventScroll: true });
  }

  private leave(): void {
    if (this.asking === undefined || this.leaving) return;
    this.leaving = true;
    this.error.hidden = true;
    this.go.disabled = this.stay.disabled = true;
    this.go.textContent = ACCOUNT_TEXT.leaving;
    window.dispatchEvent(new Event(EVENTS[this.asking].go));
  }

  private failed(kind: ExitKind): void {
    if (this.asking !== kind) return;
    this.leaving = false;
    this.go.disabled = this.stay.disabled = false;
    this.go.textContent = ACCOUNT_TEXT[kind];
    this.error.textContent = ACCOUNT_TEXT.failed;
    this.error.hidden = false;
  }

  /** ถามเซิร์ฟเวอร์ว่ามีทางออกอะไรบ้าง (beta = GET /beta · account = GET /account-api/status) */
  async load(beta: Promise<Parameters<typeof gameExits>[0]>, account: Promise<Parameters<typeof gameExits>[1]>): Promise<void> {
    const [info, status] = await Promise.all([beta, account.catch(() => undefined)]);
    this.setExits(gameExits(info, status));
    this.setSecurity(status as AccountStatus | undefined);
  }
}

export const ACCOUNT_CSS = `
.set-account{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:9px;padding:12px;min-height:0;overflow:hidden}
.set-account.set-account-empty>*{display:none}
.set-account:not(.set-account-empty)::before{content:"";position:absolute;inset:0;border-radius:9px;background:linear-gradient(#0c2b2700 4%,#0c2b27c4 46%,#0a2421ee);pointer-events:none}
.set-account>*{position:relative}
.set-who{display:flex;align-items:center;gap:11px;margin-bottom:3px;min-width:0}
.set-who[hidden]{display:none}
.set-face{width:58px;height:58px;flex:none;border-radius:50%;border:3px solid #d2a24d;background:#658c74;box-shadow:0 0 0 2px #17352c,0 3px 7px #0008}
.set-who-text{min-width:0;display:flex;flex-direction:column;color:#fff6dc;text-shadow:0 1px 3px #061714,0 0 8px #061714}
.set-who-text b{font-size:20px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis}
.set-who-text small{font:500 15px/1.3 Prompt,Tahoma,sans-serif;color:#d3ecdc}
.set-account .set-btn{width:100%;height:46px;padding:0 12px;gap:9px;font-size:18px}
.set-account .set-btn .snd-svg{width:22px;height:22px}
.set-account .set-btn[hidden]{display:none}
.set-account .set-character{color:#fff3cd;background:linear-gradient(#35836a,#1a5746);border-color:#0f3328;box-shadow:inset 0 0 0 2px #e0b563,0 2px #0a221b}
.set-leave{position:absolute;inset:56px 13px 48px;z-index:5;display:grid;place-items:center;background:#0f2521a8;border-radius:4px;white-space:normal}
.set-leave[hidden]{display:none}
.set-leave-box{width:min(560px,92%);padding:26px 34px 28px;text-align:center;border:3px solid #a8793b;border-radius:18px;background:linear-gradient(#fffaea,#f6e6bf);box-shadow:inset 0 0 0 3px #fff6d8,0 14px 34px #0a1d1a99}
.set-leave-ico{display:inline-grid;place-items:center;width:62px;height:62px;border-radius:50%;color:#fff1c6;background:linear-gradient(#2f7a62,#154a3c);box-shadow:inset 0 0 0 2px #e0b563,0 3px 6px #0004}
.set-leave-ico .snd-svg{width:34px;height:34px;color:inherit}
.set-leave-box h3{margin:12px 0 10px;font:600 26px/1.3 Prompt,Tahoma,sans-serif;color:#183f39}
.set-leave-notes p{margin:3px 0;font:500 18px/1.5 Prompt,Tahoma,sans-serif;color:#5a4025}
.set-leave-error{margin:12px 0 0;font:600 17px Prompt,Tahoma,sans-serif;color:#a5321d}
.set-leave-error[hidden]{display:none}
.set-leave-row{display:flex;gap:14px;margin-top:22px}
.set-leave-row .set-btn{flex:1;height:52px;font-size:19px}
.set-leave-go{color:#fff3cd;background:linear-gradient(#35836a,#1a5746);border-color:#0f3328;box-shadow:inset 0 0 0 2px #e0b563,0 2px #0a221b}
.set-leave-go[data-kind="logout"]{background:linear-gradient(#b4553a,#87331f);border-color:#4d1a0d}
${SECURITY_CSS}${CODES_CSS}`;
