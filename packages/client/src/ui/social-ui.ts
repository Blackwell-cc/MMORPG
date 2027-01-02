// หน้าต่างเพื่อน คำขอ และโปรไฟล์ (G11.16 G11.17 G11.19 G11.20 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ภาพที่เจ้าของผ่าน: previews/party-hud/friends-A.jpg (แผงขวา A) friends-requests.jpg (แท็บคำขอ) friends-actions.jpg (เมนูสามจุด ยืนยันลบ บล็อก)
//   social.jpg (โปรไฟล์ เพิ่มเพื่อน เชิญเข้าปาร์ตี้) · ขนาดและสีคัดจาก friends.css friends-actions.css social.css ของ Codex (ภาพ 1440 × 810)
// ไม่มีภาพใหม่: ไอคอน HUD 5×5 (จดหมาย ปาร์ตี้) รูปหน้า = ตัวจริงของแต่ละคน (G11.61 class-portrait.ts)
//   ดาว หมุด บัตรโปรไฟล์ คนบวก เป็น SVG ที่ Codex เขียนไว้ใน friends.cjs social.cjs (โค้ด ไม่ใช่ไฟล์ภาพ) · วงห้ามและลบวาดด้วย CSS ตาม friends-actions.css
// หน้าต่างแค่วาดและส่งคำขอผ่าน FriendsUiDeps · ผลทุกอย่างมาจากเซิร์ฟเวอร์ (scenes/social-control.ts)
import { jobNameOf } from "@upclass/shared/avatar.ts";
import type { FriendRequestView, FriendsSnapshot, FriendView, ProfileView } from "@upclass/shared";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import {
  agoText,
  FRIENDS_PANEL,
  FRIENDS_TH,
  friendLists,
  friendMenu,
  jobLine,
  onlineCount,
  profileFriendButton,
  requestBadge,
  requestLists,
  type ChatNameMenuId,
  type FriendMenuId,
  type FriendTab,
} from "../logic/friends.ts";
import { PROFILE_SLOTS, wearerOf, wornLine, wornSets } from "../logic/profile-gear.ts";
import { TH } from "../logic/text-th.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { portraitInto } from "./class-portrait.ts";
import { paintEquipSlot } from "./equip-slot.ts";
import { bindHover, itemTip } from "./item-hover.ts";
import { keepInside } from "./shop-d2.ts";
import { el } from "./town-panels.ts";

const STYLE_ID = "upclass-social-style";
const T = FRIENDS_TH;

/** รายการบล็อกแชตของทีม ค (G11.5) · ไม่มี = ยังไม่มีระบบบล็อก */
export interface BlockHook {
  isBlocked(playerId: string): boolean;
  list(): Array<{ playerId: string; name: string; at?: number }>;
  block(playerId: string, name: string): void;
  unblock(playerId: string): void;
}

export interface Who {
  playerId: string;
  name: string;
  /** ไม่รู้เลเวล (เช่นกดชื่อจากบรรทัดแชต) = แสดงแค่อาชีพ */
  level?: number;
}

/** (G11.61) สิ่งที่รู้เกี่ยวกับหน้าตาของคนหนึ่ง */
export interface Seen {
  avatar?: string;
  level?: number;
  /** (G11.62) มีปาร์ตี้อยู่ · ไม่รู้ = ไม่มีค่า */
  inParty?: boolean;
  /** (G11.100) ชื่อกิลด์ · "" = ไม่มีกิลด์ · ไม่รู้ = ไม่มีค่า */
  guildName?: string;
}

export interface PartyBrief {
  size: number;
  max: number;
  exp: string;
  loot: string;
}

export interface FriendsUiDeps {
  now(): number;
  mapName(mapId: string): string;
  /** ส่งคำขอเป็นเพื่อน (หลังยืนยันแล้ว) */
  request(target: { playerId?: string; name: string }): void;
  answer(playerId: string, accept: boolean): void;
  cancel(playerId: string): void;
  remove(playerId: string): void;
  favorite(playerId: string, on: boolean): void;
  profile(target: { playerId?: string; name: string }): void;
  /** ส่งคำเชิญปาร์ตี้ (หลังยืนยันแล้ว) */
  invite(target: Who): void;
  /** (G11.62) ส่งคำขอเข้าร่วมปาร์ตี้ (หลังยืนยันแล้ว) */
  join(target: { playerId?: string; name: string }): void;
  /** (G11.62) กดปุ่มปาร์ตี้ของคนนี้: เปิดกล่องเชิญหรือกล่องขอเข้าร่วม */
  openParty(target: Who): void;
  /** แชตของทีม ค · ไม่มี = ปุ่มกระซิบกดไม่ได้ */
  /** (G11.39) เปิดช่องกระซิบของแชต · ไม่มี = ปุ่มกระซิบกดไม่ได้ */
  whisper(): ((who: Who) => void) | undefined;
  blocks(): BlockHook | undefined;
  /** ปาร์ตี้ของเราตอนนี้ (กล่องเชิญ) · ไม่มีปาร์ตี้ = null */
  party(): PartyBrief | null;
  /** เป็นสมาชิกปาร์ตี้เราแล้ว (ปิดปุ่มเชิญ) */
  inMyParty(playerId: string): boolean;
  selfName(): string;
  /** (G11.61) หน้าตาและเลเวลที่เครื่องนี้รู้แล้ว (คนในแมพ ปาร์ตี้ รายชื่อเพื่อน) · playerId = "" คือตัวเรา */
  seen(target: { playerId?: string; name: string }): Seen;
  /** ยังไม่รู้: ถามโปรไฟล์จากเซิร์ฟเวอร์เงียบ ๆ แล้วเรียก SocialDialogs.learn */
  peek(target: { playerId?: string; name: string }): void;
}

// ---------------------------------------------------------------- ชิ้นส่วน

