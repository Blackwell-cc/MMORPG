// (G7.223 G7.224 แชมป์ ทีม H 3 ม.ค. 2027 · เจ้าของสั่ง 2 ม.ค.: ยึดทรงผมของผู้เล่นเป็นหลัก)
// ไล่ทุกอาชีพ: ทรงที่ผู้เล่นเลือกอยู่ครบไม่ว่าสวมอะไรที่หัว · ไม่มีทรงในเซฟ = ในฉากกับทุกหน้าต่างเป็นทรงเดียวกัน
// Assassin หันหลังในท่าหมุน = ผมของผู้เล่นจากด้านหลัง และของที่หัวยังอยู่
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.css', '.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (b.endsWith('/soul/player.mjs')) return { shortCircuit:true, url:'data:text/javascript,export {}' }; if (b.endsWith('/soul/body.ts')) return { shortCircuit:true, url:'data:text/javascript,export function warm(){return true};export function icon(){}' }; if (b === 'phaser') return { shortCircuit: true, url: 'upclass-phaser:' }; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u === 'upclass-phaser:') return { shortCircuit: true, format: 'module', source: 'const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === \"prototype\" ? t.prototype : any, apply: () => any, construct: () => ({}) }); export default any;' }; if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; const r = await next(u, c); return u.includes('/client/src/') && r.format === 'module' && r.source ? { ...r, source: 'import.meta.env ??= { BASE_URL: \"/\" };' + r.source } : r; }",
].join("\n")));
(globalThis as { Image?: unknown }).Image = class { src = ""; complete = false; naturalWidth = 0; decode() { return new Promise(() => {}); } };

const { ArtWorld } = await import("../src/art/world/world.ts");
const { avatarOfPlayer, JOB_NAMES, legacyLook, lookFor, readAvatar } = await import("@upclass/shared/avatar.ts");
const { isAppearance } = await import("@upclass/shared/rules/appearance.ts");
const { FACE_MASKS } = await import("../src/art/world/character-look.ts");
const { EQUIPMENT, allowsEquipment } = await import("@upclass/shared/data/equipment.ts");
const { ITEM_TYPES } = await import("@upclass/shared/data/items.ts");
const rig = await import("../src/art/world/codex/assassin/assassin.mjs");
type Job = keyof typeof JOB_NAMES;
const JOBS = Object.keys(JOB_NAMES) as Job[];
const HEADS = [undefined, "hat.training-cap", "hat.leather-cap", "fashion.new-year-antlers", "fashion.soul-crown", "fashion.traveler-cap", "wt-diadem"];

/** createPlayer ตัวจริง ตั้งค่าตามลำดับเดียวกับ FieldScene (ทรงมาก่อนอาชีพ) · asked = ทรงที่ขอโหลดจริง */
function actor(job: Job) {
  const on = { mage: false, cleric: false, archer: false }, asked: (string | undefined)[] = [];
  const world = Object.assign(Object.create(ArtWorld.prototype), {
    players: new Map(),
    mage: { isCleric: () => on.cleric, has: () => on.mage, set: (_: string, v: boolean, c: boolean) => { on.mage = v; on.cleric = c; } },
    archer: { has: () => on.archer, set: (_: string, v: boolean) => { on.archer = v; } },
    gearReady: () => true,
  });
  const sprite = world.createPlayer({ id: "me", isSelf: true });
  const view = world.players.get("me") as { look: { set(k?: string): void } };
  view.look.set = (k) => void asked.push(k);
  const frame = (appearance: string, head?: string) => {
    sprite.setAppearance(appearance);
    sprite.setSoulBinder(job === "soul-binder");
    sprite.setAssassinTrial(job === "assassin", false);
    sprite.setMageTrial(job === "mage" || job === "cleric", job === "cleric");
    sprite.setNovice(job === "novice");
    sprite.setArcherTrial(job === "archer", 0, 0);
    sprite.setGear(head ? { head } : {});
  };
  return { sprite, asked, frame, hair: () => asked.at(-1) };
}
const room = (job: Job, appearance?: string) => ({
  appearance, novice: job === "novice", soulBinder: job === "soul-binder", clericTrial: job === "cleric", mageTrial: job === "mage" || job === "cleric",
  assassinTrial: job === "assassin", archerTrial: job === "archer",
});

