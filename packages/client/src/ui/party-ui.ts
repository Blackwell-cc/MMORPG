// หน้าต่างและกรอบปาร์ตี้ (G11.2 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ภาพที่เจ้าของอนุมัติ: previews/auto-settings/b-party/{roster,sharing}.png · previews/party-actions/{member,follow,confirm,invite}.png
//   กรอบ HUD แบบ C ซ้าย previews/party-hud/C-left.jpg (x 25 y 231 กว้าง 296 ที่ 1920×1080 HUD 85%) · สีและขนาดคัดจาก stills.css (.C)
// ไม่มีภาพใหม่: ไอคอน HUD 5×5 (icons.png) ปุ่มปิด V71 รูปหน้า = ตัวจริงของแต่ละคน (G11.61 class-portrait.ts)
//   มงกุฎและประตูเป็น SVG ที่ Codex เขียนไว้ใน previews/party-actions/render.cjs (โค้ด ไม่ใช่ไฟล์ภาพ)
// หน้าต่างแค่วาดและส่งคำขอผ่าน PartyUiDeps · ผลทุกอย่างมาจากเซิร์ฟเวอร์ (scenes/party-control.ts)
import { jobAndLevel, jobNameOf } from "@upclass/shared/avatar.ts";
import type { PartyInviteView, PartyListing, PartyListRow, PartyView } from "@upclass/shared";
import { PARTY, PARTY_EXP_LABEL, PARTY_EXP_MODES, PARTY_LOOT_LABEL, PARTY_LOOT_MODES, type PartyExpMode, type PartyLootMode } from "@upclass/shared/data/party.ts";
import { HUD_ASSETS } from "../art/hud/assets.ts";
import { ICON } from "../art/hud/paint.ts";
import { QUEST_UI, questArt } from "../art/ui/v71-art.ts";
import { barText, expModeName, hudRows, levelGapText, lootModeName, memberActions, PARTY_FRAME, PARTY_TH, partyFramePlace, pct, seatsTaken, sharingExample, sharingNext, type MemberRow } from "../logic/party.ts";
import { BONUS_TH, onlineCount, shareRule } from "../logic/party-bonus.ts";
import { portraitInto } from "./class-portrait.ts";
import { bonusStrip, noExpMark, shareLine } from "./party-bonus-ui.ts";
import { keepInside } from "./shop-d2.ts";
import { el, img } from "./town-panels.ts";

const STYLE_ID = "upclass-party-style";
const WIN = { width: 1176, height: 744 } as const;
/** กรอบ HUD C (ขนาดตอน HUD 85% จอ 1920) */
const HUD = PARTY_FRAME;

/**
 * เปิดเมนูตอนกดเมาส์ลง (ปุ่มซ้าย) ไม่รอปล่อย: แถวในกรอบ HUD สร้างใหม่เมื่อระยะหรือ HP เปลี่ยน
 * ถ้าสร้างใหม่ระหว่างกดลงกับปล่อย เบราว์เซอร์ไม่ส่ง click ให้ปุ่มเดิม · คีย์บอร์ด (click ที่ detail = 0) ยังใช้ได้
 */
function pressOrKey(node: HTMLElement, act: () => void): void {
  node.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    act();
  });
  node.addEventListener("click", (e) => {
    if (e.detail === 0) act();
  });
}
const COLLAPSE_KEY = "upclass.partyHudCollapsed";

const crest = (body: string, size = 38) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="#633219" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
/** มงกุฎ (render.cjs ของ Codex) */
const CROWN = crest(
  '<path fill="#f0a432" d="M8 33 4 12l12 9 8-15 8 15 12-9-4 21Z"/><path fill="#ffdc60" d="M7 29h34l-2 9H9Z"/><path fill="#f3a22d" d="M9 38h30v4H9Z"/><circle cx="5" cy="11" r="3.3" fill="#ffdb50"/><circle cx="43" cy="11" r="3.3" fill="#ffdb50"/><path d="m24 15 5 7-5 6-5-6Z" fill="#d53e27"/>',
);
/** ประตู (render.cjs ของ Codex) */
const DOOR = crest(
  '<path d="M7 39V6h24v33h-7" fill="#e6c08b"/><path d="M8 7 23 11V44L8 39Z" fill="#bf7142"/><circle cx="19" cy="26" r="1.8" fill="#ffdb68"/><path fill="#ee6441" d="M26 20h8v-7l12 11-12 11v-7h-8Z"/>',
);
/** บัตรโปรไฟล์ (social.cjs ของ Codex) */
const PROFILE_CARD = `<svg width="38" height="38" viewBox="0 0 36 36" stroke="#542e19" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="32" height="27" rx="4" fill="#d59035"/><rect x="4.5" y="6.5" width="27" height="22" rx="2" fill="#ffefb4"/><circle cx="13" cy="15" r="4.5" fill="#ffdc8e"/><path d="M6 27Q6 20 13 20Q20 20 20 27Z" fill="#5ab8d4"/><path d="M22 13h6m-6 5h6m-6 5h4" stroke="#844d23" stroke-width="2"/></svg>`;
/** สัญลักษณ์สถานะในกรอบ C (render.cjs ของ party-hud) */
const MARK: Record<string, string> = {
  leader: '<path fill="#ffc44b" d="M5 22 2 7l8 6 6-10 6 10 8-6-3 15Z"/><path fill="#ffdb6c" d="M5 22h22v5H5z"/><path fill="#ec5834" d="m16 11 4 5-4 5-4-5z"/>',
  low: '<path fill="#ff785c" d="M16 29 4 16C-3 6 10-1 16 8c6-9 19-2 12 8Z"/><path stroke="#fffcdc" stroke-width="2.7" d="M4 16h8l3-6 3 11 2-5h8"/>',
  down: '<path fill="#fff9d8" d="M11 2h10v9h9v10h-9v9H11v-9H2V11h9z"/>',
};
const mark = (kind: string) => (MARK[kind] ? `<svg viewBox="0 0 32 32" stroke="#442725" stroke-width="1.8" stroke-linejoin="round">${MARK[kind]}</svg>` : "");

export interface PartyUiDeps {
  create(): void;
  invite(name: string): void;
  leave(): void;
  kick(playerId: string): void;
  lead(playerId: string): void;
  follow(playerId: string | null): void;
  setRules(exp: PartyExpMode, loot: PartyLootMode, version: number): void;
  answer(inviteId: string, accept: boolean, rulesVersion: number): void;
  mapName(mapId: string): string;
  /** เลเวลของเรา: เตือนในรายชื่อเมื่อห่างจากหัวหน้าจนแบ่ง EXP ได้น้อยลง */
  selfLevel(): number | undefined;
  /** (G11.116) เลือกปาร์ตี้จากรายชื่อ · หัวหน้าเลือกว่าให้คนอื่นเห็นไหม */
  join(row: PartyListRow): void;
  setListing(listing: PartyListing): void;
  /** (G11.16) เปิดโปรไฟล์สมาชิก · ไม่มี = ไม่มีปุ่มในเมนู */
  profile?(row: MemberRow): void;
  /** (G11.19) เปิดรายชื่อเพื่อน · ไม่มี = ไม่มีปุ่มท้ายหน้าต่าง */
  friends?(): void;
}

/** ไอคอนจากแผ่น 5×5 ของ HUD */
function icon(index: number, className: string, parent?: HTMLElement): HTMLElement {
  const i = el("i", `pty-icon ${className}`, parent);
  i.style.backgroundPosition = `${(index % 5) * 25}% ${Math.floor(index / 5) * 25}%`;
  return i;
}

/** (G11.61) ภาพคนตามอาชีพ ทรง และชุดจริง · ไม่รู้ = เงาคน */
function portrait(className: string, parent: HTMLElement, avatar: string | undefined): HTMLElement {
  const p = el("div", `pty-pic ${className}`, parent);
  const inner = el("div", "", p);
  portraitInto(inner, avatar);
  return inner;
}

function button(className: string, text: string, parent: HTMLElement, onClick: () => void): HTMLButtonElement {
  const b = el("button", className, parent);
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
}

const LISTINGS: readonly PartyListing[] = ["closed", "ask", "open"];

function bar(kind: "hp" | "mp", f: number, parent: HTMLElement): HTMLElement {
  const g = el("div", `pty-gauge ${kind}`, parent);
  el("div", "", g).style.width = `${Math.round(Math.max(0, f) * 100)}%`;
  return g;
}

// ---------------------------------------------------------------- หน้าต่างปาร์ตี้

