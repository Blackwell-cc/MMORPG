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
import { getMove, type MoveDef } from "@upclass/shared/data/moves.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { GAME_RULES, TUNING } from "../config/tuning.ts";
import { ActionGate, type ActionPlan } from "../logic/action-gate.ts";
import { hitKey, rewardKey, SeenOnce } from "../logic/dedupe.ts";
import { inputVector, InputSender, type Vec2 } from "../logic/input.ts";
import { SnapshotBuffer } from "../logic/interpolation.ts";
import { LocalPredictor } from "../logic/prediction.ts";
import { createRequestIdFactory, PendingRequests } from "../logic/requests.ts";
import { ServerClock, telegraphProgress } from "../logic/server-clock.ts";
import { aimAngle, pickNearestDrop, pickNearestTarget, type TargetCandidate } from "../logic/targeting.ts";
import { formatSeconds, itemName, rejectText, TH, type LinkStatus } from "../logic/text-th.ts";
import { dropClaim } from "../logic/world-rules.ts";
import type { FieldStateLike, GameLink } from "../net/link.ts";
import type {
  DropSprite,
  HudView,
  MinimapDot,
  MonsterSprite,
  PlayerSprite,
  RendererFactory,
  SwingSpec,
  TelegraphHandle,
  WorldRenderer,
} from "../view/renderer.ts";

export interface FieldSceneDeps {
  link: GameLink;
  createRenderer: RendererFactory;
  /** โหลดไฟล์ภาพของตัววาดก่อนเริ่มฉาก (ตัววาดภาพจริงใช้ ตัววาดชั่วคราวไม่ต้องมี) */
  preloadRenderer?: (scene: Phaser.Scene) => void;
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

/** ภาพรอยฟันของเราที่รอเล่นตอนท่าเริ่มจริง (ถ้าต้องรอท่าเดิมจบก่อน) */
interface QueuedSwing {
  at: number;
  requestId: string;
  angle: number;
  spec: Omit<SwingSpec, "from" | "angle" | "own">;
}

interface PendingPickup {
  dropId: string;
  itemTypeId: string;
  qty: number;
  /** ตำแหน่งของตอนขอเก็บ ใช้เล่นภาพของลอยเข้าตัวเมื่อเซิร์ฟเวอร์ยืนยัน */
  x: number;
  y: number;
}

/** ชื่อแผนที่บนมินิแมป · ชื่อจากงานแผนที่และเควสของ Codex ยังไม่ใช่ชื่อที่เจ้าของล็อก */
const MAP_NAME = "ทุ่งใบอ่อน";
/** จำรหัสท่าย้อนหลังเท่านี้ ใช้หาว่าใครเป็นผู้ตีของแต่ละการโดน */
const ACTION_ACTORS_MAX = 256;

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
  private readonly preloadRenderer: ((scene: Phaser.Scene) => void) | undefined;
  private world!: WorldRenderer;
  private hud!: HudView;
  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private followProxy!: Phaser.GameObjects.Zone;

