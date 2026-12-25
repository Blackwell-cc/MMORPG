// (แชมป์ G16.33/G16.35) คลังเสียงจริง: ไฟล์ครบไม่มีเกิน เหตุการณ์ไปชุดที่ถูก ไม่สุ่มซ้ำติดกัน ซ้ายขวาและระยะ
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  CENTER,
  FAR_GAIN,
  MAX_PAN,
  MONSTER_SOUND,
  NEAR,
  placeFor,
  SFX_FILES,
  SFX_FILES_ALL,
  SFX_POOLS,
  SfxBank,
  SfxLoadGate,
  sfxFor,
} from "../src/art/world/sfx-bank.ts";

const SFX_DIR = fileURLToPath(new URL("../public/audio/sfx/", import.meta.url));

test("ทุกไฟล์ในชุดเสียงมีอยู่จริง และไม่มีไฟล์ค้างที่เกมไม่ใช้", () => {
  // (G5.87) SFX_FILES_ALL = รวมชุดมือใหม่ A และ B ที่รอเจ้าของเลือก · SFX_FILES = ที่โหลดจริง
  for (const id of SFX_FILES_ALL) assert.ok(existsSync(`${SFX_DIR}${id}.mp3`), `ไม่มีไฟล์ ${id}.mp3`);
  for (const id of SFX_FILES) assert.ok(SFX_FILES_ALL.includes(id), id);
  const onDisk = readdirSync(SFX_DIR)
    .filter((f) => f.endsWith(".mp3"))
    .map((f) => f.slice(0, -4));
  assert.deepEqual(onDisk.filter((id) => !SFX_FILES_ALL.includes(id)), []);
});

test("sfxFor: เหตุการณ์หลักไปชุดเสียงที่แชมป์เลือก", () => {
  // (G16.37) ตีธรรมดาเสียงเดียวกันทุกจังหวะและทุกมอน ไม่สุ่มสูงต่ำ · คริเท่านั้นที่เปลี่ยน
  for (const i of [0, 1, 2]) {
    const swing = sfxFor("basic", i, false)!;
    assert.equal(swing.pool, "swing");
    assert.equal(swing.jitter, 0);
    for (const mon of Object.keys(MONSTER_SOUND)) assert.equal(sfxFor("basicHit", i, false, mon)?.pool, "hit");
  }
  assert.equal(SFX_POOLS.swing.length, 1);
  assert.equal(SFX_POOLS.hit.length, 1);
  assert.equal(SFX_POOLS.crit.length, 1);
  assert.equal(sfxFor("basicHit", 0, true, "leaf-slime")?.pool, "crit");
  assert.ok(sfxFor("guardBreak", 0, false)!.gain > sfxFor("basicHit", 0, false)!.gain);
  // (G16.39) ฟันไม่โดน = S2 เต็ม · ตีโดนหรือคริ = ตัดเสียงฟันลมก่อน
  assert.equal(sfxFor("basic", 0, false)?.cut, undefined);
  assert.deepEqual(sfxFor("basicHit", 0, false)?.cut, ["swing"]);
  assert.deepEqual(sfxFor("basicHit", 0, true)?.cut, ["swing"]);
  assert.deepEqual([...SFX_POOLS.swing, ...SFX_POOLS.hit, ...SFX_POOLS.crit, ...SFX_POOLS.guardBreak], ["swing_s2", "hit_s3", "crit_c3", "break_g1"]);
  assert.equal(sfxFor("guardBreak", 0, false)?.pool, "guardBreak");
  assert.equal(sfxFor("charge", 0, false)?.pool, "skillCharge");
  assert.equal(sfxFor("sweep", 0, false)?.pool, "skillBurst");
  assert.equal(sfxFor("step", 1, false)?.pool, "step");
  assert.equal(sfxFor("collect", 0, false, "coin")?.pool, "coin");
  // (G16.41) เก็บไอเท็มที่ไม่ใช่เงิน = เสียงสังเคราะห์เดิม (แชมป์เลือกแทน i1)
  assert.equal(sfxFor("collect", 0, false, ""), undefined);
  const r7 = { dash: "dash_d7", buy: "coin_m1", sell: "coin_m1", potion: "potion_p1", quest: "quest_q1", deny: "deny_x3", warp: "warp_t3",
    // (G16.43) รอบ 8
    talk: "talk_k2", questAccept: "accept_a10", click: "click_c1",
    // (G16.48) รอบ 9
    uiOpen: "open_o4", uiClose: "close_x2", uiTab: "tab_t3", equip: "equip_e4" };
  for (const [kind, file] of Object.entries(r7)) {
    const c = sfxFor(kind, 0, false);
    assert.ok(c, kind);
    assert.deepEqual(SFX_POOLS[c.pool], [file], kind);
  }
  // เลเวลอัป: แชมป์ให้ใช้เสียงสังเคราะห์เดิม · เสียงคลิกมีเฉพาะปุ่มในกล่องคุย (G16.43) ไม่ใช่ทุกปุ่ม
  assert.equal(sfxFor("levelUp", 0, false), undefined);
  // มอนที่ไม่ร้องไม่มีเสียงคำราม
  assert.equal(sfxFor("roar", 0, false, "leaf-slime"), undefined);
  assert.equal(sfxFor("roar", 0, false, "rookie-goblin")?.pool, "roar");
  for (const m of Object.values(MONSTER_SOUND)) assert.ok(m.death in SFX_POOLS);
});

