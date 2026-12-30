// แชต A ระหว่างเล่น (G11.13 ภาพ · G11.4 ส่งข้อความ · G11.14 กดชื่อ กระซิบ บล็อก รายงาน) · เจ้าของไฟล์: แชมป์ (16 ธ.ค. 2026)
// แบบจาก previews/party-hud/chat.css + chat.js + actions.html ของ Codex (c01b359 / dd467e6) · หน่วยในไฟล์นี้ = ภาพ ÷ 0.85
// (ภาพวาดที่ HUD 85% กล่องนี้อยู่ใต้ตัวยึดแถวล่างที่ขยายตามสเกล HUD อยู่แล้ว) · กว้าง 489 ลดได้ถึง 385 เมื่อจอแคบ สูง 266
// ไม่ตัดสินอะไรเอง: ข้อความขึ้นเมื่อเซิร์ฟเวอร์ส่ง S2C.chat มา · ส่ง บล็อก รายงาน ผ่าน hooks (scenes/chat-control.ts)
// พิมพ์ไทย: Enter ระหว่างผสมตัวอักษร (IME) ไม่ส่ง · ปุ่มที่พิมพ์ไม่ไปถึงเกม · Esc ออกจากช่องพิมพ์ · Enter ในเกมเปิดช่องพิมพ์
import type { ChatBlockedPlayer, ChatEvent, ChatReportReason } from "@upclass/shared";
import { CHAT_REPORT_REASONS } from "@upclass/shared";
import { CHAT_TEXT_MAX, chatTextLength } from "@upclass/shared/rules/chat.ts";
import {
  CHANNEL_TAG,
  CHAT_TABS,
  CHAT_TAGS,
  CHAT_TEXT,
  ChatLog,
  chatTime,
  composerTarget,
  enterAfterComposition,
  isImeEnter,
  senderColor,
  senderLabel,
  type ChatTabId,
  type ComposerTarget,
} from "../logic/chat-log.ts";
import { TH } from "../logic/text-th.ts";
import { tapWords } from "../logic/touch-text.ts";
import type { ChatLine, NoticeTone } from "../view/renderer.ts";
import { keepInside } from "./shop-d2.ts";

export const CHAT_A_W = 489;
export const CHAT_A_MIN_W = 385;
export const CHAT_A_H = 266;
/** (G11.67) แคบกว่านี้หกแท็บกับปุ่ม ••• ไม่พอหนึ่งแถว: ลดระยะข้างคำ */
const CHAT_A_TIGHT_W = 445;

export interface ChatTarget {
  playerId: string;
  name: string;
}

/** คำสั่งเพิ่มในเมนูชื่อ (G11.15–G11.17 ของทีม E: ดูโปรไฟล์ เพิ่มเพื่อน เชิญเข้าปาร์ตี้) · แสดงก่อนบล็อกและรายงาน */
export interface NameMenuExtra {
  label: string;
  onPress(): void;
}

export interface ChatPanelHooks {
  /** ส่งข้อความ · true = ส่งออกไปแล้ว (ล้างช่องพิมพ์) */
  send(target: { channel: "world" | "party" | "whisper" | "guild"; to?: string }, text: string): boolean;
  block(target: ChatTarget, block: boolean): void;
  report(messageId: string, reason: ChatReportReason): void;
  selfId(): string | undefined;
  notice(text: string, tone: NoticeTone): void;
  nameMenuExtras?(target: ChatTarget): NameMenuExtra[];
}

const SEND_ICON = '<svg width="25" height="25" viewBox="0 0 24 24" fill="#305045" aria-hidden="true"><path d="M1 2.5 23 12 1 21.5 4 13.6 17 12 4 10.4Z"/></svg>';
const DENY_ICON =
  '<svg class="chat-a-art" viewBox="0 0 32 32" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#ffe8cc" stroke="#692b20" stroke-width="3"/><circle cx="16" cy="16" r="11.5" stroke="#d04b36" stroke-width="3"/><path d="M8 8l16 16" stroke="#b83421" stroke-width="4"/></svg>';
const FLAG_ICON =
  '<svg class="chat-a-art" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 29V4m1 1Q12 1 18 5t10-1v15q-6 3-11 0T6 19" stroke="#65271c" stroke-width="2" fill="#d94e32"/><path d="M16 7v6m0 3v.1" stroke="#fff0bd" stroke-width="2.5"/><circle cx="6" cy="4" r="2.4" fill="#f5ba4f" stroke="#692b20"/></svg>';
const MAIL_ICON =
  '<svg class="chat-a-art" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="7" width="26" height="19" rx="3" fill="#fff3d0" stroke="#1c493f" stroke-width="2.4"/><path d="M4 9l12 9 12-9" fill="none" stroke="#1c493f" stroke-width="2.4" stroke-linejoin="round"/></svg>';