for (const job of JOBS) test(`G7.224 ${JOB_NAMES[job]}: the chosen hair stays under every head piece, and a save without hair looks the same in the field and in every window`, async () => {
  for (const mine of ["M07:5:1", "F05:7:2"]) {
    const a = actor(job);
    for (const head of HEADS) {
      a.frame(mine, head);
      await Promise.resolve();
      assert.equal(a.hair(), mine, String(head));
    }
    assert.deepEqual(new Set(a.asked), new Set([mine]), "ไม่ขอโหลดทรงอื่นเลย");
    assert.equal(readAvatar(avatarOfPlayer(room(job, mine)))!.look, mine);
  }
  // ห้องส่ง "" เมื่อไม่มีทรงในเซฟ
  const old = actor(job), window = readAvatar(avatarOfPlayer(room(job, "")))!.look;
  for (const head of HEADS) {
    old.frame("", head);
    await Promise.resolve();
    assert.equal(old.hair(), window, `ในฉาก = ในหน้าต่าง (${head})`);
  }
  assert.deepEqual(new Set(old.asked), new Set([window]), "สวมหรือถอดหมวกแล้วผมไม่เปลี่ยน และไม่โหลดทรงอื่นก่อนรู้อาชีพ");
  for (const blank of ["", undefined, null, "bad", 5]) assert.equal(lookFor(job, blank), window, String(blank));
  assert.ok(isAppearance(window));
  assert.equal(window, legacyLook(job), "หน้าเปลี่ยนทรงผมเริ่มจากทรงเดียวกัน");
});

test("G7.224 the field does not guess a hair before the room has told it", async () => {
  const a = actor("mage");
  a.sprite.setMageTrial(true, false);
  a.sprite.setGear({ head: "hat.training-cap" });
  await Promise.resolve();
  assert.deepEqual(a.asked.filter(Boolean), []);
  a.frame("F01:1:0", "hat.training-cap");
  await Promise.resolve();
  assert.deepEqual([...new Set(a.asked.filter(Boolean))], ["F01:1:0"]);
});

test("G7.223 Assassin turned away in the double turn: the player's hair from behind and the head piece, never the built-in hair", () => {
  const beats = [200, 500], end = 750;
  const ctx = new Proxy({}, { get: (_, k) => (k === "canvas" ? { width: 400, height: 500 } : k === "getTransform" ? () => ({ a: 1, b: 0 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined), set: () => true }) as CanvasRenderingContext2D;
  const shoot = (ms: number, own: boolean, faceMask = false) => {
    const seen: string[] = [], r = rig.doubleTurn(ms, rig.pose(0, 0), beats, end, false) as { back?: boolean };
    const hair = new Proxy({}, { get: (_, k) => k });
    const images: Record<string, unknown> = new Proxy({ layers: { chest() {}, faceMask, head: () => seen.push("hat") }, ...(own && { customHead: { back: () => seen.push("back"), front: () => seen.push("front"), behind: () => seen.push("behind") } }) } as Record<string, unknown>,
      { get: (t, k: string) => t[k] ?? (k === "customHead" ? undefined : k === "tailor" ? hair : { name: k }) });
    rig.draw(ctx, images, rig.sets.assassin, 0, 0, 1, 1, r);
    return { back: !!r.back, seen };
  };
  const frames = Array.from({ length: end / 5 }, (_, i) => shoot(i * 5, true));
  assert.ok(frames.filter((f) => f.back).length > 20, "ท่านี้หันหลังสองช่วง");
  for (const f of frames) assert.deepEqual(f.seen, f.back ? ["behind", "hat"] : ["back", "front", "hat"]);
  // หน้ากากปิดหน้าไม่โผล่ที่ท้ายทอย
  for (const f of Array.from({ length: end / 5 }, (_, i) => shoot(i * 5, true, true))) assert.deepEqual(f.seen, f.back ? ["behind"] : ["back", "front", "hat"]);
  // ยังโหลดหัวไม่เสร็จ: วาดแบบเดิม
  const turned = Array.from({ length: end / 5 }, (_, i) => shoot(i * 5, false)).filter((f) => f.back);
  for (const f of turned) assert.deepEqual(f.seen, []);
});

test("G7.223 every face mask an Assassin can wear is known, so a new one cannot show on the back of the head unnoticed", () => {
  const SIDE = new Set(["tp-stormseal-assassin-0"]); // ห้อยข้างหัว เห็นจากด้านหลังได้
  const heads = Object.keys(EQUIPMENT).filter((id) => EQUIPMENT[id]!.slot === "head" && allowsEquipment({ ...EQUIPMENT[id]!, itemTypeId: id }, "assassin"));
  const masks = heads.filter((id) => /^(หน้ากาก|ผ้าปิดหน้า)/.test(ITEM_TYPES[id]!.name) && !SIDE.has(id));
  assert.ok(masks.length >= 6);
  assert.deepEqual(masks.sort(), [...FACE_MASKS].sort());
});
