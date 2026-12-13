// ห้องเมือง "town-01" (ลานกิลด์ ฉากทดสอบ 1 จอ) · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 12 ธันวาคม 2026 งานหมู่บ้าน v68)
// ไม่มีมอน ไม่มีการต่อสู้ เดินด้วยกติกาเดียวกับทุ่ง (moveBody / nearestFree) เซิร์ฟเวอร์ตัดสินทุกอย่าง
// สถานะใช้ FieldState ชุดเดียวกับทุ่ง (monsters และ drops ว่างเสมอ) เครื่องผู้เล่นจึงอ่านได้ทันที
// คุยกับ NPC: C2S.interact → ตรวจระยะ TALK_RANGE และชนิด NPC → S2C.interaction หรือ S2C.rejected
// ร้านรับซื้อ (รอบ 8): คุยกับ NPC ที่ shop: true → S2C.interaction kind "shop" + ราคา · C2S.sell → S2C.sellResult (+ S2C.inventory เมื่อขายได้)
//   ถือตั๋วย้ายแมพ = rejected "transferring" · บริการไม่มีร้าน (ตัวจำลองในหน่วยความจำ) = rejected "shop-unavailable"
// ภารกิจ: คุยกับเจ้าหน้าที่กิลด์นับ "ก้าวแรกของนักผจญภัย" (บันทึกถาวร ไม่นับซ้ำ) ส่ง S2C.quest เมื่อเปลี่ยน
// ย้ายแมพ: เดินเข้าวงจุดเชื่อม → S2C.transfer (ตั๋วใช้ครั้งเดียว) · เข้าห้องนี้พร้อมตั๋ว → ยืนที่จุดมาถึง
// เข้าห้อง: ตัวละครเดียวอยู่ได้ห้องเดียว และไม่มีตั๋วต้องเข้าแมพล่าสุด (world/entry.ts · ทะเบียน world/presence.ts)