/** SVG ของ Codex (friends.cjs social.cjs) */
const STAR = `<svg viewBox="0 0 24 24" width="21" height="21"><path d="M12 2 15.3 8.4 22.6 9.6 17.4 14.8 18.7 22 12 18.5 5.3 22 6.6 14.8 1.4 9.6 8.7 8.4Z" fill="#ffcb45" stroke="#a15916" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const PIN = `<svg viewBox="0 0 20 24" width="14" height="16"><path fill="currentColor" fill-rule="evenodd" d="M10 23 Q1 13 1 9a9 9 0 1 1 18 0Q19 13 10 23M6 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/></svg>`;
const glyph = (shape: string) => `<svg viewBox="0 0 36 36" width="29" height="29" stroke="#542e19" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
const PERSON = '<path d="M3 29Q3 18 15 17Q27 18 27 29L26 31H4Z" fill="#5ab8d4"/><path d="m10 18 5 5 5-5" fill="#fff5d5"/><circle cx="15" cy="11" r="7.5" fill="#ffdc8e"/><path d="M8 12Q5 2 15 2L22 1 20 4Q25 5 22 12L18 7Q15 10 8 12" fill="#b2602e"/>';
const ADD_FRIEND = glyph(`${PERSON}<circle cx="26" cy="24" r="9" fill="#47a565"/><path d="M21 24h10m-5-5v10" stroke="#fff3c8" stroke-width="3"/>`);
const PROFILE = glyph(`<rect x="2" y="4" width="32" height="27" rx="4" fill="#d59035"/><rect x="4.5" y="6.5" width="27" height="22" rx="2" fill="#ffefb4"/><g transform="translate(4,8) scale(.58)">${PERSON}</g><path d="M22 13h6m-6 5h6m-6 5h4" stroke="#844d23" stroke-width="2"/>`);

function icon(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `frd-icon ${className}`, parent);
  i.style.backgroundPosition = `${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%`;
  return i;
}

/** (G11.61) ภาพคนตามอาชีพ ทรง และชุดจริง · ไม่รู้ = เงาคน */
function face(className: string, parent: HTMLElement, avatar: string | undefined): HTMLElement {
  const f = el("div", `frd-face ${className}`, parent);
  portraitInto(f, avatar);
  return f;
}

function button(className: string, text: string, parent: HTMLElement, onClick: () => void): HTMLButtonElement {
  const b = el("button", className, parent);
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
}

function svgSpan(html: string, className: string, parent: HTMLElement): HTMLElement {
  const s = el("span", className, parent);
  s.innerHTML = html;
  return s;
}

function heading(text: string, parent: HTMLElement): void {
  el("h4", "frd-h4", parent).textContent = text;
}

/** ตัวคูณของหน้าต่างกลางจอ (ภาพ 1440 · css 1 = ×4/3) ไม่ล้นจอ */
function modalZoom(css: number, w: number, h: number, boxW: number, boxH: number): number {
  return Math.max(0.4, Math.min((css * 4) / 3, (w - 24) / boxW, (h - 24) / boxH));
}

// ---------------------------------------------------------------- แผงรายชื่อเพื่อน (A)

export class FriendsPanel {
  private readonly root: HTMLDivElement;
  private readonly online: HTMLElement;
  private readonly tabs = new Map<FriendTab, HTMLButtonElement>();
  private readonly badge: HTMLElement;
  private readonly findRow: HTMLElement;
  private readonly search: HTMLInputElement;
  private readonly body: HTMLElement;
  private tab: FriendTab = "all";
  private snap: FriendsSnapshot | null = null;
  private busy = new Set<string>();
  private selected: string | undefined;
  private key = "";
  private opened = false;
  private onOpenChange: ((open: boolean) => void) | undefined;

  constructor(
    host: HTMLElement,
    private readonly deps: FriendsUiDeps,
    private readonly menu: FriendMenu,
    private readonly dialogs: SocialDialogs,
  ) {
    ensureStyle();
    this.root = el("div", "frd-panel", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "dialog");
    this.root.setAttribute("aria-label", T.title);
    keepInside(this.root);
    const head = el("header", "frd-head", this.root);
    icon(ICON.party, "big", head);
    el("h2", "", head).textContent = T.title;
    this.online = el("small", "frd-online", head);
    const close = button("frd-x", "×", head, () => this.close());
    close.setAttribute("aria-label", T.close);
    const nav = el("nav", "frd-tabs", this.root);
    nav.setAttribute("role", "tablist");
    for (const tab of ["all", "favorite", "requests", "blocked"] as FriendTab[]) {
      const b = button("frd-tab", T.tabs[tab], nav, () => this.show(tab));
      b.setAttribute("role", "tab");
      b.dataset.tab = tab;
      this.tabs.set(tab, b);
    }
    this.badge = el("b", "frd-badge", this.tabs.get("requests")!);
    const main = el("main", "frd-main", this.root);
    this.findRow = el("section", "frd-find-row", main);
    const find = el("label", "frd-find", this.findRow);
    el("i", "frd-glass", find);
    this.search = el("input", "", find);
    this.search.placeholder = T.search;
    this.search.maxLength = 32;
    this.search.setAttribute("aria-label", T.search);
    this.search.addEventListener("input", () => this.render(true));
    this.search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.add();
    });
    const add = el("button", "frd-gold frd-add", this.findRow);
    add.type = "button";
    el("b", "", add).textContent = "+";
    el("span", "", add).textContent = T.add;
    add.addEventListener("click", () => this.add());
    this.body = el("div", "frd-body", main);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  /** ทดสอบ/ตะขอ: แท็บที่เปิด */
  get currentTab(): FriendTab {
    return this.tab;
  }

  set openChanged(cb: (open: boolean) => void) {
    this.onOpenChange = cb;
  }

  open(tab?: FriendTab): void {
    if (tab) this.tab = tab;
    if (!this.opened) {
      this.opened = true;
      this.root.hidden = false;
      this.onOpenChange?.(true);
    }
    this.render(true);
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.hidden = true;
    this.menu.close();
    this.onOpenChange?.(false);
  }

  toggle(): void {
    if (this.opened) this.close();
    else this.open();
  }

  show(tab: FriendTab): void {
    this.tab = tab;
    this.selected = undefined;
    this.menu.close();
    this.render(true);
  }

  setData(snap: FriendsSnapshot | null, busy: Set<string>): void {
    this.snap = snap;
    this.busy = busy;
    if (this.opened) this.render(false);
  }

  place(right: number, top: number, zoom: number): void {
    this.root.style.right = `${right}px`;
    this.root.style.top = `${top}px`;
    this.root.style.setProperty("--zoom", String(zoom));
  }

  destroy(): void {
    this.root.remove();
  }

  /** เพิ่มเพื่อนจากช่องค้นหา (ไม่มีชื่อ = บอกวิธี) */
  private add(): void {
    const name = this.search.value.trim();
    if (!name) {
      this.search.focus();
      this.search.placeholder = T.addHintEmpty;
      return;
    }
    const match = this.snap?.friends.find((f) => f.name.toLocaleLowerCase("en") === name.toLocaleLowerCase("en"));
    if (match) {
      this.selected = match.playerId;
      this.render(true);
      return;
    }
    this.dialogs.addFriend({ name });
  }

  /** วาดใหม่เมื่อสิ่งที่แสดงเปลี่ยนเท่านั้น (กันคลิกหายเพราะสร้างปุ่มใหม่ระหว่างกด · บทเรียน G11.12) */
  private render(force: boolean): void {
    const now = this.deps.now();
    const blocks = this.deps.blocks();
    const count = onlineCount(this.snap);
    const badge = requestBadge(this.snap);
    const key = JSON.stringify([
      this.tab,
      this.search.value,
      this.selected,
      [...this.busy].sort(),
      this.snap,
      Math.floor(now / 30_000),
      blocks ? blocks.list() : null,
      !!this.deps.whisper(),
      // เพื่อนที่อยู่ในปาร์ตี้เรา (ปุ่มชวนปิด) เปลี่ยนได้โดยรายชื่อไม่เปลี่ยน
      (this.snap?.friends ?? []).filter((f) => this.deps.inMyParty(f.playerId)).map((f) => f.playerId),
    ]);
    if (!force && key === this.key) return;
    this.key = key;
    this.online.replaceChildren(el("i", "frd-dot"), document.createTextNode(T.onlineOf(count.online, count.total)));
    this.badge.textContent = badge > 0 ? String(badge) : "";
    this.badge.hidden = badge === 0;
    for (const [tab, b] of this.tabs) {
      b.classList.toggle("on", tab === this.tab);
      b.setAttribute("aria-selected", String(tab === this.tab));
    }
    this.findRow.hidden = this.tab !== "all";
    const parts: HTMLElement[] = [];
    if (this.tab === "requests") this.requests(parts, now);
    else if (this.tab === "blocked") this.blocked(parts, now, blocks);
    else this.friends(parts, now, blocks);
    this.body.replaceChildren(...parts);
  }

  private friends(parts: HTMLElement[], now: number, blocks: BlockHook | undefined): void {
    const { online, offline } = friendLists(this.snap, this.tab, this.tab === "all" ? this.search.value : "");
    const box = el("div", "frd-list");
    parts.push(box);
    if (online.length + offline.length === 0) {
      el("p", "frd-empty", box).textContent = this.tab === "favorite" ? T.emptyFavorite : this.search.value.trim() ? T.emptyFound : T.emptyAll;
      return;
    }
    if (this.tab === "favorite") heading(T.favoriteHead(online.length + offline.length), box);
    else if (online.length) heading(T.onlineHead(online.length), box);
    for (const f of online) box.append(this.row(f, now, blocks));
    if (offline.length) {
      if (this.tab !== "favorite") heading(T.offlineHead(offline.length), box);
      for (const f of offline) box.append(this.row(f, now, blocks));
    }
  }

  private row(f: FriendView, now: number, blocks: BlockHook | undefined): HTMLElement {
    const row = el("div", `frd-row ${f.online ? "online" : "off"}${this.selected === f.playerId ? " sel" : ""}${this.busy.has(f.playerId) ? " busy" : ""}`);
    row.dataset.playerId = f.playerId;
    row.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).closest("button")) return;
      this.selected = this.selected === f.playerId ? undefined : f.playerId;
      this.render(true);
    });
    face("", row, f.avatar);
    const who = el("div", "frd-who", row);
    const name = el("strong", "", who);
    el("span", "frd-name", name).textContent = f.name;
    name.title = f.name;
    if (f.favorite) svgSpan(STAR, "frd-star", name);
    el("span", "frd-job", who).textContent = jobLine(f.level, f.avatar);
    if (f.online && f.mapId) {
      const area = el("span", "frd-area", who);
      svgSpan(PIN, "", area);
      el("span", "", area).textContent = this.deps.mapName(f.mapId);
    }
    const side = el("div", "frd-quick", row);
    if (f.online) {
      if (f.server !== undefined || f.channel !== undefined) {
        const realm = el("div", "frd-realm", side);
        if (f.server !== undefined) el("span", "", realm).textContent = `เซิร์ฟ ${f.server}`;
        if (f.channel !== undefined) el("span", "", realm).textContent = `CH ${f.channel}`;
      }
      const shortcuts = el("div", "frd-shortcuts", side);
      const whisper = this.deps.whisper();
      const w = el("button", "frd-em", shortcuts);
      w.type = "button";
      w.title = T.whisper;
      w.setAttribute("aria-label", `${T.whisper} ${f.name}`);
      icon(ICON.mail, "", w);
      w.disabled = !whisper || blocks?.isBlocked(f.playerId) === true;
      w.addEventListener("click", () => whisper?.({ playerId: f.playerId, name: f.name }));
      const p = el("button", "frd-em", shortcuts);
      p.type = "button";
      p.title = f.inParty ? T.join : T.invite;
      p.setAttribute("aria-label", `${p.title} ${f.name}`);
      icon(ICON.party, "", p);
      p.disabled = this.deps.inMyParty(f.playerId);
      p.addEventListener("click", () => this.deps.openParty({ playerId: f.playerId, name: f.name, level: f.level }));
      this.dots(f, shortcuts, blocks);
    } else {
      const ago = el("small", "frd-ago", side);
      ago.textContent = agoText(now, f.lastSeenAt) || T.offline;
      this.dots(f, side, blocks);
      side.classList.add("off");
    }
    return row;
  }

  private dots(f: FriendView, parent: HTMLElement, blocks: BlockHook | undefined): void {
    const b = el("button", "frd-dots", parent);
    b.type = "button";
    b.textContent = "···";
    b.setAttribute("aria-label", `${T.more} ${f.name}`);
    b.setAttribute("aria-haspopup", "menu");
    // เปิดตอนกดลง (ไม่รอปล่อย) แบบกรอบปาร์ตี้ · คีย์บอร์ดใช้ click (detail = 0)
    const open = () => {
      this.selected = f.playerId;
      this.render(true);
      const anchor = this.root.querySelector<HTMLElement>(`.frd-row[data-player-id="${CSS.escape(f.playerId)}"] .frd-dots`) ?? b;
      this.menu.open(f, friendMenu(f, blocks ? blocks.isBlocked(f.playerId) : undefined), anchor, (id) => this.pick(f, id));
    };
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      open();
    });
    b.addEventListener("click", (e) => {
      if (e.detail === 0) open();
    });
  }

  private pick(f: FriendView, id: FriendMenuId): void {
    switch (id) {
      case "profile":
        this.deps.profile({ playerId: f.playerId, name: f.name });
        return;
      case "star":
      case "unstar":
        this.deps.favorite(f.playerId, id === "star");
        return;
      case "remove":
        this.dialogs.remove(f, () => this.deps.remove(f.playerId));
        return;
      case "block":
        this.deps.blocks()?.block(f.playerId, f.name);
        return;
      case "unblock":
        this.deps.blocks()?.unblock(f.playerId);
        return;
    }
  }

  private requests(parts: HTMLElement[], now: number): void {
    const { incoming, outgoing } = requestLists(this.snap);
    const box = el("div", "frd-list frd-requests");
    parts.push(box);
    if (incoming.length + outgoing.length === 0) {
      el("p", "frd-empty", box).textContent = T.emptyRequests;
      return;
    }
    if (incoming.length) {
      heading(T.incomingHead(incoming.length), box);
      for (const r of incoming) box.append(this.request(r, now, "in"));
    }
    if (outgoing.length) {
      heading(T.outgoingHead(outgoing.length), box);
      for (const r of outgoing) box.append(this.request(r, now, "out"));
    }
  }

  private request(r: FriendRequestView, now: number, dir: "in" | "out"): HTMLElement {
    const card = el("div", `frd-request${this.busy.has(r.playerId) ? " busy" : ""}`);
    card.dataset.playerId = r.playerId;
    card.dataset.dir = dir;
    const top = el("div", "frd-summary", card);
    face("", top, r.avatar);
    const who = el("div", "frd-who", top);
    el("strong", "", who).textContent = r.name;
    el("span", "frd-job", who).textContent = jobLine(r.level, r.avatar);
    el("small", "frd-when", top).textContent = agoText(now, r.at);
    const choices = el("div", "frd-choices", card);
    const view = button("frd-link", `${T.viewProfile}  ›`, choices, () => this.deps.profile({ playerId: r.playerId, name: r.name }));
    view.classList.add("frd-view");
    const busy = this.busy.has(r.playerId);
    if (dir === "in") {
      button("frd-light", T.decline, choices, () => this.deps.answer(r.playerId, false)).disabled = busy;
      button("frd-gold", T.accept, choices, () => this.deps.answer(r.playerId, true)).disabled = busy;
    } else {
      button("frd-light", T.cancelRequest, choices, () => this.deps.cancel(r.playerId)).disabled = busy;
    }
    return card;
  }

  private blocked(parts: HTMLElement[], now: number, blocks: BlockHook | undefined): void {
    const box = el("div", "frd-list frd-blocked");
    parts.push(box);
    if (!blocks) {
      el("p", "frd-empty", box).textContent = T.blockNotReady;
      return;
    }
    const list = blocks.list();
    heading(T.blockedHead(list.length), box);
    if (list.length === 0) el("p", "frd-empty", box).textContent = T.emptyBlocked;
    for (const b of list) {
      const row = el("div", "frd-muted", box);
      el("i", "frd-ban", row);
      const who = el("div", "frd-who", row);
      el("strong", "", who).textContent = b.name;
      const ago = agoText(now, b.at);
      if (ago) el("small", "", who).textContent = T.blockedAt(ago);
      button("frd-light", T.menu.unblock, row, () => blocks.unblock(b.playerId));
    }
    el("p", "frd-note", box).textContent = T.unblockHint;
  }
}

// ---------------------------------------------------------------- เมนูสามจุด (friends-actions 01)

const MENU_ICON: Record<FriendMenuId, () => string> = {
  profile: () => PROFILE,
  star: () => `<span class="frd-menu-star">${STAR}</span>`,
  unstar: () => `<span class="frd-menu-star off">${STAR}</span>`,
  remove: () => '<i class="frd-minus">−</i>',
  block: () => '<i class="frd-ban"></i>',
  unblock: () => '<i class="frd-ban"></i>',
};

export class FriendMenu {
  private readonly root: HTMLDivElement;
  private opened = false;
  private readonly outside = (e: PointerEvent) => {
    if (!this.root.contains(e.target as Node)) this.close();
  };

  constructor(host: HTMLElement) {
    ensureStyle();
    this.root = el("div", "frd-pop", host);
    this.root.hidden = true;
    this.root.setAttribute("role", "menu");
    keepInside(this.root);
    this.root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        const list = Array.from(this.root.querySelectorAll("button"));
        const index = list.findIndex(b=>b===document.activeElement);
        list[(index + (e.key === "ArrowUp" ? -1 : 1) + list.length) % list.length]?.focus();
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        this.close();
      }
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(f: FriendView, items: FriendMenuId[], anchor: HTMLElement, pick: (id: FriendMenuId) => void): void {
    this.close();
    this.root.classList.remove("world-actions");
    const nodes: HTMLElement[] = [];
    for (const id of items) {
      const b = el("button", `frd-pop-item ${id === "remove" || id === "block" || id === "unblock" ? "danger" : ""}`);
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.dataset.id = id;
      svgSpan(MENU_ICON[id](), "frd-pop-icon", b);
      el("span", "", b).textContent = T.menu[id];
      b.addEventListener("click", () => {
        this.close();
        pick(id);
      });
      nodes.push(b);
    }
    // เส้นคั่นระหว่างดาวกับลบ (ภาพ 01)
    const out: HTMLElement[] = [];
    for (const n of nodes) {
      if (n.dataset.id === "remove") out.push(el("hr", ""));
      out.push(n);
    }
    this.root.replaceChildren(...out);
    this.root.setAttribute("aria-label", f.name);
    this.opened = true;
    this.root.hidden = false;
    document.addEventListener("pointerdown", this.outside, true);
    // ใต้ปุ่มสามจุด ชิดขวาของปุ่ม · ไม่ล้นขอบแม่ (ขนาดตามตัวคูณของแผง)
    const host = this.root.offsetParent as HTMLElement | null;
    const hb = host?.getBoundingClientRect();
    const ab = anchor.getBoundingClientRect();
    const scale = hb && host!.offsetWidth > 0 ? hb.width / host!.offsetWidth : 1;
    const panel = anchor.closest<HTMLElement>(".frd-panel");
    const zoom = Number(panel?.style.getPropertyValue("--zoom") || 1);
    this.root.style.setProperty("--zoom", String(zoom));
    const w = this.root.offsetWidth * zoom;
    const h = this.root.offsetHeight * zoom;
    const x = (ab.right - (hb?.left ?? 0)) / scale - w;
    const y = (ab.bottom - (hb?.top ?? 0)) / scale + 6;
    const maxX = (host?.offsetWidth ?? window.innerWidth) - w - 8;
    const maxY = (host?.offsetHeight ?? window.innerHeight) - h - 8;
    this.root.style.left = `${Math.max(8, Math.min(x, maxX))}px`;
    this.root.style.top = `${Math.max(8, Math.min(y, maxY))}px`;
    (this.root.querySelector("button") as HTMLButtonElement | null)?.focus();
  }

  /** G11.42: เปิดเมนูชื่อผู้เล่นจากตำแหน่งคลิกบนฉาก ใช้กรอบเดียวกับรายชื่อเพื่อน */
  openPlayer(name: string, seen: Seen, items: ReadonlyArray<{ id: ChatNameMenuId | "trade" | "duel"; label: string; onPress(): void }>, clientX: number, clientY: number, zoom: number): void {
    this.close();
    if (!items.length) return;
    this.root.classList.add("world-actions");
    const title = el("div", "frd-pop-title");
    const label = el("div", "frd-pop-who", title);
    el("b", "", label).textContent = name;
    if (seen.level) el("small", "", label).textContent = jobLine(seen.level, seen.avatar);
    const nodes: HTMLElement[] = [title];
    for (const item of items) {
      const b = el("button", "frd-pop-item");
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.dataset.id = item.id;
      const glyph = {profile:ICON.scroll,add:ICON.mail,invite:ICON.party,join:ICON.party,guild:ICON.guild,trade:ICON.market,duel:ICON.crossedSwords};
      icon(glyph[item.id], "frd-pop-icon", b);
      el("span", "", b).textContent = item.label;
      b.addEventListener("click", () => {
        this.close();
        item.onPress();
      });
      nodes.push(b);
    }
    this.root.replaceChildren(...nodes);
    this.root.setAttribute("aria-label", name);
    this.root.hidden = false;
    this.opened = true;
    document.addEventListener("pointerdown", this.outside, true);
    const host = this.root.offsetParent as HTMLElement | null;
    const bounds = host?.getBoundingClientRect();
    const scale = bounds && host!.offsetWidth > 0 ? bounds.width / host!.offsetWidth : 1;
    this.root.style.setProperty("--zoom", String(zoom));
    const w = this.root.offsetWidth * zoom;
    const h = this.root.offsetHeight * zoom;
    const pointer = (clientX - (bounds?.left ?? 0)) / scale;
    const x = pointer + w + 32 > (host?.offsetWidth ?? window.innerWidth) ? pointer - w - 24 : pointer + 24;
    const y = (clientY - (bounds?.top ?? 0)) / scale + 8;
    this.root.style.left = `${Math.max(8, Math.min(x, (host?.offsetWidth ?? window.innerWidth) - w - 8))}px`;
    this.root.style.top = `${Math.max(8, Math.min(y, (host?.offsetHeight ?? window.innerHeight) - h - 8))}px`;
    this.root.querySelector("button")?.focus({ preventScroll: true });
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.hidden = true;
    document.removeEventListener("pointerdown", this.outside, true);
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }
}

// ---------------------------------------------------------------- กล่องยืนยัน (ลบเพื่อน · เพิ่มเพื่อน · เชิญเข้าปาร์ตี้)

export class SocialDialogs {
  private readonly shade: HTMLDivElement;
  private readonly box: HTMLDivElement;
  private opened = false;
  private zoomArgs: [number, number, number] = [1, 1920, 1080];
  /** (G11.61) กล่องที่เปิดอยู่รอหน้าตาของใคร */
  private asked: { target: { playerId?: string; name: string }; show(seen: Seen): void } | undefined;

  constructor(
    host: HTMLElement,
    private readonly deps: Pick<FriendsUiDeps, "request" | "invite" | "join" | "selfName" | "seen" | "peek">,
  ) {
    ensureStyle();
    this.shade = el("div", "frd-shade", host);
    this.shade.hidden = true;
    keepInside(this.shade);
    this.box = el("div", "frd-dialog", this.shade);
    this.box.setAttribute("role", "dialog");
    this.shade.addEventListener("pointerdown", (e) => {
      if (e.target === this.shade) this.close();
    });
    this.shade.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        this.close();
      }
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  /** ทดสอบ: ชนิดกล่องที่เปิด */
  get kind(): string | undefined {
    return this.opened ? (this.box.dataset.mode ?? this.box.dataset.kind) : undefined;
  }

  setZoom(css: number, w: number, h: number): void {
    this.zoomArgs = [css, w, h];
    if (this.opened) this.fit();
  }

  /** คนในกล่อง: ภาพกับ "Archer · Lv. 13" ใต้ภาพ · ยังไม่รู้อาชีพ = ถามเซิร์ฟเวอร์แล้วเติมให้ */
  private person(className: string, parent: HTMLElement, target: { playerId?: string; name: string }, known?: Seen): HTMLElement {
    const box = el("div", "frd-person", parent);
    const pic = face(className, box, undefined);
    pic.title = target.name;
    const line = el("small", "frd-person-job", box);
    const show = (seen: Seen) => {
      portraitInto(pic, seen.avatar);
      line.textContent = seen.level ? jobLine(seen.level, seen.avatar) : jobNameOf(seen.avatar);
    };
    const seen = known ?? this.deps.seen(target);
    show(seen);
    if (!known && !seen.avatar) this.asked = { target, show };
    return box;
  }

  /** (G11.61) โปรไฟล์ที่ถามไว้มาแล้ว */
  learn(target: { playerId?: string; name: string }, seen: Seen): void {
    const a = this.asked;
    if (!this.opened || !a || a.target.playerId !== target.playerId || a.target.name !== target.name) return;
    this.asked = undefined;
    a.show(seen);
  }

  remove(f: { playerId: string; name: string; level: number; avatar?: string }, confirm: () => void): void {
    this.build("remove", T.removeTitle, "", (body) => {
      this.person("frd-big", body, f, f);
      el("strong", "frd-ask", body).textContent = T.removeAsk(f.name);
      el("p", "", body).textContent = T.removeHint;
    }, T.removeTitle, "danger", confirm);
  }

  addFriend(target: { playerId?: string; name: string }): void {
    const self = { playerId: "", name: this.deps.selfName() };
    this.build("add", T.addTitle, ADD_FRIEND, (body) => {
      const duo = el("div", "frd-duo", body);
      this.person("frd-mid", duo, self, this.deps.seen(self));
      el("i", "frd-dash", duo);
      icon(ICON.mail, "frd-mail", duo);
      el("i", "frd-dash", duo);
      this.person("frd-mid", duo, target);
      el("strong", "frd-ask", body).textContent = T.addAsk(target.name);
      el("p", "", body).textContent = T.addHint(target.name);
    }, T.send, "gold", () => this.deps.request(target));
  }

  invite(target: Who, party: PartyBrief | null): void {
    this.build("invite", T.inviteTitle, "", (body) => {
      this.person("frd-mid", body, target);
      const head = el("div", "frd-target", body);
      el("strong", "frd-ask", head).textContent = T.inviteAsk(target.name);
      const size = party?.size ?? 1;
      const max = party?.max ?? 5;
      const team = el("div", "frd-team", body);
      el("b", "frd-team-count", team).textContent = T.members(size, max);
      if (party) {
        const rules = el("div", "frd-rules", body);
        el("span", "", rules).textContent = party.exp;
        el("span", "", rules).textContent = party.loot;
      }
    }, T.inviteSend, "gold", () => this.deps.invite(target));
    this.partyHead();
  }

  /** (G11.62) ขอเข้าร่วมปาร์ตี้ของคนนี้ (กรอบเดียวกับกล่องเชิญ) */
  join(target: { playerId?: string; name: string }): void {
    this.build("invite", T.join, "", (body) => {
      this.person("frd-mid", body, target);
      const head = el("div", "frd-target", body);
      el("strong", "frd-ask", head).textContent = T.joinAsk(target.name);
      const team = el("div", "frd-team", body);
      el("b", "frd-team-count", team).textContent = T.joinHint;
    }, T.send, "gold", () => this.deps.join(target));
    this.box.dataset.mode = "join";
    this.partyHead();
  }

  private partyHead(): void {
    const head = this.box.querySelector(".frd-dialog-head");
    if (head) icon(ICON.party, "frd-head-icon", head as HTMLElement);
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.shade.hidden = true;
  }

  destroy(): void {
    this.shade.remove();
  }

  private build(kind: string, title: string, headSvg: string, body: (b: HTMLElement) => void, yes: string, tone: "gold" | "danger", act: () => void): void {
    this.asked = undefined;
    this.box.dataset.kind = kind;
    delete this.box.dataset.mode;
    this.box.setAttribute("aria-label", title);
    const head = el("header", "frd-dialog-head");
    if (headSvg) svgSpan(headSvg, "frd-head-svg", head);
    el("span", "", head).textContent = title;
    const main = el("div", "frd-dialog-body");
    body(main);
    const foot = el("footer", "frd-dialog-foot");
    button("frd-light", T.cancel, foot, () => this.close());
    const ok = button(tone === "danger" ? "frd-red" : "frd-gold", yes, foot, () => {
      this.close();
      act();
    });
    this.box.replaceChildren(head, main, foot);
    this.opened = true;
    this.shade.hidden = false;
    this.fit();
    ok.focus();
    const asked = this.asked as SocialDialogs["asked"];
    if (asked) this.deps.peek(asked.target);
  }

  private fit(): void {
    const [css, w, h] = this.zoomArgs;
    this.box.style.setProperty("--zoom", String(this.box.dataset.kind==="invite" ? Math.min(1, (w-24)/344, (h-24)/336) : modalZoom(css, w, h, 540, 410)));
  }
}

// ---------------------------------------------------------------- โปรไฟล์ (social 02)

export interface ProfileDeps {
  /** (G11.39) เปิดช่องกระซิบของแชต · ไม่มี = ปุ่มกระซิบกดไม่ได้ */
  whisper(): ((who: Who) => void) | undefined;
  befriend(p: ProfileView): void;
  accept(p: ProfileView): void;
  invite(p: ProfileView): void;
  canInvite(p: ProfileView): boolean;
  /** (G11.62) คนนี้มีปาร์ตี้อื่นอยู่: ปุ่มเป็นขอเข้าร่วม */
  joins(p: ProfileView): boolean;
  mapName(mapId: string): string;
}

export class ProfileWindow {
  private readonly shade: HTMLDivElement;
  private readonly box: HTMLDivElement;
  private opened = false;
  private current: ProfileView | null = null;
  private waitingFor: string | undefined;
  private zoomArgs: [number, number, number] = [1, 1920, 1080];
  /** (G11.129) ช่องอุปกรณ์ที่วาดอยู่ และช่องที่แตะดูอยู่ (จอสัมผัส) */
  private slots: HTMLElement[] = [];
  private tapped: HTMLElement | undefined;

  constructor(
    host: HTMLElement,
    private readonly deps: ProfileDeps,
  ) {
    ensureStyle();
    this.shade = el("div", "frd-shade frd-profile-shade", host);
    this.shade.hidden = true;
    keepInside(this.shade);
    this.box = el("div", "frd-profile", this.shade);
    this.box.setAttribute("role", "dialog");
    this.box.setAttribute("aria-label", T.profileTitle);
    this.shade.addEventListener("pointerdown", (e) => {
      // (G11.129) จอสัมผัส: กล่องรายละเอียดเปิดอยู่ แตะที่อื่น = ปิดกล่องอย่างเดียว ปุ่มที่อยู่ใต้กล่องไม่ทำงาน · แตะช่องอุปกรณ์ = ช่องนั้นจัดการเอง
      if (this.tapped && !this.slots.some((s) => s.contains(e.target as Node))) {
        this.hideTip();
        const eat = (c: Event) => {
          c.stopPropagation();
          c.preventDefault();
        };
        this.shade.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => this.shade.removeEventListener("click", eat, { capture: true }), 700);
        return;
      }
      if (e.target === this.shade) this.close();
    });
    this.shade.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        this.close();
      }
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  get shown(): ProfileView | null {
    return this.opened ? this.current : null;
  }

  /** เปิดรอผล (requestId) · ผลมาแล้วเรียก show */
  loading(requestId: string, name: string): void {
    this.waitingFor = requestId;
    this.current = null;
    this.draw(null, name);
  }

  /** ผลของคำขอที่รออยู่เท่านั้น (คำขอเก่าที่มาช้าไม่ทับ) */
  show(requestId: string, p: ProfileView): void {
    if (this.waitingFor !== requestId && this.current?.playerId !== p.playerId) return;
    this.waitingFor = undefined;
    this.current = p;
    this.draw(p, p.name);
  }

  /** ผลใหม่ของคนที่เปิดอยู่ (เช่นความสัมพันธ์เปลี่ยน) */
  refresh(p: ProfileView): void {
    if (this.opened && this.current?.playerId === p.playerId) {
      this.current = p;
      this.draw(p, p.name);
    }
  }

  isWaiting(requestId: string): boolean {
    return this.opened && this.waitingFor === requestId;
  }

  setZoom(css: number, w: number, h: number): void {
    this.zoomArgs = [css, w, h];
    if (this.opened) this.fit();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.waitingFor = undefined;
    this.shade.hidden = true;
    this.hideTip();
  }

  destroy(): void {
    this.hideTip();
    this.shade.remove();
  }

  /** (G11.129) ปิดกล่องรายละเอียดเฉพาะที่เปิดจากช่องของหน้าต่างนี้ */
  private hideTip(): void {
    this.tapped = undefined;
    for (const slot of this.slots) itemTip().hide(slot);
  }

  /** ช่องอุปกรณ์ 7 ช่องกับบรรทัดเซต · ระหว่างรอผล = ช่องว่าง (หน้าต่างไม่เปลี่ยนขนาดตอนผลมา) · เซิร์ฟเวอร์ไม่บอก = ไม่มีส่วนนี้ */
  private drawGear(p: ProfileView | null): HTMLElement | undefined {
    this.hideTip();
    this.slots = [];
    if (p && !p.gear) return undefined;
    const box = el("section", "frd-gear");
    box.setAttribute("aria-label", T.gear);
    const row = el("div", "frd-gear-row", box);
    for (const id of PROFILE_SLOTS) {
      const cell = el("div", "frd-gear-cell", row);
      const slot = el("div", "v88-equip", cell);
      slot.dataset.slot = id;
      const line = wornLine(p?.gear, id);
      paintEquipSlot(slot, id, line);
      el("span", "", cell).textContent = TH.v88.equip[id] ?? id;
      this.slots.push(slot);
      if (!p || !line) {
        slot.addEventListener("click", () => this.hideTip());
        continue;
      }
      const show = () => itemTip().show(slot, line, undefined, "side", wearerOf(p));
      bindHover(slot, show, () => itemTip().hide(slot));
      slot.addEventListener("click", () => {
        if (!touchMode()) return;
        const again = this.tapped === slot;
        this.hideTip();
        if (again) return;
        this.tapped = slot;
        show();
      });
    }
    const sets = p ? wornSets(p) : [];
    const note = el("div", "frd-gear-set", box);
    if (!p) note.textContent = T.loading;
    else if (!sets.length) note.textContent = T.gearNoSet;
    for (const s of sets) el("span", s.on ? "on" : "", note).textContent = T.gearSet(s.name, s.have, s.need);
    return box;
  }

  private draw(p: ProfileView | null, name: string): void {
    const head = el("header", "frd-dialog-head");
    svgSpan(PROFILE, "frd-head-svg", head);
    el("span", "", head).textContent = T.profileTitle;
    const x = button("frd-x", "×", head, () => this.close());
    x.setAttribute("aria-label", T.close);
    const body = el("div", "frd-profile-body");
    const split = el("div", "frd-split", body);
    const painting = el("div", "frd-painting", split);
    el("div", "frd-crest", painting);
    const figure = el("div", "frd-figure", painting);
    if (p) portraitInto(figure, p.avatar);
    const bio = el("div", "frd-bio", split);
    const id = el("div", "frd-identity", bio);
    el("b", "", id).textContent = name;
    if (p?.online !== undefined) {
      const pill = el("span", `frd-pill${p.online ? "" : " off"}`, id);
      el("i", "frd-dot", pill);
      pill.append(document.createTextNode(p.online ? T.online : T.offline));
    }
    el("div", "frd-job", bio).textContent = p ? jobLine(p.level, p.avatar) : T.loading;
    const info = (label: string, value: string, glyphHtml: string | number) => {
      const row = el("div", "frd-info", bio);
      if (typeof glyphHtml === "number") icon(glyphHtml, "", row);
      else svgSpan(glyphHtml, "", row);
      el("span", "", row).textContent = label;
      el("b", "", row).textContent = value;
    };
    if (p) {
      info(T.guild, p.guild ? `${p.guild.name} · Lv. ${p.guild.level}` : T.noGuild, ICON.guild);
      info(T.party, p.party === undefined ? T.unknown : p.party ? T.inParty(p.party.size, p.party.max) : T.noParty, ICON.party);
      if (p.mapId) info(T.area, this.deps.mapName(p.mapId), PIN);
    }
    const gear = this.drawGear(p);
    if (gear) body.append(gear);
    const foot = el("footer", "frd-dialog-foot frd-profile-foot");
    const whisper = this.deps.whisper();
    const w = el("button", "frd-light frd-btn", foot);
    w.type = "button";
    icon(ICON.mail, "", w);
    el("span", "", w).textContent = T.whisper;
    w.disabled = !p || p.relation === "self" || !whisper;
    w.addEventListener("click", () => p && whisper?.({ playerId: p.playerId, name: p.name }));
    const fb = p ? profileFriendButton(p) : { label: T.add, action: null };
    const f = el("button", "frd-light frd-btn", foot);
    f.type = "button";
    svgSpan(ADD_FRIEND, "", f);
    el("span", "", f).textContent = fb.label;
    f.disabled = !p || fb.action === null;
    f.addEventListener("click", () => {
      if (!p) return;
      if (fb.action === "accept") this.deps.accept(p);
      else if (fb.action === "request") this.deps.befriend(p);
    });
    const inv = el("button", "frd-gold frd-btn yes", foot);
    inv.type = "button";
    icon(ICON.party, "", inv);
    const joins = !!p?.party && this.deps.joins(p);
    const full = joins && p.party!.size >= p.party!.max;
    el("span", "", inv).textContent = full ? T.joinFull : joins ? T.join : T.invite;
    inv.disabled = !p || full || !this.deps.canInvite(p);
    inv.addEventListener("click", () => p && this.deps.invite(p));
    this.box.replaceChildren(head, body, foot);
    this.box.dataset.playerId = p?.playerId ?? "";
    if (!this.opened) {
      this.opened = true;
      this.shade.hidden = false;
      x.focus();
    }
    this.fit();
  }

  private fit(): void {
    const [css, w, h] = this.zoomArgs;
    this.box.style.setProperty("--zoom", String(modalZoom(css, w, h, 615, 510)));
  }
}

// ---------------------------------------------------------------- สไตล์ (friends.css friends-actions.css social.css)

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = css();
  document.head.append(style);
}

function css(): string {
  const icons = HUD_ASSETS.icons.url;
  const P = FRIENDS_PANEL;
  return `
.frd-panel,.frd-pop,.frd-dialog,.frd-profile{font:500 17px/1.4 Prompt,Tahoma,sans-serif;color:#1b3733;white-space:nowrap;box-sizing:border-box}
.frd-panel *,.frd-pop *,.frd-dialog *,.frd-profile *{box-sizing:border-box}
.frd-panel button,.frd-pop button,.frd-dialog button,.frd-profile button{font:inherit;color:inherit;cursor:pointer;padding:0;border:0;background:none}
.frd-panel button:disabled,.frd-dialog button:disabled,.frd-profile button:disabled{cursor:default;opacity:.5}
.frd-panel button:focus-visible,.frd-panel input:focus-visible,.frd-pop button:focus-visible,.frd-dialog button:focus-visible,.frd-profile button:focus-visible{outline:3px solid #df7a25;outline-offset:2px}
.frd-panel[hidden],.frd-pop[hidden],.frd-shade[hidden],.frd-badge[hidden],.frd-find-row[hidden]{display:none!important}
.frd-icon{display:inline-block;flex:none;width:28px;height:28px;background:url(${icons}) 0 0/500% 500% no-repeat}
.frd-icon.big{width:43px;height:43px}
.frd-panel{position:absolute;z-index:42;width:${P.width}px;height:${P.height}px;transform:scale(var(--zoom,1));transform-origin:100% 0;display:flex;flex-direction:column;border-radius:17px;background:linear-gradient(120deg,#fff4d8,#f7e7bd);border:2px solid #e7b363;box-shadow:0 0 0 4px #142723,0 5px 0 4px #3d271f,0 15px 32px #0c1a19aa;overflow:hidden}
.frd-head{display:flex;align-items:center;gap:10px;height:68px;flex:none;padding:0 14px 0 18px;background:linear-gradient(#245549,#133a36);color:#fff4d9;border-bottom:2px solid #cb9550}
.frd-head h2{margin:0;font-size:25px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.frd-online{margin-left:auto;margin-right:2px;flex:none;white-space:nowrap;display:flex;align-items:center;gap:7px;font-size:16px;color:#d9f6cd}
.frd-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:radial-gradient(at 40% 20%,#adfa80,#45b264 63%);border:1px solid #246644}
.frd-x{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:50%;background:#fff1c8!important;border:2px solid #513415!important;color:#432e24!important;font-size:25px!important;line-height:1}
.frd-tabs{display:flex;gap:4px;padding:4px;margin:16px 18px 0;flex:none;background:#e6d1a4;border-radius:10px;border:1px solid #c99f65;font-weight:600}
.frd-tab{height:37px;flex:auto;display:flex;align-items:center;justify-content:center;gap:7px;font-size:16px!important;color:#63442d!important;padding:0 5px!important;border-radius:7px}
.frd-tab.on{background:linear-gradient(#286351,#18453d)!important;box-shadow:0 2px 0 #102d25;color:#fff5d3!important}
.frd-badge{border-radius:20px;background:#bd432d;color:#fff;font-size:14px;min-width:22px;text-align:center;border:1px solid #8c321b;line-height:20px}
.frd-main{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 18px 18px}
.frd-find-row{display:flex;align-items:center;gap:10px;margin:12px 0 4px;flex:none}
.frd-find{flex:auto;min-width:0;display:flex;align-items:center;gap:15px;height:42px;border-radius:9px;background:#fffbf0;color:#796748;font-size:16px;border:1px solid #ba955b;padding:0 14px;box-shadow:inset 0 2px 2px #9b743022}
.frd-find input{flex:1;min-width:0;border:0;background:none;font:inherit;color:#1b3733;outline:none}
.frd-find input::placeholder{color:#796748}
.frd-glass{position:relative;flex:none;border:2px solid currentColor;width:15px;height:15px;border-radius:50%}
.frd-glass:after{content:"";position:absolute;top:11px;left:9px;width:8px;height:2px;transform:rotate(45deg);background:currentColor}
.frd-gold,.frd-light,.frd-red,.frd-link{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;border-radius:9px;padding:0 14px!important;font-weight:600!important}
.frd-gold,.frd-light{border:1px solid #8a603d!important;color:#3a3026!important}
.frd-light{background:linear-gradient(#fff8e8,#f8e8c5)!important;box-shadow:inset 0 0 0 2px #fff5d6aa,0 2px #80572d}
.frd-gold{background:linear-gradient(#ffe9a6,#efb94f)!important;border-color:#a9601b!important;box-shadow:inset 0 0 0 2px #fff3b4ac,0 2px #8d511b}
.frd-red{background:linear-gradient(#cd6346,#a43828)!important;border:1px solid #702b20!important;color:#fff6da!important;box-shadow:inset 0 0 0 1px #ffc49d,0 2px #5d241a}
.frd-add{flex:none;white-space:nowrap}
.frd-add b{font-size:25px;line-height:1}
.frd-body{flex:1;min-height:0;overflow:auto;margin-right:-8px;padding-right:8px}
.frd-list{display:flex;flex-direction:column}
.frd-h4{display:flex;align-items:center;gap:8px;margin:7px 0 3px;color:#855728;font-size:15px;font-weight:600}
.frd-h4:after{content:"";height:1px;background:#c8a568;flex:1}
.frd-requests .frd-h4{margin:15px 0 9px}
.frd-empty{white-space:normal;text-align:center;color:#7b6240;font-size:16px;margin:24px 8px;line-height:1.6}
.frd-row{display:flex;align-items:center;gap:10px;height:63px;padding:0 6px 0 13px;border:2px solid transparent;border-bottom:1px solid #cfb07a;cursor:pointer;flex:none}
.frd-row.online{height:82px}
.frd-row.busy{opacity:.7}
.frd-face{position:relative;flex:none;width:47px;height:47px;margin-right:5px;border-radius:50%;overflow:hidden;background:radial-gradient(#ecd587,#508373);box-shadow:0 0 0 1.5px #674120,0 0 0 3px #f0c474}
.frd-face img{position:absolute;width:134%;left:50%;transform:translateX(-50%);top:-6%}
.frd-row.off .frd-face{filter:grayscale(.94)}
.frd-who{flex:auto;min-width:0;display:flex;flex-direction:column}
.frd-who strong{display:flex;align-items:center;gap:7px;font-size:20px;font-weight:600;min-width:0}
.frd-name{overflow:hidden;text-overflow:ellipsis;max-width:150px}
.frd-star{display:inline-flex}
.frd-job{font-size:15px;color:#765536}
.frd-row.online .frd-job,.frd-area{font-size:14px;line-height:1.42}
.frd-area{display:flex;align-items:center;gap:5px;color:#226052;overflow:hidden;text-overflow:ellipsis}
.frd-area svg{color:#b36b21;flex:none}
.frd-area>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.frd-row.off strong,.frd-row.off .frd-job,.frd-row.off small{color:#786d5f}
.frd-quick{width:124px;flex:none;display:flex;flex-direction:column;justify-content:center}
.frd-quick.off{flex-direction:row;align-items:center;justify-content:flex-end;gap:6px;width:auto}
.frd-realm{display:flex;align-items:center;justify-content:center;gap:9px;font-weight:600;font-size:14px;color:#28584d;margin:0 5px 6px 0}
.frd-realm span+span{border-left:1px solid #aa9068;padding-left:9px}
.frd-shortcuts{display:flex;align-items:center;justify-content:space-between}
.frd-em{display:grid;place-items:center;width:38px;height:34px;border-radius:9px;background:linear-gradient(#fff8e8,#f8e8c5)!important;border:1px solid #8a603d!important;box-shadow:inset 0 0 0 2px #fff5d6aa,0 2px #80572d}
.frd-em .frd-icon{width:25px;height:25px}
.frd-dots{width:37px;height:34px;flex:none;font-size:15px!important;letter-spacing:1px;font-weight:700!important;border-radius:8px}
.frd-ago{font-size:15px;color:#765536}
.frd-row.sel{background:linear-gradient(110deg,#123a35,#255749);color:#fff2d4;border:2px solid #d69a38;border-radius:11px;box-shadow:0 0 0 1px #633f20}
.frd-row.sel .frd-job{color:#ebdec4}.frd-row.sel .frd-area{color:#c7efda}.frd-row.sel .frd-area svg{color:#ffce68}.frd-row.sel .frd-realm{color:#ffe39d}
.frd-row.sel strong,.frd-row.sel small{color:#fff2d4}
.frd-row.sel .frd-em:first-child{background:#fff4d6!important;border-color:#a37537!important}
.frd-row.sel .frd-dots{background:#ffdf8b;color:#4e3527;border:1px solid #cb9348}
.frd-request{background:#fff7e5;border:1px solid #bf985c;border-radius:11px;padding:16px 14px;margin-bottom:16px;box-shadow:0 2px #ab835238;flex:none}
.frd-request.busy{opacity:.7}
.frd-summary{display:flex;align-items:center;gap:14px;padding:2px 3px 14px;border-bottom:1px solid #d7bc8b}
.frd-summary .frd-face{width:52px;height:52px}
.frd-when{margin-left:auto;align-self:flex-start;font-size:14px;color:#775333}
.frd-choices{display:flex;align-items:center;gap:9px;margin-top:14px}
.frd-choices .frd-view{margin-right:auto;font-size:15px;color:#285d50!important;background:none!important;padding:0!important;height:auto}
.frd-choices .frd-gold,.frd-choices .frd-light{height:38px;font-size:16px;min-width:91px}
.frd-muted{display:flex;gap:15px;align-items:center;padding:12px 4px;border-bottom:1px solid #cbb083}
.frd-muted small{font-size:14px;color:#786345}
.frd-muted .frd-light{margin-left:auto;height:38px}
.frd-note{white-space:normal;text-align:center;background:#efdeb3;border-radius:9px;margin:16px 0 2px;padding:10px 12px;font-size:16px;line-height:1.6;color:#6c5036}
.frd-ban,.frd-minus{display:grid;place-items:center;flex:none;height:25px;width:25px;border-radius:50%;background:#fff0d8;border:3px solid #c04e33;color:#ab3928;box-shadow:0 0 0 1px #753421;margin:0 1px;font-style:normal}
.frd-ban:after{content:"";width:21px;height:3px;transform:rotate(45deg);background:#ba422d}
.frd-minus{font:700 21px/18px Arial;border-color:#cc8249}
.frd-pop{position:absolute;z-index:46;width:208px;background:#fff1cd;border-radius:12px;padding:6px;box-shadow:0 0 0 2px #dfab55,0 0 0 4px #40301d,0 6px 14px #281c0db3;transform:scale(var(--zoom,1));transform-origin:0 0}
.frd-pop.world-actions{width:170px;padding:5px;border:1px solid #e5b765;border-radius:11px;background:linear-gradient(145deg,#244f40fa,#102f2dfc 70%);box-shadow:0 0 0 2px #152720,inset 0 0 0 2px #fff5ac12,0 5px 15px #06171088;color:#fff5da;font-size:14px}
.world-actions .frd-pop-title{display:flex;align-items:center;gap:8px;color:#ffe296;padding:4px 9px 7px;margin-bottom:3px;border-color:#d8ae5866}
.world-actions .frd-pop-title:before{content:"";flex:none;background:#70edaf;width:6px;height:6px;transform:rotate(45deg);border:1px solid #ffde88;box-shadow:0 0 6px #64ffc070}
.world-actions .frd-pop-item{height:32px;gap:9px;padding:0 8px!important;border-radius:6px;font-weight:500!important}
.world-actions .frd-pop-item:hover,.world-actions .frd-pop-item:focus-visible{background:linear-gradient(100deg,#ffda8060,#f7d8891a)!important;color:#ffe498;outline:1px solid #f9ce7655;outline-offset:-1px}
.world-actions .frd-pop-icon{width:21px;height:21px}
.world-actions .frd-pop-item[data-id=duel]{color:#ffc596}
.frd-pop hr{border:0;border-top:1px solid #cfaa74;margin:5px 0}
.frd-pop-item{width:100%;display:flex;align-items:center;gap:13px;height:46px;padding:0 12px!important;font-weight:600!important;border-radius:8px}
.frd-pop-item:hover,.frd-pop-item:focus-visible{background:#f7d889!important;color:#5e390d}
.frd-pop-item.danger{color:#8c3827}
.frd-pop-icon{display:inline-flex;width:29px;justify-content:center}
.frd-pop-title{padding:4px 10px 6px;border-bottom:1px solid #d2a15b;font-weight:700;overflow:hidden;text-overflow:ellipsis;color:#1b3733}
.frd-menu-star svg{width:25px;height:25px}.frd-menu-star.off{filter:grayscale(1);opacity:.7}
.frd-shade{position:absolute;inset:0;z-index:47;background:#0b1e1a73;display:grid;place-items:center}
.frd-profile-shade{z-index:45}
.frd-dialog,.frd-profile{border-radius:17px;background:linear-gradient(120deg,#fff4d8,#f7e7bd);border:2px solid #e7b363;box-shadow:0 0 0 4px #142723,0 5px 0 4px #3d271f,0 15px 32px #0c1a19aa;overflow:hidden;transform:scale(var(--zoom,1))}
.frd-dialog{width:520px;text-align:center}
.frd-dialog[data-kind="remove"]{width:462px}
.frd-dialog[data-kind="invite"]{width:344px;border-radius:12px;text-align:center;font-size:14px}
.frd-dialog[data-kind="invite"] .frd-dialog-head{height:40px;font-size:17px}
.frd-dialog[data-kind="invite"] .frd-head-icon{width:23px;height:23px}
.frd-dialog[data-kind="invite"] .frd-dialog-body{padding:14px}
.frd-dialog[data-kind="invite"] .frd-target{justify-content:center;margin:0}
.frd-dialog[data-kind="invite"] .frd-ask{font-size:16px;overflow-wrap:anywhere}
.frd-dialog[data-kind="invite"] .frd-team{border:0;padding:4px 0 0}
.frd-dialog[data-kind="invite"] .frd-team-count{margin:auto;font-weight:500;color:#745635}
.frd-dialog[data-kind="invite"] .frd-rules{font-size:13px;justify-content:center;margin-top:6px}
.frd-dialog[data-kind="invite"] .frd-dialog-foot{height:56px}
.frd-dialog[data-kind="invite"] button{width:124px;height:33px}
.frd-dialog-head{display:flex;align-items:center;justify-content:center;gap:10px;height:54px;padding:0 22px;position:relative;background:linear-gradient(#245549,#133a36);color:#fff4d9;font-size:23px;font-weight:600;border-bottom:2px solid #cb9550}
.frd-head-svg{display:inline-flex}.frd-head-icon{width:32px;height:32px;order:-1}
.frd-dialog-head .frd-x{position:absolute;right:17px;top:11px;width:28px;height:28px;font-size:21px!important}
.frd-dialog-body{padding:17px 25px 21px;white-space:normal}
.frd-dialog-body p{font-size:16px;line-height:1.6;margin:6px 0 4px;color:#6c5036;text-align:center}
.frd-ask{display:block;font-size:21px;font-weight:600;color:#15453b}
.frd-face.frd-big{width:75px;height:75px;margin:4px auto 12px}
.frd-face.frd-mid{width:71px;height:71px;margin:0;box-shadow:0 0 0 2px #be8c48,0 0 0 4px #694225}
.frd-face.frd-tiny{width:36px;height:36px;margin:0;box-shadow:0 0 0 1px #6b431e;border:1px solid #dfb96c}
.frd-duo{display:flex;align-items:center;justify-content:center;gap:9px;margin:2px 0 13px}
.frd-dash{width:38px;border-top:3px dotted #bd8647}
.frd-mail{width:42px;height:42px}
.frd-target{display:flex;align-items:center;gap:19px;margin-bottom:12px}
.frd-target .frd-face{width:59px;height:59px}
.frd-person{display:flex;flex-direction:column;align-items:center;gap:9px;min-width:0}
.frd-person .frd-face{margin:0}
.frd-person-job{white-space:nowrap;font-size:15px;font-weight:600;line-height:1.3;min-height:1.3em;color:#8a5523}
.frd-duo .frd-person{width:150px}
.frd-duo .frd-dash,.frd-duo .frd-mail{margin-bottom:28px}
.frd-dialog[data-kind="invite"] .frd-person{margin-bottom:8px}
.frd-dialog[data-kind="remove"] .frd-person{margin-bottom:8px}
.frd-pop-who{min-width:0}.frd-pop-who b,.frd-pop-who small{display:block;overflow:hidden;text-overflow:ellipsis}
.frd-pop-who small{font-size:12px;font-weight:500;line-height:1.35;color:#d9efd9}
.frd-team{display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid #ccaf77}
.frd-vacant{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;border:1px dashed #a87d46;color:#9b703e;font-size:23px;font-style:normal}
.frd-team-count{margin-left:auto;color:#1d503e}
.frd-rules{display:flex;justify-content:space-between;gap:12px;font-size:16px;color:#1d503e;font-weight:600}
.frd-dialog-foot{display:flex;align-items:center;justify-content:center;gap:14px;height:72px;background:linear-gradient(#245549,#133a36);border-top:2px solid #cb9550}
.frd-dialog-foot>button{width:164px}
.frd-profile{width:615px}
.frd-split{display:grid;grid-template-columns:231px 1fr;margin:0 2px}
.frd-painting{position:relative;height:245px;overflow:hidden;background:radial-gradient(ellipse at center,#92ad67,#326955 62%,#12382e);border-right:2px solid #bb8842}
.frd-painting .frd-figure{position:absolute;inset:0}
.frd-painting img{height:231px;position:absolute;bottom:14px;left:50%;transform:translateX(-50%);filter:drop-shadow(0 4px 3px #08262275)}
.frd-crest{position:absolute;width:220px;height:220px;top:12px;left:5px;opacity:.5;border-radius:50%;border:4px double #dcd67e;background:repeating-conic-gradient(#d4dd772e 0deg 8deg,transparent 8deg 18deg)}
.frd-bio{padding:17px 24px;min-width:0}
.frd-identity{display:flex;align-items:center;justify-content:space-between;gap:10px}
.frd-identity b{font-size:31px;color:#15453b;overflow:hidden;text-overflow:ellipsis}
.frd-pill{display:flex;align-items:center;gap:7px;background:#dcecc7;color:#24583d;font-size:16px;padding:3px 13px;border:1px solid #a3bf7b;border-radius:18px}
.frd-pill.off{background:#e8e1d2;color:#6d6455;border-color:#b9ad97}.frd-pill.off .frd-dot{background:#bbb7ad;border-color:#756f65}
.frd-bio .frd-job{color:#8a5523;margin-bottom:15px}
.frd-info{display:flex;align-items:center;gap:10px;border-top:1px solid #ccb079;height:54px}
.frd-info b{margin-left:auto;color:#1e493c;overflow:hidden;text-overflow:ellipsis}
.frd-info .frd-icon{width:29px;height:29px}.frd-info svg{color:#b36b21;margin:0 7px}
.frd-gear{margin:0 2px;padding:11px 14px 9px;border-top:2px solid #bb8842;background:#f3e0b4}
.frd-gear-row{display:flex;justify-content:space-between}
.frd-gear-cell{display:flex;flex-direction:column;align-items:center;gap:2px;width:80px;font-size:14px;line-height:20px;color:#63442d}
.frd-gear .v88-equip{position:relative;width:58px;height:58px}
.frd-gear .v88-equip.filled{cursor:help}
.frd-gear-set{display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px;margin-top:4px;min-height:22px;font-size:15px;line-height:22px;color:#765536}
.frd-gear-set .on{color:#235c13;font-weight:600}
.frd-profile-foot{padding:0 12px}
.frd-profile-foot .frd-btn{width:169px}.frd-profile-foot .frd-btn.yes{width:202px}
.frd-btn .frd-icon,.frd-btn svg{width:29px;height:29px}
`;
}