const CSS = `
.chat-a{position:absolute;left:0;bottom:0;height:${CHAT_A_H}px;box-sizing:border-box;border:2px solid #282219;border-radius:18px;box-shadow:inset 0 0 0 1.8px #cfaa69,0 3.5px 0 #30201499,0 6px 15px #1923154d;background:linear-gradient(115deg,#143631f7,#11292aed);padding:6px 15px 14px;display:flex;flex-direction:column;font:500 20px/1.55 Prompt,Tahoma,sans-serif;color:#fff4d9;pointer-events:auto;text-align:left}
.chat-a *{box-sizing:border-box}
.chat-a button{font-family:inherit}
.chat-a-tabs{flex:none;display:flex;justify-content:space-between;align-items:center;height:55px;border-bottom:1px solid #b0c8a948}
.chat-a-tab{border:0;background:none;color:#fff4d9;font:600 19px/1.4 Prompt,Tahoma,sans-serif;padding:4px 9px;border-radius:9px;cursor:pointer;white-space:nowrap}
.chat-a-tab.on{color:#3b2911;background:linear-gradient(#ffecac,#e9b457);box-shadow:0 2px #8d6025}
.chat-a-tab.more{color:#ebcd87;padding:4px 4px;letter-spacing:1px}
.chat-a.tight .chat-a-tab{font-size:18px;padding:4px 5px}
.chat-a.tight .chat-a-tab.more{padding:4px 2px}
.chat-a-tab:focus-visible,.chat-a-chan:focus-visible,.chat-a-send:focus-visible,.chat-a-name:focus-visible{outline:3px solid #fff2ad;outline-offset:1px}
.chat-a-peer{flex:none;display:flex;align-items:center;gap:12px;padding:5px 7px;border-bottom:1px solid #92c1a355;font-size:19px}
.chat-a-peer strong{color:#ffdd92}.chat-a-peer small{margin-left:auto;color:#b3e3d2;font-size:17px}
.chat-a-peer button{margin-left:auto;max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;border-radius:7px;background:#1d5447;color:#fff4ce;font:600 17px/1.6 Prompt,Tahoma,sans-serif;padding:1px 11px;cursor:pointer}
.chat-a-feed{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;margin:8px 0 10px;scrollbar-width:thin;scrollbar-color:#cfaa6988 transparent}
.chat-a-row{display:flex;align-items:flex-start;gap:12px;min-height:40px;padding:3px 0}
.chat-a-msg{flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere}
.chat-a-name{border:0;background:none;padding:0;margin:0 2px 0 0;font:600 20px/1.55 Prompt,Tahoma,sans-serif;color:#ffda89;cursor:pointer}
.chat-a-name:hover{text-decoration:underline}
.chat-a-name.self{cursor:default;text-decoration:none}
.chat-a-tag{font-weight:600;margin-right:6px}
.chat-a-row time{flex:none;font-size:16px;line-height:1.9;color:#c2d5c8}
.chat-a-empty{color:#b3cbbf;font-size:18px;padding:6px 2px}
.chat-a-composer{flex:none;position:relative;display:flex;align-items:center;gap:12px;height:47px;background:#fff2d3;border:1px solid #cda668;border-radius:11px;padding:4px 12px 4px 5px;color:#745e42}
.chat-a-composer:focus-within{background:#fffdf4;border-color:#ffd66b;box-shadow:0 0 0 3px #ffd66b,0 0 14px #ffd66b99}
.chat-a-composer.off{background:#e8dfc6}
.chat-a-chan{flex:none;display:flex;align-items:center;gap:6px;max-width:48%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border:0;border-radius:7px;background:#1d5447;color:#fff4ce;font:600 19px/1.6 Prompt,Tahoma,sans-serif;padding:2px 13px;cursor:pointer}
.chat-a-chan:after{content:"";flex:none;width:7px;height:7px;transform:rotate(45deg);margin:-4px 2px 0 4px;border-right:2px solid;border-bottom:2px solid}
.chat-a-input{flex:1;min-width:0;border:0;outline:none;background:none;font:500 19px Prompt,Tahoma,sans-serif;color:#1a322e;padding:0}
.chat-a-input::placeholder{color:#5f4727;opacity:1;font-weight:600}
.chat-a-input:focus::placeholder{color:#8a7250;font-weight:500}
.chat-a-count{flex:none;font-size:15px;color:#8a6a3f}
.chat-a-count.over{color:#b3341f;font-weight:600}
.chat-a-send{flex:none;display:flex;border:0;background:none;padding:0;cursor:pointer}
.chat-a-send:disabled{opacity:.45;cursor:default}
.chat-a-pop{position:absolute;z-index:3;min-width:240px;border-radius:15px;background:linear-gradient(115deg,#fff9e6,#f8e5ba);color:#352e21;border:2px solid #75461e;outline:2px solid #e6b85e;outline-offset:-4px;box-shadow:0 0 0 2px #14241f,0 5px 0 #4c321f,0 10px 23px #12160b82;overflow:hidden;font-size:19px}
.chat-a-cap{display:flex;align-items:center;gap:12px;padding:10px 20px;background:linear-gradient(#255949,#123933);color:#ffefc3;font-weight:600;font-size:21px;border-bottom:2px solid #bf9152;white-space:nowrap}
.chat-a-do{display:flex;align-items:center;gap:14px;width:calc(100% - 26px);margin:0 13px;height:54px;padding:0 9px;border:0;background:none;font:600 19px Prompt,Tahoma,sans-serif;color:#1c493f;cursor:pointer;text-align:left;white-space:nowrap}
.chat-a-do+.chat-a-do{border-top:1px solid #cfaa6e}
.chat-a-do.red{color:#952e22}
.chat-a-do:hover,.chat-a-do:focus-visible{background:#fff3cf;outline:none}
.chat-a-do:disabled{color:#9d8f78;cursor:default;background:none}
.chat-a-do small{margin-left:auto;font-size:15px;font-weight:500;color:#8a6a3f}
.chat-a-art{width:31px;height:31px;flex:none}
.chat-a-layer{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:#0b141155;pointer-events:auto}
.chat-a-dialog{width:480px;max-width:calc(100vw - 24px);border-radius:15px;background:linear-gradient(115deg,#fff9e6,#f8e5ba);color:#352e21;border:2px solid #75461e;outline:2px solid #e6b85e;outline-offset:-4px;box-shadow:0 0 0 2px #14241f,0 5px 0 #4c321f,0 10px 23px #12160b82;overflow:hidden;font:500 18px/1.5 Prompt,Tahoma,sans-serif;text-align:left}
.chat-a-dialog .chat-a-cap{justify-content:center}
.chat-a-copy{padding:14px 25px 17px}
.chat-a-copy h2{font-size:23px;color:#153d32;margin:1px 0 6px;font-weight:600}
.chat-a-copy p{margin:0;font-size:17px;color:#60472c;white-space:pre-line;line-height:1.7}
.chat-a-quote{background:#fffaea;border:1px solid #c59b59;border-radius:9px;padding:7px 13px;margin-bottom:11px;overflow-wrap:anywhere}
.chat-a-quote b{color:#245548}.chat-a-quote time{float:right;color:#795834;font-size:15px}
.chat-a-choice{display:flex;align-items:center;gap:9px;background:#fffaf0;border:1px solid #bc9057;border-radius:8px;padding:6px 10px;font-size:17px}
.chat-a-choice b{color:#18483b}
.chat-a-choice select{flex:1;border:0;background:none;font:500 17px Prompt,Tahoma,sans-serif;color:#352e21;cursor:pointer}
.chat-a-buttons{display:flex;gap:12px;justify-content:flex-end;align-items:center;padding:12px 21px 14px;background:#183f37;border-top:1px solid #79502c}
.chat-a-btn{display:flex;align-items:center;justify-content:center;height:43px;min-width:136px;padding:0 14px;border-radius:10px;color:#422a13;font:600 18px Prompt,Tahoma,sans-serif;border:2px solid #623714;box-shadow:inset 0 0 0 2px #fff9db,0 2px #492914;background:linear-gradient(#fff9e7,#f5dbad);cursor:pointer}
.chat-a-btn.yes{min-width:167px;background:linear-gradient(#ffe995,#eaa439)}
.chat-a-btn.red{background:linear-gradient(#cb5337,#99311e);box-shadow:inset 0 0 0 2px #ffbe84,0 2px #48241d;color:#fff8ee}
.chat-a-btn:focus-visible{outline:3px solid #fff2ad;outline-offset:2px}
`;

