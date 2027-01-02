import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import type { MailboxAction, MailboxState, MailFilter, MailMessage, MailResult } from "@upclass/shared/mailbox.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { formatCount } from "../art/hud/hud-math.ts";
import { hoverItem, itemTip } from "./item-hover.ts";
import { paintQuality } from "./gear-quality.ts";
import { itemIcon } from "./item-icon.ts";
import "./mailbox-window.css";

const sources = { all: "ทั้งหมด", admin: "จากทีมงาน", market: "ตลาดโลก" } as const;
const resultText: Record<MailResult,string> = {
  claimed: "รับของเรียบร้อยแล้ว", "already-claimed": "รับของจดหมายนี้ไปแล้ว", "no-reward": "จดหมายนี้ไม่มีของแนบ",
  "not-found": "ไม่พบจดหมาย", "bag-full": "กระเป๋าหรือน้ำหนักไม่พอ จดหมายยังเก็บของไว้ให้", unavailable: "ยังรับของไม่ได้ในตอนนี้ ลองอีกครั้ง",
};
const date = new Intl.DateTimeFormat("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "short", timeStyle: "short" });
function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls: string, value?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = cls;
  if (value !== undefined) node.textContent = value;
  parent.append(node); return node;
}
function icon(parent: HTMLElement, index: number): void {
  const mark = el(parent, "i", "mb-icon");
  mark.style.backgroundImage = `url(${HUD_ASSETS.icons.url})`;
  mark.style.backgroundPosition = `${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%`;
  mark.setAttribute("aria-hidden", "true");
}
function button(parent: HTMLElement, cls: string, label: string, action: () => void): HTMLButtonElement {
  const b = el(parent, "button", cls, label); b.type = "button"; b.onclick = action; return b;
}
const hasReward = (m: MailMessage) => m.coins > 0 || m.items.length > 0;

export class MailboxWindow {
  private dialog?: HTMLDialogElement;
  private summary?: MailboxState;
  private page?: NonNullable<MailboxState["page"]>;
  private filter: MailFilter = "all";
  private cursors: (number | undefined)[] = [undefined];
  private selected?: number;
  private pending?: number;
  private timeout?: ReturnType<typeof setTimeout>;
  private notice = "";

  constructor(private readonly host: HTMLElement, private readonly send: (action: MailboxAction) => boolean, private readonly notify: (text: string, good: boolean) => void) {}

  get isOpen(): boolean { return this.dialog?.open ?? false; }

  update(state: MailboxState): void {
    const newMail = this.summary !== undefined && state.latest > this.summary.latest;
    this.summary = state;
    if (state.result) {
      this.pending = undefined; clearTimeout(this.timeout);
      this.notice = resultText[state.result.status];
      this.notify(this.notice, state.result.status === "claimed");
    }
    if (state.page && state.page.filter === this.filter && state.page.before === this.cursors.at(-1)) {
      this.page = state.page;
      if (!this.page.messages.some(m => m.id === this.selected)) this.selected = undefined;
      if (this.isOpen) this.render();
    } else if (newMail && this.isOpen && this.cursors.length === 1) this.refresh();
  }

  open(): void {
    if (this.isOpen) { this.refresh(); return; }
    this.filter = "all"; this.cursors = [undefined]; this.selected = undefined; this.page = undefined; this.notice = "";
    const dialog = this.dialog = el(this.host, "dialog", "mailbox-window");
    dialog.setAttribute("aria-label", "จดหมาย");
    dialog.addEventListener("close", () => {
      itemTip().hide(); dialog.remove();
      if (this.dialog === dialog) this.dialog = undefined;
      clearTimeout(this.timeout); this.pending = undefined;
    }, { once: true });
    this.render(); dialog.showModal(); this.refresh();
  }

  destroy(): void { clearTimeout(this.timeout); this.dialog?.close(); this.dialog?.remove(); this.dialog = undefined; }

  private requestPage(action: "list" | "read" | "claim", id?: number): boolean {
    const before = this.cursors.at(-1);
    const page = { filter: this.filter, ...(before === undefined ? {} : { before }) };
    if (action === "list") return this.send({ action, ...page });
    return id !== undefined && this.send({ action, id, ...page });
  }
  private refresh(): void { this.requestPage("list"); }

  private select(m: MailMessage): void {
    this.selected = m.id; this.notice = "";
    this.render();
    if (!m.read) this.requestPage("read",m.id);
  }

