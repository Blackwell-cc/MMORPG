// (G18.16 แชมป์ ทีม F 16 ธ.ค. 2026) ทดสอบโหลดแบบไม่มีหน้าจอ: บอท N ตัว (ไคลเอนต์ Colyseus ใน Node) เข้าทุ่งและเมือง
// เดินวนใกล้จุดเกิด บอทในทุ่งไล่ตีมอนที่ใกล้ที่สุด แล้ววัดจาก /health ของเซิร์ฟเวอร์: เวลาต่อรอบ CPU หน่วยความจำ อัตราข้อความ
// ใช้กับเซิร์ฟเวอร์ทดสอบของตัวเองเท่านั้น (tools/load/load-server.mts หรือ npm run beta บนเครื่องตัวเอง) ห้ามยิงเซิร์ฟเวอร์คนอื่น
//
//   npm run beta:load -- --url http://127.0.0.1:2902 --invite UPC-LOAD-TEST --bots 30 [--town 0.3] [--minutes 3] [--warmup 30] [--tail 10] [--out ผล.json]
//
// บอทชื่อ botT… เริ่มเมือง (load-server พาไป) · botF… เริ่มทุ่ง · ตัวละครถูกสร้างจริงในไฟล์บันทึกทิ้งได้ของเซิร์ฟเวอร์ทดสอบ
// (G18.23 18 ธ.ค.) เก็บเป็นช่วงละ 5 วินาทีด้วย ตั้งแต่ก่อนบอทเข้าจนบอทออกแล้ว --tail วินาที แยกขั้น idle join warmup measure leave
//   ฝั่งเซิร์ฟเวอร์จาก /health?windows= · ฝั่งบอท: ping ทุกบอททุก 1 วินาที (เวลาที่เซิร์ฟเวอร์ตอบ = ที่ผู้เล่นรู้สึก) และความหน่วงของโปรเซสบอทเอง
//   ผลเต็มอยู่ใน --out (ช่อง windows) · หน้าจอพิมพ์เฉพาะสรุป
//   เซิร์ฟเวอร์เปิด --commit-timing (G18.24): แต่ละช่วงมี COMMIT/checkpoint ของช่วงนั้น · สรุปขั้นมี commits · stalls = ช่วงสะดุดคู่กับ COMMIT
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { Client, type Room } from "@colyseus/sdk";
import { C2S, ROOM_FIELD, S2C, readJoinRedirect, type HitEvent, type TransferEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { BotPerson } from "./seed-bots.mts";
import { huntSpot, spreadSpot, spreadStats } from "./spread.mts";
import { slotPlace } from "./start-maps.mts";
import { PatchProbe, frameKind } from "./breakdown.mts";
import { BotWindows, STALL_MS, WINDOW_MS, appendWindows, stallList, summarizePhases, tagPhases, type BotCounters, type Marks, type ServerWindowLike } from "./samples.mts";
import { AUTO_TICK_MS, AutoPilot, type AutoDrop, type AutoMob, type AutoPlayer } from "./auto-bot.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const url = opt("url", "http://127.0.0.1:2902").replace(/\/$/, "");
const host = new URL(url).hostname;
if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(host)) {
  console.error("บอททดสอบโหลดยิงได้เฉพาะเซิร์ฟเวอร์ในเครื่องตัวเอง (127.0.0.1 / localhost)");
  process.exit(2);
}
if (["2567", "5173"].includes(new URL(url).port)) {
  console.error("พอร์ต 2567 และ 5173 เป็นของเครื่องพัฒนาของเจ้าของ ห้ามยิง");
  process.exit(2);
}
const invite = opt("invite", "");
const botCount = Number(opt("bots", "10"));
// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) --part k/n = โปรเซสนี้เปิดเฉพาะบอทที่ลำดับหาร n เหลือ k-1 จากบอททั้งหมด --bots
//   บอทหลายร้อยตัวในโปรเซสเดียวช้าเอง (ถอดรหัสสถานะ) จึงแบ่งหลายโปรเซสโดยแมพและจุดยืนของบอทแต่ละตัวไม่เปลี่ยน
const part = /^(\d+)\/(\d+)$/.exec(opt("part", "1/1"));
if (!part || Number(part[1]) < 1 || Number(part[1]) > Number(part[2])) {
  console.error("--part ต้องเป็น k/n เช่น 1/4");
  process.exit(2);
}
const partOf = Number(part[2]);
const partAt = Number(part[1]) - 1;
const townShare = Number(opt("town", "0.3"));
const minutes = Number(opt("minutes", "3"));
const warmupSec = Number(opt("warmup", "30"));
const rampMs = Number(opt("ramp", "150"));
const out = opt("out", "");
const label = opt("label", `N${botCount}`);
const tailSec = Number(opt("tail", "10"));
const runTag = randomBytes(3).toString("hex");
// (G18.69 แชมป์ E 23 ธ.ค.) --spread on = บอทในทุ่งเดินไปจุดของตัวเองที่กระจายทั่วแมพก่อน (spread.mts) แล้วจึงล่าและเดินเล่นรอบจุดนั้น
//   ติดน้ำหรือของกีดขวาง (3 วินาทีเข้าใกล้ไม่ถึง 40) = ใช้จุดที่ยืนอยู่ · off (ค่าเดิม) = ทุกตัวล่ารอบจุดเกิดของแมพด้วยกัน
const spread = opt("spread", "off");
if (spread !== "on" && spread !== "off") {
  console.error("--spread ต้องเป็น on หรือ off");
  process.exit(2);
}
// (G18.70 แชมป์ ทีม H 23 ธ.ค.) --maps <n> = เซิร์ฟเวอร์วนบอทในทุ่งไป n แมพ (load-server --field-map หลายแมพ · start-maps.mts)
//   --spread on จึงกระจายตามลำดับของบอทในแมพของตัวเอง ไม่ใช่ลำดับในบอททุ่งทั้งหมด · ล้มแล้วฟื้นนับใน bots_side.deaths
const mapCount = Number(opt("maps", "1"));
// (G18.73 แชมป์ E 23 ธ.ค.) --breakdown on (ค่าตั้งต้น) = นับไบต์ที่ได้รับแยกตามชนิดเฟรมและชนิดข้อความ (ทุกบอท)
//   และบอททุ่งตัวแรกประมาณไบต์ patch ของตัวเอง ผู้เล่นอื่น มอน ของดรอป (breakdown.mts) · off = ไม่นับ
const breakdown = opt("breakdown", "on");
if (breakdown !== "on" && breakdown !== "off") {
  console.error("--breakdown ต้องเป็น on หรือ off");
  process.exit(2);
}
// (G18.70 แชมป์ ทีม H 25 ธ.ค.) --auto on = บอทในทุ่งล่าแบบ AUTO ของเกม (auto-bot.mts: huntOrder ฟันฉับ เก็บของ C2S.autoArea) ทุก 140 ms
//   แทนการไล่มอนใกล้สุดแล้วตีธรรมดา · --spread on: ถึงจุดของตัวเองแล้วจึงเริ่ม AUTO ที่จุดนั้น · off (ค่าเดิม) = แบบเดิม
const auto = opt("auto", "off");
if (auto !== "on" && auto !== "off") {
  console.error("--auto ต้องเป็น on หรือ off");
  process.exit(2);
}
if (!Number.isInteger(mapCount) || mapCount < 1) {
  console.error("--maps ต้องเป็นจำนวนเต็มตั้งแต่ 1");
  process.exit(2);
}

// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) --people <ไฟล์> = ตัวละครจาก seed-bots.mts (อาชีพ เลเวล สกิล อุปกรณ์ ยา) แทนตัวละครเปล่า
//   บอทใช้สกิลของอาชีพ และดื่มยาเมื่อเลือดหรือมานาต่ำเหมือน AUTO
const people = new Map((opt("people", "") ? (JSON.parse(readFileSync(opt("people", ""), "utf8")) as BotPerson[]) : []).map((p) => [p.index, p]));

// ---------- ตัวนับฝั่งบอท ----------
/**
 * (G18.69) --spread on: ล่าเฉพาะมอนที่ห่างจุดหยุดไม่เกิน HUNT_LEASH · เขตบ้าน = สายจูง + ระยะตี (140) + ระยะถึงจุด (120)
 * บอทที่ทำงานถูก (ล่ารอบจุดของตัวเอง) จึงอยู่ในเขตบ้านเสมอ
 */
const HUNT_LEASH = 800;
const HOME_ZONE = HUNT_LEASH + 140 + 120;
// (G18.69 แชมป์ E 23 ธ.ค.) --churn <n> = ในขั้นวัด ทุก 60/n วินาที บอททุ่ง 1 ตัว (สุ่ม ไม่ใช่บอทสำรวจตัวแรก) ออกจากเกม
//   แล้วเข้าใหม่ด้วยตัวละครเดิมหลังหายไป 5–30 วินาที เหมือนคนเข้าออกตอนเย็น ใช้กับรอบวัด heap ยาว · 0 = ไม่มี (ค่าตั้งต้น)
const churnPerMin = Number(opt("churn", "0"));
if (!(churnPerMin >= 0)) {
  console.error("--churn ต้องเป็นตัวเลขตั้งแต่ 0");
  process.exit(2);
}
// (G18.73 แชมป์ E 23 ธ.ค.) ตรวจว่าไม่มีใครพลาดผลฮิตที่ต้องได้ (สวิตช์ areaEvents): บอททุ่ง COVER_BOTS ตัวแรกจดมอนที่ตีและผลฮิตที่ได้
//   ผลฮิตบนมอนทุกครั้งมีผู้ตีเป็นบอทซึ่งได้ของตัวเองเสมอ รวมของทุกบอท = ผลฮิตทั้งหมด · ผลฮิตบนมอนที่บอทตัวอย่างตีภายใน 0.2–7 วินาทีก่อน
//   ต้องถึงบอทตัวนั้น (ห้องนับว่าล็อกอยู่ 8 วินาที) · ไม่ถึง = missed · บอทตัวอย่างไม่ออกเข้าใหม่ (--churn)
const COVER_BOTS = 8;
const hitsSeen = new Map<string, { targetId: string; monster: boolean; at: number }>();
const hitKeyOf = (h: HitEvent) => `${h.actionId}:${h.hitIndex}:${h.targetId}`;
/** (G3.7) ล้มแล้วไปเมืองตามตั๋ว อยู่ในเมืองเท่านี้แล้วออกเข้าใหม่ที่แมพของตัวเอง (ms) */
const TOWN_STAY_MS = 1500;
const tally = { deaths: 0, returns: 0, joined: 0, joinFailed: 0, rejoins: 0, cycles: 0, online: 0, sent: 0, recvMsgs: 0, recvBytes: 0, patches: 0, attacks: 0, skills: 0, pickups: 0, potions: 0, rejected: {} as Record<string, number>, errors: [] as string[] };
/** ช่วงละ 5 วินาทีฝั่งบอท (สร้างก่อนบอทตัวแรกเข้า) */
let botWindows: BotWindows | null = null;
/** (G18.73) ไบต์ที่ได้รับรวมทุกบอท แยกตาม frameKind · บอทสำรวจหนึ่งตัว: ประมาณต่อส่วน และไบต์ patch จริงของมัน */
const byKind = new Map<string, number>();
const probe = new PatchProbe();
const probeActual = { patch: 0 };

type Vec = { x: number; y: number };
type Mon = AutoMob & { mode: string };
type Me = { id: string; x: number; y: number; hp: number; maxHp: number; downAt: number };
/** (G18.70) ห้องที่ AUTO อ่าน */
type AutoRoomState = {
  serverTime?: number;
  nearMonsters?: boolean;
  players?: { forEach(fn: (p: AutoPlayer) => void): void };
  drops?: { forEach(fn: (d: AutoDrop, id: string) => void): void };
};
type Seen = { name?: string; x: number; y: number };