/** ผู้ส่งที่เป็นกระดานภารกิจ ไม่ใช่ผู้เล่น */
const BOARD_SENDER = "quest-board";
let cssAdded = false;
function addCss(): void {
  if (cssAdded || typeof document === "undefined") return;
  cssAdded = true;
  const style = document.createElement("style");
  style.dataset.owner = "chat-a";
  style.textContent = CSS;
  document.head.append(style);
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  parent?.append(node);
  return node;
}

function button(cls: string, parent: HTMLElement, text?: string): HTMLButtonElement {
  const b = el("button", cls, parent);
  b.type = "button";
  if (text !== undefined) b.textContent = text;
  return b;
}

export class ChatPanel {
  readonly box: HTMLDivElement;
  private readonly log = new ChatLog();
  private readonly tabs = new Map<ChatTabId, HTMLButtonElement>();
  private readonly more: HTMLButtonElement;
  private readonly peerRow: HTMLDivElement;
  private readonly feed: HTMLDivElement;
  private readonly composer: HTMLDivElement;
  private readonly chan: HTMLButtonElement;
  private readonly input: HTMLInputElement;
  private readonly count: HTMLSpanElement;
  private readonly sendBtn: HTMLButtonElement;
  private tab: ChatTabId = "all";
  private chosen: "world" | "party" | "whisper" | "guild" = "world";
  private guildAvailable = false;
  guildId?: string;
  setGuildAvailable(id: string | undefined): void { if(this.guildId===id)return; this.guildId=id; this.guildAvailable=!!id; this.log.clearGuild(); if(!id&&this.chosen==="guild")this.chosen="world"; this.render(); }
  openGuildChat(): void { if(this.guildAvailable){this.selectTab("guild");this.focusInput();} }
  private peer: ChatTarget | undefined;
  /** (G11.58) ผู้เล่นเลือกผู้รับเอง หรือตอบไปแล้ว: เปลี่ยนได้เมื่อผู้เล่นเลือกใหม่เท่านั้น */
  private peerKept = false;
  /** (G11.58) ข้อความที่เซิร์ฟเวอร์ไม่รับ รอคืนลงช่องพิมพ์ของช่องเดิม */
  private refused: { channel: string; to?: string; text: string } | undefined;
  private blocked: ChatBlockedPlayer[] = [];
  private hooks: ChatPanelHooks | undefined;
  private pop: HTMLDivElement | undefined;
  private layer: HTMLDivElement | undefined;
  private composing = false;
  private compositionEndAt = -Infinity;
  private stick = true;
  /** ปุ่มที่คลิกด้วยเมาส์ล่าสุด */
  private clicked: Element | null = null;
  private width = CHAT_A_W;
  private readonly offWindow: () => void;

