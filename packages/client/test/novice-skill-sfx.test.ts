// (G5.87 แชมป์) เสียงสกิลมือใหม่ของตัวเอง: ชุด A และ B อยู่ในเกม เลือกด้วยค่าเดียว (ยังเป็นเสียงเดิมจนเจ้าของเลือก)
// ฟันฉับ: เงื้อ ฟัน โดน · โล่ผลัก: ตั้งโล่ ดัน ชน ไม่โดน ไม่มีเสียงดาบโดนของ Warrior · โดนหลายตัว: ไม่เกิน 3 เสียง ห่าง 24ms เบาลง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  NOVICE_HIT_GAP_S,
  NOVICE_HIT_MAX,
  NOVICE_SETS,
  NOVICE_SFX,
  NOVICE_SFX_CHOICE,
  NoviceHitSpread,
  noviceFiles,
  noviceHitStep,
  noviceSfx,
  noviceSfxSet,
  SFX_FILES,
  SFX_FILES_ALL,
  SFX_POOLS,
  SfxBank,
  sfxFor,
  type NoviceBeat,
  type SfxPool,
} from "../src/art/world/sfx-bank.ts";
import { isNoviceStrike, NOVICE_STRIKES, STRIKES } from "../src/art/world/warrior-strikes.ts";
import { WARRIOR_BASH } from "@upclass/shared/data/warrior.ts";

const BEATS: NoviceBeat[] = ["wind", "cut", "hit", "brace", "drive", "impact", "extra", "miss"];
const db = (g: number) => 20 * Math.log10(g);

test("G5.87 one constant picks the set: still today's sounds until the owner chooses; ?novicesfx=a or b to try", () => {
  assert.equal(NOVICE_SFX_CHOICE, "now");
  assert.equal(NOVICE_SFX, "now", "ไม่มี location (เทสต์) = ค่าที่เลือกไว้");
  assert.equal(noviceSfxSet(""), "now");
  assert.equal(noviceSfxSet("?novicesfx=a"), "a");
  assert.equal(noviceSfxSet("?mute=1&novicesfx=b"), "b");
  assert.equal(noviceSfxSet("?novicesfx=c"), "now", "ค่าที่ไม่รู้จัก = ค่าที่เลือกไว้");
  assert.equal(noviceSfxSet("?novicesfx=now", "b"), "now", "ลองเทียบเสียงเดิมได้หลังเลือกแล้ว");
  assert.equal(noviceSfxSet("", "b"), "b");
  for (const beat of BEATS) assert.equal(noviceSfx(beat, "now"), undefined, beat);
});

test("G5.87 files: A and B each have 8, none is a Warrior file, and only the chosen set loads with the other sounds", () => {
  const a = noviceFiles("a");
  const b = noviceFiles("b");
  assert.equal(a.length, 8);
  assert.equal(b.length, 8);
  assert.deepEqual(noviceFiles("now"), []);
  assert.ok(a.every((f) => !f.includes("_b_")) && b.every((f) => !f.includes("_a_")));
  // ตั้งโล่ ดัน ตัวถัดไป ไม่โดน ใช้ร่วมกัน · ฟันฉับทั้งสามจังหวะกับเสียงชนต่างกัน
  assert.deepEqual(a.filter((f) => b.includes(f)).sort(), ["nv_push_brace", "nv_push_drive", "nv_push_extra", "nv_push_miss"]);
  const novicePools = new Set<SfxPool>([...Object.values(NOVICE_SETS.a), ...Object.values(NOVICE_SETS.b)]);
  const warrior: string[] = (Object.keys(SFX_POOLS) as SfxPool[]).filter((p) => !novicePools.has(p)).flatMap((p) => [...SFX_POOLS[p]]);
  for (const f of [...a, ...b]) assert.ok(!warrior.includes(f), `${f} ไม่ใช่ไฟล์ของ Warrior`);
  // ชุด "now": โหลด 43 ไฟล์เท่าเดิม ไม่มีไฟล์มือใหม่
  assert.equal(SFX_FILES.length, 43);
  assert.equal(SFX_FILES.filter((f) => f.startsWith("nv_")).length, 0);
  assert.equal(SFX_FILES_ALL.length, 43 + 12);
});

