// ปาร์ตี้ฝั่งเครื่องผู้เล่น (G11.2 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ส่งคำขอ C2S.party* ครั้งละคำขอต่อชนิด (requestId เดิมส่งซ้ำได้หลังต่อใหม่ เซิร์ฟเวอร์ไม่ทำซ้ำ) · ผลซ้ำของรหัสเดิมไม่แจ้งซ้ำ
// สถานะปาร์ตี้มาจาก S2C.party ทั้งก้อนเสมอ ไม่เดาผลเอง · ย้ายแมพแล้วปาร์ตี้ยังอยู่ (เซิร์ฟเวอร์ส่งก้อนล่าสุดให้ที่นั่งใหม่)
// ติดตามสมาชิก: เซิร์ฟเวอร์จำว่าใครติดตามใคร (โชว์ป้ายให้เพื่อน) เครื่องเราเดินตามเองด้วยระบบเดินตามคลิก (เซิร์ฟเวอร์ตรวจการเดินตามปกติ)
//   ขยับเอง (WASD คลิกขวา) = หยุดติดตาม · เป้าหมายไปพื้นที่อื่น = หยุดเอง (ติดตามข้ามพื้นที่รอตัดสิน G11.10)
import type { PartyAction, PartyEvent, PartyInviteView, PartyInvitesEvent, PartyListEvent, PartyListing, PartyListRow, PartyResult, PartySnapshot, PartyView } from "@upclass/shared";
import { PARTY, partyBonus, type PartyExpMode, type PartyLootMode } from "@upclass/shared/data/party.ts";
import { setPartyCarry } from "../logic/bag-room.ts";
import { expModeName, lootModeName, memberActions, memberRows, PARTY_TH, partyEventText, partyFailText, seatsTaken, type MemberRow, type Vec } from "../logic/party.ts";
import { onlineCount, withShare } from "../logic/party-bonus.ts";
import { FRIENDS_TH } from "../logic/friends.ts";
import type { GameLink } from "../net/link.ts";
import { FollowBanner, InviteCard, MemberMenu, PartyFrame, PartyWindow } from "../ui/party-ui.ts";
import type { HudView } from "../view/renderer.ts";

export interface PartyHost {
  readonly link: GameLink;
  readonly hud: HudView;
  /** (G11.118) ความจุกระเป๋าเปลี่ยน: วาดกระเป๋าใหม่ */
  refreshBag?(): void;
  /** แม่ของหน้าต่าง DOM (กล่องของ canvas) */
  readonly host: HTMLElement;
  newRequestId(): string;
  /** รหัสผู้เล่นของเรา (PlayerView.id) */
  selfId(): string | undefined;
  mapId(): string;
  serverNow(): number;
  selfPos(): Vec | undefined;
  /** ตำแหน่งของผู้เล่นคนนี้ในห้องเรา (จากสถานะห้อง) */
  posOf(playerId: string): Vec | undefined;
  mapName(mapId: string): string;
  selfLevel?(): number | undefined;
  /** ขนาด HUD ที่ผู้เล่นเลือก (75–110) */
  hudPercent(): number;
  /** (G11.16) ดูโปรไฟล์สมาชิกจากเมนู · ไม่มี = ไม่มีปุ่ม */
  profile?(target: { playerId: string; name: string }): void;
  /** (G11.19) ปุ่มรายชื่อเพื่อนท้ายหน้าต่างปาร์ตี้ · ไม่มี = ไม่มีปุ่ม */
  friends?(): void;
  /** (G11.62) เปิดกล่องขอเข้าร่วมปาร์ตี้ของคนนี้ */
  askJoin?(target: { playerId?: string; name: string }): void;
}

/** รอผลนานสุดก่อนเลิกรอ (ข้อความหาย) */
const RESULT_TIMEOUT_MS = 8000;
/** อัปเดตกรอบ HUD ไม่ถี่กว่านี้ */
const FRAME_MS = 100;
/** เป้าหมายไม่อยู่ในพื้นที่นานเท่านี้ หยุดติดตามเอง (เดินทางผ่านประตูสั้น ๆ ไม่นับ) */
const FOLLOW_LOST_MS = PARTY.travelGraceMs;