  constructor(parent: HTMLElement, private readonly lockedNotice: () => void = () => undefined) {
    addCss();
    // ahud-chat: ชื่อเดิมที่ tools/e2e/camera.mjs ใช้หาแผงแชต
    this.box = el("div", "chat-a ahud-chat", parent);
    this.box.dataset.chat = "A";
    keepInside(this.box);
    const tabs = el("div", "chat-a-tabs", this.box);
    tabs.setAttribute("role", "tablist");
    for (const t of CHAT_TABS) {
      const b = button("chat-a-tab", tabs, t.label);
      b.dataset.tab = t.id;
      b.setAttribute("role", "tab");
      b.addEventListener("click", () => this.selectTab(t.id));
      this.tabs.set(t.id, b);
    }
    this.more = button("chat-a-tab more", tabs, "•••");
    this.more.title = CHAT_TEXT.more;
    this.more.setAttribute("aria-label", CHAT_TEXT.more);
    this.more.addEventListener("click", () => this.openMore());
    this.peerRow = el("div", "chat-a-peer", this.box);
    this.feed = el("div", "chat-a-feed", this.box);
    this.feed.setAttribute("aria-live", "polite");
    this.feed.addEventListener("scroll", () => {
      this.stick = this.feed.scrollTop + this.feed.clientHeight >= this.feed.scrollHeight - 6;
    });
    this.composer = el("div", "chat-a-composer", this.box);
    this.chan = button("chat-a-chan", this.composer);
    this.chan.addEventListener("click", () => this.openChannels());
    this.input = el("input", "chat-a-input", this.composer);
    this.input.type = "text";
    this.input.enterKeyHint = "send";
    this.input.autocomplete = "off";
    this.input.spellcheck = false;
    this.input.maxLength = CHAT_TEXT_MAX * 2;
    this.input.setAttribute("aria-label", CHAT_TEXT.typing);
    this.input.addEventListener("compositionstart", () => (this.composing = true));
    this.input.addEventListener("compositionend", () => {
      this.composing = false;
      this.compositionEndAt = performance.now();
    });
    this.input.addEventListener("input", () => this.refreshCount());
    this.input.addEventListener("keydown", (e) => this.onInputKey(e));
    this.input.addEventListener("focus", () => (this.input.placeholder = CHAT_TEXT.typing));
    this.input.addEventListener("blur", () => this.refreshComposer());
    this.count = el("span", "chat-a-count", this.composer);
    this.sendBtn = button("chat-a-send", this.composer);
    this.sendBtn.innerHTML = SEND_ICON;
    this.sendBtn.setAttribute("aria-label", "ส่ง");
    this.sendBtn.addEventListener("click", () => this.submit());
    const onWindowKey = (e: KeyboardEvent) => this.onWindowKey(e);
    window.addEventListener("keydown", onWindowKey);
    const onPointer = (e: PointerEvent) => this.onPointer(e);
    window.addEventListener("pointerdown", onPointer, true);
    this.offWindow = () => {
      window.removeEventListener("keydown", onWindowKey);
      window.removeEventListener("pointerdown", onPointer, true);
    };
    this.setWidth(CHAT_A_W);
    this.selectTab("all");
  }

  /** ต่อกับฉาก (scenes/chat-control.ts) · ยังไม่ต่อ = ช่องพิมพ์แจ้งว่ายังไม่เปิด */
  bind(hooks: ChatPanelHooks | undefined): void {
    this.hooks = hooks;
    this.refreshComposer();
  }

  setWidth(designW: number): void {
    this.width = Math.max(CHAT_A_MIN_W, Math.min(CHAT_A_W, Math.round(designW)));
    this.box.style.width = `${this.width}px`;
    this.box.classList.toggle("tight", this.width < CHAT_A_TIGHT_W);
  }

  /** (G11.87) ประกาศจากกระดานภารกิจในช่องกิลด์ (ไม่ใช่ข้อความของผู้เล่น จึงไม่มีเมนูชื่อ) */
  guildNotice(id: string, text: string, at: number): boolean {
    return this.add({ kind: "chat", text, chat: { id, channel: "guild", ...(this.guildId && { guildId: this.guildId }), fromId: BOARD_SENDER, fromName: TH.town.boardTitle, text, at } });
  }
  /** คืน false = ข้อความเดิมที่เคยขึ้นแล้ว */
  add(line: ChatLine): boolean {
    if(line.chat?.channel==="guild" && line.chat.guildId!==this.guildId)return false;
    if (!this.log.add(line)) return false;
    if (line.chat?.channel === "whisper" && !this.peer) this.peer = this.log.lastWhisperPeer(this.hooks?.selfId());
    // (G11.67) บรรทัดระบบเข้ามาตอนเปิดช่องคุยอยู่: เก็บไว้เฉย ๆ ไม่วาดรายการใหม่
    if (line.kind === "chat" || this.tab === "system") this.render();
    return true;
  }

