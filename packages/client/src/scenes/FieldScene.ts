// ฉากทุ่งล่า · ฐานจากหัวหน้า ลูกทีม ค เป็นเจ้าของต่อ
// ฉากนี้รวมตรรกะฝั่งผู้เล่น: อ่านสถานะจากเซิร์ฟเวอร์ รับปุ่ม ส่งคำขอ และสั่งตัววาดผ่าน interface ใน src/view/
// ฉากไม่สร้างรูปทรงเอง (ยกเว้นจุดที่กล้องตามซึ่งมองไม่เห็น) Codex จึงเปลี่ยนภาพได้โดยไม่แตะไฟล์นี้
//
// กติกาที่ฉากรักษาไว้:
// - ผลทุกอย่าง (ดาเมจ HP EXP ของ) มาจากเซิร์ฟเวอร์ ฉากเล่นภาพรอยฟันไปก่อนได้เท่านั้น
// - เลขดาเมจขึ้นครั้งเดียวต่อ (actionId, hitIndex, targetId)
// - ทุกภาพผูกกับรหัสในสถานะ และสร้างใหม่จากสถานะทุกเฟรม จึงไม่วาดซ้ำแม้ต่อใหม่
import Phaser from "phaser";
import {
  FIRST_MAP,
  PICKUP_RANGE,
  SERVER_TICK_MS,
  type ActionEvent,
  type AttackKind,
  type AttackMessage,
  type HitEvent,
  type InventorySnapshot,
  type ItemStack,
  type PickupResult,
  type PlayerView,
  type RejectedEvent,
  type RewardEvent,
} from "@upclass/shared";
import { TUNING, type MoveTuning } from "../config/tuning.ts";
import { hitKey, rewardKey, SeenOnce } from "../logic/dedupe.ts";
import { inputVector, InputSender, type Vec2 } from "../logic/input.ts";
import { SnapshotBuffer } from "../logic/interpolation.ts";
import { LocalPredictor } from "../logic/prediction.ts";
import { createRequestIdFactory, PendingRequests } from "../logic/requests.ts";
import { ServerClock, telegraphProgress } from "../logic/server-clock.ts";
import { aimAngle, pickNearestDrop, pickNearestTarget, type TargetCandidate } from "../logic/targeting.ts";
import { formatSeconds, itemName, rejectText, TH, type LinkStatus } from "../logic/text-th.ts";
import { cooldownLeft, dropClaim } from "../logic/world-rules.ts";
import type { FieldStateLike, GameLink } from "../net/link.ts";
import type {
  DropSprite,
  HudView,
  MonsterSprite,
  PlayerSprite,
  RendererFactory,
  TelegraphHandle,
  WorldRenderer,
} from "../view/renderer.ts";

export interface FieldSceneDeps {
  link: GameLink;
  createRenderer: RendererFactory;
}

type KeyName = "W" | "A" | "S" | "D" | "Q" | "F" | "F9";

interface Remote<S> {
  sprite: S;
  buffer: SnapshotBuffer;
  lastX: number;
  lastY: number;
  /** ตำแหน่งที่วาดเฟรมนี้ */
  rx: number;
  ry: number;
}

interface LiveTelegraph {
  handle: TelegraphHandle;
  startedAt: number;
  resolvesAt: number;
  /** ลบทิ้งแน่ ๆ เมื่อเลยเวลานี้ (เวลาเครื่องเรา) กันค้างถ้านาฬิกาเพี้ยน */
  dieAtLocal: number;
}

interface PendingAttack {
  kind: AttackKind;
}

interface PendingPickup {
  dropId: string;
  itemTypeId: string;
  qty: number;
}

/** บันทึกการโดนที่ได้จากเซิร์ฟเวอร์ ใช้เทียบกับตัวเลขบนจอ (เกณฑ์ข้อ 2) */
export interface HitLogEntry {
  receivedAt: number;
  actionId: string;
  hitIndex: number;
  targetId: string;
  damage: number;
  critical: boolean;
  hpAfter: number;
  killed: boolean;
  shown: boolean;
}

const HIT_LOG_MAX = 300;
/** คลิกที่ยังติดคูลดาวน์ จำไว้ใช้ทันทีที่คูลดาวน์หมดภายในเวลานี้ */
const CLICK_BUFFER_MS = 250;