export class PartyWindow {
  private readonly root: HTMLDivElement;
  private readonly stage: HTMLDivElement;
  private readonly mapLabel: HTMLElement;
  private readonly listTitle: HTMLElement;
  private readonly count: HTMLElement;
  private readonly bonus: HTMLElement;
  private readonly list: HTMLElement;
  private readonly meetName: HTMLElement;
  private readonly meetLine: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly send: HTMLButtonElement;
  private readonly seats: HTMLElement;
  private readonly pending: HTMLElement;
  private readonly listing: HTMLElement;
  private readonly listingButtons: Map<PartyListing, HTMLButtonElement>;
  private readonly expValue: HTMLElement;
  private readonly lootValue: HTMLElement;
  private readonly rulesBtn: HTMLButtonElement;
  private readonly rulesLabel: HTMLElement;
  private readonly rulesNote: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly createBtn: HTMLButtonElement;
  private readonly leaveBtn: HTMLButtonElement;
  private readonly menu: MemberMenu;
  private readonly confirm: ConfirmBox;
  private readonly sharing: SharingDialog;
  private view: PartyView | null = null;
  private rows: MemberRow[] = [];
  /** (G11.116) ปาร์ตี้ที่เปิดรับ · undefined = ยังไม่ได้คำตอบ */
  private openParties: readonly PartyListRow[] | undefined;
  private selfId: string | undefined;
  private mapId = "";
  private opened = false;
  private busy = false;
  /** สิ่งที่การ์ดสมาชิกแสดงอยู่ตอนนี้ · เหมือนเดิม = ไม่สร้างการ์ดใหม่ (ฉากเรียก setData ทุกเฟรมตอนหน้าต่างเปิด) */
  private cardsKey = "";