  setBlocked(list: ChatBlockedPlayer[]): void {
    this.blocked = list;
    this.log.setBlocked(list.map((b) => b.playerId));
    this.render();
  }

  /** รหัสของเราเอง (ไอคอนแชตบนมือถือไม่นับข้อความตัวเอง) */
  get selfId(): string | undefined {
    return this.hooks?.selfId();
  }

  isBlocked(playerId: string): boolean {
    return this.blocked.some((b) => b.playerId === playerId);
  }

  /** เปิดแท็บส่วนตัวพร้อมผู้รับ (เมนูชื่อ หรือทีม E จากเมนูสมาชิกปาร์ตี้) */
  whisperTo(target: ChatTarget): void {
    this.peer = target;
    this.peerKept = true;
    this.chosen = "whisper";
    this.selectTab("whisper");
    this.focusInput();
  }

  /** (G11.58) เซิร์ฟเวอร์ไม่รับข้อความ (ถี่เกินไป ไม่มีปาร์ตี้ อีกฝ่ายออฟไลน์): คืนลงช่องพิมพ์ ถ้าผู้เล่นยังไม่ได้พิมพ์ใหม่ */
  giveBack(msg: { channel: string; to?: string; text: string }): void {
    this.refused = msg;
    this.refreshComposer();
  }

  /** (G15.51) จอสัมผัสย่อแชตไว้: เปิดแผ่นแชตก่อนโฟกัส */
  beforeFocus?: () => void;

  focusInput(): void {
    this.beforeFocus?.();
    if (this.inputEnabled()) this.input.focus();
  }

  get typing(): boolean {
    return document.activeElement === this.input;
  }

  /** ทดสอบและ e2e */
  read() {
    const target = this.target();
    return {
      tab: this.tab,
      width: this.width,
      target: target.channel === "none" ? { channel: "none", reason: target.reason } : target,
      peer: this.peer?.name,
      blocked: this.blocked.map((b) => b.name),
      input: this.input.value,
      typing: this.typing,
      menu: this.pop?.dataset.kind,
      dialog: this.layer?.dataset.kind,
      lines: [...this.feed.querySelectorAll(".chat-a-row")].map((n) => (n.querySelector(".chat-a-msg")?.textContent ?? "").replace(/\s+/g, " ").trim()),
    };
  }

  destroy(): void {
    this.offWindow();
    this.closePop();
    this.closeDialog();
    this.box.remove();
  }

  // ---------- แท็บและบรรทัด ----------

  private selectTab(id: ChatTabId): void {
    this.tab = id;
    // ยังไม่ได้เลือกหรือตอบใคร: เปิดแท็บมาเจอคนที่กระซิบมาล่าสุด (มีข้อความพิมพ์ค้าง = ไม่เปลี่ยน)
    if (id === "whisper" && (!this.peer || (!this.peerKept && !this.input.value))) this.peer = this.log.lastWhisperPeer(this.hooks?.selfId()) ?? this.peer;
    for (const [t, b] of this.tabs) {
      b.classList.toggle("on", t === id);
      b.setAttribute("aria-selected", String(t === id));
    }
    this.closePop();
    this.stick = true;
    this.render();
  }

  private render(): void {
    const self = this.hooks?.selfId();
    this.peerRow.hidden = this.tab !== "whisper" || !this.peer;
    if (!this.peerRow.hidden && this.peer) {
      this.peerRow.replaceChildren();
      el("strong", "", this.peerRow).textContent = CHAT_TEXT.sendTo(this.peer.name);
      // (G11.58) คนอื่นกระซิบมาล่าสุด: ไม่เปลี่ยนผู้รับเอง ให้กดเลือก
      const last = this.log.lastWhisperPeer(self);
      if (last && last.playerId !== this.peer.playerId) button("", this.peerRow, CHAT_TEXT.answer(last.name)).addEventListener("click", () => this.whisperTo(last));
      else el("small", "", this.peerRow).textContent = CHAT_TEXT.privateNote;
    }
    const rows = this.log.visible(this.tab, 100).map((l) => this.row(l, self));
    const empty = this.tab === "all" ? CHAT_TEXT.noTalk : this.tab === "guild" && !this.guildAvailable ? CHAT_TEXT.guildClosed : this.tab === "whisper" && !this.peer ? CHAT_TEXT.noPeer : "";
    if (!rows.length && empty) {
      const note = el("div", "chat-a-empty");
      note.textContent = empty;
      rows.push(note);
    }
    this.feed.replaceChildren(...rows);
    if (this.stick) this.feed.scrollTop = this.feed.scrollHeight;
    this.refreshComposer();
  }

