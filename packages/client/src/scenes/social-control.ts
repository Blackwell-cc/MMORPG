// เพื่อน คำขอ และโปรไฟล์ฝั่งเครื่องผู้เล่น (G11.16 G11.17 G11.19 G11.20 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (17 ธ.ค. 2026)
// ส่ง C2S.friend / C2S.profile ด้วย requestId (ต่อใหม่ส่งซ้ำรหัสเดิม เซิร์ฟเวอร์ไม่ทำซ้ำ) · ผลซ้ำของรหัสเดิมไม่แจ้งซ้ำ
// รายชื่อมาจาก S2C.friends ทั้งก้อนเสมอ ไม่เดาผลเอง · การบล็อกและกระซิบเป็นของแชตทีม ค (ต่อผ่าน setBlocks / setWhisper ตอนรวม)
// ทางเข้า: ปุ่ม O · ปุ่มรายชื่อเพื่อนในหน้าต่างปาร์ตี้ · ดูโปรไฟล์จากเมนูสมาชิกปาร์ตี้ · เมนูชื่อในแชตเรียก openProfile / askAddFriend / askInvite
import { touchMode } from "../logic/touch-mode.ts";
import type { FriendAction, FriendEvent, FriendMessage, FriendResult, FriendsSnapshot, ProfileResult, ProfileView } from "@upclass/shared";
import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import { InteractionPanel } from "../ui/player-interaction.ts";
import { hudLayout } from "../art/hud/v34-layout.ts";
import {
  FRIENDS_TH,
  chatNameMenu,
  friendFailText,
  friendOutcomeText,
  friendsPanelPlace,
  profileFailText,
  relationFromSnapshot,
  type ChatNameMenuId,
  type FriendTab,
} from "../logic/friends.ts";
import type { GameLink } from "../net/link.ts";
import { FriendMenu, FriendsPanel, ProfileWindow, SocialDialogs, type BlockHook, type FriendsUiDeps, type Seen, type Who } from "../ui/social-ui.ts";
import type { HudView } from "../view/renderer.ts";
import type { PartyControl } from "./party-control.ts";

export interface SocialHost {
  readonly link: GameLink;
  readonly hud: HudView;
  /** แม่ของหน้าต่าง DOM (กล่องของ canvas) */
  readonly host: HTMLElement;
  readonly party: PartyControl;
  onDuel?(): void;
  /** (G11.99) ผลประลองเพิ่งออก */
  onDuelResult?(won: boolean): void;
  /** (G11.97) โล่ที่เหลือในประลอง */
  shieldOf?(sid: string): number;
  /** (G11.100) เรามีสิทธิ์เชิญคนเข้ากิลด์ (หัวหน้าหรือรองหัวหน้า) */
  canGuildInvite?(): boolean;
  /** (G11.100) ส่งคำเชิญเข้ากิลด์ · ผลมาเป็นข้อความแจ้ง */
  guildInvite?(name: string): void;
  newRequestId(): string;
  selfId(): string | undefined;
  selfName(): string;
  /** (G11.61) หน้าตาและเลเวลของคนที่อยู่ในห้องนี้ (จากสถานะห้อง) */
  inRoom(match: (p: { playerId: string; name: string }) => boolean): Seen | undefined;
  /** เวลาเซิร์ฟเวอร์ (ms) · ใช้กับ "เห็นล่าสุด" */
  serverNow(): number;
  mapName(mapId: string): string;
  hudPercent(): number;
}

/** รอผลนานสุดก่อนเลิกรอ (ข้อความหาย) */
const RESULT_TIMEOUT_MS = 8000;
/** วางหน้าต่างและวาดเวลาใหม่ไม่ถี่กว่านี้ */
const LAYOUT_MS = 250;

type Pending =
  | { kind: "friend"; msg: FriendMessage; name: string; sentAt: number }
  /** peek = ถามเงียบ ๆ เพื่อเติมภาพและอาชีพในกล่องเพิ่มเพื่อน/ชวนปาร์ตี้ (G11.61) */
  | { kind: "profile" | "peek"; requestId: string; target: { playerId?: string; name: string }; sentAt: number };