class Bot {
  private room: Room | null = null;
  private stopping = false;
  /** (G18.69 --churn) กำลังออกแล้วเข้าใหม่ · ended = จบรอบแล้ว ห้ามเข้าใหม่ */
  private cycling = false;
  /** (G3.7) กำลังแวะเมืองหลังล้ม: ไม่เดินไม่ตี */
  private visiting = false;
  /** (G18.73) บอทตัวอย่างของการตรวจผลฮิต: มอนที่ตี (เวลาส่ง) และผลฮิตที่ได้ */
  private readonly aims = new Map<string, number[]>();
  private readonly got = new Set<string>();
  get covered(): boolean {
    return !this.town && this.fieldIndex < COVER_BOTS;
  }
  private ended = false;
  private anchor: Vec | null = null;
  private dir: Vec = { x: 0, y: 0 };
  private nextTurn = 0;
  /** (G18.69 --spread on) จุดที่ต้องเดินไปก่อน · undefined = ยังไม่คำนวณ · null = ถึงแล้วหรือไม่มี */
  private spot: Vec | null | undefined;
  private travel: { at: number; d: number } | undefined;
  private nextAttack = 0;
  /** (G18.171) จุดเกิดมอนของแมพจากห้อง (--people) ใช้เลือกที่ตั้ง AUTO */
  private sites: [string, number, number][] | undefined;
  private mp = 0;
  private maxMp = 0;
  private nextPotion = 0;
  private seq = 0;
  private attackSeq = 0;
  private timer: NodeJS.Timeout | null = null;
  private nextPing = 0;
  private pingPending = false;
  /** (G18.70) ล้มอยู่หรือไม่ (นับครั้งที่ล้ม) */
  private down = false;
  /** (G18.69) --spread on: จุดประจำของบอท (ฟื้นที่จุดเกิดแล้วเดินกลับมาที่นี่) · null = ไม่มี */
  private home: Vec | null = null;
  /** (G18.70 --auto on) AUTO ของบอทนี้ · บอทเมืองไม่มี */
  readonly pilot: AutoPilot | null;
  readonly key: string;
  readonly name: string;

  constructor(
    private readonly client: Client,
    readonly index: number,
    readonly town: boolean,
    /** ลำดับในบอททุ่ง (0..) สำหรับ --spread */
    readonly fieldIndex = 0,
  ) {
    const person = people.get(index);
    this.key = person?.key ?? `load-${runTag}-${index}-${randomBytes(8).toString("hex")}`;
    this.name = person?.name ?? `${town ? "botT" : "botF"}${runTag.slice(0, 3)}${index}`;
    this.pilot = auto === "on" && !town ? new AutoPilot(person && { job: person.job, ranks: person.ranks }) : null;
  }

  /** ticket = ไปตามตั๋วย้ายแมพ (ล้มแล้วกลับเมือง) */
  async start(why: "join" | "cycle" | "town" | "return" = "join", ticket?: TransferEvent): Promise<void> {
    let roomName = ticket?.roomName ?? ROOM_FIELD;
    let transferTicket = ticket?.ticket;
    for (let i = 0; i < 4; i++) {
      try {
        this.room = await this.client.joinOrCreate(roomName, { playerKey: this.key, name: this.name, inviteCode: invite || undefined, ...(transferTicket ? { transferTicket } : {}) });
        break;
      } catch (err) {
        const redirect = readJoinRedirect(err);
        if (!redirect) throw err;
        roomName = redirect.roomName;
        transferTicket = undefined;
      }
    }
    const room = this.room;
    if (!room) throw new Error("พาไปห้องอื่นเกิน 4 ครั้ง");
    room.onMessage("*", () => tally.recvMsgs++);
    if (this.pilot) {
      const pilot = this.pilot;
      pilot.reset();
      if (people.size) {
        room.onMessage(S2C.monsterSitesResult, (e: { sites: [string, number, number][] }) => {
          this.sites = e.sites;
        });
        if (why !== "town") room.send(C2S.monsterSites, {});
      }
      room.onMessage(S2C.rejected, (e: { reason?: string }) => {
        tally.recvMsgs++;
        tally.rejected[e.reason ?? "?"] = (tally.rejected[e.reason ?? "?"] ?? 0) + 1;
      });
      room.onMessage(S2C.growth, (e: { mp?: number; maxMp?: number }) => {
        tally.recvMsgs++;
        if (typeof e.mp === "number") this.mp = e.mp;
        if (typeof e.maxMp === "number") this.maxMp = e.maxMp;
        pilot.growth(e);
      });
    }
    room.onMessage(S2C.transfer, (e: TransferEvent) => {
      tally.recvMsgs++;
      void this.viaTown(e);
    });
    // (G18.73) ข้อความที่มีตัวรับเฉพาะไม่ผ่าน "*" จึงนับเองด้วย
    room.onMessage(S2C.hit, (h: HitEvent) => {
      tally.recvMsgs++;
      const key = hitKeyOf(h);
      if (!hitsSeen.has(key)) hitsSeen.set(key, { targetId: h.targetId, monster: h.targetKind === "monster", at: Date.now() });
      if (this.covered) this.got.add(key);
    });
    // (G18.73) บอททุ่งตัวแรกเป็นบอทสำรวจ
    const isProbe = breakdown === "on" && !this.town && this.fieldIndex === 0 && why !== "town";
    room.onStateChange(() => {
      tally.patches++;
      if (isProbe) probe.see(room.state as Parameters<PatchProbe["see"]>[0], room.sessionId);
    });
    try {
      // นับขนาดข้อมูลที่ได้รับ (สถานะ + ข้อความ) จากตัวเชื่อมต่อของ SDK
      const events = (room as unknown as { connection: { events: { onmessage?: (e: { data: ArrayBuffer | string }) => void } } }).connection.events;
      const orig = events.onmessage;
      if (orig) {
        events.onmessage = (e) => {
          const size = typeof e.data === "string" ? e.data.length : e.data.byteLength;
          tally.recvBytes += size;
          if (breakdown === "on") {
            const kind = frameKind(e.data);
            byKind.set(kind, (byKind.get(kind) ?? 0) + size);
            if (isProbe && kind === "patch") probeActual.patch += size;
          }
          orig(e);
        };
      }
    } catch {
      // ไม่มีตัวนับขนาดก็วัดอย่างอื่นต่อได้
    }
    room.onLeave((code) => {
      this.halt();
      tally.online = Math.max(0, tally.online - 1);
      if (this.stopping) return;
      tally.errors.push(`${this.name} หลุด ${code}`);
      tally.rejoins++;
      setTimeout(() => void (this.cycling ? Promise.resolve() : this.start()).catch((e) => tally.errors.push(`${this.name} เข้าใหม่ไม่ได้ ${String(e?.message ?? e)}`)), 1000 + Math.random() * 1000);
    });
    if (why === "cycle") tally.cycles++;
    else if (why === "return") tally.returns++;
    else if (why === "join") tally.joined++;
    tally.online++;
    this.pingPending = false;
    this.nextPing = Date.now() + Math.random() * 1000;
    this.timer = setInterval(() => this.think(), this.pilot ? AUTO_TICK_MS : 250);
  }

