// (G18.73 แชมป์ E 23 ธ.ค. 2026) tools/load/breakdown.mts: ชนิดเฟรม · ขนาดค่าเท่ากับตัวเข้ารหัสจริง
// · ตัวประมาณไบต์ patch ต่อส่วน ใกล้กับ patch จริงของ FieldState
import assert from "node:assert/strict";
import { test } from "node:test";
import { Decoder, Encoder, encode } from "@colyseus/schema";
import { FieldState, MonsterState, PlayerState } from "../../src/rooms/state.ts";
import { PatchProbe, frameKind, valueSize } from "../../../../tools/load/breakdown.mts";

const bytes = (...b: number[]) => new Uint8Array(b).buffer;
const named = (name: string) => new Uint8Array([13, 0xa0 | name.length, ...Buffer.from(name), 0x80]).buffer;

test("frameKind: patch (มีบิต TIMED ก็ได้) state ข้อความตามชื่อ ชื่อยาว ข้อความตัวอักษร", () => {
  assert.equal(frameKind(bytes(15, 1, 2)), "patch");
  assert.equal(frameKind(bytes(0x80 | 15, 0, 0)), "patch");
  assert.equal(frameKind(bytes(14, 1)), "state");
  assert.equal(frameKind(named("action")), "msg:action");
  assert.equal(frameKind(Buffer.from(new Uint8Array(named("hit")))), "msg:hit", "Buffer ก็อ่านได้");
  const long = "x".repeat(40);
  assert.equal(frameKind(new Uint8Array([13, 0xd9, 40, ...Buffer.from(long)]).buffer), `msg:${long}`);
  assert.equal(frameKind(bytes(13, 0xa5, 1)), "msg:?", "ชื่อขาด");
  assert.equal(frameKind(bytes(18)), "code18");
  assert.equal(frameKind("hello"), "text");
});

test("valueSize เท่ากับขนาดที่ @colyseus/schema เข้ารหัสจริง", () => {
  const nums = [0, 5, 127, 128, 255, 256, 65535, 65536, 2 ** 32 - 1, 2 ** 32, -1, -32, -33, -128, -129, -32768, -32769, -40000, 4025.37, 0.785398, 3.5, 1e10, 7680.123456];
  for (const n of nums) {
    const buf = new Uint8Array(16);
    assert.equal(valueSize(n), encode.number(buf, n, { offset: 0 }), `ขนาดของ ${n}`);
  }
  for (const s of ["", "a", "slime.green", "x".repeat(40), "ทดสอบ"]) {
    const buf = new Uint8Array(256);
    assert.equal(valueSize(s), encode.string(buf, s, { offset: 0 }), `ขนาดของ "${s}"`);
  }
  assert.equal(valueSize(true), 1);
});

test("PatchProbe: ประมาณไบต์ patch ต่อส่วน ใกล้กับ patch จริง (±25%) และแยกตัวเองออกจากผู้เล่นอื่น", () => {
  const state = new FieldState();
  const enc = new Encoder(state);
  const dec = new Decoder(new FieldState());
  const players: PlayerState[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new PlayerState();
    p.id = `p${i}`;
    p.name = `bot${i}`;
    p.x = 1000.37 + i * 101.3;
    p.y = 2000.11 + i * 57.7;
    state.players.set(p.id, p);
    players.push(p);
  }
  const mobs: MonsterState[] = [];
  for (let i = 0; i < 25; i++) {
    const m = new MonsterState();
    m.id = `m${i}`;
    m.typeId = "slime.green";
    m.x = 3000.5 + i * 33.3;
    m.y = 1500.25 + i * 21.1;
    state.monsters.set(m.id, m);
    mobs.push(m);
  }
  dec.decode(enc.encodeAll());
  enc.discardChanges();
  const probe = new PatchProbe();
  probe.see(dec.state as never, "p0");
  const before = { ...probe.bytes };
  let actual = 0;
  for (let t = 1; t <= 40; t++) {
    for (const p of players) {
      p.x += 7.77;
      p.y -= 3.13;
      p.facing = Math.atan2(-3.13, 7.77);
    }
    for (let i = 0; i < mobs.length; i += 3) {
      mobs[i]!.x += 2.2;
      mobs[i]!.y += 1.1;
      if (t % 10 === 0) mobs[i]!.hp = Math.max(0, mobs[i]!.hp - 1);
    }
    const patch = enc.encode();
    actual += patch.byteLength;
    dec.decode(patch);
    enc.discardChanges();
    probe.see(dec.state as never, "p0");
  }
  const est = Object.values(probe.bytes).reduce((a, b) => a + b, 0) - Object.values(before).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(est - actual) / actual < 0.25, `ประมาณ ${est} จริง ${actual}`);
  const self = probe.bytes.self - before.self;
  const others = probe.bytes.players - before.players;
  assert.ok(self > 0 && others > 4 * self, `ตัวเอง ${self} ผู้เล่นอื่น ${others}`);
  assert.ok(probe.bytes.monsters - before.monsters > 0);
});
