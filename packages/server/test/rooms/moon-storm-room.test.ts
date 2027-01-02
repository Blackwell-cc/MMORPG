// (G6.103 G6.104 แชมป์ ทีม A 1 ม.ค. 2027) ห้องจริงของแอ่งจันทร์สะท้อนและที่ราบอัสนีบาต (สวิตช์เปิดเฉพาะในเทสต์นี้)
// จุดเกิดครบและเกิดใหม่ 20 วินาที · เข้าตีก่อนไม่เกิน 2 ตัว · ตรึงเท้าแล้วยังตีได้ · ดึงกับผลักไม่เข้าของแข็ง · สวนกลับไม่รัว
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";

for (const k of ["HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP", "WINDMILL", "AMBER_BRIDGE", "CRYSTAL_CAVERN", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD", "POLLEN_BELLS", "WIND_RISE", "MOON_MIRROR", "THUNDER_PLATEAU","IRONWHORL_QUARRY","SPIRIT_WRECK","FROSTGLASS_BASIN","SHADOWVEIL_PAVILION","EMBERCLIFF_FLATS"]) process.env[`UPCLASS_${k}`] = "1";
// ค่าคงที่ของแมพอ่านสวิตช์ตอนโหลด จึง import หลังตั้งค่า
const { C2S } = await import("@upclass/shared");
const { ROOM_MOON, ROOM_THUNDER, ROOM_IRON, ROOM_SPIRIT, ROOM_FROST, ROOM_SHADOW, ROOM_EMBER } = await import("@upclass/shared/data/world.ts");
const { FIELD_TOTAL } = await import("@upclass/shared/data/farm-packs.ts");
const { PACK_DEFAULT } = await import("@upclass/shared/data/monster-pack.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { isBlocked } = await import("@upclass/shared/rules/collision.ts");
const { lineOfSight } = await import("@upclass/shared/rules/skill-area.ts");
const { createServer } = await import("../../src/app.ts");
const { createDurableServices } = await import("../../src/persistence/index.ts");
const { configureFieldRoom, resetFieldRoomConfig } = await import("../../src/rooms/config.ts");
const { bootFreePort } = await import("./boot-free-port.ts");
const { join, sendAndWait, newRequestId } = await import("./helpers.ts");

const MAPS = [["moon-mirror-01", ROOM_MOON], ["thunder-plateau-01", ROOM_THUNDER], ["ironwhorl-quarry-01",ROOM_IRON],["spirit-wreck-01",ROOM_SPIRIT],["frostglass-basin-01",ROOM_FROST],["shadowveil-pavilion-01",ROOM_SHADOW],["embercliff-flats-01",ROOM_EMBER]] as const;
const services = createDurableServices(":memory:");
let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); await colyseus.cleanup(); });
after(() => colyseus.shutdown());

type P = { x: number; y: number };
let seq = 0;
async function open(map: string, roomName: string) {
  const clock = { t: 1_000_000 };
  configureFieldRoom({ manualClock: clock, arrivalGuardMs: 0 });
  const room = (await colyseus.createRoom(roomName, {})) as any;
  const key = `ring-room-player-${++seq}`;
  const prog = await services.save.loadOrCreatePlayer(key, "ทดสอบ");
  await (services.world as any).setLastMap(prog.playerId, map);
  const p = await join(colyseus, room, key, "ทดสอบ");
  const me = room.state.players.get(p.sessionId)!;
  const brains = [...room.state.monsters.keys()].map((id: string) => room.monster(id));
  // ตัวละครเลเวล 1 ล้มในทีเดียว: วัดการเดิน ไม่ใช่การตาย
  const heal = () => { me.maxHp = 9999; me.hp = 9999; };
  /** เหลือมอนตัวเดียว ตัวอื่นตายไม่กลับมา */
  const alone = (key: string) => {
    const pick = brains.find((b) => b.def.codexKey === key)!;
    for (const b of brains) if (b !== pick) b.die(1e15);
    return pick;
  };
  const set = (b: any, at: P) => { b.site = at; b.home = at; b.state.x = at.x; b.state.y = at.y; };
  return { room, clock, p, me, brains, heal, alone, set, world: room.cfg.collision, rt: room.runtimes.get(p.sessionId) };
}
/** จุดว่างกว้างรอบตัว (ไม่มีของในรัศมี 360) ไกลจากประตู */
function openGround(t: { world: any; room: any }): P {
  const { width, height, links = [] } = t.room.fieldLayout;
  for (let y = 700; y < height - 700; y += 60) for (let x = 700; x < width - 700; x += 60) {
    if (links.some((l: any) => Math.hypot(l.x - x, l.y - y) < 800)) continue;
    let ok = true;
    for (let r = 0; ok && r <= 360; r += 40) for (let a = 0; ok && a < 24; a++) ok = !isBlocked(t.world, x + r * Math.cos(a * Math.PI / 12), y + r * Math.sin(a * Math.PI / 12), 30);
    if (ok) return { x, y };
  }
  throw new Error("ไม่มีที่ว่าง");
}