export class FieldScene extends Phaser.Scene {
  private readonly link: GameLink;
  private readonly createRenderer: RendererFactory;
  private world!: WorldRenderer;
  private hud!: HudView;
  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private followProxy!: Phaser.GameObjects.Zone;

  private readonly clock = new ServerClock();
  private readonly moves = new InputSender();
  private readonly predictor = new LocalPredictor({
    speed: TUNING.walkSpeed,
    bounds: { width: FIRST_MAP.width, height: FIRST_MAP.height },
    ...TUNING.prediction,
  });
  private self: { key: string; sprite: PlayerSprite } | undefined;
  private selfFacing = 0;
  private facingLockedUntil = 0;
  private lastReconcileTime = Number.NaN;
  private lastSelfX = Number.NaN;
  private lastSelfY = Number.NaN;

  private readonly others = new Map<string, Remote<PlayerSprite>>();
  private readonly monsters = new Map<string, Remote<MonsterSprite>>();
  private readonly drops = new Map<string, DropSprite>();
  private readonly telegraphs = new Map<string, LiveTelegraph>();
  private readonly seenKeys = new Set<string>();
  private targetedId: string | undefined;
  private pickupCandidate: string | undefined;

  private readonly hitsSeen = new SeenOnce();
  private readonly actionsSeen = new SeenOnce();
  private readonly rewardsSeen = new SeenOnce(512);
  private readonly pendingAttacks = new PendingRequests<PendingAttack>();
  private readonly pendingPickups = new PendingRequests<PendingPickup>();
  private readonly newRequestId = createRequestIdFactory();
  private readonly bag = new Map<string, ItemStack>();
  /** ของที่เพิ่งเก็บสำเร็จ แต่สถานะยังไม่ทันลบออกจากพื้น ไม่ขอเก็บซ้ำ (dropId → หมดอายุเมื่อ) */
  private readonly claimedDrops = new Map<string, number>();
  private lastBasicAt = Number.NEGATIVE_INFINITY;
  private lastSkillAt = Number.NEGATIVE_INFINITY;
  private basicQueuedAt = Number.NEGATIVE_INFINITY;
  private lastPerfAt = 0;
  private wasDisconnected = false;
  private readonly unsubscribe: Array<() => void> = [];

  /** ใช้ตรวจเกณฑ์ข้อ 2 และ 9 ผ่านหน้าต่าง DevTools */
  readonly hitLog: HitLogEntry[] = [];
  duplicateHitsIgnored = 0;

  constructor(deps: FieldSceneDeps) {
    super("field");
    this.link = deps.link;
    this.createRenderer = deps.createRenderer;
  }