test("placeFor: ตรงตัวเราอยู่กลาง ซ้ายขวาตามด้าน ไม่เกิน MAX_PAN และเบาลงตามระยะ", () => {
  assert.deepEqual(placeFor(0, 0, 700), { pan: 0, gain: 1 });
  const right = placeFor(300, 0, 700);
  const left = placeFor(-300, 0, 700);
  assert.ok(right.pan > 0 && left.pan < 0);
  assert.equal(right.pan, -left.pan);
  assert.equal(placeFor(5000, 0, 700).pan, MAX_PAN);
  assert.equal(placeFor(NEAR - 1, 0, 700).gain, 1);
  assert.equal(placeFor(700, 0, 700).gain, FAR_GAIN);
  assert.ok(placeFor(0, 400, 700).gain < 1 && placeFor(0, 400, 700).gain > FAR_GAIN);
  assert.deepEqual(placeFor(Number.NaN, 0, 700), CENTER);
});

/** AudioContext ปลอมพอให้ SfxBank เล่นได้ (นับโหนดที่ต่อ) */
function fakeAudio(withPanner = true) {
  const made = { panners: [] as { pan: { value: number } }[], gains: [] as { gain: { value: number } }[] };
  const node = () => ({ connect() {}, disconnect() {} });
  const audio = {
    currentTime: 0,
    decodeAudioData: async (b: ArrayBuffer) => ({ length: b.byteLength }) as unknown as AudioBuffer,
    createBufferSource: () => ({ ...node(), buffer: null, playbackRate: { value: 1 }, start() {}, stop() {}, onended: null }),
    createGain: () => {
      const g = { ...node(), gain: { value: 1, setTargetAtTime() {} } };
      made.gains.push(g);
      return g;
    },
    ...(withPanner
      ? {
          createStereoPanner: () => {
            const p = { ...node(), pan: { value: 0 } };
            made.panners.push(p);
            return p;
          },
        }
      : {}),
  };
  return { audio: audio as unknown as BaseAudioContext, made };
}

const okFetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });

test("SfxBank: โหลดครบ · ไฟล์เสียนับแยก · สุ่มไม่ซ้ำไฟล์เดิมติดกัน", async () => {
  const bank = new SfxBank("/x/", async (url) => (url.includes("step_g1") ? { ok: false, arrayBuffer: async () => new ArrayBuffer(0) } : okFetch()));
  const { audio } = fakeAudio();
  await bank.load(audio);
  assert.equal(bank.failed, 1);
  assert.equal(bank.loaded, SFX_FILES.length - 1);
  let last = "";
  for (let i = 0; i < 40; i++) {
    const got = bank.choose("hurt", () => 0)!;
    assert.notEqual(got.id, last);
    last = got.id;
  }
  // ไฟล์ที่โหลดไม่ได้ไม่ถูกเลือก
  for (let i = 0; i < 20; i++) assert.notEqual(bank.choose("step")!.id, "step_g1");
});