  constructor(
    host: HTMLElement,
    private readonly deps: PartyUiDeps,
  ) {
    ensureStyle();
    this.root = el("div", "pty-win", host);
    this.root.hidden = true;
    keepInside(this.root);
    this.stage = el("div", "pty-stage", this.root);
    this.stage.setAttribute("role", "dialog");
    this.stage.setAttribute("aria-label", PARTY_TH.windowTitle);
    const head = el("header", "pty-head", this.stage);
    this.mapLabel = el("span", "pty-map", head);
    const title = el("h2", "", head);
    icon(ICON.party, "pty-title-icon", title);
    el("span", "", title).textContent = PARTY_TH.windowTitle;
    const close = el("button", "pty-close", head);
    close.type = "button";
    close.setAttribute("aria-label", PARTY_TH.close);
    img(questArt(QUEST_UI.close), "", close);
    close.addEventListener("click", () => this.close());

    const main = el("div", "pty-main", this.stage);
    const left = el("section", "pty-left", main);
    const lh = el("h3", "", left);
    icon(ICON.party, "", lh);
    this.listTitle = el("span", "", lh);
    el("hr", "", lh);
    this.count = el("b", "pty-pill", lh);
    this.bonus = el("div", "pty-bonus", left);
    this.list = el("div", "pty-list", left);

    const right = el("section", "pty-right", main);
    const mh = el("h3", "", right);
    icon(18, "", mh);
    el("span", "", mh).textContent = PARTY_TH.meet;
    el("hr", "", mh);
    const meet = el("div", "pty-meet", right);
    icon(ICON.map, "", meet);
    const meetText = el("div", "", meet);
    this.meetName = el("b", "", meetText);
    this.meetLine = el("small", "", meetText);
    const ih = el("h4", "", right);
    el("span", "", ih).textContent = PARTY_TH.inviteHead;
    el("hr", "", ih);
    const form = el("form", "pty-invite", right);
    this.input = el("input", "", form);
    this.input.placeholder = PARTY_TH.invitePlaceholder;
    this.input.maxLength = PARTY.nameMaxLength;
    this.input.setAttribute("aria-label", PARTY_TH.invitePlaceholder);
    this.send = el("button", "pty-gold", form);
    this.send.type = "submit";
    this.send.textContent = PARTY_TH.inviteSend;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = this.input.value.trim();
      if (!name || this.busy) return;
      this.deps.invite(name);
      this.input.value = "";
    });
    this.seats = el("p", "pty-seats", right);
    this.pending = el("p", "pty-pending", right);
    this.listing = el("div", "pty-listing", right);
    this.listing.setAttribute("role", "group");
    this.listing.setAttribute("aria-label", PARTY_TH.listingHead);
    el("span", "", this.listing).textContent = PARTY_TH.listingHead;
    const choices = el("div", "", this.listing);
    this.listingButtons = new Map(LISTINGS.map((l) => [l, button("", PARTY_TH.listing[l], choices, () => this.view?.listing !== l && this.deps.setListing(l))]));
    const rules = el("div", "pty-rules", right);
    const rh = el("h4", "", rules);
    el("span", "", rh).textContent = PARTY_TH.rules;
    el("hr", "", rh);
    const er = el("div", "pty-rule", rules);
    icon(ICON.trophy, "", er);
    el("span", "", er).textContent = PARTY_TH.exp;
    this.expValue = el("b", "", er);
    const lr = el("div", "pty-rule", rules);
    icon(ICON.chest, "", lr);
    el("span", "", lr).textContent = PARTY_TH.loot;
    this.lootValue = el("b", "", lr);
    this.rulesBtn = el("button", "pty-teal", rules);
    this.rulesBtn.type = "button";
    this.rulesLabel = el("span", "", this.rulesBtn);
    this.rulesLabel.textContent = PARTY_TH.rulesButton;
    el("b", "", this.rulesBtn).textContent = "›";
    this.rulesBtn.addEventListener("click", () => this.view && this.sharing.open(this.view.rules, this.view.leaderId === this.selfId));
    this.rulesNote = el("p", "pty-note", rules);

    const foot = el("footer", "pty-foot", this.stage);
    this.hint = el("span", "", foot);
    this.createBtn = button("pty-gold", PARTY_TH.create, foot, () => !this.busy && this.deps.create());
    this.leaveBtn = button("pty-red", PARTY_TH.leave, foot, () =>
      this.confirm.ask(PARTY_TH.confirmLeave, PARTY_TH.confirmLeaveHint, DOOR, () => this.deps.leave()),
    );
    if (deps.friends) {
      const friends = button("pty-cream", PARTY_TH.friends, foot, () => this.deps.friends?.());
      friends.classList.add("pty-friends");
    }
    button("pty-cream", PARTY_TH.close, foot, () => this.close());

    this.menu = new MemberMenu(this.stage, {
      follow: (id) => this.deps.follow(id),
      lead: (row) => this.askLead(row),
      kick: (row) => this.askKick(row),
      ...(deps.profile ? { profile: (row: MemberRow) => this.deps.profile?.(row) } : {}),
    });
    this.confirm = new ConfirmBox(this.stage);
    this.sharing = new SharingDialog(this.stage, (exp, loot) => this.view && this.deps.setRules(exp, loot, this.view.rules.version));
  }

  get isOpen(): boolean {
    return this.opened;
  }

  toggle(): void {
    if (this.opened) this.close();
    else this.open();
  }

  open(): void {
    this.opened = true;
    this.root.hidden = false;
    this.cardsKey = "";
    this.fit();
    this.render();
  }

  close(): void {
    this.opened = false;
    this.root.hidden = true;
    this.menu.close();
    this.confirm.close();
    this.sharing.close();
  }

  /** กล่องยืนยันโอนหัวหน้า (confirm.png) */
  askLead(row: MemberRow): void {
    this.confirm.ask(PARTY_TH.confirmLead(row.name), PARTY_TH.confirmLeadHint, CROWN, () => this.deps.lead(row.playerId));
  }

  /** กล่องยืนยันเชิญออก (confirm.png) */
  askKick(row: MemberRow): void {
    const left = Math.max(0, (this.view?.members.length ?? 1) - 1);
    this.confirm.ask(PARTY_TH.confirmKick(row.name), PARTY_TH.confirmKickHint(left, PARTY.maxMembers), DOOR, () => this.deps.kick(row.playerId));
  }

  /** Esc (ส่งต่อถึงฉากผ่าน keepInside ฉากเป็นคนเรียก): ปิดชั้นบนสุดก่อน (เมนู ยืนยัน กติกา) แล้วจึงปิดหน้าต่าง · คืน true เมื่อปิดอะไรไป */
  escape(): boolean {
    if (!this.opened) return false;
    if (this.confirm.isOpen) this.confirm.close();
    else if (this.sharing.isOpen) this.sharing.close();
    else if (this.menu.isOpen) this.menu.close();
    else this.close();
    return true;
  }

  /** ข้อมูลใหม่จากเซิร์ฟเวอร์ */
  setData(view: PartyView | null, rows: MemberRow[], selfId: string | undefined, mapId: string, busy: boolean): void {
    const was = this.view;
    this.view = view;
    this.rows = rows;
    this.selfId = selfId;
    this.mapId = mapId;
    this.busy = busy;
    // ตำแหน่งหรือกติกาเปลี่ยนระหว่างเปิดเมนู/กล่อง: ปิดของที่อาจไม่ถูกแล้ว
    if (!view || (was && (was.leaderId !== view.leaderId || was.partyId !== view.partyId))) {
      this.menu.close();
      this.confirm.close();
    }
    this.sharing.sync(view?.rules, !!view && view.leaderId === selfId);
    if (this.opened) this.render();
  }

  /** (G11.116) รายชื่อปาร์ตี้ที่เปิดรับมาใหม่ */
  setOpenParties(rows: readonly PartyListRow[]): void {
    this.openParties = rows;
    if (this.opened) this.render();
  }

  /** ย่อทั้งผังให้พอดีจอ */
  fit(): void {
    const w = this.root.clientWidth || window.innerWidth;
    const h = this.root.clientHeight || window.innerHeight;
    const zoom = Math.min(.88, (w - 24) / WIN.width, (h - 24) / WIN.height);
    this.stage.style.setProperty("--zoom", String(Math.max(0.5, zoom)));
  }

  private render(): void {
    const v = this.view;
    const me = this.selfId;
    this.mapLabel.textContent = this.deps.mapName(this.mapId);
    const n = v?.members.length ?? 1;
    const title = v ? PARTY_TH.members : PARTY_TH.finder;
    if (this.listTitle.textContent !== title) {
      this.listTitle.textContent = title;
      // (G11.116) เข้าหรือออกจากปาร์ตี้บนมือถือ: เริ่มอ่านจากบนสุด
      this.list.closest(".pty-main")!.scrollTop = 0;
    }
    this.count.textContent = v ? PARTY_TH.count(n, PARTY.maxMembers) : PARTY_TH.finderCount(this.openParties?.length ?? 0);
    const pending = v?.pending.length ?? 0;
    const free = PARTY.maxMembers - n - pending;
    // (G11.2 แก้หลัง e2e 16 ธ.ค.) สร้างการ์ดใหม่เฉพาะเมื่อสิ่งที่แสดงเปลี่ยน: เดิมสร้างใหม่ทุกเฟรม ปุ่ม ··· ถูกแทนที่ระหว่างกดลงกับปล่อย คลิกหาย
    const cardsKey = JSON.stringify([
      v ? null : [this.openParties, this.busy, this.deps.selfLevel()],
      free,
      this.selfId,
      this.rows.map((r) => [r.playerId, r.name, r.level, r.leader, r.self, r.online, r.here, r.mapId, pct(r.hpFrac), pct(r.mpFrac), r.state.kind, r.state.text, r.share?.text]),
    ]);
    if (cardsKey !== this.cardsKey) {
      this.cardsKey = cardsKey;
      const cards: HTMLElement[] = [];
      for (const row of this.rows) cards.push(this.card(row));
      if (!v) for (const row of this.openParties ?? []) cards.push(this.openCard(row));
      const note = v ? free > 0 && PARTY_TH.free(free) : !this.openParties ? PARTY_TH.finderLoading : cards.length === 0 && PARTY_TH.finderEmpty;
      if (note) {
        const empty = el("div", "pty-empty");
        empty.textContent = note;
        cards.push(empty);
      }
      // (G15.33) ห้าคนอยู่ครบในหน้าเดียว: ตั้งแต่สี่ใบใช้การ์ดเตี้ยลง
      this.list.classList.toggle("many", cards.length >= 4);
      this.list.replaceChildren(...cards);
      this.bonus.hidden = !v;
      this.bonus.replaceChildren(...(v ? bonusStrip(n, onlineCount(v)) : []));
    }
    // จุดนัดพบ: แผนที่ของหัวหน้า และจำนวนคนที่อยู่พื้นที่เดียวกับเรา (ข้อมูลจริง ไม่ใช่ตัวอย่าง)
    const leader = v?.members.find((m) => m.playerId === v.leaderId);
    this.meetName.textContent = this.deps.mapName(leader?.mapId || this.mapId);
    const here = this.rows.filter((r) => r.here).length;
    this.meetLine.textContent = v ? `${PARTY_TH.channel} · ${here === n ? PARTY_TH.sameArea(n) : PARTY_TH.splitArea(here, n)}` : PARTY_TH.channel;
    const iLead = !v || v.leaderId === me;
    const seats = Math.max(0, PARTY.maxMembers - (v ? seatsTaken(v) : 1) - pending);
    this.input.disabled = !iLead || seats <= 0;
    this.send.disabled = this.input.disabled || this.busy;
    this.seats.textContent = iLead ? PARTY_TH.seatsLeft(seats) : PARTY_TH.leaderSets;
    this.pending.textContent = v && v.pending.length > 0 ? PARTY_TH.pending(v.pending.map((p) => p.name).join(", ")) : "";
    this.listing.hidden = !v?.listing;
    for (const [l, b] of this.listingButtons) {
      b.setAttribute("aria-pressed", String(v?.listing === l));
      b.disabled = !iLead || this.busy;
    }
    const rules = v?.rules ?? { exp: PARTY.exp.defaultMode, loot: PARTY.loot.defaultMode, version: 1 };
    this.expValue.textContent = expModeName(rules.exp);
    this.lootValue.textContent = lootModeName(rules.loot);
    this.rulesBtn.hidden = !v;
    this.rulesLabel.textContent = v && v.leaderId !== me ? PARTY_TH.rulesView : PARTY_TH.rulesButton;
    this.rulesNote.textContent = v && v.leaderId !== me ? PARTY_TH.leaderSets : "";
    this.hint.textContent = v ? PARTY_TH.pickMember : PARTY_TH.noParty;
    this.createBtn.hidden = !!v;
    this.createBtn.disabled = this.busy;
    this.leaveBtn.hidden = !v;
    this.leaveBtn.disabled = this.busy;
  }

  private card(row: MemberRow): HTMLElement {
    const c = el("div", `pty-card${row.self ? " self" : ""}${row.online ? "" : " off"}`);
    c.dataset.player = row.playerId;
    portrait("round", c, row.avatar);
    const info = el("div", "pty-info", c);
    const line = el("div", "pty-line", info);
    el("b", "", line).textContent = row.name;
    el("small", "", line).textContent = PARTY_TH.job(row);
    const badge = row.self && row.leader ? PARTY_TH.youLeader : row.self ? PARTY_TH.you : row.leader ? PARTY_TH.leader : "";
    if (badge) el("span", `pty-badge${row.self && !row.leader ? " you" : ""}`, line).textContent = badge;
    if (!row.self && this.view) {
      const more = el("button", "pty-more", line);
      more.type = "button";
      more.textContent = "···";
      more.setAttribute("aria-label", `${row.name} ${PARTY_TH.pickMember}`);
      const pick = () => {
        if (!this.view) return;
        c.classList.add("picked");
        this.menu.open(row, memberActions(this.view, this.selfId, row), more, () => c.classList.remove("picked"));
      };
      pressOrKey(more, pick);
    }
    for (const [label, kind, f] of [
      ["HP", "hp", row.hpFrac],
      ["MP", "mp", row.mpFrac],
    ] as const) {
      const m = el("div", "pty-meter", info);
      el("span", "", m).textContent = label;
      bar(kind, f, m);
      el("em", "", m).textContent = pct(f);
    }
    if (row.state.kind !== "none" && row.state.kind !== "leader") el("div", `pty-state ${row.state.kind}`, info).textContent = row.state.text;
    shareLine(row.share, info);
    return c;
  }

  /** (G11.116) ปาร์ตี้ที่เปิดรับหนึ่งแถว */
  private openCard(row: PartyListRow): HTMLElement {
    const c = el("div", "pty-card pty-open");
    c.dataset.party = row.partyId;
    portrait("round", c, row.leaderAvatar);
    const info = el("div", "pty-info", c);
    el("b", "", el("div", "pty-line", info)).textContent = row.leaderName;
    // แต่ละส่วนขึ้นบรรทัดใหม่ทั้งคำ: Chrome ตัดคำไทยกลางคำ ("ขอ|งดรอป")
    const say = (...parts: string[]) => {
      const small = el("small", "", info);
      for (const part of parts) if (part) el("span", "", small).textContent = part;
    };
    say(PARTY_TH.job({ level: row.leaderLevel, avatar: row.leaderAvatar }), row.mapId && this.deps.mapName(row.mapId));
    say(row.size > 1 ? PARTY_TH.levels(row.minLevel, row.maxLevel) : "", `${PARTY_TH.exp} ${expModeName(row.exp)}`, `${PARTY_TH.loot} ${lootModeName(row.loot)}`);
    const gap = levelGapText(this.deps.selfLevel(), row);
    if (gap) el("small", "pty-gap", info).textContent = gap;
    const side = el("div", "pty-open-side", c);
    el("span", "pty-pill", side).textContent = PARTY_TH.count(row.size, row.max);
    const join = button(row.asked ? "pty-cream" : "pty-gold", row.asked ? PARTY_TH.joinWaiting : PARTY_TH.join[row.listing], side, () => this.deps.join(row));
    join.disabled = this.busy || !!row.asked;
    return c;
  }

  destroy(): void {
    this.root.remove();
  }
}

// ---------------------------------------------------------------- เมนูสมาชิก (member.png)

interface MenuDeps {
  follow(playerId: string | null): void;
  lead(row: MemberRow): void;
  kick(row: MemberRow): void;
  /** (G11.16) ดูโปรไฟล์ อยู่บนสุดของเมนู */
  profile?(row: MemberRow): void;
}