export class SocialControl {
  private snap: FriendsSnapshot | null = null;
  private readonly pending = new Map<string, Pending>();
  private readonly done = new Set<string>();
  private readonly busy = new Set<string>();
  private readonly interaction: InteractionPanel;
  private readonly panel: FriendsPanel;
  private readonly menu: FriendMenu;
  private readonly dialogs: SocialDialogs;
  private readonly profile: ProfileWindow;
  private blocks: BlockHook | undefined;
  private whisper: ((who: Who) => void) | undefined;
  private lastLayoutAt = -Infinity;
  /** ทดสอบ (window.__upclass.social) */
  readonly log: Array<{ at: number; requestId: string; action: FriendAction | "profile"; ok?: boolean; reason?: string; duplicate?: boolean }> = [];
  readonly events: FriendEvent[] = [];

  constructor(private readonly host: SocialHost) {
    const deps: FriendsUiDeps = {
      now: () => host.serverNow(),
      mapName: (id) => host.mapName(id),
      request: (t) => this.sendFriend("request", t),
      answer: (id, accept) => this.sendFriend(accept ? "accept" : "decline", { playerId: id, name: this.nameOf(id) }),
      cancel: (id) => this.sendFriend("cancel", { playerId: id, name: this.nameOf(id) }),
      remove: (id) => this.sendFriend("remove", { playerId: id, name: this.nameOf(id) }),
      favorite: (id, on) => this.sendFriend("favorite", { playerId: id, name: this.nameOf(id) }, on),
      profile: (t) => this.openProfile(t),
      invite: (t) => host.party.invitePlayer(t),
      join: (t) => host.party.askJoin(t),
      openParty: (t) => this.openParty(t),
      whisper: () => this.whisper,
      blocks: () => this.blocks,
      party: () => host.party.brief(),
      inMyParty: (id) => host.party.isMember(id),
      selfName: () => host.selfName(),
      seen: (t) => this.seen(t),
      peek: (t) => this.peek(t),
    };
    this.interaction = new InteractionPanel(host.host, host.link, text => host.hud.notice(text,"info"), () => host.onDuel?.(), won => host.onDuelResult?.(won), sid => host.shieldOf?.(sid) ?? 0);
    this.menu = new FriendMenu(host.host);
    this.dialogs = new SocialDialogs(host.host, deps);
    this.panel = new FriendsPanel(host.host, deps, this.menu, this.dialogs);
    this.profile = new ProfileWindow(host.host, {
      whisper: () => this.whisper,
      befriend: (p) => this.dialogs.addFriend({ playerId: p.playerId, name: p.name }),
      accept: (p) => this.sendFriend("accept", { playerId: p.playerId, name: p.name }),
      invite: (p) => (p.party ? this.askJoin({ playerId: p.playerId, name: p.name }) : this.askInvite({ playerId: p.playerId, name: p.name, level: p.level })),
      joins: (p) => p.relation !== "self" && !host.party.isMember(p.playerId),
      canInvite: (p) => p.relation !== "self" && p.online === true && !host.party.isMember(p.playerId),
      mapName: (id) => host.mapName(id),
    });
  }

  // ---------- ต่อกับแชตของทีม ค ----------

  /** รายการบล็อกแชต (G11.5) · ไม่ส่ง = แท็บบล็อกบอกว่ายังไม่พร้อม */
  setBlocks(hook: BlockHook | undefined): void {
    this.blocks = hook;
  }

  /** เปิดช่องกระซิบถึงชื่อนี้ · ไม่ส่ง = ปุ่มกระซิบกดไม่ได้ */
  setWhisper(fn: ((who: Who) => void) | undefined): void {
    this.whisper = fn;
  }

  /** (G11.39 G11.31) คำสั่งในเมนูชื่อแชต (ChatControl nameMenuExtras) · ตัวเองไม่มี · ผลจริงมาจากเซิร์ฟเวอร์ */
  chatMenu(target: Who): Array<{ id: ChatNameMenuId; label: string; onPress(): void }> {
    const T = FRIENDS_TH;
    const who: Who = { ...target };
    const seen = this.seen(target);
    const guild = this.host.canGuildInvite?.() === true && !seen.guildName && !this.blocks?.isBlocked(target.playerId);
    return chatNameMenu(this.snap, target.playerId, this.host.selfId(), this.host.party.isMember(target.playerId), seen.inParty, guild).map((id) =>
      id === "profile"
        ? { id, label: T.viewProfile, onPress: () => this.openProfile(who) }
        : id === "add"
          ? { id, label: T.add, onPress: () => this.askAddFriend(who) }
          : id === "join"
            ? { id, label: T.join, onPress: () => this.askJoin(who) }
            : id === "guild"
              ? { id, label: T.guildInvite, onPress: () => this.host.guildInvite?.(who.name) }
              : { id, label: T.invite, onPress: () => this.askInvite(who) },
    );
  }

