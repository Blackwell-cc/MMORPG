// (G12.18 แชมป์ 23 ธ.ค.) จำลองเดินตามคลิกด้วยโค้ดจริงของเกม: ClickMover · InputSender · LocalPredictor · ServerDelay
// กับเซิร์ฟเวอร์ปลอมแบบเดียวกับ FieldRoom: รับทิศล่าสุด (ข้อความหลังทับข้อความก่อน) เดินทีละจังหวะ 50 ms เต็มจังหวะ
// ลำดับต่อเฟรมเหมือน FieldScene.updateSelf: steer → ส่ง → เดินตัวที่ทาย → เทียบกับสถานะเซิร์ฟเวอร์ที่เพิ่งมาถึง
// ใช้ทั้งในเทสต์ (steady-walk.test.ts) และสคริปต์รายงาน (tools/steady-walk-report.mts)
import { compileCollision, emptyCollisionWorld, moveBody } from "@upclass/shared/rules/collision.ts";
import { ClickMover } from "../src/logic/click-move.ts";
import { eightWay } from "../src/logic/route.ts";
import { InputSender, MOVE_STALE_MS, normalize, type Vec2 } from "../src/logic/input.ts";
import { LocalPredictor } from "../src/logic/prediction.ts";
import { SERVER_DELAY_DEFAULTS, ServerDelay } from "../src/logic/server-delay.ts";
import { GAME_RULES, TUNING } from "../src/config/tuning.ts";

export const SIM_TICK_MS = 50;

export interface WalkSimOptions {
  fps: number;
  /** ทิศจากจุดเริ่มไปที่หมาย (องศา 0 = ขวา 90 = ลง) */
  bearingDeg: number;
  distance: number;
  /** ping (ไปกลับ) ms · ไปทางเดียว = ครึ่งหนึ่ง */
  pingMs: number;
  /** จังหวะเซิร์ฟเวอร์เริ่มที่ ms นี้ (0 ถึง 50) ให้จังหวะไม่ตรงกับเฟรม */
  tickPhaseMs?: number;
  /** เน็ตค้างทั้งสองทาง: ตั้งแต่ ms นี้หลังคลิก นาน stallMs (ข้อความกองไว้ ถึงพร้อมกันตอนหาย) */
  stallAtMs?: number;
  stallMs?: number;
  /** แบบเดิมก่อน G12.18: ส่งทุกครั้งที่ทิศเปลี่ยน และตัวที่ทายเดินด้วยทิศที่อยากไป (ไว้เทียบก่อน/หลัง) */
  legacy?: boolean;
  /** เลี้ยวด้วย eightWay ดิบทุกเฟรม (ไม่ผ่าน ClickMover.hold) = กรณีแย่สุดที่ H จำลอง: ทิศสลับทุกเฟรมได้ */
  rawSteer?: boolean;
  /** ที่หมายเป็นมอนที่เดินอยู่ (px/s ตั้งฉากกับทางเดิน) · เดินตามแบบ AUTO/คลิกมอน: follow + หยุดในระยะตี */
  targetSpeed?: number;
  /** กำแพงยาวขนานทางเดิน ห่างจากเส้นตรงเท่านี้ (px) ฝั่งที่ทิศ 8 ทางจะเอียงเข้าหา · ตัวไถลตามกำแพง */
  wallOffset?: number;
}

export interface WalkSimResult {
  /** ข้อความเดินที่ส่งตั้งแต่คลิกจนหยุด */
  messages: number;
  /** ข้อความต่อวินาที (เฉลี่ยช่วงเดิน) */
  perSec: number;
  /** มากสุดในหนึ่งวินาทีใด ๆ */
  maxInOneSec: number;
  /** มากสุดที่เซิร์ฟเวอร์ได้รับในจังหวะเดียว (ข้อความกองตอนเน็ตค้าง) */
  maxPerTick: number;
  /** ทางที่ตัวเราเดินบนจอ (px) */
  pathPx: number;
  /** ทางที่เซิร์ฟเวอร์เดิน (px) */
  serverPathPx: number;
  /** คลิกถึงเดินตามคลิกจบ (ms) */
  arriveMs: number;
  stop: string | undefined;
  /** ระยะจากที่หมายตอนจบ: ตัวที่ทาย และเซิร์ฟเวอร์ (หลังนิ่งแล้ว) */
  endPx: number;
  serverEndPx: number;
  /** ความคลาดมากสุดที่ reconcile วัดได้ระหว่างเดิน (px) */
  maxErrPx: number;
  /** ส่วนแก้มากสุดในเฟรมเดียว (ตัวกระตุกให้เห็น px) */
  maxNudgePx: number;
  /** ทิศที่ทายใช้ ≠ ทิศที่ส่งล่าสุด (เฟรม) */
  mismatchFrames: number;
}