  private readonly clock = new ServerClock();
  private readonly moves = new InputSender();
  private readonly predictor = new LocalPredictor({
    speed: GAME_RULES.walkSpeed,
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
  /** รหัสท่า -> ผู้ทำท่า (รหัสในห้อง) */
  private readonly actionActors = new Map<string, string>();
  /** เลเวลล่าสุดที่เห็นของผู้เล่นแต่ละคน ใช้เล่นแสงเลเวลอัปเมื่อสถานะเซิร์ฟเวอร์เพิ่มเลเวล */
  private readonly levels = new Map<string, number>();
  private lastMinimapAt = 0;
  private readonly newRequestId = createRequestIdFactory();
  private readonly bag = new Map<string, ItemStack>();
  /** ของที่เพิ่งเก็บสำเร็จ แต่สถานะยังไม่ทันลบออกจากพื้น ไม่ขอเก็บซ้ำ (dropId → หมดอายุเมื่อ) */
  private readonly claimedDrops = new Map<string, number>();
  private readonly gate = new ActionGate({
    basicMoveId: GAME_RULES.basicMoveId,
    skillMoveId: GAME_RULES.skillMoveId,
    comboStages: GAME_RULES.comboStages,
    comboWindowMs: GAME_RULES.comboWindowMs,
    sendEarlyMs: GAME_RULES.inputBufferMs - TUNING.sendSafetyMs,
  });
  private queuedSwing: QueuedSwing | undefined;
  /** ช่วงที่ตัวเราฟันอยู่ (นาฬิกาเครื่อง) เซิร์ฟเวอร์ให้เดินช้าลงช่วงนี้ ฝั่งเกมจึงทายแบบเดียวกัน */
  private selfAttackFrom = Number.NEGATIVE_INFINITY;
  private selfAttackUntil = Number.NEGATIVE_INFINITY;
  private confirmedAttackUntil = Number.NEGATIVE_INFINITY;
  /** เวลาเซิร์ฟเวอร์โดยประมาณของเฟรมนี้ */
  private serverNow = 0;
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
    this.preloadRenderer = deps.preloadRenderer;
  }

  preload(): void {
    this.preloadRenderer?.(this);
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
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribe.splice(0).forEach((u) => u());
      this.world.destroy?.();
      this.hud.destroy?.();
    });