  /** ping หนึ่งครั้ง: เซิร์ฟเวอร์ตอบทันทีบนเธรดเกม เซิร์ฟเวอร์สะดุดเท่าไร ping ก็ช้าเท่านั้น · ยังไม่ได้คำตอบไม่ส่งซ้ำ */
  private ping(now: number): void {
    const room = this.room;
    if (!room || this.pingPending || now < this.nextPing) return;
    this.pingPending = true;
    this.nextPing = now + 1000;
    room.ping((ms) => {
      this.pingPending = false;
      botWindows?.ping(ms);
    });
  }

  private halt(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private send(type: string, msg: unknown): void {
    if (!this.room) return;
    this.room.send(type, msg);
    tally.sent++;
  }

  private move(x: number, y: number): void {
    const len = Math.hypot(x, y);
    const nx = len > 0 ? Math.round((x / len) * 100) / 100 : 0;
    const ny = len > 0 ? Math.round((y / len) * 100) / 100 : 0;
    if (nx === this.dir.x && ny === this.dir.y) return;
    this.dir = { x: nx, y: ny };
    this.send(C2S.input, { seq: ++this.seq, moveX: nx, moveY: ny });
  }

  private think(): void {
    const room = this.room;
    if (!room) return;
    this.ping(Date.now());
    if (this.visiting) return;
    const state = room.state as { players?: { get(id: string): Me | undefined }; monsters?: { forEach(fn: (m: Mon) => void): void } };
    const me = state.players?.get(room.sessionId);
    if (!me) return;
    this.anchor ??= { x: me.x, y: me.y };
    if (me.hp <= 0 || me.downAt > 0) {
      if (!this.down) {
        tally.deaths++;
        // (G3.7) เลือกกลับเมือง แล้วไปตามตั๋ว (viaTown) · คำขอหายก็ไปเองใน 30 วินาที
        this.send(C2S.revive, { requestId: `${this.name}-${++this.attackSeq}`, mode: "town" });
        // (G18.69) กลับมาที่จุดเกิดของแมพ: เดินกลับจุดประจำใหม่ จับเวลาติดใหม่ (ไม่งั้นเวลาที่ล้มอยู่นับเป็น "ติด")
        this.travel = undefined;
        if (this.home) this.spot = this.home;
      }
      this.down = true;
      return this.move(0, 0);
    }
    this.down = false;
    const now = Date.now();

    // (G18.69) --spread on: เดินไปจุดของตัวเองก่อน ยังไม่ล่า · ถึงหรือติดแล้วล่ารอบจุดที่ยืน
    if (spread === "on" && !this.town && this.spot !== null) {
      const mapId = (room.state as { mapId?: string }).mapId;
      if (people.size && !this.sites) return;
      if (this.spot === undefined && mapId) {
        // (G18.70) หลายแมพ: ลำดับและจำนวนบอทในแมพของตัวเอง
        const place = mapCount > 1 ? slotPlace(this.index, towns, botCount, mapCount) : { ordinal: this.fieldIndex, count: botCount - towns };
        this.spot = spreadSpot(mapId, place.ordinal, place.count) ?? null;
        if (this.sites?.length) this.spot = huntSpot(this.spot ?? me, this.sites, mapId);
        this.home = this.spot;
      }
      const spot = this.spot;
      if (spot) {
        const d = Math.hypot(spot.x - me.x, spot.y - me.y);
        if (!this.travel || d < this.travel.d - 40) this.travel = { at: now, d };
        if (d > 120 && now - this.travel.at < 3000) return this.move(spot.x - me.x, spot.y - me.y);
        this.spot = null;
        this.anchor = { x: me.x, y: me.y };
        this.move(0, 0);
      }
    }

    if (this.pilot && state.monsters) return this.autoThink(room.state as AutoRoomState, state.monsters, me, now);
    if (!this.town && state.monsters) {
      let best: Mon | null = null;
      let bestD = 700;
      state.monsters.forEach((m) => {
        if (m.hp <= 0 || m.mode === "dead") return;
        // (G18.69) มีจุดประจำ: ล่าเฉพาะรอบจุดนั้น ไม่ไล่มอนต่อกันจนออกไปไกล
        if (this.home && Math.hypot(m.x - this.anchor!.x, m.y - this.anchor!.y) > HUNT_LEASH) return;
        const d = Math.hypot(m.x - me.x, m.y - me.y);
        if (d < bestD) {
          best = m;
          bestD = d;
        }
      });
      const target = best as Mon | null;
      if (target) {
        if (bestD > 70) this.move(target.x - me.x, target.y - me.y);
        else this.move(0, 0);
        if (bestD < 140 && now >= this.nextAttack) {
          this.nextAttack = now + 600 + Math.random() * 300;
          tally.attacks++;
          this.send(C2S.attack, { requestId: `${this.name}-${++this.attackSeq}`, kind: "basic", aimX: target.x, aimY: target.y, targetId: target.id });
          if (this.covered) {
            const times = this.aims.get(target.id);
            if (times) times.push(Date.now());
            else this.aims.set(target.id, [Date.now()]);
          }
        }
        return;
      }
    }
    // เดินเล่นรอบจุดเกิด เปลี่ยนทิศทุก 1.5–3 วินาที ออกไกลเกิน 350 px แล้วเดินกลับ
    if (now >= this.nextTurn) {
      this.nextTurn = now + 1500 + Math.random() * 1500;
      const away = Math.hypot(me.x - this.anchor.x, me.y - this.anchor.y);
      if (away > 350) this.move(this.anchor.x - me.x, this.anchor.y - me.y);
      else if (Math.random() < 0.2) this.move(0, 0);
      else {
        const a = Math.random() * Math.PI * 2;
        this.move(Math.cos(a), Math.sin(a));
      }
    }
  }

  /** (G18.70 --auto on) หนึ่งรอบของ AUTO: จุดเริ่ม = จุดประจำ (--spread on) หรือจุดที่เข้าแมพ */
  private autoThink(state: AutoRoomState, monsters: { forEach(fn: (m: Mon) => void): void }, me: Me, now: number): void {
    const mobs: AutoMob[] = [];
    monsters.forEach((m) => {
      if (m.mode !== "dead" && m.hp > 0) mobs.push(m);
    });
    const drops: AutoDrop[] = [];
    state.drops?.forEach((d) => drops.push(d));
    const others: AutoPlayer[] = [];
    state.players?.forEach((p) => {
      if (p.id !== me.id && p.hp > 0) others.push(p);
    });
    const anchor = this.anchor ?? { x: me.x, y: me.y };
    const acts = this.pilot!.step({ me, anchor, mobs, drops, others, serverNow: state.serverTime ?? Date.now(), near: state.nearMonsters === true }, now);
    if (people.size && now >= this.nextPotion) {
      const item = me.hp < me.maxHp * 0.5 ? ITEM.hpPotionM : this.maxMp > 0 && this.mp < this.maxMp * 0.3 ? ITEM.mpPotionM : undefined;
      if (item) {
        this.nextPotion = now + 2600;
        tally.potions++;
        this.send(C2S.useItem, { requestId: `${this.name}-${++this.attackSeq}`, itemTypeId: item });
      }
    }
    for (const a of acts) {
      if (a.kind === "move") this.move(a.x, a.y);
      else if (a.kind === "stop") this.move(0, 0);
      else if (a.kind === "area") this.send(C2S.autoArea, a.area ?? {});
      else if (a.kind === "pickup") {
        tally.pickups++;
        this.send(C2S.pickup, { requestId: `${this.name}-${++this.attackSeq}`, dropId: a.dropId });
      } else {
        tally.attacks++;
        if (a.skillId) tally.skills++;
        const t = a.target;
        this.send(C2S.attack, { requestId: `${this.name}-${++this.attackSeq}`, kind: a.skillId ? "skill" : "basic", ...(a.skillId ? { skillId: a.skillId } : {}), aimX: Math.round(t.x), aimY: Math.round(t.y), targetId: t.id });
        if (this.covered) {
          const times = this.aims.get(t.id);
          if (times) times.push(Date.now());
          else this.aims.set(t.id, [Date.now()]);
        }
      }
    }
  }

  /** (G18.69) ตำแหน่งบอททุ่งทุกตัวในห้องเดียวกับตัวนี้ (ผู้เล่นส่งถึงทุกคน) */
  fieldBots(): Vec[] {
    const out: Vec[] = [];
    (this.room?.state as { players?: { forEach(fn: (p: Seen) => void): void } } | undefined)?.players?.forEach((p) => {
      if (p.name?.startsWith("botF")) out.push({ x: p.x, y: p.y });
    });
    return out;
  }

  /**
   * (G18.69 แก้ G18.70) --spread on: บอทอยู่ไหนเทียบกับจุดประจำ · ไม่มีจุดหรือยังไม่เข้า = undefined
   * home = ในเขตบ้าน (HOME_ZONE) · down = ล้มอยู่ · returning = เดินกลับจุด (หลังฟื้นที่จุดเกิดของแมพ)
   * lost = ยังยืนอยู่ ไม่ได้เดินกลับ แต่อยู่นอกเขตบ้าน (อาการบั๊กเดิม: ทิ้งจุดแล้วล่าแถวจุดเกิด)
   */
  place(): "home" | "down" | "returning" | "lost" | undefined {
    const me = (this.room?.state as { players?: { get(id: string): Me | undefined } } | undefined)?.players?.get(this.room!.sessionId);
    if (!this.home || !me) return undefined;
    if (this.down) return "down";
    if (this.spot) return "returning";
    return Math.hypot(me.x - this.home.x, me.y - this.home.y) <= HOME_ZONE ? "home" : "lost";
  }

  /** (G18.69) มอนในสถานะของบอทตัวนี้ (สวิตช์ปิด = ทั้งแมพ · เปิด = เฉพาะใกล้ตัว) · ยังไม่เข้า = undefined */
  monstersSeen(): number | undefined {
    return (this.room?.state as { monsters?: { size: number } } | undefined)?.monsters?.size;
  }

  /** (G18.69 --churn) ออนไลน์อยู่และพร้อมออกแล้วเข้าใหม่ */
  /** (G18.73) ผลฮิตบนมอนที่บอทนี้ตีอยู่ในช่วง [from, to] ที่ควรได้ และที่ไม่ได้ */
  coverage(from: number, to: number): { expected: number; missed: number } {
    let expected = 0;
    let missed = 0;
    for (const [key, h] of hitsSeen) {
      if (!h.monster || h.at < from || h.at > to) continue;
      const times = this.aims.get(h.targetId);
      if (!times || !times.some((t) => h.at >= t + 200 && h.at <= t + 7000)) continue;
      expected++;
      if (!this.got.has(key)) missed++;
    }
    return { expected, missed };
  }

  /** ออกจากห้องแบบตั้งใจ (ไม่นับเป็นหลุด) */
  private async quit(): Promise<void> {
    this.stopping = true;
    this.halt();
    try {
      // สายที่ขาดไปแล้วไม่ตอบการออก: รอไม่เกิน 2 วินาที
      await Promise.race([this.room?.leave(), sleep(2000)]);
    } catch {
      // ปิดอยู่แล้ว
    }
    this.room = null;
  }

  /** (G3.7) ล้มแล้วกลับเมือง: ไปตามตั๋วแบบหน้าเกม แล้วออกเข้าใหม่ที่แมพของตัวเอง (load-server botStartMap) และเดินกลับจุดประจำ */
  private async viaTown(ticket: TransferEvent): Promise<void> {
    if (this.cycling || this.ended || !this.room) return;
    this.cycling = this.visiting = true;
    this.aims.clear(); // (G18.73) ไม่อยู่ในทุ่งแล้ว ผลฮิตช่วงนี้ไม่ต้องได้
    try {
      await this.quit();
      if (this.ended) return;
      this.stopping = false;
      await this.start("town", ticket);
      await sleep(TOWN_STAY_MS);
      await this.quit();
      if (this.ended) return;
      this.stopping = this.down = this.visiting = false;
      await this.start("return");
      if (this.ended) await this.quit();
    } catch (e) {
      tally.errors.push(`${this.name} กลับจากเมืองไม่ได้ ${String((e as Error)?.message ?? e)}`);
    } finally {
      this.cycling = this.visiting = false;
    }
  }

  canCycle(): boolean {
    return !this.covered && !!this.room && !this.stopping && !this.cycling && !this.ended;
  }

  /** (G18.69 --churn) ออกจากเกม รอ awayMs แล้วเข้าใหม่ด้วยตัวละครเดิม · ฟื้นแล้วเดินกลับจุดประจำเหมือนหลังล้ม */
  async cycle(awayMs: number): Promise<void> {
    const room = this.room;
    if (!room || !this.canCycle()) return;
    this.cycling = true;
    this.stopping = true;
    this.halt();
    try {
      await room.leave();
    } catch {
      // ปิดอยู่แล้ว
    }
    this.room = null;
    await sleep(awayMs);
    try {
      if (this.ended) return;
      this.stopping = false;
      this.down = false;
      this.travel = undefined;
      if (this.home) this.spot = this.home;
      await this.start("cycle");
    } catch (e) {
      tally.errors.push(`${this.name} เข้าใหม่ (churn) ไม่ได้ ${String((e as Error)?.message ?? e)}`);
    } finally {
      this.cycling = false;
    }
  }

  async stop(): Promise<void> {
    this.ended = true;
    this.stopping = true;
    this.halt();
    try {
      await this.room?.leave();
    } catch {
      // ปิดอยู่แล้ว
    }
  }
}

// ---------- ตัวอ่าน /health ----------
type Health = {
  rooms: number;
  players: number;
  byRoom: Record<string, { rooms: number; players: number }>;
  tick: { avgMs: number; p95Ms: number; maxMs: number; total: number; totalMs: number };
  messages: { total: number; totalMs: number; errors: number };
  eventLoop: { p50Ms: number; p99Ms: number; maxMs: number; lastMinute: { p99Ms: number; maxMs: number } };
  memoryMB: { rss: number; heapUsed: number };
  cpuMicros: { user: number; system: number };
};
async function health(): Promise<Health & { at: number }> {
  const res = await fetch(`${url}/health`);
  return { ...((await res.json()) as Health), at: Date.now() };
}
type ServerWindow = ServerWindowLike & Record<string, unknown>;
/** ช่วงละ 5 วินาทีของเซิร์ฟเวอร์ที่จบหลัง since · เซิร์ฟเวอร์รุ่นที่ยังไม่มีช่วง = [] */
async function serverWindowsSince(since: number): Promise<ServerWindow[]> {
  try {
    const res = await fetch(`${url}/health?windows=${Math.max(0, Math.floor(since))}`);
    const body = (await res.json()) as { windows?: unknown };
    return Array.isArray(body.windows) ? (body.windows as ServerWindow[]) : [];
  } catch {
    return [];
  }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- เริ่ม ----------
const client = new Client(url);
const towns = Math.round(botCount * townShare);
const bots = Array.from({ length: botCount }, (_, i) => new Bot(client, i + 1, i < towns, i - towns)).filter((b) => (b.index - 1) % partOf === partAt);
/** บอทที่โปรเซสนี้เปิดจริง (ตัวหารของค่าต่อบอท) */
const mine = Math.max(1, bots.length);
console.log(`[load ${label}] บอท ${botCount} ตัว (เมือง ${towns} ทุ่ง ${botCount - towns}) · อุ่นเครื่อง ${warmupSec} วิ · วัด ${minutes} นาที · หลังออก ${tailSec} วิ · ${url}`);
const idle = await health();
const botCpu0 = process.cpuUsage();

// ---------- ช่วงละ 5 วินาที ตั้งแต่ก่อนบอทเข้าจนหลังบอทออก (G18.23) ----------
const marks: Marks = {};
const counters = (): BotCounters => ({ sent: tally.sent, attacks: tally.attacks, recvBytes: tally.recvBytes, patches: tally.patches, errors: tally.errors.length });
const botLoop = monitorEventLoopDelay({ resolution: 10 });
botLoop.enable();
const bw = new BotWindows(Date.now(), counters());
botWindows = bw;
const serverWins: ServerWindow[] = [];
let serverSince = idle.at - WINDOW_MS;
const sampleOnce = async (): Promise<void> => {
  bw.cut(Date.now(), counters(), tally.online, botLoop.count > 0 ? botLoop.max / 1e6 : 0);
  botLoop.reset();
  serverSince = appendWindows(serverWins, await serverWindowsSince(serverSince)) || serverSince;
};
let sampling: Promise<void> = Promise.resolve();
const sampler = setInterval(() => {
  sampling = sampling.then(sampleOnce);
}, WINDOW_MS);

marks.joinStart = Date.now();
const starts: Array<Promise<void>> = [];
for (const b of bots) {
  starts.push(
    b.start().catch((e) => {
      tally.joinFailed++;
      tally.errors.push(`${b.name} เข้าไม่ได้ ${String((e as Error)?.message ?? e)}`);
    }),
  );
  await sleep(rampMs);
}
void Promise.allSettled(starts).then(() => (marks.joinEnd = Date.now()));
await sleep(warmupSec * 1000);
marks.measureStart = Date.now();
// (G18.69 --churn) ทุก 60/n วินาที บอททุ่งที่ออนไลน์อยู่ 1 ตัวออกแล้วเข้าใหม่ (ไม่ใช่บอทสำรวจ ไบต์แยกชนิดจึงต่อเนื่อง)
const churnPool = bots.filter((x) => !x.town && x.fieldIndex > 0);
const churner =
  churnPerMin > 0 && churnPool.length
    ? setInterval(() => {
        const ready = churnPool.filter((x) => x.canCycle());
        const pick = ready[Math.floor(Math.random() * ready.length)];
        if (pick) void pick.cycle(5000 + Math.random() * 25000);
      }, 60_000 / churnPerMin)
    : undefined;
const a = await health();
const tallyA = { ...tally, errors: [] };
const byKindA = new Map(byKind);
const probeA = { ...probe.bytes };
const probeActualA = probeActual.patch;
const samples: Array<Health & { at: number }> = [a];
// (G18.70) ที่อยู่ของบอทที่มีจุดประจำ นับทุก 5 วินาทีตลอดช่วงวัด (ไม่ใช่ภาพเดียวตอนจบ)
const places = { home: 0, down: 0, returning: 0, lost: 0 };
const notePlaces = () => {
  for (const x of bots) {
    const at = x.place();
    if (at) places[at]++;
  }
};
notePlaces();
const end = Date.now() + minutes * 60_000;
while (Date.now() < end) {
  await sleep(Math.min(5000, Math.max(0, end - Date.now())));
  samples.push(await health());
  notePlaces();
}
const b = samples[samples.length - 1]!;
const botCpu = process.cpuUsage(botCpu0);
const botWallMs = Date.now() - idle.at || 1;
// (G18.69) บอททุ่งกระจายแค่ไหนตอนจบช่วงวัด
const spreadAt = spreadStats(bots.find((x) => !x.town && x.fieldBots().length)?.fieldBots() ?? []);
// (G18.69 แก้ G18.70) บอทที่มีจุดประจำ: กี่ % ของเวลาไม่หลง (อยู่เขตบ้าน ล้ม หรือเดินกลับ) · ไม่มี = --spread off)
const placeCount = places.home + places.down + places.returning + places.lost;
const pctOf = (n: number) => Math.round((n / placeCount) * 100);
const atHomePct = placeCount ? 100 - pctOf(places.lost) : undefined;
const placesPct = placeCount ? { home: pctOf(places.home), down: pctOf(places.down), returning: pctOf(places.returning), lost: pctOf(places.lost) } : undefined;
// (G18.69) มอนในสถานะของบอททุ่งแต่ละตัว ตอนจบช่วงวัด
const seen = bots.filter((x) => !x.town).map((x) => x.monstersSeen()).filter((n): n is number => n !== undefined).sort((p, q) => p - q);
const view = seen.length ? { fieldBots: seen.length, monstersMin: seen[0]!, monstersMedian: seen[Math.floor(seen.length / 2)]!, monstersMax: seen[seen.length - 1]! } : undefined;
if (churner) clearInterval(churner);
// (G18.73) รอข้อความที่ยังมาไม่ถึง 1 วินาที แล้วนับผลฮิตที่ควรได้ในช่วงวัด (ไม่นับวินาทีสุดท้าย)
await sleep(1000);
const coverRows = bots.filter((x) => x.covered).map((x) => x.coverage(marks.measureStart!, end - 1000));
const coverage = { sampleBots: coverRows.length, expected: coverRows.reduce((a, r) => a + r.expected, 0), missed: coverRows.reduce((a, r) => a + r.missed, 0) };
marks.leaveStart = Date.now();
await Promise.all(bots.map((x) => x.stop()));
// เก็บต่อหลังบอทออก (เซิร์ฟเวอร์บันทึกตัวละครตอนออก)
await sleep(tailSec * 1000);
clearInterval(sampler);
await sampling;
await sampleOnce();
botLoop.disable();
tagPhases(serverWins, marks);
tagPhases(bw.list, marks);

const sec = (b.at - a.at) / 1000;
const cpuMs = (b.cpuMicros.user + b.cpuMicros.system - a.cpuMicros.user - a.cpuMicros.system) / 1000;
const ticks = b.tick.total - a.tick.total;
const msgs = b.messages.total - a.messages.total;
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
// (G18.73) KB/s ต่อบอทแยกตามชนิดเฟรม/ข้อความ ในช่วงวัด · บอทสำรวจ: ประมาณต่อส่วน เทียบไบต์ patch จริงของมัน
const kbps = (bytes: number, bots = 1) => Math.round((bytes / 1024 / sec / bots) * 100) / 100;
const breakdownOut = breakdown === "on" ? {
  perBotKBps: Object.fromEntries([...byKind].map(([k, v]) => [k, kbps(v - (byKindA.get(k) ?? 0), mine)] as const).filter(([, v]) => v > 0).sort((p, q) => q[1] - p[1])),
  probe: {
    estimatedPatchKBps: Object.fromEntries(Object.entries(probe.bytes).map(([k, v]) => [k, kbps(v - probeA[k as keyof typeof probeA])])),
    actualPatchKBps: kbps(probeActual.patch - probeActualA),
  },
} : undefined;
/** (G18.171) AUTO ของบอทสั่งอะไรบ้าง รวมต่ออาชีพ */
function orderCounts(): Record<string, Record<string, number>> {
  const all: Record<string, Record<string, number>> = {};
  for (const x of bots) {
    if (!x.pilot) continue;
    const row = (all[people.get(x.index)?.job ?? "novice"] ??= {});
    for (const [k, n] of Object.entries(x.pilot.orders)) row[k] = (row[k] ?? 0) + n;
  }
  return all;
}
const result = {
  label,
  bots: bots.length,
  ...(partOf > 1 ? { part: `${partAt + 1}/${partOf}`, totalBots: botCount } : {}),
  town: bots.filter((x) => x.town).length,
  field: bots.filter((x) => !x.town).length,
  spread: { mode: spread, ...spreadAt, ...(atHomePct === undefined ? {} : { atHomePct, places: placesPct }) },
  view,
  breakdown: breakdownOut,
  coverage,
  seconds: Math.round(sec),
  players: b.players,
  rooms: b.byRoom,
  server: {
    cpuPct: r1((cpuMs / (sec * 1000)) * 100),
    tickAvgMs: ticks ? r2((b.tick.totalMs - a.tick.totalMs) / ticks) : 0,
    tickP95MsWorst: r2(Math.max(...samples.map((s) => s.tick.p95Ms))),
    tickMaxMs: r2(Math.max(...samples.map((s) => s.tick.maxMs))),
    ticksPerSec: r1(ticks / sec),
    msgsInPerSec: r1(msgs / sec),
    msgHandlerAvgMs: msgs ? Math.round(((b.messages.totalMs - a.messages.totalMs) / msgs) * 1000) / 1000 : 0,
    msgErrors: b.messages.errors - a.messages.errors,
    eventLoopP99MsWorst: r2(Math.max(...samples.map((s) => s.eventLoop.lastMinute.p99Ms), b.eventLoop.p99Ms)),
    eventLoopMaxMs: r2(Math.max(...samples.map((s) => s.eventLoop.maxMs))),
    rssMB: { idle: idle.memoryMB.rss, max: Math.max(...samples.map((s) => s.memoryMB.rss)) },
    heapMB: { idle: idle.memoryMB.heapUsed, max: Math.max(...samples.map((s) => s.memoryMB.heapUsed)), measureStart: a.memoryMB.heapUsed, measureEnd: b.memoryMB.heapUsed },
  },
  bots_side: {
    joined: tally.joined,
    joinFailed: tally.joinFailed,
    rejoins: tally.rejoins,
    ...(churnPerMin > 0 ? { churn: { perMin: churnPerMin, cycles: tally.cycles } } : {}),
    sentPerSec: r1((tally.sent - tallyA.sent) / sec),
    attacksPerSec: r1((tally.attacks - tallyA.attacks) / sec),
    ...(auto === "on" ? { auto: { skillsPerSec: r1((tally.skills - tallyA.skills) / sec), pickupsPerSec: r1((tally.pickups - tallyA.pickups) / sec), potionsPerSec: r1((tally.potions - tallyA.potions) / sec), rejected: tally.rejected, orders: orderCounts() } } : {}),
    recvKBpsPerBot: r2((tally.recvBytes - tallyA.recvBytes) / 1024 / sec / mine),
    recvKBpsTotal: r1((tally.recvBytes - tallyA.recvBytes) / 1024 / sec),
    patchesPerSecPerBot: r1((tally.patches - tallyA.patches) / sec / mine),
    msgsPerSecPerBot: r1((tally.recvMsgs - tallyA.recvMsgs) / sec / mine),
    botProcessCpuPct: r1(((botCpu.user + botCpu.system) / 1000 / botWallMs) * 100),
    deaths: tally.deaths,
    returns: tally.returns,
    deathsPerMinPerBot: r2((tally.deaths - tallyA.deaths) / (sec / 60) / mine),
    errors: tally.errors.slice(0, 20),
  },
  // แยกตามขั้น: ค่า server.* ข้างบนวัดรวมตั้งแต่เปิดเซิร์ฟเวอร์ (ความหน่วงทั้งนาทีปนช่วงเปิดและบอทเข้า) ให้ดูที่นี่แทน
  phases: summarizePhases(serverWins, bw.list),
  // ช่วงที่ event loop ค้างถึง STALL_MS คู่กับ COMMIT/checkpoint ของช่วงเดียวกัน (มีเมื่อเซิร์ฟเวอร์เปิด --commit-timing)
  commitTiming: serverWins.some((w) => w.commits !== undefined),
  stalls: stallList(serverWins),
  windows: {
    windowMs: WINDOW_MS,
    stallMs: STALL_MS,
    marks,
    /** เซิร์ฟเวอร์รุ่นที่ยังไม่มี /health?windows= ได้รายการว่าง */
    server: serverWins,
    bots: bw.list,
  },
};
const { windows: _windows, ...brief } = result;
console.log(JSON.stringify(out ? brief : result, null, 2));
if (!serverWins.length) console.log(`[load ${label}] เซิร์ฟเวอร์ไม่ส่งช่วง 5 วินาที (รุ่นเก่า?) มีแต่ฝั่งบอท`);
if (out) {
  writeFileSync(out, JSON.stringify(result, null, 2));
  console.log(`[load ${label}] ช่วงเซิร์ฟเวอร์ ${serverWins.length} ช่วง ฝั่งบอท ${bw.list.length} ช่วง → ${out}`);
}
process.exit(tally.joinFailed > 0 ? 1 : 0);