export class MemberMenu {
  private readonly root: HTMLDivElement;
  private readonly face: HTMLElement;
  private readonly name: HTMLElement;
  private readonly sub: HTMLElement;
  private readonly items: HTMLElement;
  private onClosed: (() => void) | undefined;
  private opened = false;
  /** กดที่อื่นนอกเมนู = ปิด (ฟังช่วงจับก่อน keepInside ของหน้าต่างอื่นกันไว้) */
  private readonly outside = (e: PointerEvent) => {
    if (!this.root.contains(e.target as Node)) this.close();
  };

  constructor(
    host: HTMLElement,
    private readonly deps: MenuDeps,
  ) {
    ensureStyle();
    this.root = el("div", "pty-menu", host);
    this.root.hidden = true;
    keepInside(this.root);
    const head = el("div", "pty-menu-head", this.root);
    this.face = portrait("round small", head, undefined);
    this.name = el("b", "", head);
    this.sub = el("small", "", head);
    this.items = el("div", "pty-menu-items", this.root);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(row: MemberRow, can: ReturnType<typeof memberActions>, anchor: HTMLElement, onClosed?: () => void): void {
    this.close();
    this.onClosed = onClosed;
    this.name.textContent = row.name;
    this.sub.textContent = [PARTY_TH.job(row), ...(row.share ? [row.share.text] : []), ...(row.share?.pct === 0 ? [BONUS_TH.own] : [])].join("\n");
    portraitInto(this.face, row.avatar);
    const items: HTMLElement[] = [];
    const item = (iconHtml: string | number, text: string, cls: string, act: () => void) => {
      const b = el("button", `pty-menu-item ${cls}`);
      b.type = "button";
      if (typeof iconHtml === "number") icon(iconHtml, "", b);
      else el("span", "pty-svg", b).innerHTML = iconHtml;
      el("span", "", b).textContent = text;
      b.addEventListener("click", () => {
        this.close();
        act();
      });
      items.push(b);
    };
    const profile = this.deps.profile;
    if (profile) item(PROFILE_CARD, PARTY_TH.menuProfile, "", () => profile(row));
    if (can.unfollow) item(ICON.boot, PARTY_TH.menuUnfollow, "", () => this.deps.follow(null));
    else if (can.follow) item(ICON.boot, PARTY_TH.menuFollow, "", () => this.deps.follow(row.playerId));
    if (can.lead) item(CROWN, PARTY_TH.menuLead, "", () => this.deps.lead(row));
    if (can.kick) item(DOOR, PARTY_TH.menuKick, "danger", () => this.deps.kick(row));
    if (items.length === (profile ? 1 : 0)) {
      const none = el("p", "pty-menu-none");
      none.textContent = row.here ? PARTY_TH.leaderSets : row.state.text || PARTY_TH.offline;
      items.push(none);
    }
    this.items.replaceChildren(...items);
    this.opened = true;
    this.root.hidden = false;
    document.addEventListener("pointerdown", this.outside, true);
    // วางข้างปุ่มที่กด (ในพื้นที่ของแม่) ไม่ล้นขอบ
    const host = this.root.offsetParent as HTMLElement | null;
    const hb = host?.getBoundingClientRect();
    const ab = anchor.getBoundingClientRect();
    const scale = hb && host!.offsetWidth > 0 ? hb.width / host!.offsetWidth : 1;
    const x = ((ab.right - (hb?.left ?? 0)) / scale) + 14;
    const y = ((ab.top - (hb?.top ?? 0)) / scale) - 10;
    const maxX = (host?.offsetWidth ?? window.innerWidth) - this.root.offsetWidth - 8;
    const maxY = (host?.offsetHeight ?? window.innerHeight) - this.root.offsetHeight - 8;
    this.root.style.left = `${Math.max(8, Math.min(x, maxX))}px`;
    this.root.style.top = `${Math.max(8, Math.min(y, maxY))}px`;
    (this.items.querySelector("button") as HTMLButtonElement | null)?.focus();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.hidden = true;
    document.removeEventListener("pointerdown", this.outside, true);
    const cb = this.onClosed;
    this.onClosed = undefined;
    cb?.();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }
}

// ---------------------------------------------------------------- กล่องยืนยัน (confirm.png)

class ConfirmBox {
  private readonly root: HTMLDivElement;
  private readonly mark: HTMLElement;
  private readonly title: HTMLElement;
  private readonly body: HTMLElement;
  private onYes: (() => void) | undefined;
  private opened = false;