    if (import.meta.env.DEV) this.exposeDebug();
    this.link.start();
  }

  override update(_time: number, delta: number): void {
    const now = performance.now();
    // Colyseus สร้างวัตถุสถานะก่อนได้ข้อมูลชุดแรก (รายการผู้เล่น/มอน/ของยังไม่มี) รอจนครบก่อนใช้
    const raw = this.link.state;
    const state = raw && raw.players && raw.monsters && raw.drops ? raw : undefined;
    const connected = this.link.status === "connected";
    if (state) this.clock.observe(state.serverTime, now);
    // ค่าที่ประมาณได้ช้ากว่าความจริงราวเวลาเดินทางขาเดียว จึงบวกครึ่งรอบไปกลับ
    const serverNow = this.clock.now(now) + this.link.rttMs() / 2;
    this.serverNow = serverNow;

    if (state) {
      this.syncPlayers(state, now, delta, connected);
      this.syncMonsters(state, now);
      this.syncDrops(state, serverNow);
    }
    this.playQueuedSwing(now);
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
      this.noteLevel(key, p.level);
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
    // กติกาเดียวกับเซิร์ฟเวอร์: ตายอยู่ไม่เดิน ระหว่างฟันเดินช้าลง
    const attacking = now >= this.selfAttackFrom && now < this.selfAttackUntil;
    const speedScale = mine.hp <= 0 ? 0 : attacking ? GAME_RULES.attackMoveFactor : 1;
    this.predictor.step(dir, delta, now, speedScale);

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
    this.noteLevel(sid, mine.level);
    this.followProxy.setPosition(this.predictor.x, this.predictor.y);
  }

  /** เลเวลในสถานะเซิร์ฟเวอร์เพิ่มขึ้น: เล่นแสงเลเวลอัป (ครั้งแรกที่เห็นไม่เล่น) */
  private noteLevel(key: string, level: number): void {
    const before = this.levels.get(key);
    this.levels.set(key, level);
    if (before !== undefined && level > before) this.world.playLevelUp?.(key);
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
    const mine = this.link.state ? this.myView(this.link.state) : undefined;
    if (mine && mine.hp <= 0) {
      if (fresh) this.hud.notice(rejectText("dead"), "warn");
      return false;
    }
    // ส่งเมื่อคาดว่าเซิร์ฟเวอร์จะรับ (ท่าเดิมจบ หรือเหลือไม่เกินช่วงที่เซิร์ฟเวอร์จำคำขอไว้) กดค้างไว้ก็ออกท่าเองเมื่อถึงเวลา
    const plan = this.gate.plan(kind, this.serverNow + this.link.rttMs() / 2);
    if (!plan) return false;

    // ตีปกติหันไปทางเป้าที่ล็อก สกิลออกไปทางเมาส์
    const targetPos = kind === "basic" && targetId ? this.monsters.get(targetId) : undefined;
    const aimPoint = targetPos ? { x: targetPos.rx, y: targetPos.ry } : mouse;
    const angle = aimAngle(me, aimPoint, this.selfFacing);
    const requestId = this.newRequestId();
    const msg: AttackMessage = { requestId, kind, aimX: Math.round(mouse.x), aimY: Math.round(mouse.y) };
    if (targetId) msg.targetId = targetId;
    if (kind === "skill") msg.skillId = GAME_RULES.skillMoveId;
    if (!this.link.sendAttack(msg)) return false;

    this.pendingAttacks.add(requestId, { kind }, now);
    this.gate.sent(requestId, plan);
    // เล่นภาพรอยฟันตอนที่ท่าจะเริ่มจริง (รอท่าเดิมจบถ้ายังไม่จบ) ไม่รอคำตอบจากเซิร์ฟเวอร์ · เลขดาเมจรอ HitEvent
    const startLocal = now + plan.waitMs;
    if (now >= this.selfAttackUntil) this.selfAttackFrom = startLocal;
    this.selfAttackUntil = startLocal + plan.move.durationMs;
    this.facingLockedUntil = this.selfAttackUntil;
    this.queueSwing({ at: startLocal, requestId, angle, spec: this.swingSpecFor(plan.move, plan) }, now);
    return true;
  }

  private queueSwing(q: QueuedSwing, now: number): void {
    if (this.queuedSwing) this.playQueuedSwing(Number.POSITIVE_INFINITY);
    this.queuedSwing = q;
    this.playQueuedSwing(now);
  }

  private playQueuedSwing(now: number): void {
    const q = this.queuedSwing;
    if (!q || now < q.at) return;
    this.queuedSwing = undefined;
    const from = this.selfPos();
    if (!from) return;
    this.selfFacing = q.angle;
    const actorId = this.self?.key;
    this.world.playSwing({ ...q.spec, from, angle: q.angle, own: true, ...(actorId ? { actorId } : {}) });
  }

  /** ภาพรอยฟันจากตารางท่า: ระยะไกลสุดของจังหวะในท่า ความกว้างพัดของสกิล */
  private swingSpecFor(move: MoveDef, plan: Pick<ActionPlan, "kind" | "comboIndex">): QueuedSwing["spec"] {
    const reach = Math.max(0, ...move.beats.map((b) => b.reach));
    const spec: QueuedSwing["spec"] = {
      kind: plan.kind,
      moveId: move.moveId,
      durationMs: Math.min(move.durationMs, TUNING.maxSwingMs),
      reach,
      arc: move.spread ?? TUNING.basicSwingArc,
    };
    if (plan.comboIndex !== null) spec.comboIndex = plan.comboIndex;
    return spec;
  }

  /** แปลงเวลาเซิร์ฟเวอร์เป็นเวลาเครื่องฝั่งที่เรากดปุ่ม (ปุ่มที่กดตอนนี้ไปถึงเซิร์ฟเวอร์ช้ากว่าครึ่งรอบไปกลับ) */
  private toLocal(serverTime: number, now: number): number {
    return now + (serverTime - this.serverNow) - this.link.rttMs() / 2;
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
    this.pendingPickups.add(requestId, { dropId, itemTypeId: drop.itemTypeId, qty: drop.qty, x: drop.x, y: drop.y }, now);
  }

  private expirePending(now: number): void {
    for (const [id, until] of this.claimedDrops) if (now >= until) this.claimedDrops.delete(id);
    for (const { requestId } of this.pendingAttacks.expire(now, TUNING.pendingTimeoutMs)) this.forgetAttack(requestId);
    if (this.pendingPickups.expire(now, TUNING.pendingTimeoutMs).length > 0) this.hud.notice(TH.requestTimeout, "warn");
  }

  // ---------- ข้อความจากเซิร์ฟเวอร์ ----------

  private onAction(e: ActionEvent): void {
    if (!this.actionsSeen.first(e.actionId)) return;
    this.actionActors.set(e.actionId, e.actorId);
    if (this.actionActors.size > ACTION_ACTORS_MAX) this.actionActors.delete(this.actionActors.keys().next().value!);
    const own = e.actorId === this.link.sessionId;
    const matched = own && this.pendingAttacks.take(e.requestId) !== undefined;
    if (own && e.actorKind === "player") this.confirmOwnAction(e, matched);

    if (e.area) {
      const life = Math.max(0, e.resolvesAt - e.startedAt) + TUNING.telegraphLingerMs + 2000;
      this.telegraphs.set(e.actionId, {
        handle: this.world.createTelegraph(e.area, { hostile: e.actorKind === "monster", actorId: e.actorId, moveId: e.moveId }),
        startedAt: e.startedAt,
        resolvesAt: e.resolvesAt,
        dieAtLocal: performance.now() + life,
      });
    }

    // ท่าของมอนที่ไม่มีวงเตือน (เช่น สไลม์เบียด) ให้ตัววาดเล่นท่าทาง ผลโดนยังมาจาก HitEvent
    if (e.actorKind === "monster" && !e.area) {
      this.world.playMonsterMove?.({
        actorId: e.actorId,
        moveId: e.moveId,
        elapsedMs: Math.max(0, this.serverNow - e.startedAt),
        ...(e.targetId ? { targetId: e.targetId } : {}),
      });
    }

    // ท่าของผู้เล่นที่เรายังไม่ได้เล่นภาพไปก่อน (ของคนอื่น หรือของเราหลังรีเฟรช)
    if (e.actorKind !== "player" || matched) return;
    const from = own ? this.selfPos() : this.remotePos(this.others.get(e.actorId));
    if (!from) return;
    const target = e.targetId ? this.entityPos(e.targetId) : undefined;
    const fallback = own ? this.selfFacing : (this.link.state?.players.get(e.actorId)?.facing ?? 0);
    const angle = target
      ? aimAngle(from, target, fallback)
      : (e.angle ?? (e.area && "angle" in e.area ? e.area.angle : fallback));
    const move = getMove(e.moveId, e.comboIndex ?? 0);
    if (!move) return;
    const kind: AttackKind = e.moveId === GAME_RULES.skillMoveId ? "skill" : "basic";
    const spec = this.swingSpecFor(move, { kind, comboIndex: kind === "basic" ? (e.comboIndex ?? 0) : null });
    this.world.playSwing({ ...spec, from, angle, own, actorId: e.actorId, elapsedMs: Math.max(0, this.serverNow - e.startedAt) });
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ประกาศ: จังหวะคอมโบ เวลาจบท่า และคูลดาวน์ที่แท้จริงมาจากตรงนี้ */
  private confirmOwnAction(e: ActionEvent, matched: boolean): void {
    const move = this.gate.confirm(e);
    if (!move) return;
    const now = performance.now();
    const endLocal = this.toLocal(e.startedAt + move.durationMs, now);
    if (!matched) this.selfAttackFrom = Math.min(this.selfAttackFrom, this.toLocal(e.startedAt, now));
    this.selfAttackUntil = Math.max(endLocal, this.queuedSwing ? this.selfAttackUntil : endLocal);
    this.confirmedAttackUntil = endLocal;
    // ภาพที่ยังรอเล่นของคำขอนี้: ใช้จังหวะคอมโบที่เซิร์ฟเวอร์เลือกจริง
    const q = this.queuedSwing;
    if (q && q.requestId === e.requestId) {
      const kind: AttackKind = e.moveId === GAME_RULES.skillMoveId ? "skill" : "basic";
      q.spec = this.swingSpecFor(move, { kind, comboIndex: kind === "basic" ? (e.comboIndex ?? 0) : null });
    }
  }

  /** คำขอโจมตีที่ไม่ได้เกิดขึ้น (ถูกปฏิเสธ หรือหมดเวลา) */
  private forgetAttack(requestId: string): void {
    this.gate.drop(requestId);
    if (this.queuedSwing?.requestId === requestId) this.queuedSwing = undefined;
    this.selfAttackUntil = this.confirmedAttackUntil;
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
    const attackerId = this.actionActors.get(e.actionId);
    this.world.showDamage({
      at,
      amount: e.damage,
      critical: e.critical,
      targetKind: e.targetKind,
      onSelf,
      targetId: e.targetId,
      killed: e.killed,
      ...(attackerId ? { attackerId } : {}),
    });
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
    if (r.ok) {
      this.hud.notice(TH.picked(itemName(r.stack?.itemTypeId ?? pending.itemTypeId), pending.qty), "good");
      const actorId = this.self?.key;
      if (actorId) this.world.playPickup?.({ at: { x: pending.x, y: pending.y }, itemTypeId: pending.itemTypeId, actorId });
    }
    else this.hud.notice(r.reason ? TH.pickupFail[r.reason] : rejectText("unknown"), "warn");
  }

  private onInventory(s: InventorySnapshot): void {
    this.bag.clear();
    for (const stack of s.stacks) this.bag.set(stack.stackId, stack);
    this.refreshBag();
  }

  private onRejected(e: RejectedEvent): void {
    if (e.requestId && this.pendingAttacks.take(e.requestId)) this.forgetAttack(e.requestId);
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
    this.gate.reset();
    this.queuedSwing = undefined;
    this.selfAttackFrom = Number.NEGATIVE_INFINITY;
    this.selfAttackUntil = Number.NEGATIVE_INFINITY;
    this.confirmedAttackUntil = Number.NEGATIVE_INFINITY;
    this.pendingPickups.clear();
    this.claimedDrops.clear();
    this.clock.reset();
    this.targetedId = undefined;
    this.pickupCandidate = undefined;
    this.actionActors.clear();
    this.levels.clear();
    this.lastReconcileTime = Number.NaN;
  }

  // ---------- HUD ----------

  private updateHud(now: number, state: FieldStateLike | undefined): void {
    const mine = state ? this.myView(state) : undefined;
    if (mine) {
      this.hud.setPlayerStats({ name: mine.name, level: mine.level, exp: mine.exp, expToNext: mine.expToNext, hp: mine.hp, maxHp: mine.maxHp });
    }
    const left = Math.max(0, this.gate.skillReadyAtServer() - this.serverNow);
    this.hud.setSkillText(left > 0 ? TH.skillWait(formatSeconds(left)) : TH.skillReady, left === 0);
    this.hud.setCooldown?.("skill1", left, getMove(GAME_RULES.skillMoveId)?.cooldownMs ?? 0);
    this.hud.setCooldown?.("basic", 0, 0);
    if (state && now - this.lastMinimapAt >= 200) {
      this.lastMinimapAt = now;
      this.updateMinimap(state);
    }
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

  /** มินิแมปจากสถานะเซิร์ฟเวอร์ (ตัวเราใช้ตำแหน่งที่เห็นบนจอ) */
  private updateMinimap(state: FieldStateLike): void {
    if (!this.hud.setMinimap) return;
    const sid = this.link.sessionId;
    const players: MinimapDot[] = [];
    state.players.forEach((p, key) => {
      if (key !== sid && !p.disconnected) players.push({ id: key, x: p.x, y: p.y });
    });
    const monsters: MinimapDot[] = [];
    state.monsters.forEach((m, key) => {
      if (m.mode !== "dead") monsters.push({ id: key, x: m.x, y: m.y });
    });
    const drops: MinimapDot[] = [];
    state.drops.forEach((d, key) => drops.push({ id: key, x: d.x, y: d.y }));
    const me = this.selfPos();
    this.hud.setMinimap({
      mapId: FIRST_MAP.id,
      mapName: MAP_NAME,
      width: FIRST_MAP.width,
      height: FIRST_MAP.height,
      ...(me ? { self: me } : {}),
      players,
      monsters,
      drops,
    });
  }

  private refreshBag(): void {
    let coins = 0;
    for (const s of this.bag.values()) if (s.itemTypeId === ITEM.coin) coins += s.qty;
    this.hud.setWallet?.(coins);
    const lines = [...this.bag.values()].map((s) => ({ stackId: s.stackId, name: itemName(s.itemTypeId), qty: s.qty, itemTypeId: s.itemTypeId }));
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