function wallWorld(o: WalkSimOptions) {
  // กำแพงกล่องยาวเอียงตามทิศเดิน ทำเป็นกล่องเล็กเรียงกัน (ของกีดขวางเป็นกล่องแนวตรง)
  const a = (o.bearingDeg * Math.PI) / 180;
  const props = [];
  for (let s = -200; s <= o.distance + 200; s += 12) {
    const x = 2000 + Math.cos(a) * s - Math.sin(a) * -(o.wallOffset! + 6);
    const y = 2000 + Math.sin(a) * s + Math.cos(a) * -(o.wallOffset! + 6);
    props.push({ id: "post", x, y });
  }
  return compileCollision({ id: "sim", width: 8000, height: 8000, props } as never, { post: { colliders: [{ shape: "circle", dx: 0, dy: 0, r: 8 }] } } as never);
}

/** เดินตามคลิกหนึ่งครั้งบนแมพว่าง */
export function simulateWalk(o: WalkSimOptions): WalkSimResult {
  const oneWay = o.pingMs / 2;
  const frameMs = 1000 / o.fps;
  const world = o.wallOffset === undefined ? emptyCollisionWorld(8000, 8000) : wallWorld(o);
  const start = { x: 2000, y: 2000 };
  const a = (o.bearingDeg * Math.PI) / 180;
  const goal = { x: start.x + Math.cos(a) * o.distance, y: start.y + Math.sin(a) * o.distance };

  const predictor = new LocalPredictor({ speed: GAME_RULES.walkSpeed, bounds: { width: 8000, height: 8000 }, collision: { world, radius: GAME_RULES.bodyRadius }, ...TUNING.prediction });
  const delay = new ServerDelay(SERVER_DELAY_DEFAULTS(SIM_TICK_MS));
  const sender = new InputSender();
  const click = new ClickMover({ radius: GAME_RULES.bodyRadius });
  click.setWorld(world);

  const server = { x: start.x, y: start.y, move: { x: 0, y: 0 } as Vec2 };
  const toServer: Array<{ at: number; move: Vec2 }> = [];
  const toClient: Array<{ at: number; x: number; y: number; serverTime: number }> = [];
  const stallFrom = o.stallAtMs ?? Infinity;
  const stallTo = stallFrom + (o.stallMs ?? 0);
  const deliver = (t: number) => (t >= stallFrom && t < stallTo ? stallTo : t);

  let now = 0;
  let nextTick = o.tickPhaseMs ?? 17;
  let lastPatch: { x: number; y: number; serverTime: number } | undefined;
  let seenAt = 0;
  let clickAt = Infinity;
  let clicked = false;
  let messages = 0;
  const sendTimes: number[] = [];
  let maxPerTick = 0;
  let pathPx = 0;
  let serverPathPx = 0;
  let maxErrPx = 0;
  let maxNudgePx = 0;
  let mismatchFrames = 0;
  let arriveMs = Number.NaN;
  let stop: string | undefined;
  let doneAt = Infinity;
  predictor.reset(start.x, start.y, 0);

  const tickServer = (t: number) => {
    let got = 0;
    while (toServer.length && toServer[0]!.at <= t) {
      server.move = toServer.shift()!.move;
      got++;
    }
    maxPerTick = Math.max(maxPerTick, got);
    const d = normalize(server.move);
    const step = (GAME_RULES.walkSpeed * SIM_TICK_MS) / 1000;
    const p = moveBody(world, server.x, server.y, d.x * step, d.y * step, GAME_RULES.bodyRadius);
    if (clicked) serverPathPx += Math.hypot(p.x - server.x, p.y - server.y);
    server.x = p.x;
    server.y = p.y;
    toClient.push({ at: deliver(t + oneWay), x: server.x, y: server.y, serverTime: t });
  };

  for (let frame = 0; now < 40_000; frame++) {
    now = frame * frameMs;
    while (nextTick <= now) {
      tickServer(nextTick);
      nextTick += SIM_TICK_MS;
    }
    let fresh: typeof lastPatch;
    while (toClient.length && toClient[0]!.at <= now) fresh = toClient.shift()!;
    if (fresh) {
      lastPatch = fresh;
      seenAt = now;
    }

    // ยืนนิ่ง 600 ms ก่อน (ServerDelay ต้องเห็นเซิร์ฟเวอร์นิ่งก่อนจับเวลาเริ่มเดิน) แล้วคลิก
    if (!clicked && now >= 600) {
      const moving = o.targetSpeed !== undefined;
      const t0 = now;
      const at = () => ({ x: goal.x - Math.sin(a) * (o.targetSpeed ?? 0) * ((now - t0) / 1000), y: goal.y + Math.cos(a) * (o.targetSpeed ?? 0) * ((now - t0) / 1000) });
      clicked = click.start({ x: predictor.x, y: predictor.y }, moving ? { x: goal.x, y: goal.y, kind: "monster", stopWithin: 90, follow: at } : { x: goal.x, y: goal.y, kind: "ground" }, now);
      clickAt = now;
      if (!clicked) throw new Error("หาทางไม่ได้");
    }
    const pos = { x: predictor.x, y: predictor.y };
    const confirmed = lastPatch ? { x: lastPatch.x, y: lastPatch.y } : undefined;
    let dir = click.active ? click.steer(pos, now, confirmed) : { x: 0, y: 0 };
    if (o.rawSteer && click.active) dir = Math.hypot(goal.x - pos.x, goal.y - pos.y) <= 8 ? (click.cancel("arrived", pos, now), { x: 0, y: 0 }) : eightWay(goal.x - pos.x, goal.y - pos.y);
    if (clicked && !click.active && Number.isNaN(arriveMs)) {
      arriveMs = now - clickAt;
      stop = click.log[click.log.length - 1]?.stop;
      doneAt = now + 1500;
    }
    // เหมือน FieldScene.updateSelf (G12.18): ส่งไม่ถี่กว่าจังหวะละครั้ง · ไม่ได้สถานะเกิน MOVE_STALE_MS พักทิศใหม่
    const stale = lastPatch !== undefined && now - seenAt > MOVE_STALE_MS;
    const msg = o.legacy ? sender.next(dir) : sender.next(dir, now, stale);
    if (msg) {
      if (clicked) {
        messages++;
        sendTimes.push(now);
      }
      toServer.push({ at: deliver(now + oneWay), move: { x: msg.moveX, y: msg.moveY } });
      delay.sent({ x: msg.moveX, y: msg.moveY }, now);
    }
    const used = o.legacy ? dir : sender.current;
    if (used.x !== sender.current.x || used.y !== sender.current.y) mismatchFrames++;
    const before = { x: predictor.x, y: predictor.y, cx: predictor.corrected.x, cy: predictor.corrected.y };
    predictor.step(used, frameMs, now);
    if (fresh) {
      delay.observe(fresh.x, fresh.y, fresh.serverTime, now, o.pingMs);
      const w = delay.window(frameMs);
      const err = predictor.reconcile(fresh.x, fresh.y, now, w.lagMs, w.leadMs);
      if (clicked && Number.isNaN(arriveMs)) maxErrPx = Math.max(maxErrPx, err);
    }
    if (clicked) {
      pathPx += Math.hypot(predictor.x - before.x, predictor.y - before.y);
      maxNudgePx = Math.max(maxNudgePx, Math.hypot(predictor.corrected.x - before.cx, predictor.corrected.y - before.cy));
    }
    if (now >= doneAt) break;
  }
  let maxInOneSec = 0;
  for (let i = 0, j = 0; i < sendTimes.length; i++) {
    while (sendTimes[i]! - sendTimes[j]! >= 1000) j++;
    maxInOneSec = Math.max(maxInOneSec, i - j + 1);
  }
  const walkSec = (Number.isNaN(arriveMs) ? now - clickAt : arriveMs) / 1000;
  return {
    messages,
    perSec: messages / Math.max(walkSec, 0.001),
    maxInOneSec,
    maxPerTick,
    pathPx,
    serverPathPx,
    arriveMs,
    stop,
    endPx: Math.hypot(predictor.x - goal.x, predictor.y - goal.y),
    serverEndPx: Math.hypot(server.x - goal.x, server.y - goal.y),
    maxErrPx,
    maxNudgePx,
    mismatchFrames,
  };
}