  /** G11.42: คำสั่งเดียวกับเมนูแชตจากตัวละครที่คลิกจริง */
  openPlayerMenu(target: Who, clientX: number, clientY: number): boolean {
    const items = this.chatMenu(target);
    if (!items.length) return false;
    const w = this.host.host.clientWidth || window.innerWidth;
    const h = this.host.host.clientHeight || window.innerHeight;
    const actions = [...items];
    const extra = (["trade","duel"] as const).map(kind => ({
      id:kind, label:kind==="trade" ? "แลกของ · Lv. "+TRADE_MIN_LEVEL : "ท้าประลอง",
      onPress:()=>this.interaction.invite(kind,target.playerId),
    }));
    const available = this.host.link.sendInteraction && !this.blocks?.isBlocked(target.playerId);
    const rows = available ? [...actions,...extra] : actions;
    const zoom = touchMode() ? 1 : Math.min(1, Math.max(.85,hudLayout(w, h, this.host.hudPercent()).css), (w-16)/172, (h-16)/(60+32*rows.length));
    this.menu.openPlayer(target.name, this.seen(target), rows, clientX, clientY, zoom);
    return true;
  }

  // ---------- จากเซิร์ฟเวอร์ ----------

  onFriends(e: FriendsSnapshot): void {
    this.snap = e;
    this.panel.setData(e, this.busy);
    const shown = this.profile.shown;
    if (shown) {
      const relation = relationFromSnapshot(e, shown);
      if (relation !== shown.relation) this.profile.refresh({ ...shown, relation });
    }
  }

  onFriendResult(r: FriendResult): void {
    const p = this.pending.get(r.requestId);
    const duplicate = !p && this.done.has(r.requestId);
    this.log.push({ at: performance.now(), requestId: r.requestId, action: r.action, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(duplicate ? { duplicate } : {}) });
    if (!p || p.kind !== "friend") return;
    this.finish(r.requestId);
    if (!r.ok) this.host.hud.notice(friendFailText(r.reason), "warn");
    else this.host.hud.notice(friendOutcomeText(r.outcome, r.name ?? p.name), "info");
  }

  onFriendEvent(e: FriendEvent): void {
    this.events.push(e);
    const text = e.kind === "request-in" ? FRIENDS_TH.requestIn(e.name) : FRIENDS_TH.acceptedEvent(e.name);
    this.host.hud.notice(text, "info");
    this.host.hud.addChat?.({ kind: "system", text: `[เพื่อน] ${text}` });
  }

  onProfileResult(r: ProfileResult): void {
    const p = this.pending.get(r.requestId);
    const duplicate = !p && this.done.has(r.requestId);
    this.log.push({ at: performance.now(), requestId: r.requestId, action: "profile", ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(duplicate ? { duplicate } : {}) });
    if (p?.kind === "peek") {
      this.finish(r.requestId);
      if (r.ok && r.profile) this.dialogs.learn(p.target, r.profile);
      return;
    }
    if (!p || p.kind !== "profile") return;
    this.finish(r.requestId);
    if (!this.profile.isWaiting(r.requestId)) return;
    if (r.ok && r.profile) this.profile.show(r.requestId, { ...r.profile, relation: relationFromSnapshot(this.snap, r.profile) });
    else {
      this.profile.close();
      this.host.hud.notice(profileFailText(r.reason), "warn");
    }
  }

  /** ต่อใหม่/ย้ายห้อง: ส่งคำขอที่ยังไม่ได้ผลซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ทำซ้ำ) */
  resend(): void {
    const now = performance.now();
    for (const [requestId, p] of this.pending) {
      p.sentAt = now;
      if (p.kind === "friend") this.host.link.sendFriend?.(p.msg);
      else this.host.link.sendProfile?.({ requestId, ...this.targetFields(p.target) });
    }
  }

  // ---------- จากผู้เล่น (และเมนูชื่อในแชต) ----------

  toggle(): void {
    if (!this.ready()) return;
    this.panel.toggle();
    this.layout(true);
  }

  open(tab?: FriendTab): void {
    if (!this.ready()) return;
    this.panel.open(tab);
    this.layout(true);
  }

  get panelOpen(): boolean {
    return this.panel.isOpen;
  }

  /** หน้าต่างใดของเพื่อนเปิดอยู่ (ฉากใช้กันคลิกทะลุ/ซูมกล้อง) */
  get duel(){return this.interaction.duel}
  get trading(){return this.interaction.trading}
  get anyOpen(): boolean {
    return this.interaction.trading || this.panel.isOpen || this.menu.isOpen || this.dialogs.isOpen || this.profile.isOpen;
  }