interface Pending {
  action: PartyAction;
  body: Record<string, unknown>;
  sentAt: number;
}

export class PartyControl {
  private view: PartyView | null = null;
  private invites: PartyInviteView[] = [];
  /** (G11.116) ปาร์ตี้ที่เปิดรับ ตามคำตอบล่าสุด · ขอไปเมื่อไร */
  private openParties: PartyListRow[] = [];
  private browsedAt = -Infinity;
  private rows: MemberRow[] = [];
  private readonly pending = new Map<string, Pending>();
  private readonly done = new Set<string>();
  private readonly window: PartyWindow;
  private readonly frame: PartyFrame;
  private readonly menu: MemberMenu;
  private readonly inviteCard: InviteCard;
  private readonly banner: FollowBanner;
  private lastFrameAt = -Infinity;
  private followLostAt: number | undefined;
  /** ทดสอบ (window.__upclass.party) */
  readonly log: Array<{ at: number; requestId: string; action: PartyAction; ok?: boolean; reason?: string; duplicate?: boolean }> = [];
  readonly events: PartyEvent[] = [];

  constructor(private readonly host: PartyHost) {
    const deps = {
      create: () => this.send("create", {}),
      invite: (name: string) => this.send("invite", { targetName: name }),
      leave: () => this.send("leave", {}),
      kick: (id: string) => this.send("kick", { targetId: id }),
      lead: (id: string) => this.send("lead", { targetId: id }),
      follow: (id: string | null) => this.send("follow", { targetId: id }),
      setRules: (exp: PartyExpMode, loot: PartyLootMode, version: number) => this.send("rules", { exp, loot, rulesVersion: version }),
      answer: (inviteId: string, accept: boolean, rulesVersion: number) => this.send("answer", { inviteId, accept, rulesVersion }),
      mapName: (id: string) => host.mapName(id),
      selfLevel: () => host.selfLevel?.(),
      join: (row: PartyListRow) => this.send("ask", { partyId: row.partyId, targetName: row.leaderName }),
      setListing: (listing: PartyListing) => this.send("listing", { listing }),
      ...(host.profile ? { profile: (row: MemberRow) => host.profile?.({ playerId: row.playerId, name: row.name }) } : {}),
      ...(host.friends ? { friends: () => host.friends?.() } : {}),
    };
    this.window = new PartyWindow(host.host, deps);
    this.inviteCard = new InviteCard(host.host, deps);
    this.menu = new MemberMenu(host.host, {
      follow: deps.follow,
      ...(deps.profile ? { profile: deps.profile } : {}),
      // เมนูจากกรอบ HUD: ยืนยันในหน้าต่างปาร์ตี้ (กล่องยืนยันเดียวกับในหน้าต่าง)
      lead: (row) => this.openWindowFor((w) => w.askLead(row)),
      kick: (row) => this.openWindowFor((w) => w.askKick(row)),
    });
    this.frame = new PartyFrame(host.host, (row, anchor) => {
      if (!this.view) return;
      this.menu.open(row, memberActions(this.view, host.selfId(), row), anchor);
    });
    this.banner = new FollowBanner(host.host, () => this.stopFollow());
  }

  /** (G11.61) หน้าตาของสมาชิกคนนี้ (จาก S2C.party) */
  seen(match: (p: { playerId: string; name: string }) => boolean): { avatar?: string; level: number } | undefined {
    return this.view?.members.find(match);
  }

  // ---------- จากเซิร์ฟเวอร์ ----------

  onSnapshot(e: PartySnapshot): void {
    this.view = e.party ?? null;
    // (G11.118) ครบ 4 คน: กระเป๋าจุเพิ่ม ทุกหน้าต่างอ่านความจุจาก bag-room.ts
    if (setPartyCarry(partyBonus(this.view?.members.filter((m) => m.online).length ?? 0).carryPct)) this.host.refreshBag?.();
    this.host.hud.setPartyBuff?.(onlineCount(this.view));
    if (!this.view) this.menu.close();
    this.refresh(true);
  }

  onInvites(e: PartyInvitesEvent): void {
    this.invites = [...(e.invites ?? [])];
  }

  onList(e: PartyListEvent): void {
    this.openParties = e.parties ?? [];
    this.window.setOpenParties(this.openParties);
  }