test("G5.87 choices: each beat goes to its own pool in the chosen set, at the level measured against today's sounds", () => {
  for (const set of ["a", "b"] as const) {
    for (const beat of BEATS) {
      const c = noviceSfx(beat, set)!;
      assert.equal(c.pool, NOVICE_SETS[set][beat], `${set} ${beat}`);
      assert.equal(c.gain, 1);
      assert.equal(c.pitch, 1);
      assert.ok(c.jitter <= 0.02);
      assert.equal(c.cut, undefined, "ไม่ตัดเสียงอื่น");
    }
    assert.equal(noviceSfx("brace", set)!.jitter, 0);
    assert.equal(noviceSfx("drive", set)!.jitter, 0);
  }
  assert.deepEqual(SFX_POOLS[noviceSfx("hit", "b")!.pool], ["nv_slash_b_hit"]);
  assert.deepEqual(SFX_POOLS[noviceSfx("impact", "a")!.pool], ["nv_push_a_impact"]);
  // เสียงของ Warrior ไม่เปลี่ยน
  assert.equal(sfxFor("charge", 0, false)?.pool, "skillCharge");
  assert.equal(sfxFor("sweep", 0, false)?.pool, "skillBurst");
  assert.equal(sfxFor("sweepHit", 0, false)?.pool, "sweepHit");
  assert.equal(sfxFor("basicHit", 0, false)?.pool, "hit");
});

test("G5.87 hits on several monsters: up to 3 sounds 24 ms apart, each quieter; late HitEvents keep the 24 ms grid", () => {
  assert.equal(NOVICE_HIT_GAP_S, 0.024);
  assert.equal(NOVICE_HIT_MAX, 3);
  const slash = [0, 1, 2].map((n) => noviceHitStep("slash", n)!);
  assert.deepEqual(slash.map((s) => s.beat), ["hit", "hit", "hit"]);
  assert.deepEqual(slash.map((s) => Math.round(s.delayS * 1000)), [0, 24, 48]);
  assert.deepEqual(slash.map((s) => Math.round(db(s.gain))), [0, -4, -7]);
  const push = [0, 1, 2].map((n) => noviceHitStep("push", n)!);
  assert.deepEqual(push.map((s) => s.beat), ["impact", "extra", "extra"]);
  assert.deepEqual(push.map((s) => Math.round(db(s.gain))), [0, -2, -5]);
  for (const skill of ["slash", "push"] as const) {
    assert.equal(noviceHitStep(skill, 3), undefined, "ตัวที่ 4 ไม่มีเสียงเพิ่ม");
    assert.equal(noviceHitStep(skill, -1), undefined);
  }
  // สามตัวมาในเฟรมเดียว
  const same = new NoviceHitSpread("slash");
  assert.deepEqual([same.next(10), same.next(10), same.next(10)].map((s) => Math.round(s!.delayS * 1000)), [0, 24, 48]);
  assert.equal(same.next(10), undefined);
  assert.equal(same.count, 3);
  // ตัวที่สองมาช้ากว่า 10ms: ยังลงที่ +24ms · ตัวที่สามมาช้ากว่า 48ms: เล่นทันที ไม่ย้อนเวลา
  const late = new NoviceHitSpread("slash");
  late.next(10);
  assert.equal(Math.round(late.next(10.01)!.delayS * 1000), 14);
  assert.equal(late.next(10.2)!.delayS, 0);
  // โล่ผลัก: ไม่โดน (เปิดแล้ว) แล้ว HitEvent ตามมา = เสียงชนตอนนั้น
  const miss = new NoviceHitSpread("push");
  assert.equal(miss.opened, false);
  miss.open(5);
  assert.equal(miss.opened, true);
  assert.deepEqual(miss.next(5.3), { beat: "impact", delayS: 0, gain: 1 });
});