for (const [map, roomName] of MAPS) {
  test(`${map} · เกิดครบในห้อง ไม่ทับของแข็ง และตัวที่ตายกลับมาที่ 20 วินาที ไม่ใช่ 7`, async () => {
    const t = await open(map, roomName);
    assert.equal(t.brains.length, FIELD_TOTAL[map]);
    for (const b of t.brains) assert.ok(!isBlocked(t.world, b.state.x, b.state.y, b.def.bodyRadius), b.id);
    const single = t.brains.find((b) => b.def.loose)!;
    single.die(t.room.now);
    const died = t.room.now;
    while (t.room.now < died + 19_900) t.room.advance(100);
    assert.equal(single.alive, false, "ก่อน 20 วินาทียังไม่กลับ");
    for (let i = 0; i < 20 && !single.alive; i++) t.room.advance(50);
    assert.ok(single.alive && t.room.now - died >= 20_000 && t.room.now - died <= 20_500, `กลับที่ ${t.room.now - died}`);
  });

  test(`${map} · ยืนเฉยกลางมอน 12 แห่ง: เข้าตีก่อนพร้อมกันไม่เกิน 2 ตัว`, async () => {
    const t = await open(map, roomName);
    let most = 0;
    for (let i = 0; i < 12; i++) {
      const b = t.brains[Math.floor(i * t.brains.length / 12)]!;
      for (const m of t.brains) m.reset(t.room);
      t.me.x = b.site.x + 60; t.me.y = b.site.y;
      for (let n = 0; n < 80; n++) {
        t.heal(); t.room.advance(50);
        most = Math.max(most, t.brains.filter((m) => m.alive && m.targetSession === t.p.sessionId).length);
      }
    }
    assert.equal(most, PACK_DEFAULT.maxAggro);
  });
}

for (const [key, map, roomName, ms] of [["mm-moon-lotus", ...MAPS[0], 1200], ["tp-jaw", ...MAPS[1], 650]] as const) {
  test(`${key} · ตรึงเท้า ${ms} มิลลิวินาที: เดินไม่ได้ ตีต่อได้ แล้วเดินต่อเองเมื่อหลุด`, async () => {
    const t = await open(map, roomName), at = openGround(t), m = t.alone(key);
    t.set(m, { x: at.x, y: at.y });
    t.me.x = at.x + 80; t.me.y = at.y;
    for (let i = 0; i < 100 && !t.p.hits.length && !t.room.feetHeld(t.rt); i++) { t.heal(); t.room.advance(50); }
    assert.ok(t.room.feetHeld(t.rt), "โดนแล้วต้องถูกตรึง");
    const from = t.room.now, spot = { x: t.me.x, y: t.me.y };
    m.die(1e15); // ตัวเดียวพอ ไม่ให้ตรึงซ้ำ
    await sendAndWait(t.room, t.p, C2S.input, { seq: 1, moveX: 1, moveY: 0 });
    await sendAndWait(t.room, t.p, C2S.attack, { requestId: newRequestId("held"), kind: "basic", aimX: at.x, aimY: at.y });
    assert.ok(t.rt.actionEndsAt > t.room.now, `ตีได้ระหว่างถูกตรึง ${JSON.stringify(t.p.rejected)}`);
    while (t.room.feetHeld(t.rt)) { assert.deepEqual({ x: t.me.x, y: t.me.y }, spot); t.heal(); t.room.advance(25); }
    assert.ok(t.room.now - from >= ms - 60 && t.room.now - from <= ms + 50, `หลุดที่ ${t.room.now - from}`);
    for (let i = 0; i < 10; i++) t.room.advance(50);
    assert.ok(t.me.x > spot.x + 40, "ทิศที่กดค้างไว้เดินต่อทันที");
  });
}

