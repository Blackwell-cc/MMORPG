// แชตฝั่งฉาก (G11.4 ส่งข้อความ · G11.5 กระซิบ บล็อก รายงาน) · เจ้าของไฟล์: แชมป์ (16 ธ.ค. 2026)
// ต่อแผงแชต A (ui/chat-panel.ts) กับเซิร์ฟเวอร์: ส่งคำขอพร้อม requestId ข้อความขึ้นเมื่อเซิร์ฟเวอร์ส่ง S2C.chat มาเท่านั้น
// หลุดระหว่างรอคำตอบ: ต่อใหม่/เปลี่ยนห้องแล้วส่งรหัสเดิมซ้ำ (เซิร์ฟเวอร์ตอบผลเดิม ไม่ส่งข้อความซ้ำ) · เข้าห้องแล้วขอรายชื่อบล็อก
// ไม่ตัดสินอะไรเอง ไม่เก็บอะไรลงเครื่อง
import type { ChatBlockedPlayer, ChatBlockMessage, ChatBlocksEvent, ChatEvent, ChatReportMessage, ChatReportReason, ChatReportResult, ChatResult, ChatSendMessage } from "@upclass/shared";
import { CHAT_TEXT } from "../logic/chat-log.ts";
import type { GameLink } from "../net/link.ts";
import type { ChatPanel, ChatTarget, NameMenuExtra } from "../ui/chat-panel.ts";
import type { NoticeTone } from "../view/renderer.ts";

export interface ChatControlDeps {
  link: GameLink;
  panel: ChatPanel;
  newRequestId(): string;
  notice(text: string, tone: NoticeTone): void;
  selfId(): string | undefined;
  /** (G11.41) ข้อความเด้งบนหัวคนพูด (รหัสผู้เล่น) · undefined = เอาออก */
  bubble?(playerId: string, text: string | undefined): void;
  /** (ทีม E G11.15–G11.17) คำสั่งเพิ่มในเมนูชื่อ: ดูโปรไฟล์ เพิ่มเพื่อน เชิญเข้าปาร์ตี้ */
  nameMenuExtras?(target: ChatTarget): NameMenuExtra[];
}

export class ChatControl {
  private readonly sends = new Map<string, ChatSendMessage>();
  private readonly blocks = new Map<string, { target: ChatTarget; block: boolean; msg: ChatBlockMessage }>();
  private readonly reports = new Map<string, ChatReportMessage>();
  /** รายชื่อบล็อกล่าสุดจากเซิร์ฟเวอร์ (ทีม E G11.39: แท็บบล็อกและเมนูเพื่อน) */
  private blockedList: readonly ChatBlockedPlayer[] = [];
  private readonly offs: Array<() => void> = [];
  private connected = false;
  /** ขอรายชื่อบล็อกและส่งคำขอค้างแล้วหลังเชื่อมต่อรอบนี้ (กันทำซ้ำเมื่อ status กับ reconnected มาคู่กัน) */
  private synced = false;
  /** ทดสอบ: ทุกอย่างที่ส่งและได้รับ */
  readonly log: string[] = [];

  constructor(private readonly deps: ChatControlDeps) {
    const { link, panel } = deps;
    if (!link.sendChat) {
      panel.bind(undefined);
      return;
    }
    panel.bind({
      send: (target, text) => this.send(target, text),
      block: (target, block) => this.block(target, block),
      report: (messageId, reason) => this.report(messageId, reason),
      selfId: () => deps.selfId(),
      notice: (text, tone) => deps.notice(text, tone),
      nameMenuExtras: deps.nameMenuExtras ? (t) => deps.nameMenuExtras!(t) : undefined,
    });
    this.offs.push(
      link.on("chat", (e) => this.onChat(e)),
      link.on("chatResult", (e) => this.onResult(e)),
      link.on("chatBlocks", (e) => this.onBlocks(e)),
      link.on("chatReportResult", (e) => this.onReport(e)),
      link.on("status", (s) => {
        const was = this.connected;
        this.connected = s === "connected";
        if (!this.connected) this.synced = false;
        else if (!was && !this.synced) this.joined();
      }),
      link.on("reconnected", () => {
        if (!this.synced) this.joined();
      }),
      // ห้องใหม่: ทำเสมอ (สถานะอาจเชื่อมต่ออยู่ตลอด)
      link.on("roomChanged", () => this.joined()),
    );
    this.connected = link.status === "connected";
    if (this.connected) this.joined();
  }

  /** ปุ่มเชื่อมให้ทีม E: กระซิบจากเมนูสมาชิกปาร์ตี้ */
  whisperTo(target: ChatTarget): void {
    this.deps.panel.whisperTo(target);
  }

  /** (ทีม E G11.39) รายชื่อเพื่อน: คนที่เราบล็อกตามที่เซิร์ฟเวอร์ส่งล่าสุด */
  blockedPlayers(): readonly ChatBlockedPlayer[] {
    return this.blockedList;
  }

  /** (ทีม E G11.39) บล็อก/ปลดจากเมนูเพื่อนและแท็บบล็อก · ทางเดียวกับเมนูชื่อในแชต (ผลจริงมาจาก S2C.chatBlocks) */
  setBlock(target: ChatTarget, block: boolean): void {
    this.block(target, block);
  }