test("G5.87 SfxBank.play starts a staggered hit later on the audio clock, at the asked level", async () => {
  const starts: number[] = [];
  const gains: number[] = [];
  const node = () => ({ connect() {}, disconnect() {} });
  const audio = {
    currentTime: 5,
    decodeAudioData: async () => ({}) as AudioBuffer,
    createBufferSource: () => ({ ...node(), buffer: null, playbackRate: { value: 1 }, start: (t: number) => void starts.push(t), stop() {}, onended: null }),
    createGain: () => {
      const g = { ...node(), gain: { value: 1, setTargetAtTime() {} } };
      queueMicrotask(() => gains.push(g.gain.value));
      return g;
    },
  } as unknown as BaseAudioContext;
  const bank = new SfxBank("/x/", async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
  await bank.load(audio);
  const hit = sfxFor("sweepHit", 0, false)!;
  assert.ok(bank.play(audio, audio as unknown as AudioNode, hit, () => 0.5));
  assert.ok(bank.play(audio, audio as unknown as AudioNode, hit, () => 0.5, { pan: 0, gain: 0.5 }, 0.048));
  assert.ok(bank.play(audio, audio as unknown as AudioNode, hit, () => 0.5, undefined, -1));
  await Promise.resolve();
  assert.deepEqual(starts, [5, 5.048, 5], "ค่าติดลบ = เล่นทันที");
  // playVoice คืนโหนดความดังไว้ตัด · ยังไม่มีไฟล์ = undefined
  assert.ok(bank.playVoice(audio, audio as unknown as AudioNode, hit, () => 0.5));
  assert.equal(new SfxBank("/x/").playVoice(audio, audio as unknown as AudioNode, hit), undefined);
  assert.ok(Math.abs(gains[1]! - gains[0]! * 0.5) < 1e-9);
});

test("G5.87 shove: only the Novice push is a Novice strike (the Warrior's shield bash keeps its own sound)", () => {
  assert.equal(isNoviceStrike(NOVICE_STRIKES.get(WARRIOR_BASH.moveId)!), true);
  assert.equal(isNoviceStrike(STRIKES.get(WARRIOR_BASH.moveId)!), false);
  for (const def of STRIKES.values()) assert.equal(isNoviceStrike(def), false, def.id);
});

test("G5.87 world: Novice cues go through the switch, volume sliders and ?mute=1; other classes keep the 47 ms rule", () => {
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  const body = (name: string) => {
    const at = world.indexOf(`  private ${name}(`);
    assert.ok(at > 0, name);
    return world.slice(at, world.indexOf("\n  }\n", at));
  };
  // เสียงชุดมือใหม่: กลุ่มต่อสู้ ตามแถบเสียง และ ?mute=1 · ไฟล์ยังไม่มา = เริ่มโหลดแล้วเล่นเสียงเดิม
  const play = body("playNovice");
  assert.match(play, /const choice = noviceSfx\(beat\);\s*if \(!choice\) return false;/);
  assert.match(play, /soundSettings\.audible/);
  assert.match(play, /groupVolume\(soundSettings\.get\(\), "combat"\) <= 0\) return true;/);
  assert.match(play, /SFX\.playVoice\(a, out\.gain, choice,/);
  assert.match(play, /if \(voice && run\) \{\s*run\.sinks\.push\(voice\);/, "โล่ผลัก: ม้วนหรือปิดเสียงกลางท่า = ตัดเสียงไฟล์ด้วย (run.mute)");
  assert.match(play, /if \(!SFX_GATE\.allowed\) SFX_GATE\.allow\(\);\s*return false;/);
  // ฟันฉับ: ทั้งสามที่ที่เคยเล่นเสียงดาบกวาดของ Warrior ผ่าน sweepCue (มือใหม่ = ชุดใหม่ อื่น ๆ = เดิม)
  const knifeStart = world.indexOf("if (KNIFE_MOVES.has(a.move.moveId)) {");
  const knifeEnd = world.indexOf("if (RIG_ON && run && run.def.moveId", knifeStart);
  assert.ok(knifeStart > 0 && knifeEnd > knifeStart);
  assert.equal(world.slice(knifeStart, knifeEnd).match(/this\.sweepCue\(/g)?.length, 2);
  assert.equal((world.slice(0,knifeStart)+world.slice(knifeEnd)).match(/this\.sweepCue\(/g)?.length, 3);
  assert.doesNotMatch(world, /this\.cue\("charge"/);
  assert.doesNotMatch(world, /this\.hears\(p\)\) this\.cue\("sweep"/);
  assert.match(body("sweepCue"), /if \(p\.novice && this\.playNovice\(kind === "charge" \? "wind" : "cut", p\)\) return;\s*this\.cue\(kind, 0, false, "", p\);/);
  // โดน: มือใหม่ชุดใหม่ก่อน · อาชีพอื่นและชุด "now" = กฎ 47ms เดิม (ไม่แก้)
  assert.match(world, /if \(this\.noviceHitSound\(attacker, cast!, spec\.actionId, now, m\)\) this\.lastImpactSound = now;\s*else if \(now - this\.lastImpactSound > \(this\.archer\.has\(attacker\.id\) \? \.14 : \.047\)\) \{/);
  const hit = body("noviceHitSound");
  assert.match(hit, /if \(!attacker\.novice \|\| !cast\.skill \|\| !noviceSfx\("hit"\)\) return false;/);
  // (G5.89) ท่าของผลโดนนี้ (hitCast) ไม่ใช่ท่าที่ทำอยู่
  assert.match(hit, /if \(cast\.kind !== "sweep"\) \{\s*const def = [^\n]*\n\s*return !!def && isNoviceStrike\(def\);/, "โล่ผลัก: ไม่ซ้อนเสียงดาบโดน");
  // โล่ผลัก: strikeCue ใช้ชุดมือใหม่ก่อน · ชุด "now" หรือไฟล์ยังไม่มา = เสียงสังเคราะห์เดิม
  assert.match(body("strikeCue"), /^ {2}private strikeCue\([^\n]*\n\s*\/\/[^\n]*\n\s*if \(isNoviceStrike\(run\.def\) && noviceSfx\("impact"\) && this\.novicePushCue\(p, run, part\)\) return;/);
  assert.match(body("novicePushCue"), /Math\.min\(run\.hits\.length, NOVICE_HIT_MAX\)/);
});