  /** ดูโปรไฟล์ (รหัสหรือชื่อ) */
  openProfile(target: { playerId?: string; name: string }): void {
    if (!this.ready()) return;
    for (const p of this.pending.values()) {
      if (p.kind === "profile" && (p.target.playerId ?? p.target.name) === (target.playerId ?? target.name)) return;
    }
    const requestId = this.host.newRequestId();
    if (!this.host.link.sendProfile?.({ requestId, ...this.targetFields(target) })) {
      this.host.hud.notice(FRIENDS_TH.notConnected, "warn");
      return;
    }
    this.pending.set(requestId, { kind: "profile", requestId, target, sentAt: performance.now() });
    this.log.push({ at: performance.now(), requestId, action: "profile" });
    this.profile.loading(requestId, target.name);
    this.layout(true);
  }

  /** กล่องยืนยันส่งคำขอเป็นเพื่อน */
  askAddFriend(target: { playerId?: string; name: string }): void {
    if (!this.ready()) return;
    this.dialogs.addFriend(target);
    this.layout(true);
  }

  /** กล่องยืนยันชวนเข้าปาร์ตี้ (G11.31) */
  askInvite(target: Who): void {
    this.dialogs.invite(target, this.host.party.brief());
    this.layout(true);
  }

  /** (G11.62) กล่องยืนยันขอเข้าร่วมปาร์ตี้ของคนนี้ · เราอยู่กับคนอื่นอยู่แล้ว = บอกให้ออกก่อน */
  askJoin(target: { playerId?: string; name: string }): void {
    if (this.host.party.refuseJoin()) return;
    this.dialogs.join(target);
    this.layout(true);
  }

  /** (G11.62) ปุ่มปาร์ตี้ของคนนี้ */
  private openParty(target: Who): void {
    if (this.seen(target).inParty && !this.host.party.isMember(target.playerId)) this.askJoin(target);
    else this.askInvite(target);
  }

  /** (G11.66) ปิดรายชื่อเพื่อน เมนู กล่องถาม และโปรไฟล์ (ไม่ยกเลิกการแลกของหรือประลอง) */
  closeWindows(): void {
    this.menu.close();
    this.dialogs.close();
    this.profile.close();
    this.panel.close();
  }

  /** Esc: ปิดชั้นบนสุดก่อน · คืน true = ใช้ Esc ไปแล้ว */
  escape(): boolean {
    if (this.menu.isOpen) this.menu.close();
    else if (this.interaction.active && !this.duel) this.interaction.cancel();
    else if (this.dialogs.isOpen) this.dialogs.close();
    else if (this.profile.isOpen) this.profile.close();
    else if (this.panel.isOpen) this.panel.close();
    else return false;
    return true;
  }

  // ---------- ทุกเฟรม ----------

  update(now: number, width: number, height: number): void {
    for (const [id, p] of this.pending) {
      if (now - p.sentAt <= RESULT_TIMEOUT_MS) continue;
      this.finish(id);
      if (p.kind === "profile") {
        if (this.profile.isWaiting(id)) this.profile.close();
        this.host.hud.notice(profileFailText(undefined), "warn");
      } else if (p.kind === "friend") this.host.hud.notice(friendFailText(undefined), "warn");
    }
    if (now - this.lastLayoutAt >= LAYOUT_MS) {
      this.lastLayoutAt = now;
      this.layout(false, width, height);
    }
  }

  destroy(): void {
    this.interaction.destroy();
    this.panel.destroy();
    this.menu.destroy();
    this.dialogs.destroy();
    this.profile.destroy();
  }

  /** ทดสอบ: สิ่งที่ผู้เล่นเห็นตอนนี้ */
  debug() {
    return {
      snapshot: this.snap,
      pending: [...this.pending.entries()].map(([requestId, p]) => ({ requestId, kind: p.kind, ...(p.kind === "friend" ? { action: p.msg.action } : {}) })),
      busy: [...this.busy],
      panelOpen: this.panel.isOpen,
      tab: this.panel.currentTab,
      menuOpen: this.menu.isOpen,
      dialog: this.dialogs.kind ?? null,
      profile: this.profile.isOpen ? (this.profile.shown ?? "loading") : null,
      blocksReady: !!this.blocks,
      whisperReady: !!this.whisper,
      log: [...this.log],
      events: [...this.events],
    };
  }

  // ---------- ภายใน ----------