  get pending(): number {
    return this.sends.size + this.blocks.size + this.reports.size;
  }

  destroy(): void {
    for (const off of this.offs.splice(0)) off();
    this.deps.panel.bind(undefined);
  }

  // ---------- ส่ง ----------

  private send(target: { channel: "world" | "party" | "whisper" | "guild"; to?: string }, text: string): boolean {
    const { link, notice } = this.deps;
    if (link.status !== "connected") {
      notice(CHAT_TEXT.offline, "warn");
      return false;
    }
    const msg: ChatSendMessage = { requestId: this.deps.newRequestId(), channel: target.channel, text, ...(target.to ? { to: target.to } : {}), ...(target.channel === "guild" ? { guildId: this.deps.panel.guildId } : {}) };
    if (!link.sendChat?.(msg)) {
      notice(CHAT_TEXT.offline, "warn");
      return false;
    }
    this.sends.set(msg.requestId, msg);
    this.log.push(`send|${msg.requestId}|${msg.channel}|${msg.to ?? ""}|${text}`);
    return true;
  }

  private block(target: ChatTarget, block: boolean): void {
    const msg: ChatBlockMessage = { requestId: this.deps.newRequestId(), playerId: target.playerId, block };
    this.blocks.set(msg.requestId, { target, block, msg });
    this.log.push(`block|${msg.requestId}|${target.name}|${block}`);
    if (!this.deps.link.sendChatBlock?.(msg)) this.deps.notice(CHAT_TEXT.offline, "warn");
  }

  private report(messageId: string, reason: ChatReportReason): void {
    const msg: ChatReportMessage = { requestId: this.deps.newRequestId(), messageId, reason };
    this.reports.set(msg.requestId, msg);
    this.log.push(`report|${msg.requestId}|${messageId}|${reason}`);
    if (!this.deps.link.sendChatReport?.(msg)) this.deps.notice(CHAT_TEXT.offline, "warn");
  }

  /** เข้าห้อง ต่อใหม่ หรือเปลี่ยนห้อง: ขอรายชื่อบล็อก แล้วส่งคำขอที่ยังไม่ได้คำตอบซ้ำด้วยรหัสเดิม */
  private joined(): void {
    const link = this.deps.link;
    this.synced = true;
    link.sendChatSync?.();
    for (const m of this.sends.values()) {
      this.log.push(`resend|${m.requestId}`);
      link.sendChat?.(m);
    }
    for (const b of this.blocks.values()) link.sendChatBlock?.(b.msg);
    for (const r of this.reports.values()) link.sendChatReport?.(r);
  }

  // ---------- คำตอบ ----------

  private onChat(e: ChatEvent): void {
    const fresh = this.deps.panel.add({ kind: "chat", text: e.text, chat: e });
    // (G11.41) เฉพาะแชตโลก: ปาร์ตี้และกระซิบเป็นข้อความส่วนตัว ไม่เด้งให้คนอื่นหรือตัวเราเห็นบนหัว
    if (fresh !== false && e.channel === "world" && !this.blockedList.some((b) => b.playerId === e.fromId)) this.deps.bubble?.(e.fromId, e.text);
  }

  private onResult(e: ChatResult): void {
    const sent = this.sends.get(e.requestId);
    if (!sent) return;
    this.sends.delete(e.requestId);
    this.log.push(`result|${e.requestId}|${e.ok}|${e.reason ?? ""}`);
    if (e.ok) return;
    // (G11.58) เซิร์ฟเวอร์ไม่รับ: คืนข้อความลงช่องพิมพ์ ไม่ต้องพิมพ์ใหม่
    this.deps.panel.giveBack?.(sent);
    const reason = e.reason ?? "bad-request";
    const text = CHAT_TEXT.reasons[reason] ?? CHAT_TEXT.reasons["bad-request"];
    const wait = reason === "rate-limited" && e.retryAfterMs ? ` (${Math.ceil(e.retryAfterMs / 1000)} วินาที)` : "";
    this.deps.notice(text + wait, "warn");
  }

  private onBlocks(e: ChatBlocksEvent): void {
    this.blockedList = e.blocked;
    this.deps.panel.setBlocked(e.blocked);
    for (const b of e.blocked) this.deps.bubble?.(b.playerId, undefined);
    const pending = e.requestId ? this.blocks.get(e.requestId) : undefined;
    if (!pending) return;
    this.blocks.delete(e.requestId!);
    this.log.push(`blocks|${e.requestId}|${e.ok}|${e.reason ?? ""}`);
    if (e.ok) this.deps.notice(pending.block ? CHAT_TEXT.blocked(pending.target.name) : CHAT_TEXT.unblocked(pending.target.name), "good");
    else this.deps.notice(CHAT_TEXT.blockFailed, "warn");
  }

  private onReport(e: ChatReportResult): void {
    if (!this.reports.delete(e.requestId)) return;
    this.log.push(`reported|${e.requestId}|${e.ok}|${e.duplicate ? "dup" : e.reason ?? ""}`);
    // แสดงว่ารับรายงานแล้วเฉพาะเมื่อระบบตอบรับ (G11.14)
    if (e.ok) this.deps.notice(e.duplicate ? CHAT_TEXT.reportedAgain : CHAT_TEXT.reported, "good");
    else this.deps.notice(CHAT_TEXT.reportFailed, "warn");
  }
}