test("SfxBank.play: เสียงกลางไม่สร้างตัวแพน · เสียงด้านข้างสร้างและตั้งค่า · ระยะคูณความดัง", async () => {
  const bank = new SfxBank("/x/", okFetch);
  const { audio, made } = fakeAudio();
  await bank.load(audio);
  const choice = sfxFor("death", 0, false, "rookie-goblin")!;
  assert.ok(bank.play(audio, audio as unknown as AudioNode, choice, () => 0.5));
  assert.equal(made.panners.length, 0);
  const near = made.gains.at(-1)!.gain.value;
  assert.ok(bank.play(audio, audio as unknown as AudioNode, choice, () => 0.5, { pan: -0.4, gain: 0.5 }));
  assert.equal(made.panners.length, 1);
  assert.equal(made.panners[0]!.pan.value, -0.4);
  assert.ok(Math.abs(made.gains.at(-1)!.gain.value - near * 0.5) < 1e-9);
  // เบราว์เซอร์ไม่มี StereoPanner ยังเล่นได้
  const old = fakeAudio(false);
  const bank2 = new SfxBank("/x/", okFetch);
  await bank2.load(old.audio);
  assert.ok(bank2.play(old.audio, old.audio as unknown as AudioNode, choice, () => 0.5, { pan: 0.3, gain: 1 }));
});

test("SfxBank.play: ตีโดนเฟดหยุดเสียงฟันลมที่ยังดังอยู่ แล้วเล่นเสียงโดน", async () => {
  const bank = new SfxBank("/x/", okFetch);
  const { audio, made } = fakeAudio();
  await bank.load(audio);
  const stops: number[] = [];
  const base = audio.createBufferSource.bind(audio);
  (audio as unknown as { createBufferSource: () => unknown }).createBufferSource = () => {
    const src = base() as unknown as { stop(t: number): void };
    src.stop = (t: number) => void stops.push(t);
    return src;
  };
  assert.ok(bank.play(audio, audio as unknown as AudioNode, sfxFor("basic", 0, false)!, () => 0.5));
  const swingGain = made.gains.at(-1)!.gain as unknown as { setTargetAtTime: (v: number) => void };
  let faded = -1;
  swingGain.setTargetAtTime = (v: number) => void (faded = v);
  assert.ok(bank.play(audio, audio as unknown as AudioNode, sfxFor("basicHit", 0, false)!, () => 0.5));
  assert.equal(faded, 0);
  assert.equal(stops.length, 1);
  assert.equal(bank.played.swing, 1);
  assert.equal(bank.played.hit, 1);
});

test("G9.80 SfxLoadGate: no sound file loads before the first screen opens; then the first swing plays the real sound, and a swing before that plays nothing late", async () => {
  const fetched: string[] = [];
  const bank = new SfxBank("/x/", async (url) => {
    fetched.push(url);
    return okFetch();
  });
  const gate = new SfxLoadGate(bank);
  const { audio, made } = fakeAudio();
  const swing = sfxFor("basic", 0, false)!;
  // ระหว่างโหลดเกม: มีบริบทเสียงแล้ว (สร้างตอนโหลด / กดปุ่มครั้งแรก) แต่ยังไม่โหลดไฟล์
  gate.want(audio);
  gate.want(audio);
  assert.deepEqual(fetched, [], "จอแรกยังขึ้นอยู่ ไม่โหลดเสียง");
  assert.equal(gate.allowed, false);
  // ตีก่อนเสียงมา: play คืน false ทันที (world.ts ใช้เสียงสังเคราะห์แทน) ไม่สร้างเสียงไว้เล่นทีหลัง
  assert.equal(bank.play(audio, audio as unknown as AudioNode, swing), false);
  assert.equal(made.gains.length, 0, "ไม่มีเสียงค้างไว้เล่นทีหลัง");
  // จอแรกปิด: โหลดครั้งเดียว ทุกไฟล์
  gate.allow();
  gate.allow();
  gate.want(audio);
  assert.equal(fetched.length, SFX_FILES.length, "โหลดครั้งเดียว");
  await bank.load(audio);
  assert.equal(made.gains.length, 0, "เสียงที่ตีก่อนหน้าไม่ดังตามมาทีหลัง");
  // ตีครั้งแรกในทุ่ง (หลังเสียงมา): เสียงจริง
  assert.equal(bank.play(audio, audio as unknown as AudioNode, swing), true);
  assert.equal(made.gains.length, 1);
});