  constructor(host: HTMLElement) {
    this.root = el("div", "pty-confirm", host);
    this.root.hidden = true;
    const box = el("div", "pty-confirm-box", this.root);
    box.setAttribute("role", "alertdialog");
    this.mark = el("div", "pty-svg big", box);
    this.title = el("h3", "", box);
    this.body = el("p", "", box);
    const row = el("div", "pty-buttons", box);
    button("pty-cream", PARTY_TH.cancel, row, () => this.close());
    button("pty-gold", PARTY_TH.yes, row, () => {
      const yes = this.onYes;
      this.close();
      yes?.();
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  ask(title: string, body: string, svg: string, onYes: () => void): void {
    this.title.textContent = title;
    this.body.textContent = body;
    this.mark.innerHTML = svg;
    this.onYes = onYes;
    this.opened = true;
    this.root.hidden = false;
    (this.root.querySelector(".pty-gold") as HTMLButtonElement | null)?.focus();
  }

  close(): void {
    this.opened = false;
    this.root.hidden = true;
    this.onYes = undefined;
  }
}

// ---------------------------------------------------------------- กติกาแบ่ง (sharing.png)

class SharingDialog {
  private readonly root: HTMLDivElement;
  private readonly example: HTMLElement;
  private readonly apply: HTMLButtonElement;
  private readonly cancel: HTMLButtonElement;
  private readonly note: HTMLElement;
  private readonly locked: HTMLElement;
  private canEdit = false;
  private readonly expInputs = new Map<PartyExpMode, HTMLInputElement>();
  private readonly lootInputs = new Map<PartyLootMode, HTMLInputElement>();
  private opened = false;

  constructor(host: HTMLElement, onApply: (exp: PartyExpMode, loot: PartyLootMode) => void) {
    this.root = el("div", "pty-confirm", host);
    this.root.hidden = true;
    const box = el("div", "pty-sharing", this.root);
    box.setAttribute("role", "dialog");
    const h = el("h3", "", box);
    icon(ICON.party, "", h);
    el("span", "", h).textContent = PARTY_TH.sharingTitle;
    this.locked = el("p", "pty-locked", box);
    this.locked.textContent = PARTY_TH.rulesReadOnly;
    const cols = el("div", "pty-cols", box);
    const col = <M extends string>(title: string, iconIndex: number, modes: readonly M[], labels: Readonly<Record<M, { name: string; hint: string }>>, store: Map<M, HTMLInputElement>, group: string) => {
      const c = el("fieldset", "", cols);
      const legend = el("legend", "", c);
      icon(iconIndex, "", legend);
      el("span", "", legend).textContent = title;
      for (const m of modes) {
        const lab = el("label", "pty-radio", c);
        const input = el("input", "", lab);
        input.type = "radio";
        input.name = group;
        input.value = m;
        input.addEventListener("change", () => this.refresh());
        const t = el("span", "", lab);
        el("b", "", t).textContent = labels[m].name;
        el("small", "", t).textContent = labels[m].hint;
        store.set(m, input);
      }
    };
    col(PARTY_TH.sharingExp, ICON.trophy, PARTY_EXP_MODES, PARTY_EXP_LABEL, this.expInputs, "pty-exp");
    col(PARTY_TH.sharingLoot, ICON.chest, PARTY_LOOT_MODES, PARTY_LOOT_LABEL, this.lootInputs, "pty-loot");
    const ex = el("div", "pty-example", box);
    el("b", "", ex).textContent = PARTY_TH.sharingExample;
    this.example = el("p", "", ex);
    this.note = el("p", "pty-note", box);
    const row = el("div", "pty-buttons", box);
    this.cancel = button("pty-cream", PARTY_TH.cancel, row, () => this.close());
    this.apply = button("pty-gold", PARTY_TH.sharingApply, row, () => {
      const exp = this.picked(this.expInputs);
      const loot = this.picked(this.lootInputs);
      if (exp && loot) onApply(exp, loot);
      this.close();
    });
  }

  get isOpen(): boolean {
    return this.opened;
  }

  open(rules: { exp: PartyExpMode; loot: PartyLootMode }, canEdit: boolean): void {
    this.canEdit = canEdit;
    this.pick(rules);
    for (const i of [...this.expInputs.values(), ...this.lootInputs.values()]) i.disabled = !canEdit;
    this.apply.hidden = !canEdit;
    this.locked.hidden = canEdit;
    this.cancel.textContent = canEdit ? PARTY_TH.cancel : PARTY_TH.close;
    this.note.textContent = PARTY_TH.sharingTrial;
    this.opened = true;
    this.root.hidden = false;
  }

  /**
   * (G11.65) ข้อมูลปาร์ตี้ใหม่จากเซิร์ฟเวอร์ (มาเรื่อย ๆ ระหว่างเปิดกล่อง) · ปิดเมื่อไม่มีปาร์ตี้หรือสิทธิ์เปลี่ยนเท่านั้น
   * ลูกปาร์ตี้เห็นกติกาล่าสุดเสมอ · หัวหน้ากำลังเลือกอยู่ ไม่ทับที่เลือก
   */
  sync(rules: { exp: PartyExpMode; loot: PartyLootMode } | undefined, canEdit: boolean): void {
    if (!this.opened) return;
    const next = sharingNext(this.canEdit, !!rules, canEdit);
    if (next === "close") this.close();
    else if (next === "show" && rules) this.pick(rules);
  }

  private pick(rules: { exp: PartyExpMode; loot: PartyLootMode }): void {
    this.expInputs.get(rules.exp)!.checked = true;
    this.lootInputs.get(rules.loot)!.checked = true;
    this.refresh();
  }

  close(): void {
    this.opened = false;
    this.root.hidden = true;
  }

  private picked<M extends string>(m: Map<M, HTMLInputElement>): M | undefined {
    for (const [k, v] of m) if (v.checked) return k;
    return undefined;
  }

  private refresh(): void {
    const exp = this.picked(this.expInputs);
    const loot = this.picked(this.lootInputs);
    if (exp && loot) this.example.textContent = `${sharingExample(exp, loot)}\n${shareRule(exp)}`;
  }
}

// ---------------------------------------------------------------- คำเชิญ (invite.png)

export class InviteCard {
  private readonly root: HTMLDivElement;

  private readonly head: HTMLElement;
  private readonly title: HTMLElement;
  private readonly map: HTMLElement;

  private readonly members: HTMLElement;
  private readonly exp: HTMLElement;
  private readonly loot: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly more: HTMLElement;
  private readonly yes: HTMLButtonElement;
  private readonly no: HTMLButtonElement;
  private readonly face: HTMLElement;
  private readonly job: HTMLElement;
  private current: PartyInviteView | undefined;
  private key = "";

  constructor(
    host: HTMLElement,
    private readonly deps: Pick<PartyUiDeps, "answer" | "mapName">,
  ) {
    ensureStyle();
    this.root = el("div", "pty-invite-card", host);
    this.root.hidden = true;
    keepInside(this.root);
    this.root.setAttribute("role", "dialog");
    const head = el("header", "", this.root);
    icon(ICON.mail, "", head);
    this.head = el("span", "", head);
    const body = el("div", "pty-invite-body", this.root);
    const right = el("div", "pty-invite-right", body);
    const from = el("div", "pty-invite-from", right);
    this.face = portrait("round", from, undefined);
    const who = el("div", "", from);
    this.title = el("h3", "", who);
    this.job = el("small", "", who);
    const mapLine = el("p", "pty-invite-map", right);
    icon(ICON.map, "", mapLine);
    this.map = el("span", "", mapLine);
    const team = el("div", "pty-invite-team", right);

    this.members = el("b", "", team);
    el("hr", "", right);
    const er = el("div", "pty-rule", right);
    icon(ICON.trophy, "", er);
    el("span", "", er).textContent = PARTY_TH.exp;
    this.exp = el("b", "", er);
    const lr = el("div", "pty-rule", right);
    icon(ICON.chest, "", lr);
    el("span", "", lr).textContent = PARTY_TH.loot;
    this.loot = el("b", "", lr);
    const foot = el("footer", "", this.root);
    this.timer = el("span", "pty-invite-timer", foot);
    this.more = el("span", "pty-invite-more", foot);
    this.no = button("pty-cream", PARTY_TH.decline, foot, () => this.reply(false));
    this.yes = button("pty-gold", PARTY_TH.accept, foot, () => this.reply(true));
  }

  /** แสดงคำเชิญใบแรกที่ยังไม่หมดเวลา · busy = กำลังรอผลตอบ */
  update(invites: readonly PartyInviteView[], serverNow: number, busy: boolean): void {
    const live = invites.filter((i) => i.expiresAt > serverNow);
    const inv = live[0];
    this.current = inv;
    if (!inv) {
      this.root.hidden = true;
      this.key = "";
      return;
    }
    const key = `${inv.inviteId}|${inv.rules.version}|${inv.members.join(",")}|${live.length}|${inv.fromLevel}|${inv.fromAvatar ?? ""}`;
    if (key !== this.key) {
      this.key = key;
      // (G11.62) การ์ดเดียวกัน: เขาชวนเรา หรือเขาขอเข้าปาร์ตี้ของเรา (เราเป็นหัวหน้า ไม่ต้องอ่านกติกาของตัวเอง)
      this.root.classList.toggle("ask", inv.ask === true);
      this.head.textContent = inv.ask ? PARTY_TH.askTitle : PARTY_TH.inviteTitle;
      this.root.setAttribute("aria-label", this.head.textContent);
      this.yes.textContent = inv.ask ? PARTY_TH.askAccept : PARTY_TH.accept;
      this.title.textContent = inv.ask ? PARTY_TH.askFrom(inv.fromName) : PARTY_TH.inviteFrom(inv.fromName);
      this.job.textContent = jobAndLevel(inv.fromAvatar, inv.fromLevel);
      portraitInto(this.face, inv.fromAvatar);
      this.map.textContent = this.deps.mapName(inv.mapId);
      this.members.textContent = PARTY_TH.inviteMembers(inv.members.length, inv.max);
      this.exp.textContent = expModeName(inv.rules.exp);
      this.loot.textContent = lootModeName(inv.rules.loot);
      this.more.textContent = live.length > 1 ? `+${live.length - 1}` : "";
    }
    this.timer.textContent = PARTY_TH.inviteLeft(Math.max(0, Math.ceil((inv.expiresAt - serverNow) / 1000)));
    this.yes.disabled = this.no.disabled = busy;
    this.root.hidden = false;
  }

  private reply(accept: boolean): void {
    const inv = this.current;
    if (inv) this.deps.answer(inv.inviteId, accept, inv.rules.version);
  }

  destroy(): void {
    this.root.remove();
  }
}

// ---------------------------------------------------------------- แถบติดตาม (follow.png)

export class FollowBanner {
  private readonly root: HTMLDivElement;
  private readonly text: HTMLElement;
  private shown = "";

  constructor(host: HTMLElement, onStop: () => void) {
    ensureStyle();
    this.root = el("div", "pty-follow", host);
    this.root.hidden = true;
    keepInside(this.root);
    icon(ICON.boot, "", this.root);
    const t = el("div", "", this.root);
    this.text = el("b", "", t);
    el("small", "", t).textContent = PARTY_TH.followHint;
    button("pty-cream", PARTY_TH.followStop, this.root, onStop);
  }

  set(name: string | undefined, top: number): void {
    this.root.style.top = `${Math.round(top)}px`;
    if ((name ?? "") === this.shown) return;
    this.shown = name ?? "";
    this.root.hidden = !name;
    if (name) this.text.textContent = PARTY_TH.followBanner(name);
  }

  destroy(): void {
    this.root.remove();
  }
}

// ---------------------------------------------------------------- กรอบปาร์ตี้บน HUD (C ซ้าย)

export class PartyFrame {
  private readonly root: HTMLDivElement;
  private readonly count: HTMLElement;
  private readonly toggle: HTMLButtonElement;
  private readonly list: HTMLElement;
  private readonly more: HTMLElement;
  private collapsed: boolean;
  private key = "";
  private layoutKey = "";
  /** (G11.64) ปุ่มรับชุดบัฟยังอยู่บนจอ (ดูทุกครึ่งวินาที ไม่ใช่ทุกเฟรม) */
  private gift = false;
  private giftCheckAt = 0;
  private compact = false;
  private fit = 99;

  constructor(
    host: HTMLElement,
    private readonly onPick: (row: MemberRow, anchor: HTMLElement) => void,
  ) {
    ensureStyle();
    this.root = el("div", "pty-hud", host);
    this.root.hidden = true;
    keepInside(this.root);
    const title = el("div", "pty-hud-title", this.root);
    icon(ICON.party, "", title);
    el("span", "", title).textContent = PARTY_TH.hudTitle;
    this.count = el("b", "", title);
    this.toggle = el("button", "", title);
    this.toggle.type = "button";
    this.toggle.addEventListener("click", () => {
      this.collapsed = !this.collapsed;
      try {
        globalThis.localStorage?.setItem(COLLAPSE_KEY, this.collapsed ? "1" : "0");
      } catch {
        // เก็บไม่ได้ ใช้ค่านี้เฉพาะรอบนี้
      }
      this.key = "";
      this.layoutKey = "";
    });
    this.list = el("div", "pty-hud-list", this.root);
    this.more = el("div", "pty-hud-more", this.root);
    let saved = false;
    try {
      saved = globalThis.localStorage?.getItem(COLLAPSE_KEY) === "1";
    } catch {
      saved = false;
    }
    this.collapsed = saved;
  }

  /** rows = สมาชิกคนอื่น (ตัวเราอยู่ในกรอบหลักซ้ายบนแล้ว) · ไม่มีปาร์ตี้หรืออยู่คนเดียว = ซ่อน */
  update(view: PartyView | null, rows: readonly MemberRow[], width: number, height: number, percent: number): void {
    const others = hudRows(rows);
    if (!view || others.length === 0 || !(width > 0)) {
      this.root.hidden = true;
      this.key = "";
      return;
    }
    this.root.hidden = false;
    this.place(width, height, percent, others.length);
    const shown = this.collapsed ? [] : others.slice(0, this.fit);
    const key = JSON.stringify([view.members.length, this.collapsed, this.compact, this.fit, shown]);
    if (key === this.key) return;
    this.key = key;
    this.count.textContent = `${view.members.length} / ${PARTY.maxMembers}`;
    this.toggle.textContent = this.collapsed ? "+" : "−";
    this.toggle.setAttribute("aria-label", this.collapsed ? PARTY_TH.hudExpand : PARTY_TH.hudCollapse);
    this.list.replaceChildren(...shown.map((r) => this.row(r)));
    const hidden = this.collapsed ? 0 : others.length - shown.length;
    this.more.hidden = hidden <= 0;
    this.more.textContent = hidden > 0 ? `+${hidden}` : "";
    this.root.classList.toggle("compact", this.compact);
    this.root.classList.toggle("collapsed", this.collapsed);
  }

  /** ใต้กรอบตัวละคร (ช่องห่างตามภาพ C) ไม่ทับแชท · ไม่พอ = แถวย่อ · ยังไม่พอ = แสดงเท่าที่พอ แล้วบอก +N */
  private place(width: number, height: number, percent: number, count: number): void {
    const now = performance.now();
    if (now >= this.giftCheckAt) {
      this.giftCheckAt = now + 500;
      this.gift = !!document.querySelector(".boost-strip:not(.boost-touch) .boost-gift");
    }
    const lk = `${width}|${height}|${percent}|${count}|${this.collapsed}|${this.gift}`;
    if (lk === this.layoutKey) return;
    this.layoutKey = lk;
    const p = partyFramePlace(width, height, percent, count, this.gift);
    this.compact = p.compact;
    this.fit = p.fit;
    const scale = p.width ? 1 : Math.min(p.scale, Math.max(.78, p.scale * .8));
    if (p.width) this.root.style.width = `${p.width}px`;
    // (G15.59) จอสัมผัสเล็กมาก: ที่ไม่พอ = ซ่อนกรอบ (หน้าปาร์ตี้เปิดจากเมนูได้)
    this.root.style.display = p.width === 0 ? "none" : "";
    this.root.style.transform = `translate(${p.x}px,${p.y}px) scale(${scale})`;
  }

  private row(r: MemberRow): HTMLElement {
    const sec = el("section", `pty-hud-row ${r.state.kind}${r.online ? "" : " off"}`);
    sec.tabIndex = 0;
    sec.setAttribute("role", "button");
    sec.setAttribute("aria-label", `${r.name} ${PARTY_TH.job(r)}`);
    portrait("", sec, r.avatar);
    noExpMark(r.share, sec);
    const info = el("div", "pty-hud-info", sec);
    const line = el("div", "pty-hud-line", info);
    el("b", "", line).textContent = r.name;
    if (r.range) {
      const rg = el("span", "pty-hud-range", line);
      el("strong", "", rg).textContent = r.range.arrow;
      el("span", "", rg).textContent = PARTY_TH.meters(r.range.meters);
    }
    // (G11.61) บรรทัดที่สอง: อาชีพและเลเวล · สถานะสั้นอยู่ขวา · สถานะยาว (ชื่อแมพ เวลารอฟื้น) ได้บรรทัดของตัวเองแทนหลอด MP
    const foot = el("div", "pty-hud-foot", info);
    const job = jobNameOf(r.avatar);
    const klass = el("span", "pty-hud-job", foot);
    if (job) el("b", "", klass).textContent = job;
    el("small", "", klass).textContent = `${job ? " · " : ""}Lv. ${r.level}`;
    const long = r.state.kind === "away" || r.state.kind === "down";
    const st = el("span", `pty-hud-state${long ? " long" : ""}`, long ? info : foot);
    st.innerHTML = mark(r.state.kind);
    el("span", "", st).textContent = r.state.text;
    if (long) st.title = r.state.text;
    if (r.state.kind === "down") {
      const m = el("div", "pty-hud-meter", info);
      bar("hp", 0, m).classList.add("revive");
    } else {
      for (const [kind, f, text] of [
        ["hp", r.hpFrac, barText(r.hp, r.maxHp)],
        ["mp", r.mpFrac, barText(r.mp, r.maxMp)],
      ] as const) {
        const m = el("div", `pty-hud-meter ${kind}${long ? " spare" : ""}`, info);
        bar(kind, f, m);
        el("b", "", m).textContent = text;
      }
    }
    const pick = () => this.onPick(r, sec);
    pressOrKey(sec, pick);
    sec.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
    return sec;
  }

  /** ทดสอบ: กล่องบนจอ */
  box(): DOMRect | undefined {
    return this.root.hidden ? undefined : this.root.getBoundingClientRect();
  }

  destroy(): void {
    this.root.remove();
  }
}

// ---------------------------------------------------------------- สไตล์

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = css();
  document.head.append(style);
}

function css(): string {
  const icons = HUD_ASSETS.icons.url;
  return `
.pty-win,.pty-hud,.pty-invite-card,.pty-follow,.pty-menu{font:500 18px/1.38 Prompt,Tahoma,sans-serif;color:#193f37;box-sizing:border-box}
.pty-win *,.pty-hud *,.pty-invite-card *,.pty-follow *,.pty-menu *{box-sizing:border-box}
.pty-win button,.pty-invite-card button,.pty-follow button,.pty-menu button,.pty-hud button{font:inherit;color:inherit;cursor:pointer;padding:0;border:0;background:none}
.pty-win button:disabled,.pty-invite-card button:disabled{cursor:default;opacity:.55}
.pty-win button:focus-visible,.pty-win input:focus-visible,.pty-invite-card button:focus-visible,.pty-menu button:focus-visible,.pty-hud-row:focus-visible{outline:3px solid #df7a25;outline-offset:2px}
.pty-icon{display:inline-block;flex:none;width:30px;height:30px;background:url(${icons}) 0 0/500% 500% no-repeat}
.pty-win{position:absolute;inset:0;z-index:40;background:#0b1e1a73}
.pty-win [hidden],.pty-win[hidden],.pty-hud[hidden],.pty-invite-card[hidden],.pty-follow[hidden],.pty-menu[hidden],.pty-confirm[hidden],.pty-hud-more[hidden]{display:none!important}
.pty-stage{position:absolute;left:50%;top:50%;width:${WIN.width}px;height:${WIN.height}px;transform:translate(-50%,-50%) scale(var(--zoom,1));display:flex;flex-direction:column;border-radius:18px;border:3px solid #3b2a17;box-shadow:inset 0 0 0 3px #d8ac63,0 10px 26px #0009;background:linear-gradient(#1f4c43,#123630)}
.pty-head{height:66px;display:flex;align-items:center;justify-content:center;position:relative;color:#fff3d4}
.pty-head h2{margin:0;display:flex;align-items:center;gap:12px;font-size:30px;font-weight:600}
.pty-head .pty-icon{width:40px;height:40px}
.pty-map{position:absolute;left:34px;font-size:17px;font-weight:600;color:#fff0c8}
.pty-close{position:absolute;right:22px;width:38px;height:38px}.pty-close img{width:36px;height:36px}
.pty-main{flex:1;margin:0 10px;padding:22px 26px 10px;display:flex;gap:26px;background:linear-gradient(#fff8e6,#f6e6c3);border-radius:10px 10px 0 0;border:2px solid #c89a52;min-height:0}
.pty-main h3,.pty-main h4{display:flex;align-items:center;gap:10px;margin:0 0 14px;font-size:24px;font-weight:600;color:#173f35}
.pty-main h4{font-size:19px;margin:18px 0 12px}
.pty-main hr{flex:1;border:0;border-top:1.5px solid #cfae79;margin:0}
.pty-left{flex:1;min-width:0;display:flex;flex-direction:column;border-right:1.5px solid #d7bb8a;padding-right:24px}
.pty-right{flex:1;min-width:0}
.pty-pill{font-size:17px;padding:4px 16px;border-radius:99px;background:#d8efd5;border:1px solid #8fbf8c;color:#245b45}
.pty-list{display:flex;flex-direction:column;gap:12px;overflow:auto;min-height:0;padding:2px}
.pty-card{display:flex;align-items:center;gap:22px;padding:12px 20px 12px 18px;border-radius:12px;border:1.5px solid #d3b07a;background:linear-gradient(#fffaf0,#fbeed4);box-shadow:0 2px 0 #c9a46d55;position:relative}
.pty-list.many{gap:8px}
.pty-list.many .pty-card{padding:7px 18px 7px 14px;gap:16px}
.pty-list.many .pty-pic{width:64px;height:64px}
.pty-list.many .pty-info{gap:1px}
.pty-list.many .pty-line b{font-size:19px}.pty-list.many .pty-line small{font-size:15px}
.pty-list.many .pty-meter{font-size:14px;line-height:18px}.pty-list.many .pty-gauge{height:11px}
.pty-list.many .pty-state{font-size:13px;line-height:15px}
.pty-list.many .pty-empty{padding:9px;font-size:16px}
.pty-card.picked{border-color:#e0a53e;box-shadow:inset 0 0 0 2px #f4c36a,0 2px 0 #c9a46d55;background:linear-gradient(#fff6d6,#fbe7b8)}
.pty-card.off{filter:saturate(.45);opacity:.8}
.pty-pic{position:relative;flex:none;width:86px;height:86px;border-radius:50%;background:radial-gradient(#fcda87,#31756a);border:3px solid #e0b36a;box-shadow:0 0 0 2px #6b4a26}
.pty-pic>div{position:absolute;inset:0;border-radius:inherit;overflow:hidden}
.pty-pic img{position:absolute;left:50%;transform:translateX(-50%);width:129%;top:-6%}
.pty-pic.small{width:46px;height:46px}.pty-pic.tiny{width:40px;height:40px;border-width:2px}
.pty-pic.big{width:200px;height:200px;border-radius:14px;border:0;box-shadow:none;background:radial-gradient(#3a7f6b,#173e36)}
.pty-info{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.pty-line{display:flex;align-items:baseline;gap:12px}
.pty-line b{font-size:22px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pty-line small{font-size:17px;color:#4f5f52;flex:none;white-space:nowrap}
.pty-badge{margin-left:auto;font-size:14px;font-weight:600;color:#fff4dc;background:#8a4d1d;border-radius:99px;padding:1px 12px}
.pty-badge.you{background:#1d5446}
.pty-win .pty-more{margin-left:auto;width:38px;height:28px;border-radius:7px;background:#ead7a8;border:1px solid #b89155;font-weight:700;line-height:20px}
.pty-win .pty-more:hover{background:#f6e6bd}.pty-win .pty-list.many .pty-more{height:22px;line-height:14px}
.pty-win .pty-badge+.pty-more{margin-left:6px}
.pty-win .pty-card.picked .pty-more{background:#1d5446;color:#fff}
.pty-meter{display:flex;align-items:center;gap:14px;font-size:15px;font-weight:600}
.pty-meter span{width:28px}.pty-meter em{font-style:normal;width:44px;text-align:right}
.pty-gauge{flex:1;height:13px;background:#3e2e24;border:2px solid #241e1a;border-radius:9px;overflow:hidden}
.pty-gauge>div{height:100%;border-radius:9px;background:linear-gradient(#ffb6a6,#fa7164 29%,#c93337)}
.pty-gauge.mp>div{background:linear-gradient(#a6e2ff,#54aef6 46%,#1b67bd)}
.pty-gauge.revive>div{width:60%;background:linear-gradient(#fff3b0,#f6b651)}
.pty-state{font-size:15px;font-weight:600;color:#9d3a22}.pty-state.away,.pty-state.offline{color:#6e5a3c}.pty-state.following{color:#1d5446}
.pty-empty{white-space:pre-line;border:1.5px dashed #c9a46d;border-radius:12px;padding:16px;text-align:center;color:#7b6240;font-size:17px}
.pty-meet{display:flex;align-items:center;gap:16px;padding:16px 20px;border-radius:13px;border:2px solid #b78036;color:#fff5d9;background:linear-gradient(90deg,#183a31,#2c5a44)}
.pty-meet .pty-icon{width:42px;height:42px}.pty-meet b{display:block;font-size:22px}.pty-meet small{font-size:16px;color:#f4e3bd}
.pty-invite{display:flex;gap:12px}
.pty-invite input{flex:1;min-width:0;height:48px;border-radius:9px;border:2px solid #d99542;background:#fffdf6;padding:0 14px;font:inherit;color:#173f35}
.pty-invite input:disabled{opacity:.55}
.pty-gold,.pty-cream,.pty-red,.pty-teal{height:48px;padding:0 22px!important;border-radius:10px!important;font-weight:600!important;font-size:19px!important}
.pty-gold{background:linear-gradient(#ffe4a3,#eaa846)!important;border:2px solid #8c5a22!important;color:#3b2508!important;box-shadow:inset 0 0 0 2px #fff1c2}
.pty-cream{background:linear-gradient(#fffaf0,#f3e1bc)!important;border:2px solid #b28a4f!important;color:#3b2a13!important}
.pty-red{background:linear-gradient(#ffd7c4,#e98a6b)!important;border:2px solid #8e3a22!important;color:#4a1607!important}
.pty-teal{width:100%;display:flex;align-items:center;justify-content:space-between;margin-top:10px;color:#fff4d5!important;background:linear-gradient(#306c5b,#174039)!important;border:2px solid #60421b!important;box-shadow:inset 0 0 0 2px #e1b55d}
.pty-teal b{color:#ffda83;font-size:28px}
.pty-seats,.pty-pending,.pty-note{margin:8px 0 0;font-size:16px;color:#5e5038;min-height:22px}
.pty-pending{color:#8a5a1d}
.pty-note:empty,.pty-pending:empty{display:none}
.pty-open .pty-pic{width:64px;height:64px}.pty-list .pty-open{gap:16px}
.pty-open .pty-info>small{font-size:15px;line-height:1.35;color:#4f5f52}
.pty-open .pty-info>small span{display:inline-block;margin-right:.3em}.pty-open .pty-info>small span:not(:last-child)::after{content:" ·"}
.pty-open .pty-info>small.pty-gap{color:#9d3a22;font-weight:600}
.pty-open-side{flex:none;display:flex;flex-direction:column;align-items:stretch;gap:6px;text-align:center}
.pty-open-side .pty-pill{font-size:15px;padding:1px 12px}
.pty-open-side button{height:42px;padding:0 14px!important;font-size:17px!important}
.pty-listing{display:flex;align-items:center;justify-content:space-between;gap:6px 14px;margin-top:8px;font-size:17px;font-weight:600}
.pty-listing>div{display:flex;border:2px solid #b28a4f;border-radius:10px;overflow:hidden}
.pty-listing button{height:42px;padding:0 14px!important;font-size:16px!important;background:#fffaf0}
.pty-listing button+button{border-left:1.5px solid #d3b07a}
.pty-listing button[aria-pressed=true]{background:#1d5446;color:#fff4dc;opacity:1}
.pty-rules{margin-top:10px;border-radius:13px;border:1px solid #c19357;background:#fff6de;padding:2px 16px 14px}
.pty-rule{display:flex;align-items:center;gap:10px;font-size:18px;line-height:36px}
.pty-rule b{margin-left:auto;color:#175341;font-weight:600}
.pty-foot{height:72px;display:flex;align-items:center;gap:14px;padding:0 24px 0 30px;color:#fff3d4;font-size:16px}
.pty-foot button{height:46px;min-width:112px}
.pty-foot>span{margin-right:auto}
.pty-menu{position:absolute;z-index:47;width:330px;border-radius:12px;border:3px solid #2f2617;box-shadow:inset 0 0 0 2px #e2b55f,0 8px 18px #0007;background:#fff7e3;overflow:hidden}
.pty-menu-head{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:12px;padding:10px 16px;background:linear-gradient(#24584a,#163d35);color:#fff3d4}
.pty-menu-head b{font-size:22px;line-height:1.25;align-self:end}.pty-menu-head>:first-child{grid-row:span 2}
.pty-menu-head small{font-size:15px;color:#f4e3bd;align-self:start}
.pty-menu-items{display:flex;flex-direction:column;padding:4px 14px}
.pty-menu-item{display:flex;align-items:center;gap:16px;height:62px;font-size:20px!important;font-weight:600!important;border-bottom:1px solid #d8bd8c!important;text-align:left}
.pty-menu-item:last-child{border-bottom:0!important}
.pty-menu-item .pty-icon{width:38px;height:38px}
.pty-menu-item.danger{color:#a23b25!important}
.pty-menu-none{margin:12px 0;font-size:16px;color:#6b5a3c}
.pty-svg{display:inline-grid;place-items:center;width:38px;height:38px}.pty-svg.big{width:64px;height:64px;margin:0 auto}.pty-svg.big svg{width:64px;height:64px}
.pty-confirm{position:absolute;inset:0;z-index:4;display:grid;place-items:center;background:#0d211c80;border-radius:inherit}
.pty-confirm-box{width:520px;padding:24px 30px 22px;border-radius:16px;border:3px solid #2f2617;box-shadow:inset 0 0 0 2px #e2b55f,0 10px 26px #0008;background:linear-gradient(#fffaf0,#f6e6c3);text-align:center}
.pty-confirm-box h3{margin:12px 0 6px;font-size:25px;font-weight:600}.pty-confirm-box p{margin:0 0 18px;font-size:17px;color:#5e5038}
.pty-buttons{display:flex;justify-content:center;gap:14px}
.pty-sharing{width:980px;padding:18px 28px 20px;border-radius:16px;border:3px solid #2f2617;box-shadow:inset 0 0 0 2px #e2b55f,0 10px 26px #0008;background:linear-gradient(#fffaf0,#f6e6c3)}
.pty-sharing h3{display:flex;align-items:center;gap:12px;margin:0 0 12px;font-size:26px;font-weight:600}
.pty-cols{display:flex;gap:20px}
.pty-cols fieldset{flex:1;margin:0;border:1.5px solid #cfae79;border-radius:12px;padding:6px 14px 12px;background:#fffaf0}
.pty-cols legend{display:flex;align-items:center;gap:8px;font-size:20px;font-weight:600;padding:0 6px}
.pty-radio{display:flex;align-items:flex-start;gap:12px;padding:8px 6px;border-radius:9px;cursor:pointer}
.pty-radio:has(input:checked){background:#e9f3e3;box-shadow:inset 0 0 0 2px #2f7a5c}
.pty-radio input{margin-top:6px;width:20px;height:20px;accent-color:#1d5446}
.pty-radio b{display:block;font-size:19px}.pty-radio small{font-size:15px;color:#5e5038}
.pty-example{margin-top:12px;padding:10px 16px;border-radius:10px;background:#f0e1bd;border:1px solid #c9a46d}
.pty-example b{font-size:16px}.pty-example p{margin:2px 0 0;white-space:pre-line;font-size:16px}
.pty-sharing .pty-buttons{justify-content:flex-end;margin-top:8px}
.pty-locked{margin:0 0 12px;padding:8px 14px;border-radius:10px;background:#1f4a3f;color:#fff0cd;font-size:16px}
.pty-locked[hidden]{display:none}
/* (G11.62) เหนือหน้าต่างปาร์ตี้ (40): หัวหน้าที่เปิดหน้าต่างรออยู่ต้องเห็นคำขอ */
.pty-invite-card{position:absolute;z-index:41;left:50%;top:9%;width:min(354px,94%);transform:translateX(-50%);border-radius:12px;border:1px solid #e4ba70;box-shadow:0 0 0 2px #1c2c23,0 8px 24px #0007;background:linear-gradient(#215347,#10362f);overflow:auto;max-height:85%;font-size:14px}
.pty-invite-card.ask :is(hr,.pty-rule){display:none}
.pty-invite-card header{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;font-size:16px;font-weight:600;color:#ffedc4}
.pty-invite-card .pty-icon{width:21px;height:21px}
.pty-invite-right{padding:11px 16px;background:linear-gradient(115deg,#fff6de,#f4dfb6);border-block:1px solid #c89a52}
.pty-invite-from{display:flex;align-items:center;gap:12px;margin-bottom:7px}
.pty-invite-from .pty-pic{width:54px;height:54px;border-width:2px}
.pty-invite-from small{font-size:13px;font-weight:600;color:#8a5523}
.pty-invite-right h3{margin:0 0 1px;font-size:16px;font-weight:600;overflow-wrap:anywhere}
.pty-invite-map,.pty-invite-team{display:inline-flex;align-items:center;vertical-align:middle;gap:4px;font-size:12px;color:#735338;margin:0 6px 0 0}
.pty-invite-right hr{border:0;border-top:1px solid #d7bb8a;margin:7px 0 4px}
.pty-invite-right .pty-rule{font-size:14px;line-height:25px;gap:7px}
.pty-invite-card footer{display:flex;flex-wrap:wrap;align-items:center;gap:7px;justify-content:flex-end;padding:10px 12px}
.pty-invite-card footer button{height:32px;padding:0 13px!important;font-size:14px!important;border-radius:7px!important}
.pty-invite-timer{margin-right:auto;color:#f4e3bd;font-size:12px}.pty-invite-more{color:#ffe08a;font-weight:600}
.pty-follow{position:absolute;z-index:4;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:8px 12px 8px 16px;border-radius:14px;border:2px solid #2f2617;box-shadow:inset 0 0 0 2px #e2b55f,0 4px 10px #0006;background:linear-gradient(#24584a,#163d35);color:#fff3d4}
.pty-follow .pty-icon{width:36px;height:36px}.pty-follow b{display:block;font-size:19px}.pty-follow small{font-size:14px;color:#f4e3bd}
.pty-follow .pty-cream{height:40px;font-size:16px!important}
/* (G11.105) main-screen layer: above the HUD and the touch buttons (1-2), below every window the player opens (6 and up) */
.pty-hud{position:absolute;left:0;top:0;z-index:3;width:${HUD.width}px;transform-origin:0 0;padding:2px 2px 3px;border:2px solid #2b231b;border-radius:17px;box-shadow:inset 0 0 0 2px #d8ac63,0 3px 0 #352817a6,0 6px 12px #15190840;background:linear-gradient(#255849,#133b35 12%);color:#fff9e2}
.pty-hud-title{display:flex;align-items:center;gap:9px;height:${HUD.title}px;padding:0 13px;font-size:20px;color:#ffe7ae;font-weight:600}
.pty-hud-title .pty-icon{width:34px;height:34px}.pty-hud-title b{font-size:16px;color:#faffeb}
.pty-hud-title button{margin-left:auto;width:26px;height:26px;line-height:22px;text-align:center;background:#112e2c!important;color:#ffe2a3!important;border:1px solid #a68956!important;border-radius:7px}
.pty-hud-list{display:flex;flex-direction:column}
.pty-hud-row{display:flex;align-items:center;gap:12px;position:relative;cursor:pointer;background:linear-gradient(100deg,#fff6dc,#f8e9c7);color:#193f37;padding:9px 13px;border-top:1px solid #b68647}
.pty-hud-row:last-child{border-radius:0 0 13px 13px}
.pty-hud-row:hover{background:linear-gradient(100deg,#fffbe9,#fbefd2)}
.pty-hud-row .pty-pic{width:58px;height:64px;border-radius:13px;border-width:2px}
.pty-hud-row.low,.pty-hud-row.down{background:linear-gradient(120deg,#ffe3be,#ffedd3)}
.pty-hud-row.low:before,.pty-hud-row.down:before{position:absolute;content:'';top:12px;bottom:12px;left:0;width:5px;background:#bb4a2e;border-radius:0 6px 6px 0}
.pty-hud-row.down .pty-pic img,.pty-hud-row.off .pty-pic img{filter:grayscale(1) brightness(.81)}
.pty-hud-row.off{opacity:.78}
.pty-hud-info{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:1px}
.pty-hud-line{display:flex;align-items:baseline;gap:9px;font-size:20px;font-weight:600;white-space:nowrap}
.pty-hud-line b{overflow:hidden;text-overflow:ellipsis}
.pty-hud-line .pty-hud-range{margin-left:auto;flex:none}
.pty-hud-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;height:23px;margin-bottom:1px}
.pty-hud-job{flex:none;font-size:15px;white-space:nowrap;color:#665033}
.pty-hud-job b{font-weight:600;color:#1d5446}.pty-hud-job small{font-size:inherit}
.pty-hud-state.long{height:19px}.pty-hud-meter.mp.spare{display:none}
.pty-hud-state{display:flex;align-items:center;gap:4px;font-size:15px;font-weight:600;color:#875627;white-space:nowrap;overflow:hidden}
.pty-hud-row.low .pty-hud-state,.pty-hud-row.down .pty-hud-state{color:#a13332}
.pty-hud-row.away .pty-hud-state,.pty-hud-row.offline .pty-hud-state{color:#665033}
.pty-hud-state svg{width:19px;height:19px;flex:none}
.pty-hud-range{display:flex;align-items:center;gap:5px;font-size:16px;color:#665033;white-space:nowrap}
.pty-hud-range strong{font:700 18px/1 Arial;color:#665033}
.pty-hud-meter{display:flex;align-items:center;gap:8px;height:19px;line-height:19px}
.pty-hud-meter b{width:65px;font-size:14px;text-align:right;font-weight:600}
.pty-hud-meter .pty-gauge{height:13px}.pty-hud-meter.mp .pty-gauge{height:10px}
.pty-hud-row.low .pty-gauge.hp>div{background:linear-gradient(#ffca8e,#ff452f 45%,#c22e1f)}
.pty-hud.compact .pty-hud-row{padding:5px 11px;gap:10px}
.pty-hud.compact .pty-hud-row .pty-pic{width:40px;height:44px;border-radius:10px}
.pty-hud.compact .pty-hud-line{font-size:17px}.pty-hud.compact .pty-hud-job{font-size:13px}
.pty-hud.compact .pty-hud-foot{height:17px;margin:0}
.pty-hud.compact .pty-hud-state{display:none}
.pty-hud.compact .pty-hud-meter.mp{display:none}
.pty-hud.compact .pty-hud-meter b{width:58px;font-size:13px}
.pty-hud.collapsed .pty-hud-title{height:42px}
.pty-hud-more{padding:2px 14px 4px;font-size:15px;color:#ffe7ae;text-align:right}
`;
}