  onResult(r: PartyResult): void {
    const p = this.pending.get(r.requestId);
    const duplicate = !p && this.done.has(r.requestId);
    this.log.push({ at: performance.now(), requestId: r.requestId, action: r.action, ok: r.ok, ...(r.reason ? { reason: r.reason } : {}), ...(duplicate ? { duplicate } : {}) });
    if (!p) return;
    this.pending.delete(r.requestId);
    this.remember(r.requestId);
    if (r.action === "ask") this.browsedAt = -Infinity;
    if (!r.ok) {
      // (G11.62) ชวนคนที่มีปาร์ตี้แล้ว (จอนี้เพิ่งรู้จากเซิร์ฟเวอร์) = ถามว่าจะขอเข้าร่วมแทนไหม
      if (r.action === "invite" && r.reason === "target-in-party" && this.host.askJoin && !this.crowded()) {
        this.host.askJoin({ ...(p.body.targetId ? { playerId: String(p.body.targetId) } : {}), name: String(p.body.targetName ?? "") });
        return;
      }
      this.host.hud.notice(r.action === "ask" && r.reason === "in-party" ? PARTY_TH.askBusy : r.action === "ask" && r.reason === "full" ? FRIENDS_TH.joinFull : partyFailText(r.reason), "warn");
      return;
    }
    if (r.action === "invite") this.host.hud.notice(`ส่งคำเชิญถึง ${String(p.body.targetName ?? "")} แล้ว`, "info");
    // เข้าได้เลย = S2C.partyEvent "joined" บอกแล้ว
    else if (r.action === "ask" && !r.joined) {
      this.host.hud.notice(PARTY_TH.askSent(String(p.body.targetName ?? "")), "info");
      this.onList({ parties: this.openParties.map((o) => (o.partyId === p.body.partyId ? { ...o, asked: true } : o)) });
    }
    else if (r.action === "listing") this.host.hud.notice(PARTY_TH.listingSet[p.body.listing as PartyListing], "info");
    else if (r.action === "create") this.host.hud.notice("ตั้งปาร์ตี้แล้ว", "info");
    else if (r.action === "rules") this.host.hud.notice("ใช้กติกาใหม่แล้ว", "info");
    this.refresh(true);
  }

  onEvent(e: PartyEvent): void {
    this.events.push(e);
    const text = partyEventText(e);
    if (!text) return;
    this.host.hud.addChat?.({ kind: "system", text: `[ปาร์ตี้] ${text}` });
    if (e.you || e.kind === "joined" || e.kind.startsWith("ask-")) this.host.hud.notice(text, "info");
  }

  /** ต่อใหม่/ย้ายห้อง: ส่งคำขอที่ยังไม่ได้ผลซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ทำซ้ำ) */
  resend(): void {
    const now = performance.now();
    for (const [requestId, p] of this.pending) {
      p.sentAt = now;
      this.host.link.sendParty?.(p.action, { requestId, ...p.body });
    }
  }

  // ---------- จากผู้เล่น ----------

  toggleWindow(): void {
    if (!this.host.link.sendParty) {
      this.host.hud.notice(PARTY_TH.needServer, "info");
      return;
    }
    this.window.toggle();
    if (this.window.isOpen) this.refresh(true);
  }

  /** (G11.66) ปิดหน้าต่างปาร์ตี้และเมนูสมาชิก */
  closeWindow(): void {
    this.menu.close();
    this.window.close();
  }

  get windowOpen(): boolean {
    return this.window.isOpen || this.menu.isOpen;
  }

  /** Esc: ปิดเมนูสมาชิก/หน้าต่างปาร์ตี้ก่อน · คืน true = ใช้ Esc ไปแล้ว */
  escape(): boolean {
    if (this.menu.isOpen) {
      this.menu.close();
      return true;
    }
    return this.window.escape();
  }

  /** ผู้เล่นขยับเอง (WASD คลิกขวา): หยุดติดตาม */
  ownMove(): void {
    if (this.followingId()) this.stopFollow();
  }

  /** (G12.49) กลับมาหลังอัปเดต: ติดตามคนเดิมต่อเมื่อเขาอยู่ในแมพแล้ว */
  followAgain(id: string): void {
    if (this.followingId() || !this.isMember(id) || !this.host.posOf(id) || this.busyWith("follow")) return;
    this.send("follow", { targetId: id });
  }