  private claim(id: number): void {
    if (this.pending !== undefined || !this.requestPage("claim",id)) return;
    this.pending = id; this.notice = ""; this.render();
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => { this.pending = undefined; this.notice = "ยังไม่ได้คำตอบจากเซิร์ฟเวอร์ ลองรับใหม่ได้"; this.refresh(); if (this.isOpen) this.render(); },8000);
  }

  private render(): void {
    const root = this.dialog;
    if (!root) return;
    const focused = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.mailFocus : undefined;
    const prevScroll = root.querySelector(".mb-list")?.scrollTop ?? 0;
    itemTip().hide(); root.replaceChildren();
    const header = el(root,"header","mb-header");
    const title = el(header,"h2","mb-title"); icon(title,ICON.mail); el(title,"span","","จดหมาย");
    button(header,"mb-close","×",()=>root.close()).setAttribute("aria-label","ปิดจดหมาย");
    const shell = el(root,"section","mb-paper");
    const tabs = el(shell,"nav","mb-tabs"); tabs.setAttribute("aria-label","ประเภทจดหมาย");
    for (const kind of Object.keys(sources) as MailFilter[]) {
      const b = button(tabs,"mb-tab",sources[kind],()=>{ this.filter = kind;this.cursors = [undefined];this.selected = undefined;this.page = undefined;this.notice = "";this.render();this.refresh(); });
      b.dataset.mailFocus = kind; b.setAttribute("aria-pressed",String(this.filter===kind));
    }
    const columns = el(shell,"div","mb-columns");
    const inbox = el(columns,"section","mb-inbox");
    const inboxHead=el(inbox,"div","mb-inbox-head");el(inboxHead,"b","","กล่องรับจดหมาย");el(inboxHead,"span","mb-unread",`ยังไม่อ่าน ${this.summary?.unread ?? 0}`);
    const list = el(inbox,"div","mb-list");
    if (!this.page) el(list,"p","mb-empty","กำลังโหลดจดหมาย…");
    else if (!this.page.messages.length) { const empty=el(list,"div","mb-empty");icon(empty, ICON.mail);el(empty,"p","","ยังไม่มีจดหมาย"); }
    for (const m of this.page?.messages ?? []) {
      const row = button(list,"mb-row", "",()=>this.select(m)); row.dataset.mailId=String(m.id);row.dataset.mailFocus=String(m.id);row.setAttribute("aria-pressed",String(m.id===this.selected));
      if(!m.read) row.classList.add("unread");
      const glyph=el(row,"span","mb-row-icon");icon(glyph,m.kind==="admin"?ICON.gift:ICON.market);
      const info=el(row,"span","mb-row-text");const top=el(info,"span","mb-row-sub");el(top,"span","",sources[m.kind]);el(top,"time","",date.format(m.createdAt));
      el(info,"b","mb-row-title",m.title);
      const status=m.claimed?"รับแล้ว":hasReward(m)?"มีของแนบ":m.read?"อ่านแล้ว":"ใหม่";
      el(info,"span",`mb-tag${m.claimed?" claimed":""}`,status);
    }
    list.scrollTop=prevScroll;
    const nav=el(inbox,"footer","mb-page");nav.hidden=this.cursors.length<=1&&this.page?.nextBefore===undefined;
    const newer=button(nav,"mb-nav","‹ ใหม่กว่า",()=>{ this.cursors.pop();this.selected=undefined;this.page=undefined;this.notice="";this.render();this.refresh(); });newer.disabled=this.cursors.length<=1;
    const older=button(nav,"mb-nav","เก่ากว่า ›",()=>{ const next=this.page?.nextBefore;if(next===undefined)return;this.cursors.push(next);this.selected=undefined;this.page=undefined;this.notice="";this.render();this.refresh(); });older.disabled=this.page?.nextBefore===undefined;
    const detail=el(columns,"section","mb-detail");
    const m=this.page?.messages.find(x=>x.id===this.selected);
    if(!m){ const empty=el(detail,"div","mb-empty mb-detail-empty");icon(empty,ICON.mail);el(empty,"p","",this.page?.messages.length?"เลือกจดหมายเพื่ออ่านรายละเอียด":"จดหมายจากทีมงานและตลาดโลกจะแสดงที่นี่"); }
    else {
      const from=el(detail,"div","mb-sender");icon(from,m.kind==="admin"?ICON.gift:ICON.market);el(from,"b","",m.kind==="admin"?"ทีมงาน UPCLASS Online":"ตลาดโลก");
      el(detail,"h3","mb-subject",m.title);el(detail,"time","mb-date",date.format(m.createdAt));
      el(detail,"p","mb-message",m.body);
      if(hasReward(m)) {
        const rewards=el(detail,"section","mb-reward");el(rewards,"h4","","ของแนบจดหมาย");
        const attachments=el(rewards,"div","mb-attachments");
        for(const item of m.items){ const b=button(attachments,"mb-item","",()=>itemTip().show(b,{...item,name:ITEM_TYPES[item.itemTypeId]?.name??item.itemTypeId}));
          paintQuality(b,item);b.removeAttribute("title");itemIcon(item.itemTypeId,b,48);el(b,"b","mb-item-qty",`×${formatCount(item.qty)}`);b.setAttribute("aria-label",`${ITEM_TYPES[item.itemTypeId]?.name??item.itemTypeId} ×${item.qty}`);hoverItem(b,()=>({...item,name:ITEM_TYPES[item.itemTypeId]?.name??item.itemTypeId}));}
        if(m.coins){ const money=el(attachments,"div","mb-money");itemIcon(ITEM.coin,money,32);el(money,"b","",formatCount(m.coins));el(money,"small","","เหรียญ"); }
        const take=button(rewards,"mb-claim",m.claimed?"✓ รับของแล้ว":this.pending===m.id?"กำลังรับ…":"รับของแนบทั้งหมด",()=>this.claim(m.id));take.disabled=m.claimed||this.pending!==undefined;take.dataset.mailFocus="claim";
      }
    }
    if(this.notice){const n=el(detail,"p","mb-notice",this.notice);n.setAttribute("role","status");}
    if(focused) root.querySelector<HTMLElement>(`[data-mail-focus="${focused}"]`)?.focus({preventScroll:true});
  }
}