test("ปากเหวกลืนแสงดึง และพิณกับขดเด้งผลัก ทั่วแมพ: ไม่เข้าของแข็ง ไม่ข้ามกำแพง ไม่ค้าง", async () => {
  for (const [[map, roomName], key] of [[MAPS[0], "mm-light-maw"], [MAPS[0], "mm-moon-harp"], [MAPS[1], "tp-coil"]] as const) {
    const t = await open(map, roomName), m = t.alone(key);
    const { width, height } = t.room.fieldLayout;
    let tried = 0, moved = 0, n = 0;
    while (tried < 160 && n++ < 200_000) {
      // จุดสุ่มแบบซ้ำได้ เลือกเฉพาะที่ผู้เล่นยืนใกล้ของแข็ง
      const r = (k: number) => { const v = Math.sin((n * 7 + k) * 12.9898) * 43758.5453; return v - Math.floor(v); };
      const me = { x: 300 + r(1) * (width - 600), y: 300 + r(2) * (height - 600) }, a = r(3) * 2 * Math.PI, d = 80 + r(4) * 120;
      const from = { x: me.x + d * Math.cos(a), y: me.y + d * Math.sin(a) };
      if (isBlocked(t.world, me.x, me.y, PLAYER.bodyRadius) || isBlocked(t.world, from.x, from.y, m.def.bodyRadius)) continue;
      const solid = key === "mm-light-maw" ? a : a + Math.PI;
      let near = false;
      for (let s = 10; s <= 80; s += 10) near ||= isBlocked(t.world, me.x + s * Math.cos(solid), me.y + s * Math.sin(solid), PLAYER.bodyRadius);
      if (!near || t.room.pack?.inHaven?.(me)) continue;
      tried++;
      t.set(m, from); m.reset(t.room); m.state.x = from.x; m.state.y = from.y;
      t.me.x = me.x; t.me.y = me.y;
      let last = { ...me };
      for (let i = 0; i < 70; i++) {
        t.heal(); t.room.advance(50);
        assert.ok(!isBlocked(t.world, t.me.x, t.me.y, PLAYER.bodyRadius - 0.01), `${key} ค้างในของแข็งที่ ${t.me.x},${t.me.y}`);
        assert.ok(!isBlocked(t.world, m.state.x, m.state.y, m.def.bodyRadius - 0.01), `${key} ตัวมอนค้างที่ ${m.state.x},${m.state.y}`);
        assert.ok(lineOfSight(t.world, last, t.me), `${key} ข้ามของแข็งจาก ${last.x},${last.y}`);
        last = { x: t.me.x, y: t.me.y };
      }
      if (Math.hypot(t.me.x - me.x, t.me.y - me.y) > 2) moved++;
    }
    assert.equal(tried, 160, key);
    assert.ok(moved > 20, `${key} ขยับผู้เล่นจริง ${moved}/160`);
    await colyseus.cleanup();
  }
});

test("พรายไม้ผ่าซีก · โดนตีทุก 50 มิลลิวินาที 11 วินาที สวนไม่เกินรอบคูลดาวน์ 3.7 วินาที · ไม่โดนตีไม่สวน", async () => {
  const t = await open(...MAPS[1]), at = openGround(t), m = t.alone("tp-wraith");
  t.set(m, at); t.me.x = at.x + 90; t.me.y = at.y;
  const counters = () => t.p.actions.filter((a) => a.actorId === m.id).length;
  for (let i = 0; i < 100; i++) { t.heal(); t.room.advance(50); }
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(counters(), 0, "ยังไม่โดนตี");
  for (let i = 0; i < 220; i++) {
    t.heal(); m.state.hp = m.state.maxHp;
    for (let h = 0; h < 3; h++) { m.onDamaged(t.me.id, t.p.sessionId, 1, t.me, 0); m.counterStorm(t.room, t.p.sessionId, t.me); }
    t.room.advance(50);
  }
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(counters() >= 2 && counters() <= 3, `สวน ${counters()} ครั้ง`);
});

test("เหมือง · รอกสองตัวใช้เวลาป้องกันการดึงซ้ำร่วมกัน ดึงจริง 48 หน่วยแล้วหยุด",async()=>{
  const t=await open(...MAPS[2]), at=openGround(t), hook=t.alone("iq-hook");
  t.set(hook,at);
  t.me.x=at.x+145; t.me.y=at.y;
  const first=t.me.x;
  for(let i=0;i<25;i++){t.heal();t.room.advance(50);}
  assert.ok(Math.abs(first-t.me.x-48)<.1);
  assert.equal(t.room.feetHeld(t.rt),false);
  const next=t.brains.find(m=>m!==hook && m.def.codexKey==="iq-hook")!;
  t.set(next,at);next.reset(t.room);
  hook.die(1e15);
  for(let i=0;i<25;i++){t.heal();t.room.advance(50);}
  assert.ok(next.attackCount>=1);
  assert.ok(Math.abs(first-t.me.x-48)<.1);
});