  create(): void {
    const r = this.createRenderer(this);
    this.world = r.world;
    this.hud = r.hud;
    this.world.createGround(FIRST_MAP.width, FIRST_MAP.height);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, FIRST_MAP.width, FIRST_MAP.height);
    this.followProxy = this.add.zone(FIRST_MAP.width / 2, FIRST_MAP.height / 2, 1, 1);
    cam.startFollow(this.followProxy, false, 0.25, 0.25);

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,Q,F,F9") as Record<KeyName, Phaser.Input.Keyboard.Key>;
    this.input.mouse?.disableContextMenu();
    // จำการคลิกไว้จากเหตุการณ์ ไม่ใช่แค่ดูปุ่มตอนวาดเฟรม: คลิกเร็ว ๆ ที่กดและปล่อยระหว่างสองเฟรมจะได้ไม่หาย
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (p.leftButtonDown()) this.basicQueuedAt = performance.now();
    });

    this.hud.setHelp(this.link.isFake ? `${TH.help}\n${TH.helpFake}` : TH.help);
    this.onStatus(this.link.status);

    const l = this.link;
    this.unsubscribe.push(
      l.on("status", (s, detail) => this.onStatus(s, detail)),
      l.on("reconnected", () => this.onReconnected()),
      l.on("roomChanged", () => this.onRoomChanged()),
      l.on("action", (e) => this.onAction(e)),
      l.on("hit", (e) => this.onHit(e)),
      l.on("reward", (e) => this.onReward(e)),
      l.on("pickupResult", (e) => this.onPickupResult(e)),
      l.on("inventory", (e) => this.onInventory(e)),
      l.on("rejected", (e) => this.onRejected(e)),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.unsubscribe.splice(0).forEach((u) => u()));

    if (import.meta.env.DEV) this.exposeDebug();
    this.link.start();
  }

  override update(_time: number, delta: number): void {
    const now = performance.now();
    const state = this.link.state;
    const connected = this.link.status === "connected";
    if (state) this.clock.observe(state.serverTime, now);
    // ค่าที่ประมาณได้ช้ากว่าความจริงราวเวลาเดินทางขาเดียว จึงบวกครึ่งรอบไปกลับ
    const serverNow = this.clock.now(now) + this.link.rttMs() / 2;

    if (state) {
      this.syncPlayers(state, now, delta, connected);
      this.syncMonsters(state, now);
      this.syncDrops(state, serverNow);
    }
    this.updateTelegraphs(serverNow, now);
    this.handleCombatInput(now, connected);
    this.expirePending(now);
    this.updateHud(now, state);
    this.hud.update(now, this.scale.width, this.scale.height);

    if (import.meta.env.DEV && Phaser.Input.Keyboard.JustDown(this.keys.F9)) this.link.debugDrop();
  }

  // ---------- สถานะจากเซิร์ฟเวอร์ → ภาพ ----------

  private syncPlayers(state: FieldStateLike, now: number, delta: number, connected: boolean): void {
    const sid = this.link.sessionId;
    const mine = sid ? state.players.get(sid) : undefined;
    const myId = mine?.id || undefined;

    const seen = this.seenKeys;
    seen.clear();
    state.players.forEach((p, key) => {
      if (key === sid) return;
      // ตัวละครเดียวกับเราที่ค้างจากการเชื่อมต่อเก่า ไม่วาดซ้ำ
      if (myId !== undefined && p.id === myId) return;
      seen.add(key);
      let r = this.others.get(key);
      if (!r) {
        r = this.newRemote(this.world.createPlayer({ id: key, isSelf: false }), p.x, p.y, now);
        this.others.set(key, r);
      } else {
        this.feedRemote(r, p.x, p.y, now);
      }
      this.placeRemote(r, now);
      r.sprite.setPosition(r.rx, r.ry);
      r.sprite.setFacing(p.facing);
      r.sprite.setHp(p.hp, p.maxHp);
      r.sprite.setLabel(p.name, p.level);
      r.sprite.setDisconnected(p.disconnected);
    });
    for (const [key, r] of this.others) {
      if (!seen.has(key)) {
        r.sprite.destroy();
        this.others.delete(key);
      }
    }

    if (!mine) {
      if (this.self) {
        this.self.sprite.destroy();
        this.self = undefined;
        this.predictor.stop();
      }
      return;
    }
    if (!this.self || this.self.key !== sid) {
      this.self?.sprite.destroy();
      this.self = { key: sid, sprite: this.world.createPlayer({ id: sid, isSelf: true }) };
      this.predictor.reset(mine.x, mine.y, now);
      this.cameras.main.centerOn(mine.x, mine.y);
      this.followProxy.setPosition(mine.x, mine.y);
    }
    if (!this.predictor.isStarted) this.predictor.reset(mine.x, mine.y, now);

    const dir = connected
      ? inputVector({ up: this.keys.W.isDown, down: this.keys.S.isDown, left: this.keys.A.isDown, right: this.keys.D.isDown })
      : { x: 0, y: 0 };
    if (connected) {
      const msg = this.moves.next(dir);
      if (msg) this.link.sendInput(msg);
    }
    this.predictor.step(dir, delta, now);

    // ทุกครั้งที่ได้สถานะชุดใหม่ เทียบตำแหน่งของเรากับที่เซิร์ฟเวอร์ยืนยัน
    if (state.serverTime !== this.lastReconcileTime || mine.x !== this.lastSelfX || mine.y !== this.lastSelfY) {
      this.lastReconcileTime = state.serverTime;
      this.lastSelfX = mine.x;
      this.lastSelfY = mine.y;
      this.predictor.reconcile(mine.x, mine.y, now, this.link.rttMs() + SERVER_TICK_MS);
    }

    if ((dir.x !== 0 || dir.y !== 0) && now >= this.facingLockedUntil) this.selfFacing = Math.atan2(dir.y, dir.x);
    const s = this.self.sprite;
    s.setPosition(this.predictor.x, this.predictor.y);
    s.setFacing(this.selfFacing);
    s.setHp(mine.hp, mine.maxHp);
    s.setLabel(mine.name, mine.level);
    s.setDisconnected(false);
    this.followProxy.setPosition(this.predictor.x, this.predictor.y);
  }

  private syncMonsters(state: FieldStateLike, now: number): void {
    const seen = this.seenKeys;
    seen.clear();
    state.monsters.forEach((m, key) => {
      seen.add(key);
      let r = this.monsters.get(key);
      if (!r) {
        r = this.newRemote(this.world.createMonster({ id: key, typeId: m.typeId }), m.x, m.y, now);
        this.monsters.set(key, r);
      } else {
        this.feedRemote(r, m.x, m.y, now);
      }
      this.placeRemote(r, now);
      r.sprite.setPosition(r.rx, r.ry);
      r.sprite.setFacing(m.facing);
      r.sprite.setHp(m.hp, m.maxHp);
      r.sprite.setMode(m.mode);
    });
    for (const [key, r] of this.monsters) {
      if (!seen.has(key)) {
        r.sprite.destroy();
        this.monsters.delete(key);
        if (this.targetedId === key) this.targetedId = undefined;
      }
    }
  }

  private syncDrops(state: FieldStateLike, serverNow: number): void {
    const myId = this.myView(state)?.id || undefined;
    const me = this.selfPos();
    this.pickupCandidate = me
      ? pickNearestDrop(this.iterDrops(state), me, PICKUP_RANGE)
      : undefined;
    const seen = this.seenKeys;
    seen.clear();
    state.drops.forEach((d, key) => {
      seen.add(key);
      let sprite = this.drops.get(key);
      if (!sprite) {
        sprite = this.world.createDrop({ id: key, itemTypeId: d.itemTypeId, qty: d.qty });
        this.drops.set(key, sprite);
      }
      sprite.setPosition(d.x, d.y);
      sprite.setClaim(dropClaim(d, myId, serverNow));
      sprite.setInRange(key === this.pickupCandidate);
    });
    for (const [key, sprite] of this.drops) {
      if (!seen.has(key)) {
        sprite.destroy();
        this.drops.delete(key);
      }
    }
  }

  private iterDrops(state: FieldStateLike): Array<{ id: string; x: number; y: number }> {
    const list: Array<{ id: string; x: number; y: number }> = [];
    state.drops.forEach((d, key) => {
      if (!this.claimedDrops.has(key)) list.push({ id: key, x: d.x, y: d.y });
    });
    return list;
  }

  private updateTelegraphs(serverNow: number, now: number): void {
    for (const [id, t] of this.telegraphs) {
      t.handle.setProgress(telegraphProgress(serverNow, t.startedAt, t.resolvesAt));
      if (serverNow > t.resolvesAt + TUNING.telegraphLingerMs || now > t.dieAtLocal) {
        t.handle.destroy();
        this.telegraphs.delete(id);
      }
    }
  }

  // ---------- ปุ่ม → คำขอ ----------

  private handleCombatInput(now: number, connected: boolean): void {
    const pointer = this.input.activePointer;
    const mouse = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const me = this.selfPos();

    const target = me ? pickNearestTarget(this.targetCandidates(), mouse, me, TUNING.targetSearchRange) : undefined;
    if (target !== this.targetedId) {
      if (this.targetedId) this.monsters.get(this.targetedId)?.sprite.setTargeted(false);
      if (target) this.monsters.get(target)?.sprite.setTargeted(true);
      this.targetedId = target;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F)) this.tryPickup(now, connected);
    const clickQueued = now - this.basicQueuedAt <= CLICK_BUFFER_MS;
    if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) {
      this.tryAttack("skill", mouse, target, now, connected, true);
    } else if (clickQueued || pointer.leftButtonDown()) {
      if (this.tryAttack("basic", mouse, target, now, connected, clickQueued)) this.basicQueuedAt = Number.NEGATIVE_INFINITY;
    }
  }

  private *targetCandidates(): Generator<TargetCandidate> {
    const state = this.link.state;
    for (const [key, r] of this.monsters) {
      const m = state?.monsters.get(key);
      if (!m) continue;
      yield { id: key, x: r.rx, y: r.ry, alive: m.mode !== "dead" && m.hp > 0 };
    }
  }

  /** คืน true เมื่อส่งคำขอแล้ว */
  private tryAttack(kind: AttackKind, mouse: Vec2, targetId: string | undefined, now: number, connected: boolean, fresh: boolean): boolean {
    const me = this.selfPos();
    if (!me) return false;
    if (!connected) {
      if (fresh) this.hud.notice(TH.notConnected, "warn");
      return false;
    }
    const tune: MoveTuning = kind === "basic" ? TUNING.basic : TUNING.skill;
    const last = kind === "basic" ? this.lastBasicAt : this.lastSkillAt;
    if (cooldownLeft(last, tune.cooldownMs, now) > 0) return false;
    // ท่าอีกชนิดยังไม่จบ ส่งไปเซิร์ฟเวอร์ก็ตอบ "busy" จึงรอก่อน (กดค้างไว้ก็ออกท่าเองเมื่อว่าง)
    const other: MoveTuning = kind === "basic" ? TUNING.skill : TUNING.basic;
    const otherLast = kind === "basic" ? this.lastSkillAt : this.lastBasicAt;
    if (cooldownLeft(otherLast, other.busyMs, now) > 0) return false;

    // ตีปกติหันไปทางเป้าที่ล็อก สกิลออกไปทางเมาส์
    const targetPos = kind === "basic" && targetId ? this.monsters.get(targetId) : undefined;
    const aimPoint = targetPos ? { x: targetPos.rx, y: targetPos.ry } : mouse;
    const angle = aimAngle(me, aimPoint, this.selfFacing);
    const requestId = this.newRequestId();
    const msg: AttackMessage = { requestId, kind, aimX: Math.round(mouse.x), aimY: Math.round(mouse.y) };
    if (targetId) msg.targetId = targetId;
    if (kind === "skill") msg.skillId = TUNING.skill.skillId;
    if (!this.link.sendAttack(msg)) return false;

    this.pendingAttacks.add(requestId, { kind }, now);
    if (kind === "basic") this.lastBasicAt = now;
    else this.lastSkillAt = now;
    this.selfFacing = angle;
    this.facingLockedUntil = now + tune.swingMs;
    // เล่นภาพรอยฟันทันที ไม่รอเซิร์ฟเวอร์ ส่วนเลขดาเมจรอ HitEvent
    this.world.playSwing({ from: me, angle, kind, moveId: tune.moveId, durationMs: tune.swingMs, reach: tune.reach, arc: tune.arc, own: true });
    return true;
  }

  private tryPickup(now: number, connected: boolean): void {
    if (!connected) {
      this.hud.notice(TH.notConnected, "warn");
      return;
    }
    const dropId = this.pickupCandidate;
    const drop = dropId ? this.link.state?.drops.get(dropId) : undefined;
    if (!dropId || !drop) {
      this.hud.notice(TH.nothingToPick, "info");
      return;
    }
    if (this.pendingPickups.find((p) => p.dropId === dropId)) return; // ขอชิ้นนี้ไปแล้ว รอคำตอบ
    const requestId = this.newRequestId();
    if (!this.link.sendPickup({ requestId, dropId })) return;
    this.pendingPickups.add(requestId, { dropId, itemTypeId: drop.itemTypeId, qty: drop.qty }, now);
  }

  private expirePending(now: number): void {
    for (const [id, until] of this.claimedDrops) if (now >= until) this.claimedDrops.delete(id);
    this.pendingAttacks.expire(now, TUNING.pendingTimeoutMs);
    if (this.pendingPickups.expire(now, TUNING.pendingTimeoutMs).length > 0) this.hud.notice(TH.requestTimeout, "warn");
  }

  // ---------- ข้อความจากเซิร์ฟเวอร์ ----------

  private onAction(e: ActionEvent): void {
    if (!this.actionsSeen.first(e.actionId)) return;
    const own = e.actorId === this.link.sessionId;
    const matched = own && this.pendingAttacks.take(e.requestId) !== undefined;

    if (e.area) {
      const life = Math.max(0, e.resolvesAt - e.startedAt) + TUNING.telegraphLingerMs + 2000;
      this.telegraphs.set(e.actionId, {
        handle: this.world.createTelegraph(e.area, { hostile: e.actorKind === "monster" }),
        startedAt: e.startedAt,
        resolvesAt: e.resolvesAt,
        dieAtLocal: performance.now() + life,
      });
    }

    // ท่าของผู้เล่นที่เรายังไม่ได้เล่นภาพไปก่อน (ของคนอื่น หรือของเราหลังรีเฟรช)
    if (e.actorKind !== "player" || matched) return;
    const from = own ? this.selfPos() : this.remotePos(this.others.get(e.actorId));
    if (!from) return;
    const target = e.targetId ? this.entityPos(e.targetId) : undefined;
    const fallback = own ? this.selfFacing : (this.link.state?.players.get(e.actorId)?.facing ?? 0);
    const angle = target ? aimAngle(from, target, fallback) : e.area && "angle" in e.area ? e.area.angle : fallback;
    const tune = this.tuningFor(e.moveId);
    this.world.playSwing({ from, angle, kind: tune === TUNING.skill ? "skill" : "basic", moveId: e.moveId, durationMs: tune.swingMs, reach: tune.reach, arc: tune.arc, own });
  }

  private onHit(e: HitEvent): void {
    if (!this.hitsSeen.first(hitKey(e))) {
      this.duplicateHitsIgnored++;
      return;
    }
    const onSelf = e.targetId === this.link.sessionId;
    const at = onSelf ? this.selfPos() : this.entityPos(e.targetId);
    this.hitLog.push({
      receivedAt: Date.now(),
      actionId: e.actionId,
      hitIndex: e.hitIndex,
      targetId: e.targetId,
      damage: e.damage,
      critical: e.critical,
      hpAfter: e.hpAfter,
      killed: e.killed,
      shown: at !== undefined,
    });
    if (this.hitLog.length > HIT_LOG_MAX) this.hitLog.shift();
    if (!at) return;
    this.world.showDamage({ at, amount: e.damage, critical: e.critical, targetKind: e.targetKind, onSelf });
    if (e.targetKind === "monster") this.monsters.get(e.targetId)?.sprite.flashHit(e.critical);
  }

  private onReward(e: RewardEvent): void {
    if (!this.rewardsSeen.first(rewardKey(e))) return;
    this.hud.notice(TH.expGained(e.expGained), "good");
    if (e.leveledUp) this.hud.notice(TH.levelUp(e.level), "good");
  }

  private onPickupResult(r: PickupResult): void {
    if (r.ok && r.stack) {
      this.bag.set(r.stack.stackId, r.stack);
      this.refreshBag();
    }
    if (r.ok) this.claimedDrops.set(r.dropId, performance.now() + 2000);
    const pending = this.pendingPickups.take(r.requestId);
    if (!pending) return; // คำตอบซ้ำของคำขอเดิม ไม่แจ้งซ้ำ
    if (r.ok) this.hud.notice(TH.picked(itemName(r.stack?.itemTypeId ?? pending.itemTypeId), pending.qty), "good");
    else this.hud.notice(r.reason ? TH.pickupFail[r.reason] : rejectText("unknown"), "warn");
  }

  private onInventory(s: InventorySnapshot): void {
    this.bag.clear();
    for (const stack of s.stacks) this.bag.set(stack.stackId, stack);
    this.refreshBag();
  }

  private onRejected(e: RejectedEvent): void {
    this.pendingAttacks.take(e.requestId);
    this.pendingPickups.take(e.requestId);
    this.hud.notice(rejectText(e.reason), "warn");
  }

  private onStatus(status: LinkStatus, detail?: string): void {
    const text = status === "reconnecting" && detail ? detail : TH.status[status];
    const hint = status === "offline" ? detail : undefined;
    this.hud.setConnection(status, text, hint);
    if (status === "connected") {
      if (this.wasDisconnected) this.hud.notice(TH.status.backOnline, "good");
      this.wasDisconnected = false;
    } else if (status === "reconnecting" || status === "offline") {
      this.wasDisconnected = true;
    }
  }

  /** กลับเข้าห้องเดิม: ส่งทิศเดินปัจจุบันและคำขอเก็บของที่ค้างซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ต้องไม่ให้ของซ้ำ) */
  private onReconnected(): void {
    this.link.sendInput(this.moves.force(this.moves.current));
    for (const { requestId, data } of this.pendingPickups.resendAll(performance.now())) {
      this.link.sendPickup({ requestId, dropId: data.dropId });
    }
  }

  /** ได้ห้องใหม่: ล้างภาพทั้งหมด แล้วให้เฟรมถัดไปสร้างใหม่จากสถานะใหม่ */
  private onRoomChanged(): void {
    this.clearWorld();
    this.link.sendInput(this.moves.force(this.moves.current));
  }

  private clearWorld(): void {
    this.self?.sprite.destroy();
    this.self = undefined;
    for (const r of this.others.values()) r.sprite.destroy();
    for (const r of this.monsters.values()) r.sprite.destroy();
    for (const d of this.drops.values()) d.destroy();
    for (const t of this.telegraphs.values()) t.handle.destroy();
    this.others.clear();
    this.monsters.clear();
    this.drops.clear();
    this.telegraphs.clear();
    this.predictor.stop();
    this.pendingAttacks.clear();
    this.pendingPickups.clear();
    this.claimedDrops.clear();
    this.clock.reset();
    this.targetedId = undefined;
    this.pickupCandidate = undefined;
    this.lastReconcileTime = Number.NaN;
  }

  // ---------- HUD ----------

  private updateHud(now: number, state: FieldStateLike | undefined): void {
    const mine = state ? this.myView(state) : undefined;
    if (mine) {
      this.hud.setPlayerStats({ name: mine.name, level: mine.level, exp: mine.exp, expToNext: mine.expToNext, hp: mine.hp, maxHp: mine.maxHp });
    }
    const left = cooldownLeft(this.lastSkillAt, TUNING.skill.cooldownMs, now);
    this.hud.setSkillText(left > 0 ? TH.skillWait(formatSeconds(left)) : TH.skillReady, left === 0);
    if (now - this.lastPerfAt >= 250) {
      this.lastPerfAt = now;
      this.hud.setPerf({
        fps: this.game.loop.actualFps,
        players: state?.players.size ?? 0,
        monsters: state?.monsters.size ?? 0,
        pingMs: this.link.rttMs(),
      });
    }
  }

  private refreshBag(): void {
    const lines = [...this.bag.values()].map((s) => ({ stackId: s.stackId, name: itemName(s.itemTypeId), qty: s.qty }));
    lines.sort((a, b) => a.name.localeCompare(b.name, "th"));
    this.hud.setBag(lines);
  }

  // ---------- ตัวช่วย ----------

  private newRemote<S>(sprite: S, x: number, y: number, now: number): Remote<S> {
    const buffer = new SnapshotBuffer({ nominalIntervalMs: SERVER_TICK_MS });
    buffer.reset(now, x, y);
    return { sprite, buffer, lastX: x, lastY: y, rx: x, ry: y };
  }

  private feedRemote<S>(r: Remote<S>, x: number, y: number, now: number): void {
    if (x === r.lastX && y === r.lastY) return;
    r.buffer.push(now, x, y);
    r.lastX = x;
    r.lastY = y;
  }

  private placeRemote<S>(r: Remote<S>, now: number): void {
    const p = r.buffer.sample(now - TUNING.interpDelayMs);
    if (p) {
      r.rx = p.x;
      r.ry = p.y;
    }
  }

  private remotePos<S>(r: Remote<S> | undefined): Vec2 | undefined {
    return r ? { x: r.rx, y: r.ry } : undefined;
  }

  private selfPos(): Vec2 | undefined {
    return this.self && this.predictor.isStarted ? { x: this.predictor.x, y: this.predictor.y } : undefined;
  }

  private entityPos(id: string): Vec2 | undefined {
    if (id === this.link.sessionId) return this.selfPos();
    return this.remotePos(this.monsters.get(id)) ?? this.remotePos(this.others.get(id));
  }

  private myView(state: FieldStateLike): PlayerView | undefined {
    const sid = this.link.sessionId;
    return sid ? state.players.get(sid) : undefined;
  }

  private tuningFor(moveId: string): MoveTuning {
    if (moveId === TUNING.skill.moveId) return TUNING.skill;
    return TUNING.basic;
  }

  private exposeDebug(): void {
    (globalThis as Record<string, unknown>).__upclass = {
      scene: this,
      link: this.link,
      hits: this.hitLog,
      duplicates: () => this.duplicateHitsIgnored,
      drop: () => this.link.debugDrop(),
      clockOffsetMs: () => this.clock.offsetMs,
      serverNow: () => this.clock.now(performance.now()),
      predicted: () => this.selfPos(),
      camera: () => ({ x: this.cameras.main.scrollX, y: this.cameras.main.scrollY }),
      monsters: () => [...this.monsters].map(([id, r]) => ({ id, x: r.rx, y: r.ry })),
      targeted: () => this.targetedId,
      stats: () => ({
        fps: this.game.loop.actualFps,
        status: this.link.status,
        sessionId: this.link.sessionId,
        players: this.others.size + (this.self ? 1 : 0),
        monsters: this.monsters.size,
        drops: this.drops.size,
        telegraphs: this.telegraphs.size,
        displayObjects: this.children.length,
        bag: [...this.bag.values()],
      }),
    };
  }
}