test("G9.80 SfxLoadGate: the first screen may close before an audio context exists; loading starts once one does", () => {
  const loads: unknown[] = [];
  const gate = new SfxLoadGate({ load: (a) => (loads.push(a), Promise.resolve()) });
  gate.allow();
  assert.equal(loads.length, 0);
  const { audio } = fakeAudio();
  gate.want(audio);
  assert.deepEqual(loads, [audio]);
});

test("G9.80 world renderer: sounds are asked for through the gate only, and allowed (G9.80 ต่อ) with the whole-map picture after the first screen, or at once when a sound is needed", async () => {
  const { readFileSync } = await import("node:fs");
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.doesNotMatch(world, /SFX\.load\(/, "ไม่โหลดเสียงตรง ๆ");
  assert.match(world, /arrived\(\): void \{(\s*\/\/[^\n]*)*\s*whenPicturesFree\(\(\) => SFX_GATE\.allow\(\)\);/, "(G9.80 ต่อ 5 แก้) ผ่านคิวของภาพที่ปล่อยแล้ว");
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /if \(picturesFree && !this\.soundsStarted\) \{\s*this\.soundsStarted = true;\s*this\.world\.arrived\?\.\(\);/);
  assert.doesNotMatch(scene, /this\.hud\.arrived\?\.\(\);\s*\/\/ \(G9\.80\) เสียงจริงโหลดหลังจอแรกปิด/, "ไม่เริ่มตอนจอแรกปิดแล้ว");
  assert.match(world, /if \(real && SFX\.play\([^\n]*\) return;\s*\/\/[^\n]*\s*if \(real && !SFX_GATE\.allowed\) SFX_GATE\.allow\(\);/, "ตีก่อนเสียงเริ่มโหลด: เริ่มทันที");
});

// (G9.80 ต่อ 5 แก้) วัดที่ 1.6 Mbps: ปล่อยครบ 10 วินาทีระหว่างเดินในเมือง เสียง 43 ไฟล์ขอพร้อมกันนอกคิว แบ่งเน็ตกับชิ้นพื้นในจอ
test("G9.80 cont. 5 fix: the sounds load through the queue of released pictures (one slot until all are decoded); a fight that needs them first still starts them at once", async () => {
  let done!: () => void;
  const gate = new SfxLoadGate({ load: () => new Promise<void>((r) => (done = r)) });
  gate.want({} as BaseAudioContext);
  const p = gate.allow();
  assert.ok(p && typeof p.then === "function", "คืน promise ให้คิวนับช่อง");
  let landed = false;
  void p!.then(() => (landed = true));
  done();
  await p;
  assert.equal(landed, true);
  assert.equal(new SfxLoadGate({ load: () => Promise.resolve() }).allow(), undefined, "ยังไม่มีบริบทเสียง = ไม่มีอะไรถือช่อง");
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(world, /arrived\(\): void \{[\s\S]*?whenPicturesFree\(\(\) => SFX_GATE\.allow\(\)\);\s*\}/);
  assert.match(world, /if \(real && !SFX_GATE\.allowed\) SFX_GATE\.allow\(\);/, "ต้องใช้เสียงก่อน = เริ่มทันที");
});