  private ready(): boolean {
    if (this.host.link.sendFriend && this.host.link.sendProfile) return true;
    this.host.hud.notice(FRIENDS_TH.needServer, "info");
    return false;
  }

  /** (G11.61) หน้าตาที่เครื่องนี้รู้แล้ว: คนในแมพ → ปาร์ตี้ → รายชื่อเพื่อนและคำขอ · playerId = "" คือตัวเรา */
  private seen(target: { playerId?: string; name: string }): Seen {
    const id = target.playerId === "" ? this.host.selfId() : target.playerId;
    const name = target.name.trim().toLocaleLowerCase("en");
    const match = (p: { playerId: string; name: string }) => (id ? p.playerId === id : p.name.toLocaleLowerCase("en") === name);
    const s = this.snap;
    const found = this.host.inRoom(match) ?? this.host.party.seen(match) ?? s?.friends.find(match) ?? s?.incoming.find(match) ?? s?.outgoing.find(match);
    const friend = s?.friends.find(match);
    const here = this.host.inRoom(match);
    const inParty = here?.inParty ?? (friend ? friend.inParty === true : undefined);
    const party = { ...(inParty === undefined ? {} : { inParty }), ...(here?.guildName === undefined ? {} : { guildName: here.guildName }) };
    return found ? { ...party, ...(found.avatar ? { avatar: found.avatar } : {}), ...(found.level ? { level: found.level } : {}) } : {};
  }

  /** (G11.61) ยังไม่รู้หน้าตา: ถามโปรไฟล์เงียบ ๆ · ไม่ได้คำตอบ = คงเงาคนไว้ ไม่ขึ้นข้อความ */
  private peek(target: { playerId?: string; name: string }): void {
    const requestId = this.host.newRequestId();
    if (!this.host.link.sendProfile?.({ requestId, ...this.targetFields(target) })) return;
    this.pending.set(requestId, { kind: "peek", requestId, target, sentAt: performance.now() });
  }

  private targetFields(t: { playerId?: string; name: string }): { targetId: string } | { targetName: string } {
    return t.playerId ? { targetId: t.playerId } : { targetName: t.name };
  }

  private nameOf(playerId: string): string {
    const s = this.snap;
    return (
      s?.friends.find((f) => f.playerId === playerId)?.name ??
      s?.incoming.find((r) => r.playerId === playerId)?.name ??
      s?.outgoing.find((r) => r.playerId === playerId)?.name ??
      ""
    );
  }

  private sendFriend(action: FriendAction, target: { playerId?: string; name: string }, on?: boolean): void {
    const link = this.host.link;
    if (!link.sendFriend) {
      this.host.hud.notice(FRIENDS_TH.needServer, "info");
      return;
    }
    const key = target.playerId ?? `name:${target.name.trim().toLocaleLowerCase("en")}`;
    // คนเดียวกันมีคำขอค้าง = ไม่ส่งซ้อน (ดับเบิลคลิก)
    if (this.busy.has(key)) return;
    const requestId = this.host.newRequestId();
    const msg: FriendMessage = { requestId, action, ...this.targetFields(target), ...(on !== undefined ? { on } : {}) };
    if (!link.sendFriend(msg)) {
      this.host.hud.notice(FRIENDS_TH.notConnected, "warn");
      return;
    }
    this.pending.set(requestId, { kind: "friend", msg, name: target.name, sentAt: performance.now() });
    this.busy.add(key);
    this.log.push({ at: performance.now(), requestId, action });
    this.panel.setData(this.snap, this.busy);
  }

  private finish(requestId: string): void {
    const p = this.pending.get(requestId);
    this.pending.delete(requestId);
    this.done.add(requestId);
    if (this.done.size > 256) this.done.delete(this.done.values().next().value!);
    if (p?.kind === "friend") {
      this.busy.delete(p.msg.targetId ?? `name:${String(p.msg.targetName ?? "").trim().toLocaleLowerCase("en")}`);
      this.panel.setData(this.snap, this.busy);
    }
  }

  private layout(force: boolean, width?: number, height?: number): void {
    const w = width ?? (this.host.host.clientWidth || window.innerWidth);
    const h = height ?? (this.host.host.clientHeight || window.innerHeight);
    const css = hudLayout(w, h, this.host.hudPercent()).css;
    const place = friendsPanelPlace(w, h, css);
    this.panel.place(place.right, place.top, place.zoom);
    this.dialogs.setZoom(css, w, h);
    this.profile.setZoom(css, w, h);
    if (!force) this.panel.setData(this.snap, this.busy);
  }
}