import { ErrorCode, Room, ServerError, type Client, type Deferred } from "colyseus";
import {
  C2S,
  CLOSE_CODE_MOVED,
  REJECT_TRANSFERRING,
  S2C,
  SERVER_TICK_MS,
  type InteractionEvent,
  type InteractMessage,
  type InventorySnapshot,
  type PlayerProgress,
  type QuestEvent,
  type RejectedEvent,
  type SellFailReason,
  type SellResult,
} from "@upclass/shared";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { expToNextLevel, playerMaxHp } from "@upclass/shared/data/progression.ts";
import { questsForTalk, talkEventId } from "@upclass/shared/data/quests.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { moveBody, nearestFree } from "@upclass/shared/rules/collision.ts";
import { clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import { FieldState, PlayerState } from "../rooms/state.ts";
import { DashMotor } from "../rooms/dash.ts";
import { checkJoinOptions, dashSeqOf, parseDash, parseInput } from "../rooms/validate.ts";
import { getServices } from "../services.ts";
import { admitToMap } from "../world/entry.ts";
import { LinkWatcher, placeArrival, readTransferTicket } from "../world/links.ts";
import { assertNotElsewhere, getPresence, PendingWork, SETTLE_WAIT_MS, waitAtMost } from "../world/presence.ts";
import { getTransferDesk, type RedeemResult, type TransferDesk } from "../world/transfer-desk.ts";
import { questSnapshot, recordArrival, sendQuestSnapshot, worldStore } from "../world/world-services.ts";
import { currentTownRoomConfig, type TownRoomConfig } from "./config.ts";
import { parseInteract, requestIdOf } from "./validate.ts";
import { isRequestId, type ShopService } from "../shop/shop-service.ts";
import type { SaleRecord } from "../persistence/types.ts";

/** จำคำตอบของ interact ล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (requestId เดิมได้คำตอบเดิม) */
const ANSWER_MEMORY = 64;

export interface TownAuth {
  progress: PlayerProgress;
  /** ตั๋วย้ายแมพจากตัวเลือกตอนเข้าห้อง (ยังไม่ตรวจ) */
  ticket: string | null;
}

interface Answer {
  type: string;
  payload: InteractionEvent | RejectedEvent;
}

interface InteractOutcome {
  answer: Answer;
  /** ความคืบหน้าภารกิจที่เปลี่ยนจากคำขอนี้ ส่งครั้งเดียวตอนตอบครั้งแรก */
  quests: QuestEvent | null;
}

interface TownRuntime {
  sessionId: string;
  playerId: string;
  state: PlayerState;
  move: Point;
  reconnection: Deferred<Client> | null;
  answers: Map<string, Promise<InteractOutcome>>;
  /** (ลูกทีม ก 13 ธ.ค.) Dash ดู rooms/dash.ts */
  dash: DashMotor;
  /**
   * ผลการขายล่าสุดต่อ requestId (ไม่เกิน ANSWER_MEMORY) · คำขอซ้ำระหว่างทำหรือหลังเสร็จได้ผลเดียวกัน
   * ออกห้อง/ปิดห้องรอให้เสร็จก่อน (ห้องถัดไปจะได้กระเป๋าล่าสุด) · บันทึกไม่สำเร็จ (error) ลืมทิ้ง ส่งซ้ำได้
   */
  sales: Map<string, Promise<SellDecision>>;
}

/** ผลการขายที่ตัดสินแล้ว · ตอนตอบเติมกระเป๋าปัจจุบันทุกครั้ง */
type SellDecision = Omit<SellResult, "inventory">;

export class TownRoom extends Room<{ state: FieldState }> {
  override state = new FieldState();
  now = 0;
  rng: Rng = Math.random;
  private cfg: TownRoomConfig = currentTownRoomConfig();
  private desk: TransferDesk = getTransferDesk();
  private exits!: LinkWatcher;
  private readonly runtimes = new Map<string, TownRuntime>();
  /** งานบันทึกภารกิจของผู้เล่นที่ออกไปแล้วแต่ยังไม่เสร็จ (ปิดห้องต้องรอ) */
  private readonly departing = new PendingWork();
  /** ทดสอบ/ตรวจ: ผลการใช้ตั๋วครั้งล่าสุดของผู้เล่นแต่ละคน (null = เข้ามาโดยไม่มีตั๋ว) */
  readonly lastRedeem = new Map<string, RedeemResult | null>();

  override messages = {
    [C2S.input]: (client: Client, msg: unknown) => this.handleInput(client, msg),
    [C2S.interact]: (client: Client, msg: unknown) => this.handleInteract(client, msg),
    [C2S.dash]: (client: Client, msg: unknown) => this.handleDash(client, msg),
    [C2S.sell]: (client: Client, msg: unknown) => this.handleSell(client, msg),
    // เมืองไม่มีการต่อสู้และไม่มีของบนพื้น ตอบปฏิเสธเพื่อให้เครื่องผู้เล่นรู้ ไม่ปล่อยเงียบ
    [C2S.attack]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "no-combat"),
    [C2S.pickup]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "no-combat"),
  };

  // ---------- วงจรชีวิตห้อง ----------

  override onCreate() {
    this.cfg = currentTownRoomConfig();
    this.rng = this.cfg.random;
    this.desk = getTransferDesk();
    this.exits = new LinkWatcher(TOWN_MAP_ID, this.cfg.layout, this.desk);
    this.now = this.readClock();
    this.state.mapId = TOWN_MAP_ID;
    this.state.serverTime = this.now;
    if (!this.cfg.manualClock) this.setFixedTimestep((ctx) => this.step(ctx.dtMs), 1000 / SERVER_TICK_MS);
  }

  /** ตรวจตัวเลือกและโหลดตัวละครก่อนให้ที่นั่ง (กติกาเดียวกับทุ่ง) ผลเก็บใน client.auth */
  override async onAuth(_client: Client, options: unknown): Promise<TownAuth> {
    const check = checkJoinOptions(options);
    if (!check.ok) throw new ServerError(ErrorCode.AUTH_FAILED, check.reason);
    const { playerKey, name } = check.value;
    const ticket = readTransferTicket(options);
    let progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    const released = await admitToMap({ playerId: progress.playerId, mapId: TOWN_MAP_ID, roomId: this.roomId, ticketId: ticket, now: this.readClock() });
    // ห้องเก่าเพิ่งปล่อยตัวละคร (บันทึกที่ค้างเสร็จแล้ว): อ่านค่าล่าสุดอีกครั้ง
    if (released) progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    return { progress, ticket };
  }

  override async onJoin(client: Client) {
    const { progress, ticket } = client.auth as TownAuth;
    this.now = this.readClock();
    // ตรวจซ้ำ (ระหว่าง onAuth กับตอนนี้อาจมีห้องอื่นรับตัวละครไป) · จากบรรทัดนี้ถึง sit ห้ามมี await
    assertNotElsewhere(progress.playerId, this.roomId);
    const existing = this.runtimeByPlayerId(progress.playerId);
    let rt: TownRuntime;
    if (existing) {
      // ตัวละครเดียวกันอยู่สองที่ในห้องเดียวไม่ได้
      if (!existing.state.disconnected) throw new ServerError(ErrorCode.APPLICATION_ERROR, "already-playing");
      // หลุดแล้วเปิดหน้าใหม่ภายในเวลารอ: รับตำแหน่งเดิม ไม่ใช้ตั๋ว (ตั๋วยังอยู่ให้ใช้ที่อื่นได้)
      rt = this.takeOver(existing, client.sessionId);
    } else {
      rt = this.createRuntime(client.sessionId, progress, ticket);
    }
    this.runtimes.set(rt.sessionId, rt);
    this.state.players.set(rt.sessionId, rt.state);
    this.takeSeat(rt.playerId);
    if (!existing) this.exits.arm(rt.playerId, rt.state);
    // รับช่วงตัวละครตอนมีตั๋วค้าง: หน้าใหม่ต้องได้ตั๋วเดิม (ตัวใหม่ไม่มีตั๋วค้าง เพราะออกแล้ว forget)
    const pending = this.exits.pendingTransfer(rt.playerId, this.now);
    if (pending) client.send(S2C.transfer, pending);
    await this.sendInventory(client, rt.playerId);
    await sendQuestSnapshot(client, rt.playerId, "TownRoom");
    if (!existing) await recordArrival(rt.playerId, TOWN_MAP_ID);
  }

  override onDrop(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = true;
    rt.move = { x: 0, y: 0 };
    const reconnection = this.allowReconnection(client, this.cfg.reconnectWindowSeconds);
    // ห้องกำลังปิด: promise ล้มทันที ต้องรับไว้ (เหมือนทุ่ง)
    reconnection.catch(() => {});
    rt.reconnection = reconnection;
  }

  override async onReconnect(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = false;
    rt.reconnection = null;
    // หลุดตอนได้ตั๋วพอดี: ส่งตั๋วเดิมซ้ำ (ยังไม่หมดอายุ)
    const pending = this.exits.pendingTransfer(rt.playerId, this.readClock());
    if (pending) client.send(S2C.transfer, pending);
    await this.sendInventory(client, rt.playerId);
    await sendQuestSnapshot(client, rt.playerId, "TownRoom");
  }

  override onLeave(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.removeRuntime(rt);
    // คุยที่ยังบันทึกภารกิจไม่เสร็จ: ห้องถัดไปรอก่อนส่งภารกิจ · ปิดห้องก็รอ
    getPresence().stand(rt.playerId, this.roomId, this.departing.track(rt.playerId, settleAnswers(rt)));
  }

  /**
   * ปิดห้อง (รวมปิดเซิร์ฟเวอร์): รอภารกิจที่กำลังบันทึกของทุกคนก่อน เซิร์ฟเวอร์จึงปิดไฟล์บันทึกหลังงานเสร็จ
   * ตอนนี้ทุกคนผ่าน onLeave แล้ว (ห้องกำลังปิด Colyseus ไม่รอต่อใหม่) งานทั้งหมดจึงอยู่ใน departing
   */
  override async onDispose() {
    getPresence().standRoom(this.roomId);
    await waitAtMost(this.departing.all(), SETTLE_WAIT_MS, `[TownRoom ${this.roomId}] ปิดห้อง`);
  }

  /** ทดสอบเท่านั้น: เดินเวลาทีละ SERVER_TICK_MS เมื่อตั้ง manualClock */
  advance(ms: number) {
    const clock = this.cfg.manualClock;
    if (!clock) throw new Error("advance() ใช้ได้เมื่อตั้ง manualClock เท่านั้น");
    const steps = Math.max(1, Math.round(ms / SERVER_TICK_MS));
    for (let i = 0; i < steps; i++) {
      clock.t += SERVER_TICK_MS;
      this.step(SERVER_TICK_MS);
    }
  }

  // ---------- ผู้เล่นเข้า ออก ----------

  private readClock(): number {
    return this.cfg.manualClock ? this.cfg.manualClock.t : Date.now();
  }

  private spawnPoint(): Point {
    const { layout, collision, playerSpawnJitter: j } = this.cfg;
    const r = PLAYER.bodyRadius;
    const x = clamp(layout.spawn.x + randomBetween(this.rng, -j, j), r, collision.width - r);
    const y = clamp(layout.spawn.y + randomBetween(this.rng, -j, j), r, collision.height - r);
    return nearestFree(collision, x, y, r);
  }

  private createRuntime(sessionId: string, progress: PlayerProgress, ticket: string | null): TownRuntime {
    const st = new PlayerState();
    st.id = progress.playerId;
    st.name = progress.name;
    st.level = progress.level;
    st.exp = progress.exp;
    st.expToNext = expToNextLevel(progress.level);
    st.maxHp = playerMaxHp(progress.level);
    st.hp = st.maxHp;
    const arrival = placeArrival({
      ticketId: ticket,
      playerId: progress.playerId,
      mapId: TOWN_MAP_ID,
      now: this.now,
      world: this.cfg.collision,
      radius: PLAYER.bodyRadius,
      desk: this.desk,
    });
    this.lastRedeem.set(progress.playerId, arrival.result);
    const at = arrival.at ?? this.spawnPoint();
    st.x = at.x;
    st.y = at.y;
    return { sessionId, playerId: progress.playerId, state: st, move: { x: 0, y: 0 }, reconnection: null, answers: new Map(), dash: new DashMotor(), sales: new Map() };
  }

  private takeOver(old: TownRuntime, sessionId: string): TownRuntime {
    const st = new PlayerState();
    const o = old.state;
    st.id = o.id;
    st.name = o.name;
    st.x = o.x;
    st.y = o.y;
    st.facing = o.facing;
    st.hp = o.hp;
    st.maxHp = o.maxHp;
    st.level = o.level;
    st.exp = o.exp;
    st.expToNext = o.expToNext;
    // (ลูกทีม ก) เปิดหน้าใหม่แล้วคูลดาวน์ Dash ไม่เริ่มนับใหม่
    st.dashUntil = o.dashUntil;
    st.dashReadyAt = o.dashReadyAt;
    const pending = old.reconnection;
    this.runtimes.delete(old.sessionId);
    this.state.players.delete(old.sessionId);
    pending?.reject(new Error("taken-over"));
    return { ...old, sessionId, state: st, move: { x: 0, y: 0 }, reconnection: null };
  }

  /** ลงทะเบียนว่าตัวละครอยู่ห้องนี้ (ห้องอื่นสั่งปล่อยได้เมื่อผู้เล่นถือตั๋วย้ายออกจากที่นี่) */
  private takeSeat(playerId: string) {
    getPresence().sit({
      playerId,
      mapId: TOWN_MAP_ID,
      roomId: this.roomId,
      roomName: this.roomName,
      release: () => this.releasePlayer(playerId),
    });
  }

  /** ผู้เล่นเข้าห้องอื่นด้วยตั๋ว: เอาตัวละครออก ปิดที่นั่งรอต่อใหม่ ตัดหน้าเก่า (เมืองไม่มีบันทึกค้าง) */
  private async releasePlayer(playerId: string): Promise<void> {
    const rt = this.runtimeByPlayerId(playerId);
    getPresence().stand(playerId, this.roomId);
    if (!rt) return;
    const client = this.clients.getById(rt.sessionId);
    const pending = rt.reconnection;
    this.removeRuntime(rt);
    pending?.reject(new Error("moved"));
    client?.leave(CLOSE_CODE_MOVED);
    await this.departing.track(playerId, settleAnswers(rt));
  }

  private removeRuntime(rt: TownRuntime) {
    this.runtimes.delete(rt.sessionId);
    this.state.players.delete(rt.sessionId);
    this.exits.forget(rt.playerId);
  }

  private runtimeByPlayerId(playerId: string): TownRuntime | undefined {
    for (const rt of this.runtimes.values()) if (rt.playerId === playerId) return rt;
    return undefined;
  }

  private async sendInventory(client: Client, playerId: string) {
    try {
      const stacks = await getServices().save.getInventory(playerId);
      client.send(S2C.inventory, { stacks } satisfies InventorySnapshot);
    } catch (err) {
      console.error("[TownRoom] อ่านกระเป๋าไม่สำเร็จ", err);
    }
  }

  private reject(client: Client, requestId: string | undefined, reason: string) {
    client.send(S2C.rejected, rejection(requestId, reason));
  }

  // ---------- ข้อความจากเครื่องผู้เล่น ----------

  private handleInput(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    const msg = parseInput(raw);
    if (!rt || !msg || rt.state.disconnected) return;
    rt.move = { x: msg.moveX, y: msg.moveY };
  }

  /** (ลูกทีม ก 13 ธ.ค.) Dash ในเมือง: ไม่ว่าง = ได้ตั๋วย้ายแมพแล้ว · กติกาทั้งหมดอยู่ใน rooms/dash.ts */
  private handleDash(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt || rt.state.disconnected) return;
    this.now = this.readClock();
    const outcome = rt.dash.request(rt.state, parseDash(raw), this.now, this.exits.isFrozen(rt.playerId, this.now));
    if (outcome !== "started" && outcome !== "resent") this.reject(client, dashSeqOf(raw), outcome);
  }

  private async handleInteract(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const msg = parseInteract(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    const first = !rt.answers.has(msg.requestId);
    if (first) {
      rt.answers.set(msg.requestId, this.answerInteract(rt, msg));
      if (rt.answers.size > ANSWER_MEMORY) rt.answers.delete(rt.answers.keys().next().value!);
    }
    const outcome = await rt.answers.get(msg.requestId)!;
    client.send(outcome.answer.type, outcome.answer.payload);
    if (first && outcome.quests) client.send(S2C.quest, outcome.quests);
  }

  /** ตัดสินคำขอคุยครั้งแรกของ requestId นี้ ตำแหน่งที่ใช้คือตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ */
  private async answerInteract(rt: TownRuntime, msg: InteractMessage): Promise<InteractOutcome> {
    const npc = NPC_BY_ID.get(msg.targetId);
    const refuse = (reason: string): InteractOutcome => ({
      answer: { type: S2C.rejected, payload: rejection(msg.requestId, reason) },
      quests: null,
    });
    if (!npc || npc.mapId !== TOWN_MAP_ID) return refuse("unknown-target");
    if (npc.role === "ambient") return refuse("not-interactive");
    if (distance(rt.state, npc) > TALK_RANGE) return refuse("too-far");

    const event: InteractionEvent = { requestId: msg.requestId, targetId: npc.id, kind: npc.role, lines: [...npc.lines] };
    if (npc.shop) {
      event.kind = "shop";
      event.shop = { npcId: npc.id, offers: shopOffers() };
      return { answer: { type: S2C.interaction, payload: event }, quests: null };
    }
    let quests: QuestEvent | null = null;
    if (npc.role === "talk") {
      try {
        let changed = false;
        for (const quest of questsForTalk(npc.id)) {
          const r = await worldStore().advanceQuest({
            playerId: rt.playerId,
            questId: quest.id,
            eventId: talkEventId(npc.id),
            goal: quest.goal,
          });
          changed ||= r.changed;
        }
        if (changed) quests = await questSnapshot(rt.playerId);
      } catch (err) {
        // บันทึกภารกิจไม่สำเร็จ: ยังคุยได้ ภารกิจไม่นับ คุยครั้งหน้า (requestId ใหม่) ลองนับใหม่
        console.error("[TownRoom] บันทึกภารกิจไม่สำเร็จ", err);
      }
    }
    return { answer: { type: S2C.interaction, payload: event }, quests };
  }

  private async handleSell(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const shop = getServices().shop;
    if (!shop) return this.reject(client, requestId, "shop-unavailable");
    let job = rt.sales.get(requestId);
    if (!job) {
      // ถือตั๋วอยู่ (ยืนรอเปลี่ยนห้อง): ไม่รับคำขอขายใหม่ เหมือนตีและเก็บของในทุ่ง (คำขอที่ตอบไปแล้วยังได้ผลเดิม)
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = this.answerSell(rt, shop, raw as Record<string, unknown>, requestId);
      job = fresh;
      rt.sales.set(requestId, fresh);
      if (rt.sales.size > ANSWER_MEMORY) rt.sales.delete(rt.sales.keys().next().value!);
      fresh.catch(() => {
        if (rt.sales.get(requestId) === fresh) rt.sales.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.sellResult, { ...decision, inventory } satisfies SellResult);
      if (decision.ok) client.send(S2C.inventory, inventory);
    } catch (err) {
      console.error("[TownRoom] ขายไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * ตัดสินการขาย: ขายสำเร็จแล้ว (requestId เดิม) = ผลเดิมก่อนตรวจอย่างอื่น
   * แล้วตรวจร้าน → ระยะ (ตำแหน่งบนเซิร์ฟเวอร์ตอนได้รับคำขอ) → ของกับจำนวน (บริการร้าน) → ของที่มี (ฐานข้อมูล)
   */
  private async answerSell(rt: TownRuntime, shop: ShopService, raw: Record<string, unknown>, requestId: string): Promise<SellDecision> {
    const { npcId, itemTypeId, qty } = raw;
    const fail = (reason: SellFailReason): SellDecision => ({
      requestId,
      ok: false,
      reason,
      itemTypeId: typeof itemTypeId === "string" ? itemTypeId.slice(0, 64) : "",
      qty: typeof qty === "number" && Number.isFinite(qty) ? qty : 0,
      coinsGained: 0,
    });
    const done = (sale: SaleRecord): SellDecision => ({
      requestId,
      ok: true,
      itemTypeId: sale.itemTypeId,
      qty: sale.qty,
      coinsGained: sale.coinsGained,
    });

    const stored = await shop.findSale(rt.playerId, requestId);
    if (stored) return done(stored);
    const npc = typeof npcId === "string" ? NPC_BY_ID.get(npcId) : undefined;
    if (!npc || npc.mapId !== TOWN_MAP_ID || !npc.shop) return fail("not-shop");
    if (distance(rt.state, npc) > TALK_RANGE) return fail("too-far");
    const outcome = await shop.sell({ requestId, playerId: rt.playerId, npcId: npc.id, itemTypeId, qty });
    return typeof outcome === "string" ? fail(outcome) : done(outcome);
  }

  private async inventoryOf(playerId: string): Promise<InventorySnapshot> {
    return { stacks: await getServices().save.getInventory(playerId) };
  }

  // ---------- รอบเวลาของห้อง ----------

  private step(dtMs: number) {
    this.now = this.readClock();
    this.state.serverTime = this.now;
    const dt = dtMs / 1000;
    for (const rt of this.runtimes.values()) this.updatePlayer(rt, dt);
  }

  private updatePlayer(rt: TownRuntime, dt: number) {
    const p = rt.state;
    if (p.disconnected) return;
    // ได้ตั๋วแล้ว: ยืนรอเปลี่ยนห้อง ไม่เดินออกจากวงจุดเชื่อม
    if (this.exits.isFrozen(rt.playerId, this.now)) return;
    const len = Math.hypot(rt.move.x, rt.move.y);
    // (ลูกทีม ก) กำลัง Dash: พุ่งแทนการเดินรอบนี้
    if (!rt.dash.step(this.cfg.collision, p, this.now) && len > 0) {
      const speed = PLAYER.walkSpeed;
      const next = moveBody(this.cfg.collision, p.x, p.y, (rt.move.x / len) * speed * dt, (rt.move.y / len) * speed * dt, PLAYER.bodyRadius);
      p.x = next.x;
      p.y = next.y;
      p.facing = Math.atan2(rt.move.y, rt.move.x);
    }
    const transfer = this.exits.update(rt.playerId, p, this.now);
    if (transfer) {
      rt.move = { x: 0, y: 0 };
      rt.dash.stop(p, this.now);
      this.clients.getById(rt.sessionId)?.send(S2C.transfer, transfer);
    }
  }
}

/** รอคำขอคุยทุกอันที่ยังตัดสินไม่เสร็จ (บันทึกภารกิจ) ไม่ล้ม */
function settleAnswers(rt: TownRuntime): Promise<void> {
  return Promise.allSettled([...rt.answers.values(), ...rt.sales.values()]).then(() => {});
}

/** ราคารับซื้อทั้งหมด (ตามลำดับใน SELL_PRICES) */
function shopOffers(): { itemTypeId: string; price: number }[] {
  return Object.entries(SELL_PRICES).map(([itemTypeId, price]) => ({ itemTypeId, price }));
}

function rejection(requestId: string | undefined, reason: string): RejectedEvent {
  const event: RejectedEvent = { reason };
  if (requestId !== undefined) event.requestId = requestId;
  return event;
}