  private row(l: ChatLine, self: string | undefined): HTMLDivElement {
    const row = el("div", "chat-a-row");
    const msg = el("div", "chat-a-msg", row);
    const e = l.chat;
    if (!e) {
      const tag = CHAT_TAGS[l.kind as keyof typeof CHAT_TAGS] ?? CHAT_TAGS.system;
      const t = el("span", "chat-a-tag", msg);
      t.textContent = `[${tag.tag}]`;
      t.style.color = tag.color;
      msg.append(tapWords(l.text));
      return row;
    }
    row.dataset.id = e.id;
    if (this.tab === "all" && e.channel !== "world") {
      const tag = CHANNEL_TAG[e.channel];
      const t = el("span", "chat-a-tag", msg);
      t.textContent = `[${tag.tag}]`;
      t.style.color = tag.color;
    }
    const mine = self !== undefined && e.fromId === self;
    const name = button(mine ? "chat-a-name self" : "chat-a-name", msg, senderLabel(e.fromName));
    name.style.color = senderColor(e.fromId, self);
    if (!mine && e.fromId !== BOARD_SENDER) {
      name.title = e.fromName;
      // ผูกเมนูกับผู้ส่งและข้อความนี้ตอนกด (ข้อความใหม่เข้าแทรกระหว่างเปิดเมนูก็ไม่เปลี่ยนเป้า)
      name.addEventListener("click", () => this.openNameMenu(name, { playerId: e.fromId, name: e.fromName }, e));
    } else name.tabIndex = -1;
    msg.append(` ${e.text}`);
    const time = el("time", "", row);
    time.textContent = chatTime(e.at);
    return row;
  }

  // ---------- ช่องพิมพ์ ----------

  private target(): ComposerTarget {
    return composerTarget(this.tab, this.chosen, this.peer, this.guildAvailable);
  }

  private inputEnabled(): boolean {
    return this.hooks !== undefined && this.target().channel !== "none";
  }

  private refreshComposer(): void {
    const target = this.target();
    this.chan.textContent = target.label;
    this.chan.disabled = this.hooks === undefined;
    const on = this.inputEnabled();
    this.composer.classList.toggle("off", !on);
    this.input.disabled = !on;
    this.sendBtn.disabled = !on;
    if (!this.hooks) this.input.placeholder = "แชทยังไม่เปิด";
    else if (target.channel === "none") this.input.placeholder = target.reason;
    else if (!this.typing) this.input.placeholder = CHAT_TEXT.placeholder;
    if (!on && this.typing) this.input.blur();
    const back = this.refused;
    // คืนเฉพาะช่องและผู้รับเดิม ข้อความส่วนตัวจะได้ไม่ไปโผล่ในช่องโลก
    if (back && target.channel === back.channel && (target.channel !== "whisper" || target.to === back.to)) {
      this.refused = undefined;
      if (!this.input.value) this.input.value = back.text;
    }
    this.refreshCount();
  }

  private refreshCount(): void {
    const n = chatTextLength(this.input.value.trim());
    this.count.textContent = n > CHAT_TEXT_MAX - 20 ? `${n}/${CHAT_TEXT_MAX}` : "";
    this.count.classList.toggle("over", n > CHAT_TEXT_MAX);
  }