  stopFollow(): void {
    if (!this.followingId() || this.busyWith("follow")) return;
    this.send("follow", { targetId: null });
  }

  /**
   * (G11.31) ชวนเข้าปาร์ตี้จากชื่อ (เมนูชื่อในแชตของทีม ค รายชื่อเพื่อน โปรไฟล์) · มีรหัส = ชวนด้วยรหัส (ชื่อซ้ำไม่สับสน)
   * ยังไม่มีปาร์ตี้ = เซิร์ฟเวอร์ตั้งให้พร้อมเชิญ (กติกาเดียวกับช่องเชิญในหน้าต่าง)
   */
  invitePlayer(target: { playerId?: string; name: string }): void {
    this.send("invite", target.playerId ? { targetId: target.playerId, targetName: target.name } : { targetName: target.name });
  }

  /** (G11.62) ขอเข้าร่วมปาร์ตี้ของคนนี้ · หัวหน้าปาร์ตี้เขาเป็นคนรับ */
  askJoin(target: { playerId?: string; name: string }): void {
    this.send("ask", target.playerId ? { targetId: target.playerId, targetName: target.name } : { targetName: target.name });
  }

  /** (G11.62) เราอยู่ปาร์ตี้กับคนอื่นอยู่: บอกให้ออกก่อน · คืน true = ขอเข้าร่วมไม่ได้ */
  refuseJoin(): boolean {
    if (!this.crowded()) return false;
    this.host.hud.notice(PARTY_TH.askBusy, "warn");
    return true;
  }

  private crowded(): boolean {
    return (this.view?.members.length ?? 0) > 1;
  }

  /** สรุปปาร์ตี้สำหรับกล่องยืนยันเชิญ · ไม่มีปาร์ตี้ = null */
  brief(): { size: number; max: number; exp: string; loot: string } | null {
    const v = this.view;
    if (!v) return null;
    return { size: seatsTaken(v), max: v.max, exp: `EXP: ${expModeName(v.rules.exp)}`, loot: `ไอเทม: ${lootModeName(v.rules.loot)}` };
  }

  /** คนนี้อยู่ในปาร์ตี้เราแล้ว */
  isMember(playerId: string): boolean {
    return this.view?.members.some((m) => m.playerId === playerId) ?? false;
  }

  member(playerId: string) {
    return this.view?.members.find((m) => m.playerId === playerId);
  }

  /** รหัสปาร์ตี้ของเราตอนนี้ (ไม่มี = undefined) */
  partyId(): string | undefined {
    return this.view?.partyId || undefined;
  }

  /** รหัสคนที่เรากำลังติดตาม (ตามเซิร์ฟเวอร์) */
  followingId(): string | undefined {
    const me = this.view?.members.find((m) => m.playerId === this.host.selfId());
    return me?.following || undefined;
  }

  /** ตำแหน่งที่ต้องเดินตามตอนนี้ · undefined = ไม่ได้ติดตาม หรือเป้าหมายไม่อยู่ในพื้นที่นี้ */
  followPos(): Vec | undefined {
    const id = this.followingId();
    return id ? this.host.posOf(id) : undefined;
  }

  // ---------- ทุกเฟรม ----------

  update(now: number, width: number, height: number): void {
    // คำขอที่ไม่ได้ผลนานเกิน: เลิกรอ (ปุ่มกดได้อีก) ไม่บอกว่าสำเร็จ
    for (const [id, p] of this.pending) {
      if (now - p.sentAt > RESULT_TIMEOUT_MS) {
        this.pending.delete(id);
        this.host.hud.notice(partyFailText(undefined), "warn");
      }
    }
    this.inviteCard.update(this.invites, this.host.serverNow(), this.busyWith("answer"));
    this.watchFollow(now);
    this.browse(now);
    if (now - this.lastFrameAt >= FRAME_MS) {
      this.lastFrameAt = now;
      this.refresh(false, width, height);
    }
  }

  destroy(): void {
    this.window.destroy();
    this.frame.destroy();
    this.menu.destroy();
    this.inviteCard.destroy();
    this.banner.destroy();
  }