  private onInputKey(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      e.stopPropagation();
      e.preventDefault();
      if (this.pop) this.closePop();
      else this.input.blur();
      return;
    }
    if (e.key !== "Enter") return;
    if (isImeEnter(e, this.composing, performance.now() - this.compositionEndAt, enterAfterComposition(navigator.userAgent, navigator.maxTouchPoints))) return;
    e.preventDefault();
    e.stopPropagation();
    this.submit();
  }

  private submit(): void {
    const hooks = this.hooks;
    const target = this.target();
    if (!hooks || target.channel === "none") return;
    const text = this.input.value.trim();
    if (!text) {
      this.input.blur();
      return;
    }
    if (chatTextLength(text) > CHAT_TEXT_MAX) {
      hooks.notice(CHAT_TEXT.tooLong(CHAT_TEXT_MAX), "warn");
      return;
    }
    const ok = hooks.send(target.channel === "whisper" ? { channel: "whisper", to: target.to } : { channel: target.channel }, text);
    if (ok) {
      if (target.channel === "whisper") this.peerKept = true;
      this.input.value = "";
      this.refreshCount();
      this.stick = true;
      // ส่งแล้วกลับไปคุมตัวละครทันที · Enter อีกครั้ง = พิมพ์ต่อ
      this.input.blur();
    }
  }

  /** Enter ในเกม = เปิดช่องพิมพ์ (เมื่อไม่ได้อยู่ในช่องอื่นหรือหน้าต่างอื่น) */
  /**
   * (G11.41) คลิกฉากเกม = ออกจากช่องพิมพ์และปุ่มที่ค้างโฟกัส: Phaser กันการย้ายโฟกัสของเบราว์เซอร์ไว้
   * เดิมคลิกพื้นแล้วช่องแชตยังรับตัวอักษร ปุ่มเดินจึงไม่ทำงาน · ข้อความที่พิมพ์ค้างไว้ยังอยู่
   */
  private onPointer(e: PointerEvent): void {
    const target = e.target instanceof Element ? e.target : null;
    this.clicked = target?.closest("button,a,[tabindex]") ?? null;
    if (target?.tagName !== "CANVAS") return;
    const at = document.activeElement;
    if (at instanceof HTMLElement && at !== document.body) at.blur();
  }

  /** ช่องพิมพ์มองเห็นและไม่มีหน้าต่างหรือจอโหลดบังอยู่ */
  private reachable(): boolean {
    const r = this.input.getBoundingClientRect();
    if (r.width === 0) return false;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!top && this.composer.contains(top);
  }

  private onWindowKey(e: KeyboardEvent): void {
    if (e.key !== "Enter" || e.repeat || e.isComposing || !this.inputEnabled()) return;
    // (G11.41) เดิมปุ่มที่เพิ่งคลิกด้วยเมาส์ยังถือโฟกัสอยู่ Enter จึงไปกดปุ่มนั้นซ้ำแทนเปิดแชต
    // ปุ่มที่เลือกด้วยคีย์บอร์ด (Tab) หรือที่หน้าต่างเลือกให้เอง ยังกดด้วย Enter ได้เหมือนเดิม
    const at = document.activeElement;
    if (at && at !== document.body && at.tagName !== "CANVAS" && at !== this.clicked) return;
    if (this.layer || document.querySelector("[data-modal-open]") || !this.reachable()) return;
    e.preventDefault();
    this.focusInput();
  }

  // ---------- เมนู ----------

  private openChannels(): void {
    if (!this.hooks) return this.lockedNotice();
    if (this.tab !== "all" && this.tab !== "system") return this.selectTab("all");
    const pop = this.openPop("channels", "chat-a-pop");
    Object.assign(pop.style, { left: "5px", bottom: "68px" });
    const pick = (c: "world" | "party" | "whisper" | "guild") => {
      this.chosen = c;
      this.closePop();
      this.refreshComposer();
      this.focusInput();
    };
    button("chat-a-do", pop, "โลก").addEventListener("click", () => pick("world"));
    button("chat-a-do", pop, "ปาร์ตี้").addEventListener("click", () => pick("party"));
    const g = button("chat-a-do", pop, "กิลด์");
    g.disabled = !this.guildAvailable;
    if(!this.guildAvailable)g.title = CHAT_TEXT.guildClosed;
    g.addEventListener("click", () => pick("guild"));
    if (this.peer) button("chat-a-do", pop, `ถึง ${this.peer.name}`).addEventListener("click", () => {
      this.peerKept = true;
      pick("whisper");
    });
    (pop.querySelector("button:not(:disabled)") as HTMLButtonElement | null)?.focus();
  }

  /** ปุ่ม •••: รายชื่อที่บล็อก */
  private openMore(): void {
    const pop = this.openPop("more", "chat-a-pop");
    Object.assign(pop.style, { right: "8px", top: "52px" });
    el("div", "chat-a-cap", pop).textContent = CHAT_TEXT.blockedList;
    if (!this.blocked.length) {
      const none = button("chat-a-do", pop, CHAT_TEXT.blockedNone);
      none.disabled = true;
    }
    for (const b of this.blocked) {
      const row = button("chat-a-do", pop, b.name);
      el("small", "", row).textContent = CHAT_TEXT.unblock;
      row.addEventListener("click", () => {
        this.closePop();
        this.hooks?.block(b, false);
      });
    }
    this.more.setAttribute("aria-expanded", "true");
    // ไม่มีชื่อให้กด: ให้เมนูถือโฟกัสเอง Esc จะได้ปิดได้
    pop.tabIndex = -1;
    ((pop.querySelector("button:not(:disabled)") as HTMLButtonElement | null) ?? pop).focus();
  }

  private openNameMenu(anchor: HTMLElement, who: ChatTarget, e: ChatEvent): void {
    const hooks = this.hooks;
    if (!hooks) return;
    const pop = this.openPop("name", "chat-a-pop");
    pop.dataset.player = who.playerId;
    // วางขวาของกล่องแชตตามภาพ G11.14 (ไม่บังบรรทัดที่กด)
    const top = Math.max(0, anchor.getBoundingClientRect().top - this.box.getBoundingClientRect().top - 40);
    Object.assign(pop.style, { left: "calc(100% + 12px)", top: `${Math.min(top, 60)}px`, minWidth: "255px" });
    el("div", "chat-a-cap", pop).textContent = who.name;
    const add = (html: string, label: string, cls: string, fn: () => void) => {
      const b = button(cls, pop);
      b.innerHTML = html;
      b.append(label);
      b.addEventListener("click", () => {
        this.closePop();
        fn();
      });
      return b;
    };
    add(MAIL_ICON, CHAT_TEXT.whisper, "chat-a-do", () => this.whisperTo(who));
    for (const x of hooks.nameMenuExtras?.(who) ?? []) add("", x.label, "chat-a-do", () => x.onPress());
    if (this.isBlocked(who.playerId)) add(DENY_ICON, CHAT_TEXT.unblock, "chat-a-do", () => hooks.block(who, false));
    else add(DENY_ICON, CHAT_TEXT.block, "chat-a-do red", () => this.confirmBlock(who));
    add(FLAG_ICON, CHAT_TEXT.report, "chat-a-do red", () => this.confirmReport(e));
    // (ทีม E G11.39) คำสั่งเพื่อนทำให้เมนูยาวขึ้น: ล้นล่างจอ (1366 × 768) = เลื่อนขึ้นให้อยู่ในจอ · HUD ย่อขยายได้จึงแปลงเป็นหน่วยของกล่อง
    const r = pop.getBoundingClientRect();
    const over = r.bottom - (window.innerHeight - 8);
    if (over > 0) {
      const scale = r.height / (pop.offsetHeight || r.height) || 1;
      const boxTop = this.box.getBoundingClientRect().top;
      pop.style.top = `${Math.max((8 - boxTop) / scale, Math.min(top, 60) - over / scale)}px`;
    }
    (pop.querySelector(".chat-a-do") as HTMLButtonElement | null)?.focus();
  }

  private openPop(kind: string, cls: string): HTMLDivElement {
    this.closePop();
    const pop = el("div", cls, this.box);
    pop.dataset.kind = kind;
    pop.setAttribute("role", "menu");
    pop.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        this.closePop();
      }
    });
    this.pop = pop;
    // คลิกนอกเมนู = ปิด (รอให้คลิกที่เปิดเมนูจบก่อน)
    setTimeout(() => {
      if (this.pop !== pop) return;
      const away = (ev: PointerEvent) => {
        if (!pop.contains(ev.target as Node)) this.closePop();
      };
      document.addEventListener("pointerdown", away, true);
      pop.dataset.away = "1";
      (pop as HTMLDivElement & { off?: () => void }).off = () => document.removeEventListener("pointerdown", away, true);
    }, 0);
    return pop;
  }

  private closePop(): void {
    const pop = this.pop as (HTMLDivElement & { off?: () => void }) | undefined;
    if (!pop) return;
    pop.off?.();
    pop.remove();
    this.pop = undefined;
    this.more.setAttribute("aria-expanded", "false");
  }

  // ---------- กล่องยืนยัน ----------

  private openDialog(kind: string, title: string, icon: string): { copy: HTMLDivElement; buttons: HTMLDivElement; close: () => void } {
    this.closeDialog();
    const layer = el("div", "chat-a-layer", document.body);
    layer.dataset.kind = kind;
    layer.dataset.modalOpen = "chat";
    keepInside(layer);
    const box = el("div", "chat-a-dialog", layer);
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    const cap = el("div", "chat-a-cap", box);
    cap.innerHTML = icon;
    cap.append(title);
    const copy = el("div", "chat-a-copy", box);
    const buttons = el("div", "chat-a-buttons", box);
    layer.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        this.closeDialog();
      }
    });
    layer.addEventListener("pointerdown", (e) => {
      if (e.target === layer) this.closeDialog();
    });
    this.layer = layer;
    return { copy, buttons, close: () => this.closeDialog() };
  }

  private closeDialog(): void {
    this.layer?.remove();
    this.layer = undefined;
  }

  /** G11.5 ยืนยันชื่อก่อนบล็อก ตามภาพ 03 */
  private confirmBlock(who: ChatTarget): void {
    const d = this.openDialog("block", CHAT_TEXT.blockTitle, DENY_ICON);
    el("h2", "", d.copy).textContent = CHAT_TEXT.blockAsk(who.name);
    el("p", "", d.copy).textContent = CHAT_TEXT.blockBody(who.name);
    const no = button("chat-a-btn", d.buttons, CHAT_TEXT.cancel);
    no.addEventListener("click", d.close);
    const yes = button("chat-a-btn red", d.buttons, CHAT_TEXT.blockYes(who.name));
    yes.addEventListener("click", () => {
      d.close();
      this.hooks?.block(who, true);
    });
    no.focus();
  }

  /** G11.5 รายงานข้อความที่กด ตามภาพ 04 · ส่งรหัสข้อความ เซิร์ฟเวอร์อ้างข้อความเดิมเอง */
  private confirmReport(e: ChatEvent): void {
    const d = this.openDialog("report", CHAT_TEXT.reportTitle, FLAG_ICON);
    const quote = el("div", "chat-a-quote", d.copy);
    const time = el("time", "", quote);
    time.textContent = `${e.channel === "world" ? "โลก" : e.channel === "party" ? "ปาร์ตี้" : "กระซิบ"}　${chatTime(e.at)}`;
    el("b", "", quote).textContent = e.fromName;
    el("br", "", quote);
    quote.append(e.text);
    const choice = el("label", "chat-a-choice", d.copy);
    el("b", "", choice).textContent = CHAT_TEXT.reportReason;
    const select = el("select", "", choice);
    for (const r of CHAT_REPORT_REASONS) {
      const o = el("option", "", select);
      o.value = r;
      o.textContent = CHAT_TEXT.reportReasons[r] ?? r;
    }
    const p = el("p", "", d.copy);
    p.style.marginTop = "8px";
    p.style.fontSize = "15px";
    p.textContent = CHAT_TEXT.reportBody;
    const no = button("chat-a-btn", d.buttons, CHAT_TEXT.cancel);
    no.addEventListener("click", d.close);
    const yes = button("chat-a-btn yes", d.buttons, CHAT_TEXT.reportSend);
    yes.addEventListener("click", () => {
      d.close();
      this.hooks?.report(e.id, select.value as ChatReportReason);
    });
    select.focus();
  }
}