  /** ทดสอบ: สิ่งที่ผู้เล่นเห็นตอนนี้ */
  debug() {
    return {
      view: this.view,
      invites: this.invites,
      rows: this.rows,
      openParties: this.openParties,
      pending: [...this.pending.entries()].map(([requestId, p]) => ({ requestId, action: p.action })),
      windowOpen: this.window.isOpen,
      menuOpen: this.menu.isOpen,
      following: this.followingId() ?? null,
      frame: this.frame.box() ?? null,
      log: [...this.log],
      events: [...this.events],
    };
  }

  // ---------- ภายใน ----------

  private get busy(): boolean {
    return this.pending.size > 0;
  }

  private busyWith(action: PartyAction): boolean {
    for (const p of this.pending.values()) if (p.action === action) return true;
    return false;
  }

  private send(action: PartyAction, body: Record<string, unknown>): void {
    const link = this.host.link;
    if (!link.sendParty) {
      this.host.hud.notice(PARTY_TH.needServer, "info");
      return;
    }
    // คำขอชนิดเดียวกันค้างอยู่ = ไม่ส่งซ้อน (ดับเบิลคลิก)
    if (this.busyWith(action)) return;
    const requestId = this.host.newRequestId();
    if (!link.sendParty(action, { requestId, ...body })) {
      this.host.hud.notice("ยังไม่ได้เชื่อมต่อ ลองอีกครั้ง", "warn");
      return;
    }
    this.pending.set(requestId, { action, body, sentAt: performance.now() });
    this.log.push({ at: performance.now(), requestId, action });
    this.refresh(true);
  }

  /** (G11.116) หน้าค้นหาเปิดอยู่: ขอรายชื่อใหม่เป็นระยะ · ปิดหรือมีปาร์ตี้แล้ว = ไม่ขอ */
  private browse(now: number): void {
    if (!this.window.isOpen || this.view) this.browsedAt = -Infinity;
    else if (now - this.browsedAt >= PARTY.browseMs) {
      this.browsedAt = now;
      this.host.link.browseParties?.();
    }
  }

  private remember(requestId: string): void {
    this.done.add(requestId);
    if (this.done.size > 256) this.done.delete(this.done.values().next().value!);
  }

  private openWindowFor(then: (w: PartyWindow) => void): void {
    if (!this.window.isOpen) this.window.open();
    this.window.setData(this.view, this.rows, this.host.selfId(), this.host.mapId(), this.busy);
    then(this.window);
  }

  private watchFollow(now: number): void {
    const id = this.followingId();
    const target = id ? this.view?.members.find((m) => m.playerId === id) : undefined;
    this.banner.set(target?.name, this.bannerTop());
    if (!id) {
      this.followLostAt = undefined;
      return;
    }
    if (this.followPos()) {
      this.followLostAt = undefined;
      return;
    }
    this.followLostAt ??= now;
    if (now - this.followLostAt > FOLLOW_LOST_MS) {
      this.followLostAt = undefined;
      this.host.hud.notice(`${PARTY_TH.followStop}: ${target?.name ?? ""} ไม่อยู่ในพื้นที่นี้`, "info");
      this.stopFollow();
    }
  }

  private bannerTop(): number {
    const h = this.host.host.clientHeight || window.innerHeight;
    return Math.round(h * 0.16);
  }

  private refresh(force: boolean, width?: number, height?: number): void {
    const host = this.host;
    const selfId = host.selfId();
    this.rows = this.view
      ? memberRows(this.view, {
          selfId,
          mapId: host.mapId(),
          serverNow: host.serverNow(),
          selfPos: host.selfPos(),
          posOf: (id) => host.posOf(id),
          mapName: (id) => host.mapName(id),
        })
      : [];
    if (this.view) this.rows = withShare(this.rows, this.view, host.selfPos(), (id) => host.posOf(id));
    const w = width ?? host.host.clientWidth;
    const h = height ?? host.host.clientHeight;
    this.frame.update(this.view, this.rows, w, h, host.hudPercent());
    if (force || this.window.isOpen) this.window.setData(this.view, this.rows, selfId, host.mapId(), this.busy);
    if (this.window.isOpen) this.window.fit();
  }
}
